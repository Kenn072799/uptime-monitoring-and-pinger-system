namespace UptimeMonitor.API.Models;

public class MonitoredService
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public int PingIntervalMinutes { get; set; } = 5;
    public string Environment { get; set; } = "production"; // production, staging, development
    public string Method { get; set; } = "GET"; // GET, POST, HEAD
    public string Status { get; set; } = "UNKNOWN"; // UP, DOWN, UNKNOWN
    public int? GroupId { get; set; }
    public bool AutoWakeEnabled { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastCheckedAt { get; set; }
    public int ConsecutiveFailures { get; set; } = 0;

    public User User { get; set; } = null!;
    public ServiceGroup? Group { get; set; }
    public ICollection<MonitoringLog> Logs { get; set; } = new List<MonitoringLog>();
    public ICollection<ServiceTag> Tags { get; set; } = new List<ServiceTag>();
}
