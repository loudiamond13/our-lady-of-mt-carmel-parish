namespace OLMCP.Server.Shared.Email;

// Hands one email to a mail server. A failure is an exception.
// accepted is called as soon as the server has the email, so that nothing after it counts as a failure.
internal interface IEmailSender
{
    Task SendAsync(string address, WrittenEmail email, Action accepted, CancellationToken cancel);
}
