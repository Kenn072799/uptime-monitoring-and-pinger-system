namespace UptimeMonitor.API.Models;

public class ServiceGroup
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int UserId { get; set; }

    public ICollection<MonitoredService> Services { get; set; } = new List<MonitoredService>();
}
