using System.Diagnostics;
using Microsoft.EntityFrameworkCore;
using UptimeMonitor.API.Data;
using UptimeMonitor.API.Models;

namespace UptimeMonitor.API.Services;

public class PingService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<PingService> _logger;
    private readonly AlertService _alertService;

    // After 3 consecutive failures → mark DOWN
    private const int FailureThreshold = 3;

    // Retry delays in seconds
    private static readonly int[] RetryDelays = [10, 30];

    public PingService(IHttpClientFactory httpClientFactory, ILogger<PingService> logger, AlertService alertService)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        _alertService = alertService;
    }

    public async Task<MonitoringLog> PingAsync(MonitoredService service, AppDbContext db)
    {
        var log = await ExecutePingWithRetriesAsync(service);

        db.MonitoringLogs.Add(log);

        if (log.IsSuccess)
        {
            service.ConsecutiveFailures = 0;
            service.Status = "UP";
        }
        else
        {
            service.ConsecutiveFailures++;
            if (service.ConsecutiveFailures >= FailureThreshold && service.Status != "DOWN")
            {
                service.Status = "DOWN";
                // Fire alert only on first DOWN transition
                _ = _alertService.SendServiceDownAlertAsync(service.Name, service.Url);
            }
            else if (service.ConsecutiveFailures >= FailureThreshold)
            {
                service.Status = "DOWN";
            }
        }

        service.LastCheckedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return log;
    }

    private async Task<MonitoringLog> ExecutePingWithRetriesAsync(MonitoredService service)
    {
        MonitoringLog? lastLog = null;

        // Initial attempt + retries
        var attempts = new[] { 0 }.Concat(RetryDelays);

        foreach (var delaySeconds in attempts)
        {
            if (delaySeconds > 0)
                await Task.Delay(TimeSpan.FromSeconds(delaySeconds));

            lastLog = await AttemptPingAsync(service);
            if (lastLog.IsSuccess)
                return lastLog;

            _logger.LogWarning("Ping failed for {ServiceName} ({Url}). Error: {Error}",
                service.Name, service.Url, lastLog.ErrorMessage);
        }

        return lastLog!;
    }

    private async Task<MonitoringLog> AttemptPingAsync(MonitoredService service)
    {
        var client = _httpClientFactory.CreateClient("PingClient");
        var stopwatch = Stopwatch.StartNew();

        try
        {
            var request = new HttpRequestMessage(
                new HttpMethod(service.Method),
                service.Url
            );

            var response = await client.SendAsync(request);
            stopwatch.Stop();

            return new MonitoringLog
            {
                ServiceId = service.Id,
                StatusCode = (int)response.StatusCode,
                ResponseTimeMs = stopwatch.Elapsed.TotalMilliseconds,
                IsSuccess = response.IsSuccessStatusCode,
                CheckedAt = DateTime.UtcNow
            };
        }
        catch (Exception ex)
        {
            stopwatch.Stop();
            return new MonitoringLog
            {
                ServiceId = service.Id,
                StatusCode = null,
                ResponseTimeMs = stopwatch.Elapsed.TotalMilliseconds,
                IsSuccess = false,
                ErrorMessage = ex.Message,
                CheckedAt = DateTime.UtcNow
            };
        }
    }
}
