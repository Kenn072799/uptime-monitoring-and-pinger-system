using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UptimeMonitor.API.Data;
using UptimeMonitor.API.DTOs;

namespace UptimeMonitor.API.Controllers;

/// <summary>
/// Public status page endpoint — no authentication required.
/// </summary>
[ApiController]
[Route("status")]
public class StatusController : ControllerBase
{
    private readonly AppDbContext _db;

    public StatusController(AppDbContext db) => _db = db;

    // GET /status
    [HttpGet]
    public async Task<IActionResult> GetPublicStatus()
    {
        var services = await _db.MonitoredServices
            .Select(s => new
            {
                s.Name,
                s.Url,
                s.Status,
                s.LastCheckedAt,
            })
            .ToListAsync();

        var allUp = services.All(s => s.Status == "UP" || s.Status == "UNKNOWN");

        return Ok(new
        {
            message = allUp ? "All Systems Operational" : "Some Services Are Down",
            services
        });
    }
}
