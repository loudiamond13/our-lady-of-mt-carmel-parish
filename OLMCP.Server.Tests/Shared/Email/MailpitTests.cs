using System.Net.NetworkInformation;
using System.Net.Security;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.RegularExpressions;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using MimeKit;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// The real sender, with the test inbox and with mail servers of our own. All of them are on this machine.
public sealed partial class MailpitTests(TestInbox inbox, OwnDatabase database)
    : IClassFixture<TestInbox>, IClassFixture<OwnDatabase>, IAsyncLifetime
{
    private const string From = "parish@example.test";
    private const string Link = $"{Site}/planted#planted";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync()
    {
        await database.ClearEmailsAsync();
        await inbox.ClearAsync();
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Theory]
    [InlineData(EmailKind.SignInCode)]
    [InlineData(EmailKind.Reset)]
    [InlineData(EmailKind.Invitation)]
    [InlineData(EmailKind.ConfirmAddress)]
    [InlineData(EmailKind.AddressChanged)]
    [InlineData(EmailKind.PaymentDetailsChanged)]
    public async Task AnEmailOfEachKindArrivesWithBothVersionsAndTheParishName(string kind)
    {
        await using var host = Sending(inbox.Port);
        var (row, written) = await WaitingAsync(host, kind);

        await host.PassAsync();

        var email = await ArrivedAsync();
        Assert.Equal(written.Subject, email.Subject);
        Assert.Equal(PlantedHandler.Address, Assert.Single(email.To).Address);
        Assert.Equal(("Our Lady of Mt. Carmel Parish", From), (email.From.Name, email.From.Address));
        Assert.Equal(written.Text, Lines(email.Text));
        Assert.Equal(written.Html, Lines(email.Html));
        await AssertRowAsync(row, EmailStatus.Sent);
    }

    [Fact]
    public async Task TheEmailThatArrivedNamesNoMachine()
    {
        await using var host = Sending(inbox.Port);
        await WaitingAsync(host, EmailKind.SignInCode);
        await host.PassAsync();

        var raw = await inbox.RawAsync(Assert.Single(await inbox.MessagesAsync()).Id);

        var end = raw.IndexOf("\r\n\r\n", StringComparison.Ordinal);
        var headers = Folded().Replace(raw[..end], " ").Split("\r\n");
        // The inbox adds this line itself. Its first part is the name that the sender gave in its greeting.
        var received = Assert.Single(headers, header => header.StartsWith("Received:", StringComparison.Ordinal));
        var greeting = received[..received.IndexOf(" by ", StringComparison.Ordinal)];
        var ours = headers
            .Where(header => header != received && !header.StartsWith("Return-Path:", StringComparison.Ordinal))
            .Append(greeting)
            .Append(raw[end..]);
        var names = new[] { Environment.MachineName, IPGlobalProperties.GetIPGlobalProperties().HostName };
        // Fixed words only, so that a failure does not print the name of the machine.
        Assert.True(
            greeting.StartsWith("Received: from parish.example.test ", StringComparison.Ordinal),
            "The greeting did not give the host of the site.");
        Assert.False(
            ours.Any(part => names.Any(name => part.Contains(name, StringComparison.OrdinalIgnoreCase))),
            "The email that arrived holds the name of the machine.");
    }

    [Theory]
    [InlineData("starttls", "NotSupportedException")]
    [InlineData("tls", "SslHandshakeException")]
    public async Task WithTlsAskedForNothingGoesToAServerThatOffersNone(string security, string error)
    {
        await using var host = Sending(inbox.Port, security);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        Assert.Empty(await inbox.MessagesAsync());
        await AssertFailedTryAsync(host, row, error);
    }

    [Theory]
    [InlineData("starttls", FakeTls.StartTls)]
    [InlineData("tls", FakeTls.OnConnect)]
    public async Task AServerWithACertificateThatNobodyVouchesForGetsNoEmail(string security, FakeTls tls)
    {
        await using var server = new FakeMailServer { Tls = tls }.Start();
        await using var host = Sending(server.Port, security);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        await server.Closed;
        string[] said = tls == FakeTls.StartTls ? ["EHLO parish.example.test", "STARTTLS"] : [];
        Assert.Equal(said, server.Commands);
        // The kind of the inner error tells a bad certificate from a slow server.
        await AssertFailedTryAsync(host, row, "SslHandshakeException, inner AuthenticationException");
    }

    // So the test above fails on trust alone, and not because the fake server cannot do TLS.
    [Theory]
    [InlineData(FakeTls.OnConnect)]
    [InlineData(FakeTls.StartTls)]
    public async Task WithTheCertificateOfTheFakeServerTrustedTheGreetingOfTlsIsFinished(FakeTls tls)
    {
        await using var server = new FakeMailServer { Tls = tls }.Start();
        using var client = new SmtpClient { LocalDomain = "parish.example.test" };
        var wrong = SslPolicyErrors.None;
        var named = false;
        // Trusted by this one client: no store of the machine is touched.
        client.ServerCertificateValidationCallback = (_, certificate, _, errors) =>
        {
            wrong = errors;
            // By the alternative name, which Linux asks for.
            named = certificate is X509Certificate2 shown
                && shown.MatchesHostname(FakeMailServer.Host, allowCommonName: false);
            return certificate?.GetCertHashString() == server.CertificateHash;
        };
        var security = tls == FakeTls.OnConnect ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls;

        await client.ConnectAsync(FakeMailServer.Host, server.Port, security, Cancel);

        Assert.True(client.IsSecure);
        Assert.Equal(SslPolicyErrors.RemoteCertificateChainErrors, wrong);
        Assert.True(named, "The certificate does not name the address of the server.");
        await client.DisconnectAsync(quit: true, Cancel);
    }

    // The greeting of TLS is wrapped by the mail package, also when it is cut off.
    [Theory]
    [InlineData("tls", FakeTls.OnConnect)]
    [InlineData("starttls", FakeTls.StartTls)]
    public async Task ASendCutOffDuringTheGreetingOfTlsStaysACancel(string security, FakeTls tls)
    {
        await using var server = new FakeMailServer { Tls = tls, SilentHandshake = true }.Start();
        await using var host = Sending(server.Port, security);
        using var cut = CancellationTokenSource.CreateLinkedTokenSource(Cancel);
        var send = host.Service<IEmailSender>().SendAsync(
            PlantedHandler.Address, Written(EmailKind.SignInCode), () => { }, cut.Token);
        await server.Handshake;

        await cut.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => send.WaitAsync(TimeSpan.FromSeconds(30), Cancel));
        await server.Closed;
    }

    [Fact]
    public async Task AServerThatIsNotThereCostsOneTry()
    {
        await using var host = Sending(TestInbox.FreePort());
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        await AssertFailedTryAsync(host, row, "SocketException");
    }

    [Fact]
    public async Task AServerThatRefusesTheReceiverCostsOneTryAndItsWordsStayOutOfTheLog()
    {
        await using var server = new FakeMailServer { RefuseReceiver = true }.Start();
        await using var host = Sending(server.Port);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        var numbers = $"error {(int)SmtpErrorCode.RecipientNotAccepted}, status 550";
        await AssertFailedTryAsync(host, row, $"SmtpCommandException, {numbers}");
    }

    // The second net: the sender never passes such an error on, but the log cleans one that gets there.
    [Fact]
    public async Task ARealErrorOfTheMailPackageLosesTheAddressAndTheWordsOfTheServerInTheLogFile()
    {
        await using var server = new FakeMailServer { RefuseReceiver = true }.Start();
        await using var host = Sending(server.Port);
        using var client = new SmtpClient { LocalDomain = "parish.example.test" };
        await client.ConnectAsync(FakeMailServer.Host, server.Port, SecureSocketOptions.None, Cancel);
        using var message = new MimeMessage();
        message.From.Add(new MailboxAddress("", From));
        message.To.Add(new MailboxAddress("", PlantedHandler.Address));
        var error = await Assert.ThrowsAsync<SmtpCommandException>(() => client.SendAsync(message, Cancel));
        // The error itself holds both.
        Assert.Contains(FakeMailServer.RefusalWords, error.Message, StringComparison.Ordinal);
        Assert.Equal(PlantedHandler.Address, error.Mailbox?.Address);

        LogPlanted(host.Service<ILogger<MailpitTests>>(), error);

        var log = string.Join('\n', host.LogFiles.Lines());
        Assert.Contains("SmtpCommandException", log, StringComparison.Ordinal);
        Assert.DoesNotContain(FakeMailServer.RefusalWords, log, StringComparison.Ordinal);
        Assert.DoesNotContain("maria.santos", log, StringComparison.Ordinal);
    }

    [Fact]
    public async Task AnEmailThatTheServerTookCountsAsSentWhenTheConnectionBreaksRightAfter()
    {
        await using var server = new FakeMailServer { AcceptThenClose = true }.Start();
        await using var host = Sending(server.Port);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        Assert.Contains("DATA", server.Commands);
        await AssertRowAsync(row, EmailStatus.Sent);
    }

    // The client's own 5 seconds end the wait for the answer.
    [Fact]
    public async Task AnEmailThatTheServerTookCountsAsSentWhenTheGoodbyeGetsNoAnswer()
    {
        await using var server = new FakeMailServer { SilentGoodbye = true }.Start();
        await using var host = Sending(server.Port);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        await server.Closed;
        await AssertRowAsync(row, EmailStatus.Sent);
    }

    [Fact]
    public async Task AnEmailThatTheServerTookCountsAsSentWhenTheEightSecondsRunOutDuringTheGoodbye()
    {
        await using var server = new FakeMailServer { SilentGoodbye = true }.Start();
        await using var host = Sending(server.Port);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);
        var pass = host.PassAsync();
        await server.Goodbye;

        host.Clock.Advance(TimeSpan.FromSeconds(8));
        await pass.WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        await server.Closed;
        await AssertRowAsync(row, EmailStatus.Sent);
    }

    [Fact]
    public async Task AServerThatNeverAnswersIsGivenUpAfterEightSecondsAndTheConnectionIsClosed()
    {
        await using var server = new FakeMailServer { Silent = true }.Start();
        await using var host = Sending(server.Port);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);
        var pass = host.PassAsync();
        await server.Connected;

        host.Clock.Advance(TimeSpan.FromSeconds(8));
        await pass.WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        await server.Closed;
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Waiting, 1), (read.Status, read.Tries));
        // A cut-off just after the connection opens has the second name.
        Assert.Matches("\"ErrorType\":\"(Task|Operation)CanceledException\"", string.Join('\n', host.LogFiles.Lines()));
    }

    // Review IN-05: nothing goes on in the background once the send is cut off.
    [Fact]
    public async Task TheSenderStopsAndClosesItsConnectionWhenItsTokenIsCancelled()
    {
        await using var server = new FakeMailServer { Silent = true }.Start();
        await using var host = Sending(server.Port);
        using var cut = CancellationTokenSource.CreateLinkedTokenSource(Cancel);
        var accepted = false;
        var send = host.Service<IEmailSender>().SendAsync(
            PlantedHandler.Address, Written(EmailKind.SignInCode), () => accepted = true, cut.Token);
        await server.Connected;

        await cut.CancelAsync();

        // Not the client's own time limit, which would give another error.
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => send.WaitAsync(TimeSpan.FromSeconds(30), Cancel));
        Assert.False(accepted);
        await server.Closed;
    }

    [Fact]
    public async Task TheSenderItselfGivesUpOnAServerThatStaysSilent()
    {
        await using var server = new FakeMailServer { Silent = true }.Start();
        await using var host = Sending(server.Port);

        var send = host.Service<IEmailSender>().SendAsync(
            PlantedHandler.Address, Written(EmailKind.SignInCode), () => { }, Cancel);

        var error = await Assert.ThrowsAsync<MailSendException>(() => send.WaitAsync(TimeSpan.FromSeconds(30), Cancel));
        Assert.Equal(("TimeoutException", null), (error.Message, error.InnerException));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("parish-mail")]
    public async Task OnlyWithAUserDoesTheSenderSignInWithThePlainMethod(string? user)
    {
        const string Word = "made-up-for-a-test";
        await using var server = new FakeMailServer { OfferSignIn = true }.Start();
        await using var host = Sending(server.Port, user: user, password: user is null ? null : Word);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        var signIns = server.Commands.Where(line => line.StartsWith("AUTH", StringComparison.Ordinal));
        string[] expected = user is null
            ? []
            : [$"AUTH PLAIN {Convert.ToBase64String(Encoding.UTF8.GetBytes($"\0{user}\0{Word}"))}"];
        Assert.Equal(expected, signIns);
        await AssertRowAsync(row, EmailStatus.Sent);
    }

    // With no site address a sign-in code still goes, so the greeting needs another name.
    [Theory]
    [InlineData(Site, "parish.example.test")]
    [InlineData("", "example.test")]
    public async Task TheGreetingNamesTheSiteOrElseTheDomainOfTheSender(string site, string name)
    {
        await using var server = new FakeMailServer().Start();
        await using var host = Sending(server.Port, site: site);
        var (row, _) = await WaitingAsync(host, EmailKind.SignInCode);

        await host.PassAsync();

        Assert.Equal($"EHLO {name}", server.Commands[0]);
        await AssertRowAsync(row, EmailStatus.Sent);
    }

    // The app's own registration of the sender, with the mail server of one test.
    private EmailTestHost Sending(
        int port, string security = "none", string? user = null, string? password = null, string site = Site) =>
        new(database, realSender: true, settings: new Dictionary<string, string?>
        {
            ["Mail:Host"] = TestInbox.Host,
            ["Mail:Port"] = $"{port}",
            ["Mail:Security"] = security,
            ["Mail:From"] = From,
            ["Mail:User"] = user,
            ["Mail:Password"] = password,
            ["Site:Address"] = site,
        });

    private static WrittenEmail Written(string kind) => kind switch
    {
        EmailKind.SignInCode => EmailTexts.SignInCode("Niño 🙏", "123456", "15 minutes"),
        EmailKind.Reset => EmailTexts.NewPassword("Niño 🙏", Link, "1 hour"),
        EmailKind.Invitation => EmailTexts.Invitation("Niño 🙏", "Editor", Link, "7 days"),
        EmailKind.ConfirmAddress => EmailTexts.ConfirmAddress("Niño 🙏", Link, "1 hour"),
        EmailKind.AddressChanged => EmailTexts.AddressChanged("Niño 🙏", Link),
        _ => EmailTexts.PaymentDetailsChanged("Niño 🙏", Link),
    };

    private async Task<(WaitingEmail Row, WrittenEmail Written)> WaitingAsync(EmailTestHost host, string kind)
    {
        var row = await database.AddEmailAsync(kind, Noon);
        var written = Written(kind);
        host.Handler(kind).Answer = _ => Task.FromResult<AddressedEmail?>(new(PlantedHandler.Address, written));
        return (row, written);
    }

    private async Task<InboxEmail> ArrivedAsync() =>
        await inbox.MessageAsync(Assert.Single(await inbox.MessagesAsync()).Id);

    private async Task AssertRowAsync(WaitingEmail row, EmailStatus status)
    {
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((status, 1), (read.Status, read.Tries));
    }

    // The row waits for its next try, and the log names the kind of error and nothing of the server.
    private async Task AssertFailedTryAsync(EmailTestHost host, WaitingEmail row, string error)
    {
        var read = await database.EmailAsync(row.Id);
        Assert.Equal(
            (EmailStatus.Waiting, 1, Noon.AddMinutes(1)), (read.Status, read.Tries, read.NextTryAt));
        var log = string.Join('\n', host.LogFiles.Lines());
        Assert.Contains(error, log, StringComparison.Ordinal);
        Assert.DoesNotContain("maria.santos", log, StringComparison.Ordinal);
        Assert.DoesNotContain(FakeMailServer.RefusalWords, log, StringComparison.Ordinal);
        Assert.DoesNotContain(TestInbox.Host, log, StringComparison.Ordinal);
    }

    private static string Lines(string text) => text.Replace("\r\n", "\n", StringComparison.Ordinal);

    [LoggerMessage(Level = LogLevel.Error, Message = "Planted.")]
    private static partial void LogPlanted(ILogger logger, Exception error);

    // A header that goes on in the next line.
    [GeneratedRegex("\r\n[ \t]+")]
    private static partial Regex Folded();
}
