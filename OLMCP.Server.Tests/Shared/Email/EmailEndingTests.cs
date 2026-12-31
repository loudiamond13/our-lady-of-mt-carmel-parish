using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// However an email ends, its row is left without an old address and without a claim (D-414, D-429).
public sealed class EmailEndingTests(OwnDatabase database) : IClassFixture<OwnDatabase>, IAsyncLifetime
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => await database.ClearEmailsAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Fact]
    public async Task AnEmailThatIsNoLongerNeededIsNotSentAndNeverLookedAtAgain()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        NotNeeded(host, EmailKind.Invitation);

        await host.PassAsync();
        host.Clock.Advance(TimeSpan.FromDays(2));
        await host.PassAsync();

        Assert.Empty(host.Sender.Sends);
        Assert.Single(host.Handler(EmailKind.Invitation).Asked);
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.NotNeeded, (DateTimeOffset?)Noon), (read.Status, read.FinishedAt));
        Assert.Equal((null, null), (read.ClaimId, read.ClaimedUntil));
    }

    [Fact]
    public async Task ALookThatFindsNothingToSendUsesNoTry()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        NotNeeded(host, EmailKind.Invitation);

        await host.PassAsync();

        var read = await database.EmailAsync(row.Id);
        // The time of the look stays.
        Assert.Equal((0, (DateTimeOffset?)Noon), (read.Tries, read.LastTryAt));
    }

    [Fact]
    public async Task AfterTwoFailedTriesAnEmailThatIsNoLongerNeededKeepsBoth()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        host.Sender.During = _ => throw new InvalidOperationException("Planted.");
        await host.PassAsync();
        host.Clock.Advance(TimeSpan.FromMinutes(5));
        await host.PassAsync();
        NotNeeded(host, EmailKind.Invitation);

        host.Clock.Advance(TimeSpan.FromMinutes(55));
        await host.PassAsync();

        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.NotNeeded, 2), (read.Status, read.Tries));
        Assert.Equal(2, host.Sender.Sends.Count);
    }

    [Theory]
    [InlineData("sent", "Sent")]
    [InlineData("failed", "Failed")]
    [InlineData("not recorded", "Failed")]
    [InlineData("not needed", "NotNeeded")]
    public async Task EveryEndingErasesTheOldAddressAndTheClaim(string ending, string status)
    {
        var row = await database.AddEmailAsync(EmailKind.AddressChanged, Noon, email =>
        {
            // The last of the five tries is next, or it was made and not recorded.
            email.Tries = ending switch { "failed" => 4, "not recorded" => 5, _ => 0 };
            if (ending == "not recorded")
            {
                email.ClaimId = Guid.NewGuid();
                email.ClaimedUntil = Noon;
            }
        });
        Assert.NotNull((await database.EmailAsync(row.Id)).OldAddress);
        await using var host = new EmailTestHost(database);
        if (ending == "failed")
        {
            host.Sender.During = _ => throw new InvalidOperationException("Planted.");
        }
        else if (ending == "not needed")
        {
            NotNeeded(host, EmailKind.AddressChanged);
        }

        await host.PassAsync();

        var read = await database.EmailAsync(row.Id);
        Assert.Equal(status, read.Status.ToString());
        Assert.Null(read.OldAddress);
        Assert.Equal(Noon, read.FinishedAt);
        Assert.Equal((null, null), (read.ClaimId, read.ClaimedUntil));
    }

    [Fact]
    public async Task WhileTheNoticeWaitsForItsNextTryTheOldAddressIsStillThere()
    {
        var row = await database.AddEmailAsync(EmailKind.AddressChanged, Noon);
        var address = (await database.EmailAsync(row.Id)).OldAddress;
        await using var host = new EmailTestHost(database);
        host.Sender.During = _ => throw new InvalidOperationException("Planted.");

        await host.PassAsync();

        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Waiting, address), (read.Status, read.OldAddress));
        Assert.Equal(address, Assert.Single(host.Sender.Sends).Address);
    }

    [Theory]
    [InlineData("Sent")]
    [InlineData("Failed")]
    [InlineData("NotNeeded")]
    public async Task AnEndedRowIsNeverChanged(string status)
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon, email =>
        {
            email.Status = Enum.Parse<EmailStatus>(status);
            email.FinishedAt = Noon;
        });
        await using var host = new EmailTestHost(database);
        host.Clock.Advance(TimeSpan.FromDays(3));

        await host.PassAsync();

        Assert.Empty(host.Handler(EmailKind.Invitation).Asked);
        Assert.Equal(row.Version, (await database.EmailAsync(row.Id)).Version);
    }

    // The other copy has ended the row, so this one changes nothing, whatever it found.
    [Theory]
    [InlineData("sends")]
    [InlineData("fails")]
    [InlineData("not needed")]
    public async Task ASlowCopyDoesNotChangeARowThatAnotherCopyHasEnded(string slow)
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        async Task EndItElsewhere()
        {
            await using var context = database.Open();
            await context.WaitingEmails.Where(email => email.Id == row.Id).ExecuteUpdateAsync(
                set => set
                    .SetProperty(email => email.Status, EmailStatus.Failed)
                    .SetProperty(email => email.ClaimId, (Guid?)null),
                Cancel);
        }

        if (slow == "not needed")
        {
            host.Handler(EmailKind.Invitation).Answer = async _ =>
            {
                await EndItElsewhere();
                return null;
            };
        }
        else
        {
            host.Sender.During = async _ =>
            {
                await EndItElsewhere();
                if (slow == "fails")
                {
                    throw new InvalidOperationException("Planted.");
                }
            };
        }

        await host.PassAsync();

        var read = await database.EmailAsync(row.Id);
        // The try that this copy counted is not taken off.
        Assert.Equal((EmailStatus.Failed, 1, (DateTimeOffset?)null), (read.Status, read.Tries, read.FinishedAt));
    }

    private static void NotNeeded(EmailTestHost host, string kind) =>
        host.Handler(kind).Answer = _ => Task.FromResult<AddressedEmail?>(null);
}
