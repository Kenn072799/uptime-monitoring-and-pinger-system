using Microsoft.EntityFrameworkCore;
using UptimeMonitor.API.Models;

namespace UptimeMonitor.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Team> Teams => Set<Team>();
    public DbSet<MonitoredService> MonitoredServices => Set<MonitoredService>();
    public DbSet<MonitoringLog> MonitoringLogs => Set<MonitoringLog>();
    public DbSet<ServiceGroup> ServiceGroups => Set<ServiceGroup>();
    public DbSet<ServiceTag> ServiceTags => Set<ServiceTag>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<User>()
            .HasOne(u => u.Team)
            .WithMany(t => t.Members)
            .HasForeignKey(u => u.TeamId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Team>()
            .HasIndex(t => t.Name)
            .IsUnique();

        modelBuilder.Entity<MonitoredService>()
            .HasOne(s => s.User)
            .WithMany(u => u.Services)
            .HasForeignKey(s => s.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<MonitoredService>()
            .HasOne(s => s.Group)
            .WithMany(g => g.Services)
            .HasForeignKey(s => s.GroupId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<MonitoredService>()
            .HasMany(s => s.Tags)
            .WithMany(t => t.Services)
            .UsingEntity(j => j.ToTable("ServiceTagMappings"));

        modelBuilder.Entity<MonitoringLog>()
            .HasOne(l => l.Service)
            .WithMany(s => s.Logs)
            .HasForeignKey(l => l.ServiceId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
