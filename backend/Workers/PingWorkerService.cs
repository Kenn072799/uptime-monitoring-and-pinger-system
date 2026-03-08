using UptimeMonitor.API.Data;
using UptimeMonitor.API.Models;
using UptimeMonitor.API.Services;
using Microsoft.EntityFrameworkCore;

namespace UptimeMonitor.API.Workers;

/// <summary>
/// Background worker that runs scheduled pings for all monitored services.
/// Each service is pinged at its configured interval (in minutes).
/// </summary>
public class PingWorkerService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<PingWorkerService> _logger;

    // How often the worker checks if any service needs pinging
    private static readonly TimeSpan TickInterval = TimeSpan.FromSeconds(30);

    public PingWorkerService(IServiceScopeFactory scopeFactory, ILogger<PingWorkerService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Ping Worker started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            await PingDueServicesAsync(stoppingToken);
            await Task.Delay(TickInterval, stoppingToken);
        }

        _logger.LogInformation("Ping Worker stopped.");
    }

    private async Task PingDueServicesAsync(CancellationToken ct)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var pingService = scope.ServiceProvider.GetRequiredService<PingService>();

            var now = DateTime.UtcNow;

            var services = await db.MonitoredServices
                .Where(s => s.LastCheckedAt == null ||
                            s.LastCheckedAt.Value.AddMinutes(s.PingIntervalMinutes) <= now)
                .ToListAsync(ct);

            if (services.Count == 0) return;

            _logger.LogInformation("Pinging {Count} due service(s).", services.Count);

            // Ping each service concurrently
            var tasks = services.Select(s => PingSafeAsync(s, db, pingService, ct));
            await Task.WhenAll(tasks);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(ex, "Error in PingWorkerService.");
        }
    }

    private async Task PingSafeAsync(
        MonitoredService service,
        AppDbContext db,
        PingService pingService,
        CancellationToken ct)
    {
        try
        {
            var log = await pingService.PingAsync(service, db);
            _logger.LogInformation(
                "Pinged [{Name}] → {Status} {StatusCode} in {Time:F0}ms",
                service.Name,
                log.IsSuccess ? "UP" : "DOWN",
                log.StatusCode?.ToString() ?? "N/A",
                log.ResponseTimeMs
            );
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to ping service {Id} ({Name}).", service.Id, service.Name);
        }
    }
}
