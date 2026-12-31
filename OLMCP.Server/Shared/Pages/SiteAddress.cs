namespace OLMCP.Server.Shared.Pages;

// The public address of the site. It comes from a setting on the host, never from a request (D-309).
internal static partial class SiteAddress
{
    // As Find, with a warning when there is no address. The log line never repeats the value.
    public static string? Read(IConfiguration configuration, ILogger logger)
    {
        var address = Find(configuration);
        if (address is null)
        {
            LogMissing(logger);
        }

        return address;
    }

    // "https://" and a host name, or nothing.
    public static string? Find(IConfiguration configuration)
    {
        var value = configuration["Site:Address"];
        if (Uri.TryCreate(value, UriKind.Absolute, out var address) && address.HostNameType == UriHostNameType.Dns)
        {
            var alone = $"https://{address.Host}";
            // Anything else in the value makes it differ: another scheme, a user, a port, a path or a query.
            if (value.Equals(alone, StringComparison.OrdinalIgnoreCase)
                || value.Equals($"{alone}/", StringComparison.OrdinalIgnoreCase))
            {
                return alone;
            }
        }

        return null;
    }

    [LoggerMessage(
        Level = LogLevel.Warning,
        Message = "Site:Address is missing or wrong, so shared links get no address and no picture.")]
    private static partial void LogMissing(ILogger logger);
}
