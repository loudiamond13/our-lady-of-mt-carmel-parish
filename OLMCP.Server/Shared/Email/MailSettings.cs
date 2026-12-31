using System.Diagnostics.CodeAnalysis;

namespace OLMCP.Server.Shared.Email;

internal enum MailSecurity
{
    StartTls,
    Tls,
    None,
}

internal sealed class MailServer
{
    public required string Host { get; init; }

    public required int Port { get; init; }

    public required MailSecurity Security { get; init; }

    public string? User { get; init; }

    public string? Password { get; init; }

    public required string From { get; init; }
}

internal sealed class MailSettingsException(string message) : Exception(message);

// A stand-in until the settings are read.
internal sealed class MailSettings
{
    private MailSettings(MailServer? server, string? whyNot) => (Server, WhyNot) = (server, whyNot);

    public MailServer? Server { get; }

    [MemberNotNullWhen(true, nameof(Server))]
    public bool MaySend => Server is not null;

    public string? WhyNot { get; }

    public static MailSettings Read(IConfiguration configuration, IHostEnvironment environment) => new(null, null);
}
