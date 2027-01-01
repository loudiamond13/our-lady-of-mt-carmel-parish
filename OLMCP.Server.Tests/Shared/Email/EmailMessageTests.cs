using System.Net.NetworkInformation;
using System.Text;
using MimeKit;
using OLMCP.Server.Shared.Email;
using Xunit;

namespace OLMCP.Server.Tests.Email;

// The mail message, read back from its written form.
public sealed class EmailMessageTests
{
    private const string From = "parish@example.test";
    private const string To = "maria.santos@example.test";
    private const string Host = "parish.example.test";

    private static readonly WrittenEmail Written = new(
        "Your sign-in code",
        "Hello Niño 🙏,\n\nPlanted text.\n",
        "<!DOCTYPE html>\n<p>Hello Niño 🙏,</p>\n");

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task TheMessageHasThePlainTextFirstAndTheHtmlSecondBothUnchangedAndNothingElse()
    {
        var (_, message) = await WriteAsync(Written);

        var both = Assert.IsType<MultipartAlternative>(message.Body);
        Assert.Equal(2, both.Count);
        Assert.True(Assert.IsType<TextPart>(both[0]).IsPlain);
        Assert.True(Assert.IsType<TextPart>(both[1]).IsHtml);
        Assert.Equal(Written.Text, Lines(message.TextBody));
        Assert.Equal(Written.Html, Lines(message.HtmlBody));
        Assert.Equal(Written.Subject, message.Subject);
    }

    [Fact]
    public async Task TheSenderIsTheParishWithTheFromAddressAndThereIsOneReceiver()
    {
        var (_, message) = await WriteAsync(Written);

        var sender = Assert.IsType<MailboxAddress>(Assert.Single(message.From));
        Assert.Equal(("Our Lady of Mt. Carmel Parish", From), (sender.Name, sender.Address));
        Assert.Equal(To, Assert.IsType<MailboxAddress>(Assert.Single(message.To)).Address);
        Assert.Empty(message.Cc);
        Assert.Empty(message.Bcc);
        Assert.Empty(message.ReplyTo);
    }

    [Theory]
    [InlineData("maria.santos@example.test, juan.cruz@example.test")]
    [InlineData("Maria Santos <maria.santos@example.test>")]
    [InlineData("maria.santos@example.test\r\nBcc: juan.cruz@example.test")]
    public void AReceiverThatIsNotOneAddressAloneIsRefused(string to) =>
        Assert.Throws<ArgumentException>(() => EmailMessage.For(Written, to, From, Host));

    [Fact]
    public async Task TheHeadersSayThatTheMailIsAutomatic()
    {
        var (_, message) = await WriteAsync(Written);

        Assert.Equal("auto-generated", message.Headers["Auto-Submitted"]);
    }

    [Fact]
    public async Task TheMessageIdEndsWithTheHostOfTheSiteAndNothingNamesTheMachine()
    {
        var (written, message) = await WriteAsync(Written);

        // Fixed words only, so that a failure does not print the name of the machine.
        Assert.True(
            message.MessageId?.EndsWith($"@{Host}", StringComparison.Ordinal),
            "The message id does not end with the host of the site.");
        var machine = IPGlobalProperties.GetIPGlobalProperties().HostName;
        foreach (var name in new[] { Environment.MachineName, machine })
        {
            Assert.False(
                written.Contains(name, StringComparison.OrdinalIgnoreCase),
                "The written message holds the name of the machine.");
        }
    }

    [Theory]
    [InlineData("\r\n")]
    [InlineData("\n")]
    [InlineData("\r")]
    public async Task ALineBreakInASubjectNeverMakesANewHeader(string lineBreak)
    {
        var broken = Written with { Subject = $"Your code{lineBreak}Bcc: juan.cruz@example.test" };

        var (_, message) = await WriteAsync(broken);

        var (_, plain) = await WriteAsync(Written);
        Assert.StartsWith("Your code", message.Subject, StringComparison.Ordinal);
        Assert.Equal(Names(plain), Names(message));
        Assert.Empty(message.Bcc);
    }

    [Theory]
    [InlineData("\r\n")]
    [InlineData("\n")]
    [InlineData("\r")]
    public async Task ALineBreakInANameNeverMakesANewHeader(string lineBreak)
    {
        var email = EmailTexts.SignInCode($"Maria{lineBreak}Bcc: juan.cruz@example.test", "123456", "15 minutes");

        var (_, message) = await WriteAsync(email);

        var (_, plain) = await WriteAsync(Written);
        // The name stays on the line of the greeting.
        Assert.Contains("Hello Maria Bcc: juan.cruz@example.test,\n", Lines(message.TextBody), StringComparison.Ordinal);
        Assert.Equal(Names(plain), Names(message));
        Assert.Empty(message.Bcc);
    }

    private static string[] Names(MimeMessage message) => [.. message.Headers.Select(header => header.Field)];

    private static string Lines(string? text) => (text ?? "").Replace("\r\n", "\n", StringComparison.Ordinal);

    // As it goes over the line, and then read again.
    private static async Task<(string Written, MimeMessage Read)> WriteAsync(WrittenEmail email)
    {
        var options = FormatOptions.Default.Clone();
        options.NewLineFormat = NewLineFormat.Dos;
        using var stream = new MemoryStream();
        await EmailMessage.For(email, To, From, Host).WriteToAsync(options, stream, Cancel);
        var written = Encoding.UTF8.GetString(stream.ToArray());
        stream.Position = 0;
        return (written, await MimeMessage.LoadAsync(stream, Cancel));
    }
}
