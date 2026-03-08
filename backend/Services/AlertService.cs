using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace UptimeMonitor.API.Services;

public class EmailSettings
{
    public string Host { get; set; } = "";
    public int Port { get; set; } = 587;
    public string Username { get; set; } = "";
    public string Password { get; set; } = "";
    public string FromAddress { get; set; } = "";
    public string FromName { get; set; } = "UptimeMonitor";
    public string AlertRecipient { get; set; } = "";
    public bool Enabled { get; set; } = false;
}

public class AlertService
{
    private readonly EmailSettings _settings;
    private readonly ILogger<AlertService> _logger;

    public AlertService(IConfiguration config, ILogger<AlertService> logger)
    {
        _settings = config.GetSection("Email").Get<EmailSettings>() ?? new EmailSettings();
        _logger = logger;
    }

    public async Task SendServiceDownAlertAsync(string serviceName, string serviceUrl)
    {
        if (!_settings.Enabled)
        {
            _logger.LogInformation("Email alerts disabled. Skipping alert for [{Name}].", serviceName);
            return;
        }

        var subject = $"🔴 [{serviceName}] is DOWN";
        var body = $"""
            <h2 style="color:#ef4444;">Service Down Alert</h2>
            <p>Your monitored service <strong>{serviceName}</strong> has failed 3 consecutive health checks and is now marked <strong>DOWN</strong>.</p>
            <table style="border-collapse:collapse;font-family:sans-serif;font-size:14px;">
              <tr><td style="padding:6px 12px;color:#94a3b8;">Service</td><td style="padding:6px 12px;color:#f1f5f9;">{serviceName}</td></tr>
              <tr><td style="padding:6px 12px;color:#94a3b8;">URL</td><td style="padding:6px 12px;"><a href="{serviceUrl}" style="color:#818cf8;">{serviceUrl}</a></td></tr>
              <tr><td style="padding:6px 12px;color:#94a3b8;">Time</td><td style="padding:6px 12px;color:#f1f5f9;">{DateTime.UtcNow:u} UTC</td></tr>
            </table>
            <p style="margin-top:16px;color:#94a3b8;font-size:13px;">— UptimeMonitor</p>
            """;

        await SendAsync(subject, body);
    }

    public async Task SendTestEmailAsync()
    {
        var subject = "✅ UptimeMonitor — Test Email";
        var body = $"""
            <h2 style="color:#22c55e;">Email alerts are working!</h2>
            <p>This is a test email from your <strong>UptimeMonitor</strong> instance.</p>
            <p style="color:#94a3b8;font-size:13px;">Sent at {DateTime.UtcNow:u} UTC</p>
            """;

        await SendAsync(subject, body);
    }

    private async Task SendAsync(string subject, string htmlBody)
    {
        try
        {
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(_settings.FromName, _settings.FromAddress));
            message.To.Add(MailboxAddress.Parse(_settings.AlertRecipient));
            message.Subject = subject;
            message.Body = new TextPart("html") { Text = htmlBody };

            using var client = new SmtpClient();
            await client.ConnectAsync(_settings.Host, _settings.Port, SecureSocketOptions.StartTls);
            await client.AuthenticateAsync(_settings.Username, _settings.Password);
            await client.SendAsync(message);
            await client.DisconnectAsync(true);

            _logger.LogInformation("Email sent: {Subject} → {Recipient}", subject, _settings.AlertRecipient);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send email: {Subject}", subject);
            throw;
        }
    }
}
