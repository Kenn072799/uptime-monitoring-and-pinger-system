using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UptimeMonitor.API.Data;
using UptimeMonitor.API.DTOs;
using UptimeMonitor.API.Models;

namespace UptimeMonitor.API.Controllers;

[ApiController]
[Route("api/teams")]
[Authorize]
public class TeamsController : ControllerBase
{
    private readonly AppDbContext _db;

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private string CurrentUserRole =>
        User.FindFirstValue(ClaimTypes.Role)!;

    public TeamsController(AppDbContext db) => _db = db;

    // GET /api/teams  (Admin only — full list)
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<TeamResponse>>> GetAll()
    {
        var teams = await _db.Teams
            .Include(t => t.Members)
            .OrderBy(t => t.CreatedAt)
            .Select(t => new TeamResponse(t.Id, t.Name, t.Members.Count, t.CreatedAt))
            .ToListAsync();

        return Ok(teams);
    }

    // GET /api/teams/my  — current user's own team with member list
    [HttpGet("my")]
    public async Task<ActionResult<TeamDetailResponse>> GetMyTeam()
    {
        var currentUser = await _db.Users
            .Include(u => u.Team)
            .ThenInclude(t => t!.Members)
            .FirstOrDefaultAsync(u => u.Id == CurrentUserId);

        if (currentUser?.Team is null)
            return NotFound(new { error = "You are not in a team." });

        var team = currentUser.Team;
        var members = team.Members
            .Select(m => new TeamMemberResponse(m.Id, m.Email, m.Role))
            .ToList();

        return Ok(new TeamDetailResponse(team.Id, team.Name, members, team.CreatedAt));
    }

    // GET /api/teams/find-user?email=  — search a user by exact email before adding
    [HttpGet("find-user")]
    public async Task<ActionResult<SearchUserResponse>> FindUser([FromQuery] string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            return BadRequest(new { error = "Email is required." });

        var user = await _db.Users
            .Include(u => u.Team)
            .FirstOrDefaultAsync(u => u.Email == email.Trim().ToLower());

        if (user is null)
            return NotFound(new { error = "No user found with that email." });

        if (user.Role == "Admin")
            return BadRequest(new { error = "Admin cannot be added to a team." });

        return Ok(new SearchUserResponse(user.Id, user.Email, user.Role, user.TeamId, user.Team?.Name));
    }

    // POST /api/teams  — create a team
    // Admin: always allowed
    // Developer: only if they are not already in a team; they are auto-assigned to it
    [HttpPost]
    public async Task<ActionResult<TeamResponse>> Create([FromBody] CreateTeamRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name))
            return BadRequest(new { error = "Team name is required." });

        if (await _db.Teams.AnyAsync(t => t.Name == req.Name))
            return Conflict(new { error = "A team with that name already exists." });

        if (CurrentUserRole == "Developer")
        {
            var currentUser = await _db.Users.FirstAsync(u => u.Id == CurrentUserId);
            if (currentUser.TeamId.HasValue)
                return Conflict(new { error = "You are already in a team." });

            var team = new Team { Name = req.Name.Trim() };
            _db.Teams.Add(team);
            await _db.SaveChangesAsync();

            // Auto-assign the creating developer to their new team
            currentUser.TeamId = team.Id;
            await _db.SaveChangesAsync();

            return Ok(new TeamResponse(team.Id, team.Name, 1, team.CreatedAt));
        }
        else
        {
            // Admin creates team without being assigned to it
            var team = new Team { Name = req.Name.Trim() };
            _db.Teams.Add(team);
            await _db.SaveChangesAsync();

            return Ok(new TeamResponse(team.Id, team.Name, 0, team.CreatedAt));
        }
    }

    // DELETE /api/teams/{id}  (Admin only)
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var team = await _db.Teams.Include(t => t.Members).FirstOrDefaultAsync(t => t.Id == id);
        if (team is null)
            return NotFound(new { error = "Team not found." });

        _db.Teams.Remove(team);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    // POST /api/teams/{id}/members  — add a user to a team by userId
    // Admin: any team; Developer: only their own team
    [HttpPost("{id:int}/members")]
    public async Task<ActionResult<TeamMemberResponse>> AddMember(int id, [FromBody] AddMemberRequest req)
    {
        if (CurrentUserRole == "Developer")
        {
            var requestingUser = await _db.Users.FirstAsync(u => u.Id == CurrentUserId);
            if (requestingUser.TeamId != id)
                return Forbid();
        }

        var team = await _db.Teams.FirstOrDefaultAsync(t => t.Id == id);
        if (team is null) return NotFound(new { error = "Team not found." });

        var targetUser = await _db.Users
            .Include(u => u.Team)
            .FirstOrDefaultAsync(u => u.Id == req.UserId);

        if (targetUser is null) return NotFound(new { error = "User not found." });
        if (targetUser.Role == "Admin") return BadRequest(new { error = "Admin cannot be added to a team." });
        if (targetUser.TeamId.HasValue) return Conflict(new { error = "User is already in a team." });

        targetUser.TeamId = id;
        await _db.SaveChangesAsync();

        return Ok(new TeamMemberResponse(targetUser.Id, targetUser.Email, targetUser.Role));
    }

    // DELETE /api/teams/{id}/members/{userId}  — remove a member (or leave the team)
    // Admin: any team; Developer: only their own team
    [HttpDelete("{id:int}/members/{userId:int}")]
    public async Task<IActionResult> RemoveMember(int id, int userId)
    {
        if (CurrentUserRole == "Developer")
        {
            var requestingUser = await _db.Users.FirstAsync(u => u.Id == CurrentUserId);
            if (requestingUser.TeamId != id)
                return Forbid();
        }

        var targetUser = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId && u.TeamId == id);
        if (targetUser is null) return NotFound(new { error = "Member not found in this team." });

        targetUser.TeamId = null;
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
