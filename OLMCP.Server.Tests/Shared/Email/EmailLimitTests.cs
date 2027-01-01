using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// Near the hourly limit only codes, resets and new-address checks go (D-413, D-436). At the limit nothing goes.
public sealed class EmailLimitTests(OwnDatabase database) : IClassFixture<OwnDatabase>, IAsyncLifetime
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => await database.ClearEmailsAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    // Written by hand from D-413 and D-436: the limit is 50, and near it is from 40 on.
    [Theory]
    [InlineData(39, EmailKind.Invitation, true)]
    [InlineData(40, EmailKind.Invitation, false)]
    [InlineData(40, EmailKind.ConfirmAddress, true)]
    [InlineData(40, EmailKind.AddressChanged, false)]
    [InlineData(40, EmailKind.PaymentDetailsChanged, false)]
    [InlineData(40, EmailKind.SignInCode, true)]
    [InlineData(40, EmailKind.Reset, true)]
    [InlineData(49, EmailKind.SignInCode, true)]
    [InlineData(50, EmailKind.SignInCode, false)]
    [InlineData(50, EmailKind.Reset, false)]
    [InlineData(50, EmailKind.ConfirmAddress, false)]
    public async Task AnEmailThatWaitsAloneGoesOnlyWhenTheHourHasRoomForItsKind(int used, string kind, bool goes)
    {
        await SentAsync(used, Noon.AddMinutes(-10));
        var row = await database.AddEmailAsync(kind, Noon);
        await using var host = new EmailTestHost(database);

        await host.PassAsync();

        Assert.Equal(goes ? 1 : 0, host.Sender.Sends.Count);
        if (goes)
        {
            await AssertSentAsync(row);
        }
        else
        {
            await AssertUntouchedAsync(row);
        }
    }

    [Fact]
    public async Task TheCodeGoesFirstAndItsSendTakesTheRoomOfTheInvitation()
    {
        await SentAsync(39, Noon.AddMinutes(-10));
        var invitation = await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-5));
        var code = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);

        await host.PassAsync();

        await AssertSentAsync(code);
        await AssertUntouchedAsync(invitation);
        Assert.Single(host.Sender.Sends);
    }

    // The room above near is for the kinds that go first: an invitation takes none of it, and a code still has some.
    [Fact]
    public async Task ANewAddressCheckNearTheLimitLeavesRoomForACode()
    {
        await SentAsync(48, Noon.AddMinutes(-10));
        var invitation = await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-5));
        var confirm = await database.AddEmailAsync(EmailKind.ConfirmAddress, Noon.AddMinutes(-1));
        var code = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);

        await host.PassAsync();

        await AssertSentAsync(confirm);
        await AssertSentAsync(code);
        await AssertUntouchedAsync(invitation);
        Assert.Equal(2, host.Sender.Sends.Count);
    }

    [Theory]
    [InlineData(33, 4)]
    [InlineData(38, 0)]
    public async Task InOnePassTheCodesGoFirstAndInvitationsOnlyFillTheHourUpToForty(int used, int invited)
    {
        await SentAsync(used, Noon.AddMinutes(-10));
        var invitations = await WaitingAsync(10, EmailKind.Invitation, Noon.AddMinutes(-5));
        var codes = await WaitingAsync(3, EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);

        var next = await host.PassAsync();

        Assert.Equal(3 + invited, host.Sender.Sends.Count);
        foreach (var code in codes)
        {
            await AssertSentAsync(code);
        }

        // The codes were due later, and still went before every invitation.
        Assert.Equal(
            codes.Select(code => code.Id).Order(),
            host.Sender.Sends.Take(3).Select(sent => Guid.Parse(sent.Email.Subject.Split(' ')[0])).Order());
        var held = new List<WaitingEmail>();
        foreach (var invitation in invitations)
        {
            var read = await database.EmailAsync(invitation.Id);
            if (read.Status == EmailStatus.Waiting)
            {
                held.Add(read);
            }
        }

        Assert.Equal(10 - invited, held.Count);
        Assert.All(held, row => Assert.Equal((0, null, null), (row.Tries, row.LastTryAt, row.ClaimId)));
        Assert.Equal(invited, host.Handler(EmailKind.Invitation).Asked.Count);
        // The oldest sends are 10 minutes old, so there is room again in 50 minutes.
        Assert.Equal(Noon.AddMinutes(50), next);
    }

    [Theory]
    [InlineData(40, EmailKind.Invitation)]
    [InlineData(50, EmailKind.SignInCode)]
    public async Task ASendThatIsExactlyOneHourOldNoLongerCounts(int used, string kind)
    {
        await SentAsync(1, Noon.AddHours(-1));
        await SentAsync(used - 1, Noon.AddMinutes(-10));
        var row = await database.AddEmailAsync(kind, Noon.AddMinutes(-1));
        await using var host = new EmailTestHost(database, new FakeTimeProvider(Noon.AddTicks(-1)));

        Assert.Equal(Noon, await host.PassAsync());
        Assert.Empty(host.Sender.Sends);
        await AssertUntouchedAsync(row);

        host.Clock.Advance(TimeSpan.FromTicks(1));
        Assert.Null(await host.PassAsync());
        Assert.Single(host.Sender.Sends);
        await AssertSentAsync(row);
    }

    [Fact]
    public async Task ThePassSaysWhenThereIsRoomForTheNextHeldEmail()
    {
        await SentAsync(1, Noon.AddMinutes(-50));
        await SentAsync(1, Noon.AddMinutes(-40));
        await SentAsync(1, Noon.AddMinutes(-30));
        await SentAsync(39, Noon.AddMinutes(-10));
        await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);

        // 42 are used, so three must be an hour old before an invitation can go.
        Assert.Equal(Noon.AddMinutes(30), await host.PassAsync());
        Assert.Empty(host.Sender.Sends);
    }

    [Fact]
    public async Task AHeldCodeHasRoomBeforeAHeldInvitationAndBothGoByThemselves()
    {
        await SentAsync(2, Noon.AddMinutes(-50));
        await SentAsync(48, Noon.AddMinutes(-10));
        var invitation = await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-1));
        var code = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);

        Assert.Equal(Noon.AddMinutes(10), await host.PassAsync());
        Assert.Empty(host.Sender.Sends);

        host.Clock.SetUtcNow(Noon.AddMinutes(10));
        Assert.Equal(Noon.AddMinutes(50), await host.PassAsync());
        await AssertSentAsync(code);
        await AssertUntouchedAsync(invitation);

        host.Clock.SetUtcNow(Noon.AddMinutes(50).AddTicks(-1));
        Assert.Equal(Noon.AddMinutes(50), await host.PassAsync());
        Assert.Single(host.Sender.Sends);

        host.Clock.Advance(TimeSpan.FromTicks(1));
        Assert.Null(await host.PassAsync());
        await AssertSentAsync(invitation);
    }

    [Fact]
    public async Task AnEmailThatIsNotDueYetGivesItsOwnTimeAlsoWhenTheHourIsFull()
    {
        await SentAsync(50, Noon.AddMinutes(-10));
        await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(1));
        await database.AddEmailAsync(EmailKind.SignInCode, Noon.AddMinutes(1));
        await using var host = new EmailTestHost(database);

        // Not the new room in 50 minutes: the limit holds neither of them yet.
        Assert.Equal(Noon.AddMinutes(1), await host.PassAsync());
        Assert.Empty(host.Sender.Sends);
    }

    [Fact]
    public async Task AnEmailThatFailedTwiceAndWasThenNotNeededStillCountsTwo()
    {
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);
        host.Sender.During = _ => throw new InvalidOperationException("Planted.");
        await host.PassAsync();
        host.Clock.Advance(TimeSpan.FromMinutes(1));
        await host.PassAsync();
        host.Sender.During = null;
        host.Handler(EmailKind.SignInCode).Answer = _ => Task.FromResult<AddressedEmail?>(null);
        host.Clock.Advance(TimeSpan.FromMinutes(3));
        await host.PassAsync();
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.NotNeeded, 2), (read.Status, read.Tries));

        await AssertCountsAsync(host, 2);
    }

    // Every real try of the last hour counts, however its row ended.
    [Theory]
    // Sent at the third try.
    [InlineData(nameof(EmailStatus.Sent), 3, 10, 3)]
    // Failed for good.
    [InlineData(nameof(EmailStatus.Failed), 3, 10, 3)]
    [InlineData(nameof(EmailStatus.Failed), 5, 10, 5)]
    // Tried 50 and 10 minutes ago, and waiting: exact.
    [InlineData(nameof(EmailStatus.Waiting), 2, 10, 2)]
    // Tried 70 and 5 minutes ago: one too many, never one too few.
    [InlineData(nameof(EmailStatus.Waiting), 2, 5, 2)]
    [InlineData(nameof(EmailStatus.NotNeeded), 2, 10, 2)]
    // Not needed at the first look.
    [InlineData(nameof(EmailStatus.NotNeeded), 0, 10, 0)]
    public async Task EveryTryOfARowThatWasTriedInTheLastHourCounts(
        string status, int tries, int minutesAgo, int counted)
    {
        await AddAsync(Tried(Enum.Parse<EmailStatus>(status), tries, Noon.AddMinutes(-minutesAgo)));
        await using var host = new EmailTestHost(database);

        await AssertCountsAsync(host, counted);
    }

    // Near is at 8 of 10 of the limit.
    [Theory]
    [InlineData(null, 40, 50)]
    [InlineData("10", 8, 10)]
    [InlineData("5", 4, 5)]
    [InlineData("10000", 8000, 10000)]
    public async Task TheLimitIsASetting(string? value, int near, int limit)
    {
        await using var host = HostWithLimit(value);

        await AssertLimitAsync(host, near, limit);

        Assert.DoesNotContain(host.Logs.Entries, entry => entry.Level >= LogLevel.Warning);
    }

    [Theory]
    [InlineData("")]
    [InlineData("many")]
    [InlineData("0")]
    [InlineData("4")]
    [InlineData("-5")]
    [InlineData("10001")]
    [InlineData("20.5")]
    public async Task AWrongLimitGivesFiftyAndOneLineInTheLogWithoutTheValue(string value)
    {
        await using var host = HostWithLimit(value);

        await AssertLimitAsync(host, 40, 50);
        await host.PassAsync();

        var entry = Assert.Single(host.Logs.Entries, logged => logged.Level >= LogLevel.Warning);
        Assert.Equal(
            (LogLevel.Warning, "Mail:HourlyLimit is wrong, so the app sends up to 50 emails an hour."),
            (entry.Level, entry.Message));
    }

    private EmailTestHost HostWithLimit(string? value) =>
        new(database, settings: new Dictionary<string, string?> { ["Mail:HourlyLimit"] = value });

    // The hour holds this many sends already: one more invitation goes up to near, and one more code up to the limit.
    private async Task AssertLimitAsync(EmailTestHost host, int near, int limit)
    {
        await AddAsync(Tried(EmailStatus.Sent, near - 1, Noon.AddMinutes(-10)));
        await WaitingAsync(2, EmailKind.Invitation, Noon);
        await host.PassAsync();
        Assert.Single(host.Sender.Sends);

        await AddAsync(Tried(EmailStatus.Sent, limit - near - 1, Noon.AddMinutes(-10)));
        await WaitingAsync(2, EmailKind.SignInCode, Noon);
        await host.PassAsync();
        Assert.Equal(2, host.Sender.Sends.Count);
    }

    // With 39 less the count already used, exactly one of two invitations goes.
    private async Task AssertCountsAsync(EmailTestHost host, int counted)
    {
        var before = host.Sender.Sends.Count;
        var now = host.Clock.GetUtcNow();
        await SentAsync(39 - counted, now);
        await WaitingAsync(2, EmailKind.Invitation, now);

        await host.PassAsync();

        Assert.Equal(before + 1, host.Sender.Sends.Count);
    }

    // A row of an earlier send. A waiting one is not due, so no pass takes it.
    private static WaitingEmail Tried(EmailStatus status, int tries, DateTimeOffset at) => new()
    {
        Kind = EmailKind.Invitation,
        AccountId = Guid.NewGuid(),
        CreatedAt = at,
        NextTryAt = status == EmailStatus.Waiting ? Noon.AddHours(2) : at,
        Status = status,
        Tries = tries,
        LastTryAt = at,
        FinishedAt = status == EmailStatus.Waiting ? null : at,
    };

    private Task SentAsync(int count, DateTimeOffset at) =>
        AddAsync([.. Enumerable.Range(0, count).Select(_ => Tried(EmailStatus.Sent, 1, at))]);

    private async Task<List<WaitingEmail>> WaitingAsync(int count, string kind, DateTimeOffset due)
    {
        List<WaitingEmail> rows =
        [
            .. Enumerable.Range(0, count).Select(_ => new WaitingEmail
            {
                Kind = kind, AccountId = Guid.NewGuid(), CreatedAt = due, NextTryAt = due,
            }),
        ];
        await AddAsync([.. rows]);
        return rows;
    }

    private async Task AddAsync(params WaitingEmail[] rows)
    {
        await using var context = database.Open();
        context.AddRange(rows);
        await context.SaveChangesAsync(Cancel);
    }

    private async Task AssertSentAsync(WaitingEmail row)
    {
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Sent, 1), (read.Status, read.Tries));
    }

    // It waits, and it used no try.
    private async Task AssertUntouchedAsync(WaitingEmail row)
    {
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Waiting, 0), (read.Status, read.Tries));
        Assert.Equal((null, null, null), (read.LastTryAt, read.ClaimId, read.FinishedAt));
    }
}
