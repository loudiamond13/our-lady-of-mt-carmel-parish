using MimeKit;
using MimeKit.Utils;
using OLMCP.Server.Shared.Pages;

namespace OLMCP.Server.Shared.Email;

// The message as it goes to the mail server: one receiver, both versions, no picture and no file (D-421).
internal static class EmailMessage
{
    // The host is that of the site. It ends the message id in place of the name of the machine.
    public static MimeMessage For(WrittenEmail email, string to, string from, string host)
    {
        // Also keeps a second receiver or a header out of the address.
        if (!MailSettings.IsPlainAddress(to))
        {
            throw new ArgumentException("The receiver is not one plain address.", nameof(to));
        }

        var message = new MimeMessage
        {
            MessageId = MimeUtils.GenerateMessageId(host),
            Subject = email.Subject.ReplaceLineEndings(" "),
            Body = new BodyBuilder { TextBody = email.Text, HtmlBody = email.Html }.ToMessageBody(),
        };
        message.From.Add(new MailboxAddress(PageList.Parish, from));
        message.To.Add(new MailboxAddress("", to));
        // So that automatic replies stay away.
        message.Headers.Add(HeaderId.AutoSubmitted, "auto-generated");
        return message;
    }
}
