using System.Diagnostics;
using System.Net;
using System.Net.Mail;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Email;

// D-416 and D-419: the fake mail server of the tests. Every program it starts is its own.
public sealed class TestInboxTests(TestInbox shared) : IClassFixture<TestInbox>
{
    private const string Sender = "parish@example.test";
    private const string Receiver = "maria.santos@example.test";
    private const string Text = "Dear Maria Santos,\nSanto Niño mass is at nine.";
    private const string Html = "<p>Dear Maria Santos,</p>\n<p>Santo Niño mass is at <b>nine</b>.</p>";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task AnEmailSentToItIsReadBackWithBothVersions()
    {
        await shared.ClearAsync();

        await SendAsync(shared, "Fiesta of Santo Niño");

        var listed = Assert.Single(await shared.MessagesAsync());
        Assert.Equal("Fiesta of Santo Niño", listed.Subject);
        var email = await shared.MessageAsync(listed.Id);
        Assert.Equal("Fiesta of Santo Niño", email.Subject);
        Assert.Equal(Sender, email.From.Address);
        Assert.Equal("Test Parish", email.From.Name);
        var receiver = Assert.Single(email.To);
        Assert.Equal(Receiver, receiver.Address);
        Assert.Equal("Maria Santos", receiver.Name);
        Assert.Equal(Text, Lines(email.Text));
        Assert.Equal(Html, Lines(email.Html));
        Assert.NotEmpty(email.MessageId);
    }

    [Fact]
    public async Task ItCanBeEmptiedAndThenListsNothing()
    {
        await SendAsync(shared, "First");
        await SendAsync(shared, "Second");
        Assert.NotEmpty(await shared.MessagesAsync());

        await shared.ClearAsync();

        Assert.Empty(await shared.MessagesAsync());
    }

    [Fact]
    public async Task AnInboxStartedAfterAnotherGotEmailIsEmpty()
    {
        await using (var first = new TestInbox())
        {
            await first.InitializeAsync();
            await SendAsync(first, "Left behind");
            Assert.Single(await first.MessagesAsync());
        }

        await using var second = new TestInbox();
        await second.InitializeAsync();

        Assert.Empty(await second.MessagesAsync());
    }

    [Fact]
    public async Task TwoInboxesAtOnceUseTheirOwnPortsAndSeeOnlyTheirOwnEmail()
    {
        await using var other = new TestInbox();
        await other.InitializeAsync();
        await shared.ClearAsync();

        await SendAsync(shared, "For the shared one");
        await SendAsync(other, "For the other one");

        int[] ports = [shared.Port, shared.WebPort, other.Port, other.WebPort];
        Assert.Equal(4, ports.Distinct().Count());
        Assert.Equal("For the shared one", Assert.Single(await shared.MessagesAsync()).Subject);
        Assert.Equal("For the other one", Assert.Single(await other.MessagesAsync()).Subject);
    }

    [Fact]
    public async Task AfterItsEndTheProgramAndItsFolderAreGoneAlsoWhenTheTestFails()
    {
        var inbox = new TestInbox();
        Process? program = null;
        var folder = "";

        await Assert.ThrowsAsync<NotSupportedException>(async () =>
        {
            await using (inbox)
            {
                await inbox.InitializeAsync();
                // Held from before the end, so the id cannot come to mean another process.
                program = Process.GetProcessById(inbox.ProcessId);
                folder = inbox.Folder;
                await SendAsync(inbox, "Kept in the own folder");
                Assert.NotEmpty(Directory.GetFiles(folder));
                throw new NotSupportedException("The test that used the inbox failed.");
            }
        });

        using (program)
        {
            Assert.True(program!.HasExited);
        }

        Assert.False(Directory.Exists(folder));
    }

    [Fact]
    public void BothPortsListenOnThisMachineOnly()
    {
        var listeners = IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners();

        Assert.All([shared.Port, shared.WebPort], port =>
        {
            var addresses = listeners.Where(listener => listener.Port == port).Select(listener => listener.Address);
            Assert.Equal(IPAddress.Loopback, Assert.Single(addresses));
        });
    }

    // The other inbox stands for a program that this one did not start.
    [Theory]
    [InlineData("mail")]
    [InlineData("web")]
    public async Task APortThatAnotherProgramHoldsIsLeftToItAndAnotherIsTried(string held)
    {
        await using var other = new TestInbox();
        await other.InitializeAsync();
        await SendAsync(other, "Not to be touched");
        var picks = new Queue<int>(held == "mail"
            ? [other.Port, TestInbox.FreePort()]
            : [TestInbox.FreePort(), other.WebPort]);
        await using var inbox = new TestInbox
        {
            PickPort = () => picks.Count > 0 ? picks.Dequeue() : TestInbox.FreePort(),
        };

        await inbox.InitializeAsync();

        Assert.NotEqual(other.Port, inbox.Port);
        Assert.NotEqual(other.WebPort, inbox.WebPort);
        await SendAsync(inbox, "Own email");
        Assert.Equal("Own email", Assert.Single(await inbox.MessagesAsync()).Subject);
        Assert.Equal("Not to be touched", Assert.Single(await other.MessagesAsync()).Subject);
    }

    [Fact]
    public async Task APortHeldByAProgramThatNeverAnswersIsLeftToItToo()
    {
        using var silent = new TcpListener(IPAddress.Loopback, 0);
        silent.Start();
        var held = ((IPEndPoint)silent.LocalEndpoint).Port;
        var picks = new Queue<int>([held, TestInbox.FreePort()]);
        await using var inbox = new TestInbox
        {
            PickPort = () => picks.Count > 0 ? picks.Dequeue() : TestInbox.FreePort(),
        };

        await inbox.InitializeAsync();

        Assert.NotEqual(held, inbox.Port);
        Assert.Empty(await inbox.MessagesAsync());
    }

    [Fact]
    public async Task AfterThreeTriesWithTakenPortsTheStartFails()
    {
        await using var other = new TestInbox();
        await other.InitializeAsync();
        var picks = 0;
        await using var inbox = new TestInbox
        {
            PickPort = () => picks++ % 2 == 0 ? other.Port : other.WebPort,
        };

        var error = await Assert.ThrowsAsync<InvalidOperationException>(() => inbox.InitializeAsync().AsTask());

        Assert.Contains("taken", error.Message, StringComparison.Ordinal);
        Assert.Equal(6, picks);
        Assert.NotEmpty(inbox.Folder);
        Assert.False(Directory.Exists(inbox.Folder));
        Assert.Empty(await other.MessagesAsync());
    }

    [Fact]
    public async Task AMissingProgramSaysWhichCommandInstallsIt()
    {
        var missing = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"), "mailpit");
        await using var inbox = new TestInbox { ProgramPath = missing };

        var error = await Assert.ThrowsAsync<InvalidOperationException>(() => inbox.InitializeAsync().AsTask());

        Assert.Contains("bash tools/get-tools.sh mailpit", error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task AStraySettingForTheProgramDoesNotReachIt()
    {
        // It would move the web address that the inbox is asked at.
        await using var inbox = new TestInbox
        {
            Variables = new Dictionary<string, string> { ["MP_WEBROOT"] = "/moved/" },
        };

        await inbox.InitializeAsync();

        Assert.Empty(await inbox.MessagesAsync());
    }

    [Fact]
    public async Task AProgramThatEndsAtOnceFailsTheStartWithItsExitCode()
    {
        // A program of the system that refuses the options and ends.
        var other = OperatingSystem.IsWindows()
            ? Path.Combine(Environment.SystemDirectory, "whoami.exe")
            : "/bin/false";
        await using var inbox = new TestInbox { ProgramPath = other };
        var since = Stopwatch.GetTimestamp();

        var error = await Assert.ThrowsAsync<InvalidOperationException>(() => inbox.InitializeAsync().AsTask());

        Assert.InRange(Stopwatch.GetElapsedTime(since), TimeSpan.Zero, TimeSpan.FromSeconds(10));
        Assert.Contains("exit code 1", error.Message, StringComparison.Ordinal);
        Assert.False(Directory.Exists(inbox.Folder));
    }

    // A run that is ended by force runs no clean up. Only Windows can tie the program to the run, and
    // the Linux machine of CI is thrown away after each run.
    [Fact]
    public void OnWindowsItsProgramAlsoEndsWhenTheRunIsEndedByForce() =>
        Assert.Equal(OperatingSystem.IsWindows(), shared.EndsWithTheTestRun);

    // Without this, a mail port that another program took could pass for its own.
    [Fact]
    public async Task AMailPortIsItsOwnOnlyWithTheSizeItWasStartedWith()
    {
        await using var other = new TestInbox();
        await other.InitializeAsync();

        Assert.True(await TestInbox.AnnouncesAsync(other.Port, other.SizeLimit));
        Assert.False(await TestInbox.AnnouncesAsync(other.Port, shared.SizeLimit));
    }

    // Mail is sent with the class of .NET itself, to this machine only.
    private static async Task SendAsync(TestInbox inbox, string subject)
    {
        using var message = new MailMessage
        {
            From = new MailAddress(Sender, "Test Parish"),
            Subject = subject,
            SubjectEncoding = Encoding.UTF8,
            Body = Text,
            BodyEncoding = Encoding.UTF8,
        };
        message.To.Add(new MailAddress(Receiver, "Maria Santos"));
        message.AlternateViews.Add(AlternateView.CreateAlternateViewFromString(Html, Encoding.UTF8, "text/html"));
        using var client = new SmtpClient("127.0.0.1", inbox.Port);
        await client.SendMailAsync(message, Cancel);
    }

    // Email carries its line ends as two characters.
    private static string Lines(string text) => text.ReplaceLineEndings("\n").TrimEnd('\n');
}
