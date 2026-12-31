namespace OLMCP.Server.Shared.Email;

// One email, ready to send: the plain text and the HTML say the same things.
internal sealed record WrittenEmail(string Subject, string Text, string Html);
