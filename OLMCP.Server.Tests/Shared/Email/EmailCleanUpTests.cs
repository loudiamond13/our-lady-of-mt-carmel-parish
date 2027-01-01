using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// Ended emails are removed after 30 days (D-412). Nothing else is ever removed.
public sealed class EmailCleanUpTests(OwnDatabase database) : IClassFixture<OwnDatabase>, IAsyncLifetime
{
    // 30 full days before the time of the test clock.
    private static readonly DateTimeOffset Edge = Noon.AddDays(-30);

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => await database.ClearEmailsAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Theory]
    [InlineData(nameof(EmailStatus.Sent))]
    [InlineData(nameof(EmailStatus.Failed))]
    [InlineData(nameof(EmailStatus.NotNeeded))]
    public async Task ARowIsRemovedWhenItEndedThirtyDaysAgoAndNotOneTickEarlier(string status)
    {
        var old = Ended(Enum.Parse<EmailStatus>(status), Edge);
        var young = Ended(Enum.Parse<EmailStatus>(status), Edge.AddTicks(1));
        await AddAsync(old, young);
        await using var host = new EmailTestHost(database);

        Assert.Equal(1, await host.CleanUpAsync());
        Assert.Equal([young.Id], await LeftAsync());

        host.Clock.Advance(TimeSpan.FromTicks(1));
        Assert.Equal(1, await host.CleanUpAsync());
        Assert.Empty(await LeftAsync());
    }

    [Fact]
    public async Task AWaitingRowStaysAlsoWhenItIsAYearOld()
    {
        var year = Noon.AddYears(-1);
        var never = await database.AddEmailAsync(EmailKind.Invitation, year);
        var tried = await database.AddEmailAsync(EmailKind.AddressChanged, year, row =>
        {
            row.Tries = 3;
            row.LastTryAt = year;
            row.ClaimId = Guid.NewGuid();
            row.ClaimedUntil = year.AddMinutes(2);
        });
        // No pass writes such a row. It waits, so it stays all the same.
        var ended = await database.AddEmailAsync(EmailKind.Invitation, year, row => row.FinishedAt = year);
        await using var host = new EmailTestHost(database);

        Assert.Equal(0, await host.CleanUpAsync());

        Assert.Equal(new[] { never.Id, tried.Id, ended.Id }.Order(), await LeftAsync());
    }

    [Fact]
    public async Task TheAgeOfARowDoesNotCountButTheTimeItEnded()
    {
        var endedLately = Ended(EmailStatus.Sent, Noon.AddDays(-1), created: Noon.AddYears(-1));
        var endedLongAgo = Ended(EmailStatus.Failed, Noon.AddDays(-31));
        await AddAsync(endedLately, endedLongAgo);
        await using var host = new EmailTestHost(database);

        Assert.Equal(1, await host.CleanUpAsync());

        Assert.Equal([endedLately.Id], await LeftAsync());
    }

    [Fact]
    public async Task TheNumberOfRemovedRowsIsGivenAndLogged()
    {
        await AddAsync(
            Ended(EmailStatus.Sent, Edge), Ended(EmailStatus.Failed, Edge), Ended(EmailStatus.NotNeeded, Edge));
        await using var host = new EmailTestHost(database);

        Assert.Equal(3, await host.CleanUpAsync());

        var entry = Assert.Single(Lines(host));
        Assert.Equal((LogLevel.Information, "Removed 3 ended emails."), (entry.Level, entry.Message));
    }

    [Fact]
    public async Task WithNothingToRemoveItSaysZeroAndWritesNoLine()
    {
        await using var host = new EmailTestHost(database);

        Assert.Equal(0, await host.CleanUpAsync());

        Assert.Empty(Lines(host));
    }

    [Fact]
    public async Task AnOldAuditEntryStays()
    {
        const string Action = "test event of long ago";
        await using (var context = database.Open())
        {
            var longAgo = new FakeTimeProvider(Noon.AddYears(-3));
            new AuditWriter(context, longAgo, AuditRules.App, new HttpContextAccessor())
                .RecordEvent(Action, AuditActor.System);
            await context.SaveChangesAsync(Cancel);
        }

        await AddAsync(Ended(EmailStatus.Sent, Edge));
        await using var host = new EmailTestHost(database);

        Assert.Equal(1, await host.CleanUpAsync());

        await using var read = database.Open();
        Assert.Equal(1, await read.AuditEntries.CountAsync(entry => entry.Action == Action, Cancel));
    }

    // The lines of the clean-up. The database writes its own beside them.
    private static List<LogEntry> Lines(EmailTestHost host) =>
        [.. host.Logs.Entries.Where(entry => entry.Message.Contains("ended email", StringComparison.Ordinal))];

    private static WaitingEmail Ended(EmailStatus status, DateTimeOffset at, DateTimeOffset? created = null) => new()
    {
        Kind = EmailKind.Invitation,
        AccountId = Guid.NewGuid(),
        CreatedAt = created ?? at,
        NextTryAt = created ?? at,
        Status = status,
        Tries = 1,
        LastTryAt = at,
        FinishedAt = at,
    };

    private async Task AddAsync(params WaitingEmail[] rows)
    {
        await using var context = database.Open();
        context.AddRange(rows);
        await context.SaveChangesAsync(Cancel);
    }

    private async Task<List<Guid>> LeftAsync()
    {
        await using var context = database.Open();
        var ids = await context.WaitingEmails.Select(row => row.Id).ToListAsync(Cancel);
        return [.. ids.Order()];
    }
}
