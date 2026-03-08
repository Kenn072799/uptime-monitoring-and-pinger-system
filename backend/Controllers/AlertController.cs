using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UptimeMonitor.API.Services;

namespace UptimeMonitor.API.Controllers;

[ApiController]
[Route("api/alerts")]
[Authorize(Roles = "Admin")]
public class AlertController : ControllerBase
{
    private readonly AlertService _alertService;

    public AlertController(AlertService alertService)
    {
        _alertService = alertService;
    }

    // POST /api/alerts/test-email
    // Sends a test email to verify SMTP configuration
    [HttpPost("test-email")]
    public async Task<IActionResult> TestEmail()
    {
        try
        {
            await _alertService.SendTestEmailAsync();
            return Ok(new { message = "Test email sent successfully. Check your inbox." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = $"Failed to send email: {ex.Message}" });
        }
    }
}
