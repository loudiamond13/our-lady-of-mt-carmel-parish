using System.Net.Mail;
using MailKit;
using MailKit.Security;
using SmtpClient = MailKit.Net.Smtp.SmtpClient;
using SmtpCommandException = MailKit.Net.Smtp.SmtpCommandException;

namespace OLMCP.Server.Shared.Email;

// A send that failed. It holds kinds of error and two numbers only, because the words of
// the mail package can name an address, a server or a certificate.
internal sealed class MailSendException(string message) : Exception(message)
{
    public static MailSendException From(Exception error) => new(error switch
    {
        SmtpCommandException command =>
            $"{error.GetType().Name}, error {(int)command.ErrorCode}, status {(int)command.StatusCode}",
        // The package wraps every error of the TLS greeting, also a slow server.
        SslHandshakeException { InnerException: { } cause } => $"{error.GetType().Name}, inner {cause.GetType().Name}",
        _ => error.GetType().Name,
    });
}

// Sends one email over its own connection, with TLS or not at all. There is no protocol log,
// which would hold codes and links, and the certificate check of the package stays on.
internal sealed class MailSender(MailSettings settings, EmailLink link) : IEmailSender
{
    // For each read and write. The whole send is cut off by the caller's token.
    private const int TimeLimit = 5_000;

    public async Task SendAsync(string address, WrittenEmail email, Action accepted, CancellationToken cancel)
    {
        // No send is asked for unless this run may send.
        var server = settings.Server ?? throw new InvalidOperationException(settings.WhyNot);
        try
        {
            // The greeting and the message id would otherwise hold the name of the machine.
            var host = link.Ready ? new Uri(link.To("/")).IdnHost : new MailAddress(server.From).Host;
            using var client = new SmtpClient { Timeout = TimeLimit, LocalDomain = host };
            // StartTls fails when the server offers no TLS. None is allowed for the same machine only.
            var security = server.Security switch
            {
                MailSecurity.None => SecureSocketOptions.None,
                MailSecurity.Tls => SecureSocketOptions.SslOnConnect,
                _ => SecureSocketOptions.StartTls,
            };
            await client.ConnectAsync(server.Host, server.Port, security, cancel);
            if (server is { User: { } user, Password: { } password })
            {
                await client.AuthenticateAsync(new SaslMechanismPlain(user, password), cancel);
            }

            using var message = EmailMessage.For(email, address, server.From, host);
            await client.SendAsync(message, cancel);
            accepted();
            try
            {
                await client.DisconnectAsync(quit: true, cancel);
            }
            catch (Exception)
            {
                // The server has the email, so a goodbye that fails changes nothing.
            }
        }
        catch (Exception error) when (error is not OperationCanceledException)
        {
            // Also a cancel that the package wrapped.
            cancel.ThrowIfCancellationRequested();
            throw MailSendException.From(error);
        }
    }
}
