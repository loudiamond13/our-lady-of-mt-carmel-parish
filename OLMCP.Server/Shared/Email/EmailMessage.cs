using MimeKit;

namespace OLMCP.Server.Shared.Email;

// A stand-in until the test is seen to fail.
internal static class EmailMessage
{
    public static MimeMessage For(WrittenEmail email, string to, string from, string host) => new();
}
