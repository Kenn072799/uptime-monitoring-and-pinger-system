using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UptimeMonitor.API.Data;
using UptimeMonitor.API.DTOs;
using UptimeMonitor.API.Models;
using UptimeMonitor.API.Services;

namespace UptimeMonitor.API.Controllers;

[ApiController]
[Route("api/services")]
[Authorize]
public class ServiceController : ControllerBase
{
    private readonly AppDbContext _db;

    public ServiceController(AppDbContext db) => _db = db;

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private string CurrentUserRole =>
        User.FindFirstValue(ClaimTypes.Role)!;

    // GET /api/services
    [HttpGet]
    public async Task<ActionResult<List<ServiceResponse>>> GetAll()
    {
        IQueryable<MonitoredService> query;

        if (CurrentUserRole == "Admin")
        {
            // Admin sees everything
            query = _db.MonitoredServices
                .Include(s => s.User)
                .Include(s => s.Group)
                .Include(s => s.Tags)
                .Include(s => s.Logs.OrderByDescending(l => l.CheckedAt).Take(100));
        }
        else
        {
            // Developer: resolve visible user IDs explicitly, then filter by UserId
            var currentUser = await _db.Users.FirstAsync(u => u.Id == CurrentUserId);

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
                    .Where(s => s.UserId == CurrentUserId);
            }
        }

        var services = await query.ToListAsync();
        return services.Select(MapToResponse).ToList();
    }

    // GET /api/services/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ServiceResponse>> GetById(int id)
    {
        var service = await FindServiceAsync(id);
        if (service is null) return NotFound();

        return MapToResponse(service);
    }

    // POST /api/services
    [HttpPost]
    [Authorize(Roles = "Admin,Developer")]
    public async Task<ActionResult<ServiceResponse>> Create([FromBody] CreateServiceRequest req)
    {
        var (isValid, error) = UrlValidator.Validate(req.Url);
        if (!isValid) return BadRequest(new { error });

        var service = new MonitoredService
        {
            UserId = CurrentUserId,
            Name = req.Name,
            Url = req.Url,
            PingIntervalMinutes = req.PingIntervalMinutes,
            Environment = req.Environment,
            Method = req.Method,
            GroupId = req.GroupId,
            AutoWakeEnabled = req.AutoWakeEnabled,
        };

        if (req.TagIds?.Count > 0)
        {
            var tags = await _db.ServiceTags
                .Where(t => req.TagIds.Contains(t.Id) && t.UserId == CurrentUserId)
                .ToListAsync();
            service.Tags = tags;
        }

        _db.MonitoredServices.Add(service);
        await _db.SaveChangesAsync();

        // Load User navigation so MapToResponse can access OwnerEmail
        await _db.Entry(service).Reference(s => s.User).LoadAsync();

        return CreatedAtAction(nameof(GetById), new { id = service.Id }, MapToResponse(service));
    }

    // PUT /api/services/{id}
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Developer")]
    public async Task<ActionResult<ServiceResponse>> Update(int id, [FromBody] UpdateServiceRequest req)
    {
        var service = await FindOwnedServiceAsync(id);
        if (service is null) return NotFound();

        var (isValid, error) = UrlValidator.Validate(req.Url);
        if (!isValid) return BadRequest(new { error });

        service.Name = req.Name;
        service.Url = req.Url;
        service.PingIntervalMinutes = req.PingIntervalMinutes;
        service.Environment = req.Environment;
        service.Method = req.Method;
        service.GroupId = req.GroupId;
        service.AutoWakeEnabled = req.AutoWakeEnabled;

        if (req.TagIds is not null)
        {
            var tags = await _db.ServiceTags
                .Where(t => req.TagIds.Contains(t.Id) && t.UserId == CurrentUserId)
                .ToListAsync();
            service.Tags = tags;
        }

        await _db.SaveChangesAsync();
        return MapToResponse(service);
    }

    // DELETE /api/services/{id}
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin,Developer")]
    public async Task<IActionResult> Delete(int id)
    {
        var service = await FindOwnedServiceAsync(id);
        if (service is null) return NotFound();

        _db.MonitoredServices.Remove(service);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // GET /api/services/{id}/logs
    [HttpGet("{id:int}/logs")]
    public async Task<ActionResult<List<LogResponse>>> GetLogs(int id, [FromQuery] int limit = 100)
    {
        var service = await FindServiceAsync(id);
        if (service is null) return NotFound();

        var logs = await _db.MonitoringLogs
            .Where(l => l.ServiceId == id)
            .OrderByDescending(l => l.CheckedAt)
            .Take(Math.Min(limit, 1000))
            .Select(l => new LogResponse(
                l.Id, l.ServiceId, l.StatusCode,
                l.ResponseTimeMs, l.IsSuccess, l.ErrorMessage, l.CheckedAt))
            .ToListAsync();

        return logs;
    }

    private async Task<MonitoredService?> FindServiceAsync(int id) =>
        await _db.MonitoredServices
            .Include(s => s.User)
            .Include(s => s.Group)
            .Include(s => s.Tags)
            .Include(s => s.Logs.OrderByDescending(l => l.CheckedAt).Take(100))
            .FirstOrDefaultAsync(s => s.Id == id);

    // For write operations, verify ownership or Admin role
    private async Task<MonitoredService?> FindOwnedServiceAsync(int id) =>
        await _db.MonitoredServices
            .Include(s => s.User)
            .Include(s => s.Group)
            .Include(s => s.Tags)
            .Include(s => s.Logs.OrderByDescending(l => l.CheckedAt).Take(100))
            .FirstOrDefaultAsync(s => s.Id == id &&
                (s.UserId == CurrentUserId || CurrentUserRole == "Admin"));

    private static ServiceResponse MapToResponse(MonitoredService s)
    {
        var totalLogs = s.Logs.Count;
        var successLogs = s.Logs.Count(l => l.IsSuccess);
        var uptime = totalLogs > 0 ? (double)successLogs / totalLogs * 100 : 0;
        var avgResponseTime = totalLogs > 0 ? s.Logs.Average(l => l.ResponseTimeMs) : (double?)null;

        return new ServiceResponse(
            s.Id, s.Name, s.Url, s.PingIntervalMinutes,
            s.Environment, s.Method, s.Status, s.AutoWakeEnabled,
            s.CreatedAt, s.LastCheckedAt,
            Math.Round(uptime, 2),
            avgResponseTime.HasValue ? Math.Round(avgResponseTime.Value, 2) : null,
            s.GroupId, s.Group?.Name,
            s.Tags.Select(t => t.Name).ToList(),
            s.UserId,
            s.User?.Email ?? ""
        );
    }
}
