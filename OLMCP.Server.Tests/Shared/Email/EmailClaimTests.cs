using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// Which email goes, and that only one copy of the app sends it.
public sealed class EmailClaimTests(OwnDatabase database) : IClassFixture<OwnDatabase>, IAsyncLifetime
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => await database.ClearEmailsAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Fact]
    public async Task ADueEmailIsWrittenSentOnceAndMarkedAsSentWithTheTime()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-1));
        await using var host = new EmailTestHost(database);

        await host.PassAsync();
        await host.PassAsync();

        var sent = Assert.Single(host.Sender.Sends);
        Assert.Equal((PlantedHandler.Address, $"{row.Id} writing 1"), (sent.Address, sent.Email.Subject));
        var asked = Assert.Single(host.Handler(EmailKind.Invitation).Asked);
        Assert.Equal((row.Id, row.AccountId), (asked.Id, asked.AccountId));
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Sent, 1), (read.Status, read.Tries));
        Assert.Equal((Noon, Noon), (read.LastTryAt, read.FinishedAt));
        Assert.Equal((null, null), (read.ClaimId, read.ClaimedUntil));
    }

    [Fact]
    public async Task WhileItIsSentTheRowIsClaimedForTwoMinutesAndTheTryIsCounted()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        WaitingEmail? during = null;
        // A read from another context sees it, so no transaction is open while it is sent.
        host.Sender.During = async _ => during = await database.EmailAsync(row.Id);

        await host.PassAsync();

        Assert.NotNull(during);
        Assert.Equal((EmailStatus.Waiting, 1), (during.Status, during.Tries));
        Assert.Equal((Noon, Noon.AddMinutes(2)), (during.LastTryAt, during.ClaimedUntil));
        Assert.NotNull(during.ClaimId);
    }

    [Fact]
    public async Task OfTwoCopiesThatReadTheSameRowOnlyOneSendsIt()
    {
        var sender = new PlantedSender();
        for (var repeat = 1; repeat <= 10; repeat++)
        {
            var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
            var meeting = new ReadMeeting();
            await using var one = new EmailTestHost(database, sender: sender, interceptor: meeting.Seat());
            await using var two = new EmailTestHost(database, sender: sender, interceptor: meeting.Seat());

            await Task.WhenAll(Task.Run(one.PassAsync, Cancel), Task.Run(two.PassAsync, Cancel));

            Assert.True(meeting.Met);
            Assert.Equal(repeat, sender.Sends.Count);
            var read = await database.EmailAsync(row.Id);
            Assert.Equal((EmailStatus.Sent, 1), (read.Status, read.Tries));
        }
    }

    [Fact]
    public async Task AnEmailIsDueExactlyAtItsTimeAndNotOneTickEarlier()
    {
        var due = Noon.AddTicks(1_234_567);
        var row = await database.AddEmailAsync(EmailKind.SignInCode, due);
        await using var host = new EmailTestHost(database, new FakeTimeProvider(due.AddTicks(-1)));

        await host.PassAsync();

        Assert.Empty(host.Sender.Sends);
        var untouched = await database.EmailAsync(row.Id);
        Assert.Equal((0, null), (untouched.Tries, untouched.ClaimId));

        host.Clock.Advance(TimeSpan.FromTicks(1));
        await host.PassAsync();

        Assert.Single(host.Sender.Sends);
        Assert.Equal(due, (await database.EmailAsync(row.Id)).FinishedAt);
    }

    [Fact]
    public async Task ATimeIsReadBackExactlyAsItWasWritten()
    {
        var time = Noon.AddTicks(1);
        var row = await database.AddEmailAsync(EmailKind.Invitation, time, email =>
        {
            email.LastTryAt = time.AddTicks(2);
            email.ClaimedUntil = time.AddTicks(4);
        });

        var read = await database.EmailAsync(row.Id);

        Assert.Equal((time, time.AddTicks(2), time.AddTicks(4)), (read.NextTryAt, read.LastTryAt, read.ClaimedUntil));
    }

    [Fact]
    public async Task AClaimedRowIsLeftAloneUntilTheClaimEndsAndThenItIsFree()
    {
        var other = Guid.NewGuid();
        var until = Noon.AddMinutes(2).AddTicks(7);
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon, email =>
        {
            email.ClaimId = other;
            email.ClaimedUntil = until;
            email.Tries = 1;
        });
        await using var host = new EmailTestHost(database, new FakeTimeProvider(until.AddTicks(-1)));

        await host.PassAsync();

        Assert.Empty(host.Sender.Sends);
        var held = await database.EmailAsync(row.Id);
        Assert.Equal(((Guid?)other, 1), (held.ClaimId, held.Tries));

        host.Clock.Advance(TimeSpan.FromTicks(1));
        await host.PassAsync();

        Assert.Single(host.Sender.Sends);
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Sent, 2), (read.Status, read.Tries));
    }

    [Fact]
    public async Task CodesResetsAndNewAddressChecksGoFirstAndThenTheOneThatWaitedLongest()
    {
        var invitation = await Add(EmailKind.Invitation, due: -10);
        var code = await Add(EmailKind.SignInCode, due: -1);
        var reset = await Add(EmailKind.Reset, due: -2);
        // Three with the same time: the one asked for first goes first, and then the lower id.
        var second = await Add(EmailKind.Invitation, due: -5, created: -9, id: 2);
        var first = await Add(EmailKind.Invitation, due: -5, created: -9, id: 1);
        var older = await Add(EmailKind.Invitation, due: -5, created: -20, id: 3);
        // It goes before the invitation that has waited longer (D-436).
        var confirm = await Add(EmailKind.ConfirmAddress, due: -3);
        await using var host = new EmailTestHost(database);

        await host.PassAsync();

        Guid[] expected = [confirm, reset, code, invitation, older, first, second];
        Assert.Equal(
            expected.Select(id => id.ToString()),
            host.Sender.Sends.Select(sent => sent.Email.Subject.Split(' ')[0]));
    }

    [Fact]
    public async Task AnEmailOfAKindThatThisReleaseDoesNotKnowStaysWaiting()
    {
        var row = await database.AddEmailAsync("kind-of-a-newer-release", Noon);
        await using var host = new EmailTestHost(database, handlers: [new("kind-of-a-newer-release")]);

        await host.PassAsync();

        Assert.Empty(host.Sender.Sends);
        await AssertUntouched(row.Id);
    }

    [Fact]
    public async Task AnEmailOfAKindWithoutAHandlerStaysWaiting()
    {
        var invitation = await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-1));
        var code = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database, handlers: [new(EmailKind.SignInCode)]);

        await host.PassAsync();

        Assert.Equal(EmailStatus.Sent, (await database.EmailAsync(code.Id)).Status);
        Assert.Single(host.Sender.Sends);
        await AssertUntouched(invitation.Id);
    }

    [Fact]
    public async Task WithoutASiteAddressOnlyTheSignInCodeGoesBecauseTheOthersNeedALink()
    {
        var rows = new List<WaitingEmail>();
        foreach (var kind in EmailKind.All)
        {
            rows.Add(await database.AddEmailAsync(kind, Noon));
        }

        await using var host = new EmailTestHost(database, settings: new Dictionary<string, string?> { ["Site:Address"] = null });

        await host.PassAsync();

        var sent = Assert.Single(host.Sender.Sends);
        Assert.StartsWith(rows.Single(row => row.Kind == EmailKind.SignInCode).Id.ToString(), sent.Email.Subject, StringComparison.Ordinal);
        foreach (var row in rows.Where(row => row.Kind != EmailKind.SignInCode))
        {
            await AssertUntouched(row.Id);
        }
    }

    [Fact]
    public async Task WhenTheSettingsDoNotAllowSendingNothingIsClaimed()
    {
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database, settings: new Dictionary<string, string?> { ["Mail:Port"] = null });

        await host.PassAsync();

        Assert.Empty(host.Sender.Sends);
        await AssertUntouched(row.Id);
    }

    [Fact]
    public async Task WithNoSenderInTheAppNothingIsClaimed()
    {
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database, withSender: false);

        await host.PassAsync();

        Assert.Empty(host.Handler(EmailKind.SignInCode).Asked);
        await AssertUntouched(row.Id);
    }

    [Fact]
    public async Task TheAppHasTheSendingAndStartsWithoutASender()
    {
        await using var app = AppFactory.WithoutDatabase();

        var sending = app.Services.GetService<EmailSending>();

        Assert.NotNull(sending);
        // No mail settings and no database: a pass ends at once.
        await sending.RunOnceAsync(Cancel);
    }

    // Without an id of its own, the row was asked for when it became due.
    private async Task<Guid> Add(string kind, int due, int? created = null, int id = 0)
    {
        var row = new WaitingEmail
        {
            Id = id > 0 ? new Guid(id, 0, 0, new byte[8]) : Guid.Empty,
            Kind = kind,
            CreatedAt = Noon.AddMinutes(created ?? due),
            NextTryAt = Noon.AddMinutes(due),
        };
        await using var context = database.Open();
        context.Add(row);
        await context.SaveChangesAsync(Cancel);
        return row.Id;
    }

    private async Task AssertUntouched(Guid id)
    {
        var row = await database.EmailAsync(id);
        Assert.Equal((EmailStatus.Waiting, 0), (row.Status, row.Tries));
        Assert.Equal((null, null, null), (row.ClaimId, row.LastTryAt, row.FinishedAt));
    }
}
