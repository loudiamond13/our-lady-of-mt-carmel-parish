using OLMCP.Server.Data.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// The time that a pass gives back: when the next waiting email can go.
public sealed class EmailNextTimeTests(OwnDatabase database) : IClassFixture<OwnDatabase>, IAsyncLifetime
{
    public async ValueTask InitializeAsync() => await database.ClearEmailsAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Fact]
    public async Task AFailedSendGivesTheTimeOfItsNextTry()
    {
        await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);
        host.Sender.During = _ => throw new IOException("Planted fault.");

        var next = await host.PassAsync();

        Assert.Equal(Noon.AddMinutes(1), next);
        Assert.Single(host.Sender.Sends);
    }

    [Fact]
    public async Task OfSeveralEmailsThatWaitForLaterTheEarliestTimeIsGiven()
    {
        await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(5));
        await database.AddEmailAsync(EmailKind.Reset, Noon.AddSeconds(150));
        await using var host = new EmailTestHost(database);

        Assert.Equal(Noon.AddSeconds(150), await host.PassAsync());
        Assert.Empty(host.Sender.Sends);
    }

    [Fact]
    public async Task AnEmailThatAnotherCopyHoldsGivesTheEndOfItsClaim()
    {
        await database.AddEmailAsync(EmailKind.SignInCode, Noon, row =>
        {
            row.ClaimId = Guid.NewGuid();
            row.ClaimedUntil = Noon.AddMinutes(2);
        });
        await using var host = new EmailTestHost(database);

        Assert.Equal(Noon.AddMinutes(2), await host.PassAsync());
        Assert.Empty(host.Sender.Sends);
    }

    // A time for such an email would wake the worker again and again for nothing.
    [Theory]
    [InlineData("no handler")]
    [InlineData("no link")]
    [InlineData("no sender")]
    [InlineData("may not send")]
    public async Task AnEmailThatCannotGoGivesNoTime(string why)
    {
        await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(5));
        var settings = new Dictionary<string, string?>();
        if (why == "no link")
        {
            settings["Site:Address"] = "";
        }
        else if (why == "may not send")
        {
            settings["Mail:Port"] = "";
        }

        await using var host = new EmailTestHost(
            database,
            handlers: why == "no handler" ? [new PlantedHandler(EmailKind.SignInCode)] : null,
            withSender: why != "no sender",
            settings: settings);

        Assert.Null(await host.PassAsync());
        Assert.Empty(host.Sender.Sends);
    }

    [Fact]
    public async Task WithNothingWaitingNoTimeIsGiven()
    {
        await database.AddEmailAsync(EmailKind.SignInCode, Noon.AddMinutes(5), row =>
        {
            row.Status = EmailStatus.Failed;
            row.FinishedAt = Noon;
        });
        await using var host = new EmailTestHost(database);

        Assert.Null(await host.PassAsync());
    }

    // The hour is full until 50 minutes from now.
    [Theory]
    [InlineData(20, 20)]
    [InlineData(55, 50)]
    public async Task WithAFullHourTheEarlierOfTheNextTryAndTheNewRoomIsGiven(int nextTry, int expected)
    {
        await database.AddEmailAsync(EmailKind.SignInCode, Noon.AddMinutes(-10), row =>
        {
            row.Status = EmailStatus.Sent;
            row.Tries = 50;
            row.LastTryAt = Noon.AddMinutes(-10);
            row.FinishedAt = Noon.AddMinutes(-10);
        });
        await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await database.AddEmailAsync(EmailKind.Reset, Noon.AddMinutes(nextTry));
        await using var host = new EmailTestHost(database);

        Assert.Equal(Noon.AddMinutes(expected), await host.PassAsync());
        Assert.Empty(host.Sender.Sends);
    }
}
