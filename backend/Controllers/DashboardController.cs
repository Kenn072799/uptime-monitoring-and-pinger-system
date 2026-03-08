using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UptimeMonitor.API.Data;
using UptimeMonitor.API.DTOs;
using UptimeMonitor.API.Models;

namespace UptimeMonitor.API.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _db;

    public DashboardController(AppDbContext db) => _db = db;

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /api/dashboard
    [HttpGet]
    public async Task<ActionResult<DashboardResponse>> GetDashboard()
    {
        var currentRole = User.FindFirstValue(ClaimTypes.Role)!;
        var currentUserId = CurrentUserId;

        IQueryable<MonitoredService> query;

        if (currentRole == "Admin")
        {
            query = _db.MonitoredServices
                .Include(s => s.User)
                .Include(s => s.Group)
                .Include(s => s.Tags)
                .Include(s => s.Logs.OrderByDescending(l => l.CheckedAt).Take(100));
        }
        else
        {
            var currentUser = await _db.Users.FirstAsync(u => u.Id == currentUserId);

            if (currentUser.TeamId.HasValue)
            {
                var teamId = currentUser.TeamId.Value;
                // Team members' services only
                var teamMemberIds = await _db.Users
                    .Where(u => u.TeamId == teamId)
                    .Select(u => u.Id)
                    .ToListAsync();

                query = _db.MonitoredServices
                    .Include(s => s.User)
                    .Include(s => s.Group)
                    .Include(s => s.Tags)
                    .Include(s => s.Logs.OrderByDescending(l => l.CheckedAt).Take(100))
                    .Where(s => teamMemberIds.Contains(s.UserId));
            }
            else
            {
                // No team: own services only
                query = _db.MonitoredServices
                    .Include(s => s.User)
                    .Include(s => s.Group)
                    .Include(s => s.Tags)
                    .Include(s => s.Logs.OrderByDescending(l => l.CheckedAt).Take(100))
                    .Where(s => s.UserId == currentUserId);
            }
        }

        var services = await query.ToListAsync();

        var total = services.Count;
        var online = services.Count(s => s.Status == "UP");
        var offline = services.Count(s => s.Status == "DOWN");

        var allResponseTimes = services
            .SelectMany(s => s.Logs.AsEnumerable())
            .Where(l => l.IsSuccess)
            .Select(l => l.ResponseTimeMs)
            .ToList();

        var avgResponseTime = allResponseTimes.Count > 0
            ? Math.Round(allResponseTimes.Average(), 2)
            : 0;

        var serviceResponses = services.Select(s =>
        {
            var totalLogs = s.Logs.Count;
            var successLogs = s.Logs.Count(l => l.IsSuccess);
            var uptime = totalLogs > 0 ? Math.Round((double)successLogs / totalLogs * 100, 2) : 0;
            var avg = totalLogs > 0 ? Math.Round(s.Logs.Average(l => l.ResponseTimeMs), 2) : (double?)null;

            return new ServiceResponse(
                s.Id, s.Name, s.Url, s.PingIntervalMinutes,
                s.Environment, s.Method, s.Status, s.AutoWakeEnabled,
                s.CreatedAt, s.LastCheckedAt,
                uptime, avg,
                s.GroupId, s.Group?.Name,
                s.Tags.Select(t => t.Name).ToList(),
                s.UserId,
                s.User?.Email ?? ""
            );
        }).ToList();

        return Ok(new DashboardResponse(total, online, offline, avgResponseTime, serviceResponses));
    }
}
