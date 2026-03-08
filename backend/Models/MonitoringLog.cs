namespace UptimeMonitor.API.Models;

public class MonitoringLog
{
    public int Id { get; set; }
    public int ServiceId { get; set; }
    public int? StatusCode { get; set; }
    public double ResponseTimeMs { get; set; }
    public bool IsSuccess { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTime CheckedAt { get; set; } = DateTime.UtcNow;

    public MonitoredService Service { get; set; } = null!;
}
