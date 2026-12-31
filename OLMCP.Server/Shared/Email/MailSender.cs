namespace OLMCP.Server.Shared.Email;

// A stand-in until the test is seen to fail.
internal sealed class MailSendException(string message) : Exception(message);

internal sealed class MailSender : IEmailSender
{
    public Task SendAsync(string address, WrittenEmail email, Action accepted, CancellationToken cancel) =>
        throw new NotImplementedException();
}
