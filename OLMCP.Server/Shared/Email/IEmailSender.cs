namespace OLMCP.Server.Shared.Email;

// Hands one email to a mail server. A failure is an exception.
internal interface IEmailSender
{
    Task SendAsync(string address, WrittenEmail email, CancellationToken cancel);
}
