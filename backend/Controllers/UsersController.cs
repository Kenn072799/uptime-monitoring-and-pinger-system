using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UptimeMonitor.API.Data;
using UptimeMonitor.API.DTOs;

namespace UptimeMonitor.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UsersController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/users
    [HttpGet]
    public async Task<ActionResult<List<UserResponse>>> GetAll()
    {
        var users = await _db.Users
            .Include(u => u.Team)
            .OrderBy(u => u.CreatedAt)
            .ToListAsync();

        return Ok(users.Select(u =>
            new UserResponse(u.Id, u.Email, u.Role, u.CreatedAt, u.TeamId, u.Team?.Name)));
    }

    // PUT /api/users/{id}/role
    [HttpPut("{id:int}/role")]
    public async Task<IActionResult> ChangeRole(int id, [FromBody] ChangeRoleRequest req)
    {
        var allowedRoles = new[] { "Developer" }; // Admin can only grant Developer
        if (!allowedRoles.Contains(req.Role))
            return BadRequest(new { error = "You can only set the role to Developer." });

        var user = await _db.Users.Include(u => u.Team).FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
            return NotFound(new { error = "User not found." });

        // Cannot change an Admin account's role
        if (user.Role == "Admin")
            return BadRequest(new { error = "Cannot change the role of an Admin account." });

        // Cannot change your own role
        var callerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        if (user.Id == callerId)
            return BadRequest(new { error = "You cannot change your own role." });

        user.Role = req.Role;
        await _db.SaveChangesAsync();

        return Ok(new UserResponse(user.Id, user.Email, user.Role, user.CreatedAt, user.TeamId, user.Team?.Name));
    }

    // PUT /api/users/{id}/team
    [HttpPut("{id:int}/team")]
    public async Task<IActionResult> AssignTeam(int id, [FromBody] AssignTeamRequest req)
    {
        var user = await _db.Users.Include(u => u.Team).FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
            return NotFound(new { error = "User not found." });

        if (user.Role == "Admin")
            return BadRequest(new { error = "Cannot assign a team to an Admin account." });

        if (req.TeamId.HasValue)
        {
            var team = await _db.Teams.FindAsync(req.TeamId.Value);
            if (team is null)
                return NotFound(new { error = "Team not found." });
            user.TeamId = req.TeamId;
            user.Team = team;
        }
        else
        {
            user.TeamId = null;
            user.Team = null;
        }

        await _db.SaveChangesAsync();
        return Ok(new UserResponse(user.Id, user.Email, user.Role, user.CreatedAt, user.TeamId, user.Team?.Name));
    }

    // DELETE /api/users/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var callerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        if (id == callerId)
            return BadRequest(new { error = "You cannot delete your own account." });

        var user = await _db.Users.FindAsync(id);
        if (user is null)
            return NotFound(new { error = "User not found." });

        if (user.Role == "Admin")
            return BadRequest(new { error = "Cannot delete an Admin account." });

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
