using System.Diagnostics.CodeAnalysis;
using System.Globalization;
using System.Net;
using System.Net.Mail;
using MimeKit;

namespace OLMCP.Server.Shared.Email;

// How the connection is protected. None is for the same machine only.
internal enum MailSecurity
{
    StartTls,
    Tls,
    None,
}

// The mail server and the sender. There is one only when this run may send.
// Not a record: the text form of a record would show the values.
internal sealed class MailServer
{
    public required string Host { get; init; }

    public required int Port { get; init; }

    public required MailSecurity Security { get; init; }

    // No user means no sign-in. With a user there is always a password.
    public string? User { get; init; }

    public string? Password { get; init; }

    public required string From { get; init; }
}

// The message names a setting and never its value.
internal sealed class MailSettingsException(string message) : Exception(message);

// Whether this run may send email, and with what (MAIL-04).
internal sealed class MailSettings
{
    private MailSettings(MailServer? server, string? whyNot) => (Server, WhyNot) = (server, whyNot);

    public MailServer? Server { get; }

    [MemberNotNullWhen(true, nameof(Server))]
    [MemberNotNullWhen(false, nameof(WhyNot))]
    public bool MaySend => Server is not null;

    // Why emails wait, as a sentence for the log.
    public string? WhyNot { get; }

    public static MailSettings Read(IConfiguration configuration, IHostEnvironment environment)
    {
        var host = configuration["Mail:Host"];
        var sameMachine = IsSameMachine(host);
        // D-417: outside the live site, a server on another machine stops the start.
        if (!environment.IsProduction() && !string.IsNullOrWhiteSpace(host) && !sameMachine)
        {
            throw new MailSettingsException(
                "Mail:Host names another machine. Outside the live site the app does not start with it.");
        }

        // D-418: nothing from here on throws.
        if (environment.IsProduction() && !IsLiveSite(configuration, environment))
        {
            return Waits("Mail:LiveSite does not mark this run as the live site, so no email is sent.");
        }

        if (string.IsNullOrWhiteSpace(host) || (!sameMachine && Uri.CheckHostName(host) == UriHostNameType.Unknown))
        {
            return MissingOrWrong("Mail:Host");
        }

        if (!int.TryParse(configuration["Mail:Port"], NumberStyles.None, CultureInfo.InvariantCulture, out var port)
            || port is < 1 or > 65535)
        {
            return MissingOrWrong("Mail:Port");
        }

        MailSecurity? security = configuration["Mail:Security"] switch
        {
            "starttls" => MailSecurity.StartTls,
            "tls" => MailSecurity.Tls,
            "none" => MailSecurity.None,
            _ => null,
        };
        // Another machine is only ever used with TLS.
        if (security is null || (security == MailSecurity.None && !sameMachine))
        {
            return MissingOrWrong("Mail:Security");
        }

        var from = configuration["Mail:From"];
        if (!IsPlainAddress(from))
        {
            return MissingOrWrong("Mail:From");
        }

        var user = configuration["Mail:User"];
        var password = configuration["Mail:Password"];
        if (string.IsNullOrEmpty(user) != string.IsNullOrEmpty(password))
        {
            return MissingOrWrong(string.IsNullOrEmpty(user) ? "Mail:User" : "Mail:Password");
        }

        return new(
            new()
            {
                Host = host,
                Port = port,
                Security = security.Value,
                User = string.IsNullOrEmpty(user) ? null : user,
                Password = string.IsNullOrEmpty(password) ? null : password,
                From = from,
            },
            null);
    }

    // One address alone, with no name beside it, that the mail package can also use.
    public static bool IsPlainAddress([NotNullWhen(true)] string? text) =>
        MailAddress.TryCreate(text, out var parsed) && parsed.Address == text && MailboxAddress.TryParse(text, out _);

    // A setting on the host marks the live site (D-442).
    private static bool IsLiveSite(IConfiguration configuration, IHostEnvironment environment) =>
        environment.IsProduction() && configuration["Mail:LiveSite"] == "yes";

    // Compared as text. A name is never looked up.
    private static bool IsSameMachine(string? host) =>
        host is "localhost" or "::1" or "[::1]"
        // Only four plain numbers: the parser also takes shorter and other forms.
        || (host is not null
            && host.StartsWith("127.", StringComparison.Ordinal)
            && IPAddress.TryParse(host, out var address)
            && address.ToString() == host);

    private static MailSettings Waits(string why) => new(null, why);

    private static MailSettings MissingOrWrong(string setting) =>
        Waits($"{setting} is missing or wrong, so emails wait.");
}
