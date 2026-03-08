using System.Net;

namespace UptimeMonitor.API.Services;

/// <summary>
/// Validates URLs and protects against SSRF attacks by blocking
/// requests to localhost and private IP ranges.
/// </summary>
public static class UrlValidator
{
    private static readonly string[] BlockedHosts =
    [
        "localhost", "127.0.0.1", "::1", "0.0.0.0"
    ];

    // Block internal-looking hostnames that could resolve to private IPs (SSRF)
    private static readonly string[] BlockedHostSuffixes =
    [
        ".local", ".internal", ".intranet", ".corp", ".lan"
    ];

    public static (bool IsValid, string? Error) Validate(string url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri))
            return (false, "URL is not valid.");

        if (uri.Scheme != "http" && uri.Scheme != "https")
            return (false, "URL must use http or https.");

        if (url.Length > 2048)
            return (false, "URL is too long (max 2048 characters).");

        var host = uri.Host.ToLowerInvariant();

        foreach (var blocked in BlockedHosts)
            if (host == blocked)
                return (false, "Requests to localhost are not allowed.");

        foreach (var suffix in BlockedHostSuffixes)
            if (host.EndsWith(suffix))
                return (false, "Requests to internal network addresses are not allowed.");

        // Block private IP ranges (SSRF protection)
        if (IPAddress.TryParse(host, out var ip))
        {
            if (IsPrivateIp(ip))
                return (false, "Requests to private network addresses are not allowed.");
        }

        return (true, null);
    }

    private static bool IsPrivateIp(IPAddress ip)
    {
        var bytes = ip.GetAddressBytes();

        // 10.0.0.0/8
        if (bytes[0] == 10) return true;

        // 172.16.0.0/12
        if (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) return true;

        // 192.168.0.0/16
        if (bytes[0] == 192 && bytes[1] == 168) return true;

        // 169.254.0.0/16 (link-local)
        if (bytes[0] == 169 && bytes[1] == 254) return true;

        return false;
    }
}
