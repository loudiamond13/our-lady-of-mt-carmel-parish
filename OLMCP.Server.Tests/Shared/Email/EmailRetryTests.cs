using System.Globalization;
using System.Security.Cryptography;
using System.Text.Json;
using MailKit.Planted;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// A failed email is tried a few times and then given up.
public sealed class EmailRetryTests(OwnDatabase database) : IClassFixture<OwnDatabase>, IAsyncLifetime
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => await database.ClearEmailsAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    // Written by hand from D-410 and D-426: the minute of each try.
    [Theory]
    [InlineData(EmailKind.SignInCode, new[] { 0, 1, 4 })]
    [InlineData(EmailKind.Reset, new[] { 0, 1, 4 })]
    [InlineData(EmailKind.ConfirmAddress, new[] { 0, 1, 4 })]
    [InlineData(EmailKind.Invitation, new[] { 0, 5, 60, 360, 1440 })]
    [InlineData(EmailKind.AddressChanged, new[] { 0, 5, 60, 360, 1440 })]
    [InlineData(EmailKind.PaymentDetailsChanged, new[] { 0, 5, 60, 360, 1440 })]
    public async Task EachKindIsTriedAtItsTimesAndThenMarkedAsFailed(string kind, int[] minutes)
    {
        var row = await database.AddEmailAsync(kind, Noon);
        await using var host = new EmailTestHost(database);
        host.Sender.During = _ => throw new InvalidOperationException("Planted.");

        for (var number = 1; number <= minutes.Length; number++)
        {
            if (number > 1)
            {
                host.Clock.SetUtcNow(Noon.AddMinutes(minutes[number - 1]).AddTicks(-1));
                await PassWithoutError(host);
                Assert.Equal(number - 1, host.Sender.Sends.Count);
                host.Clock.Advance(TimeSpan.FromTicks(1));
            }

            await PassWithoutError(host);

            Assert.Equal(number, host.Sender.Sends.Count);
            var read = await database.EmailAsync(row.Id);
            var status = number == minutes.Length ? EmailStatus.Failed : EmailStatus.Waiting;
            Assert.Equal((number, status), (read.Tries, read.Status));
            Assert.Equal((null, null), (read.ClaimId, read.ClaimedUntil));
        }

        Assert.Equal(Noon.AddMinutes(minutes[^1]), (await database.EmailAsync(row.Id)).FinishedAt);
        host.Clock.Advance(TimeSpan.FromMinutes(1));
        await PassWithoutError(host);
        Assert.Equal(minutes.Length, host.Sender.Sends.Count);
    }

    [Fact]
    public async Task TheTryAfterAFailedOneSendsContentThatWasWrittenAnew()
    {
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);
        host.Sender.During = _ => throw new InvalidOperationException("Planted.");
        await PassWithoutError(host);
        var waiting = await database.EmailAsync(row.Id);
        Assert.Equal(
            (EmailStatus.Waiting, 1, Noon.AddMinutes(1), (DateTimeOffset?)null),
            (waiting.Status, waiting.Tries, waiting.NextTryAt, waiting.FinishedAt));

        host.Sender.During = null;
        host.Clock.Advance(TimeSpan.FromMinutes(1));
        await PassWithoutError(host);

        Assert.Equal(
            [$"{row.Id} writing 1", $"{row.Id} writing 2"], host.Sender.Sends.Select(sent => sent.Email.Subject));
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Sent, 2), (read.Status, read.Tries));
    }

    [Fact]
    public async Task AHandlerThatFailsUsesATryLikeASenderThatFails()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        host.Handler(EmailKind.Invitation).Answer = _ => throw new InvalidOperationException("Planted.");

        await PassWithoutError(host);

        Assert.Empty(host.Sender.Sends);
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Waiting, 1, Noon.AddMinutes(5)), (read.Status, read.Tries, read.NextTryAt));
        Assert.Equal((null, null), (read.ClaimId, read.ClaimedUntil));
    }

    [Fact]
    public async Task OneEmailThatFailsDoesNotStopTheNextOne()
    {
        var first = await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-1));
        var second = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        var calls = 0;
        host.Sender.During = _ => ++calls == 1 ? throw new InvalidOperationException("Planted.") : Task.CompletedTask;

        await PassWithoutError(host);

        Assert.Equal(EmailStatus.Waiting, (await database.EmailAsync(first.Id)).Status);
        Assert.Equal(EmailStatus.Sent, (await database.EmailAsync(second.Id)).Status);
    }

    [Fact]
    public async Task AnEmailLeftByAnAppThatStoppedIsTakenAgainAfterTwoMinutes()
    {
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon, email => LeftBehind(email, tries: 1));
        await using var host = new EmailTestHost(database);
        host.Clock.SetUtcNow(Noon.AddMinutes(2).AddTicks(-1));
        await PassWithoutError(host);
        Assert.Empty(host.Sender.Sends);

        host.Clock.Advance(TimeSpan.FromTicks(1));
        await PassWithoutError(host);

        Assert.Single(host.Sender.Sends);
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Sent, 2), (read.Status, read.Tries));
    }

    [Fact]
    public async Task WhenTheLastTryWasNotRecordedTheEmailFailsAndIsNotSentAgain()
    {
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon, email => LeftBehind(email, tries: 3));
        await using var host = new EmailTestHost(database);
        host.Clock.SetUtcNow(Noon.AddMinutes(2));

        await PassWithoutError(host);

        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Failed, 3), (read.Status, read.Tries));
        Assert.Equal((Noon, Noon.AddMinutes(2)), (read.LastTryAt, read.FinishedAt));
        Assert.Equal((null, null), (read.ClaimId, read.ClaimedUntil));
        Assert.Empty(host.Sender.Sends);
        Assert.Empty(host.Handler(EmailKind.SignInCode).Asked);
        var entry = Assert.Single(host.Logs.Entries, logged => logged.Level == LogLevel.Error);
        Assert.Contains(
            "its last try was not recorded, so the email may have gone", entry.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task ASenderThatNeverAnswersIsLeftAfterEightSecondsAndTheTryCountsAsFailed()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        var started = new TaskCompletionSource<CancellationToken>(TaskCreationOptions.RunContinuationsAsynchronously);
        // It does not listen to the token either.
        host.Sender.During = token =>
        {
            started.SetResult(token);
            return new TaskCompletionSource().Task;
        };
        var pass = host.PassAsync();
        var sending = await started.Task.WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        host.Clock.Advance(TimeSpan.FromSeconds(8) - TimeSpan.FromTicks(1));
        Assert.False(sending.IsCancellationRequested);
        host.Clock.Advance(TimeSpan.FromTicks(1));
        var error = await Record.ExceptionAsync(() => pass.WaitAsync(TimeSpan.FromSeconds(30), Cancel));

        Assert.Null(error);
        Assert.True(sending.IsCancellationRequested);
        var read = await database.EmailAsync(row.Id);
        Assert.Equal(
            (EmailStatus.Waiting, 1, Noon.AddSeconds(8).AddMinutes(5)), (read.Status, read.Tries, read.NextTryAt));
        Assert.Null(read.ClaimId);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task AnEmailThatTheServerTookIsMarkedAsSentAlsoWhenTheSenderDoesNotReturnInTime(bool appStops)
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(Cancel);
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        host.Sender.TakesItFirst = true;
        // It does not listen to the token.
        host.Sender.During = _ =>
        {
            started.SetResult();
            return new TaskCompletionSource().Task;
        };
        var pass = host.RunOnceAsync(stop.Token);
        await started.Task.WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        if (appStops)
        {
            await stop.CancelAsync();
        }
        else
        {
            host.Clock.Advance(TimeSpan.FromSeconds(8));
        }

        var error = await Record.ExceptionAsync(() => pass.WaitAsync(TimeSpan.FromSeconds(30), Cancel));

        // An app that is told to stop ends the pass, but only after the email is recorded.
        Assert.Equal(appStops, error is OperationCanceledException);
        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Sent, 1), (read.Status, read.Tries));
        Assert.Null(read.ClaimId);
        Assert.DoesNotContain("failed", string.Join('\n', host.LogFiles.Lines()), StringComparison.Ordinal);
    }

    [Fact]
    public async Task AHandlerThatNeverAnswersIsLeftAfterEightSecondsAndTheOtherEmailsStillGo()
    {
        var code = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        var invitation = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var never = new TaskCompletionSource<AddressedEmail?>(TaskCreationOptions.RunContinuationsAsynchronously);
        // It does not listen to the token either.
        host.Handler(EmailKind.SignInCode).Answer = _ =>
        {
            started.SetResult();
            return never.Task;
        };
        var pass = host.PassAsync();
        await started.Task.WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        host.Clock.Advance(TimeSpan.FromSeconds(8));
        var error = await Record.ExceptionAsync(() => pass.WaitAsync(TimeSpan.FromSeconds(30), Cancel));

        Assert.Null(error);
        var read = await database.EmailAsync(code.Id);
        Assert.Equal(
            (EmailStatus.Waiting, 1, Noon.AddSeconds(8).AddMinutes(1)), (read.Status, read.Tries, read.NextTryAt));
        Assert.Null(read.ClaimId);
        Assert.Equal(EmailStatus.Sent, (await database.EmailAsync(invitation.Id)).Status);
        Assert.Single(host.Sender.Sends);
        never.SetCanceled(Cancel);
    }

    [Fact]
    public async Task TwoHandlersOfOneKindCostThatRowATryAndTheOtherEmailsStillGo()
    {
        var code = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        var invitation = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(
            database, handlers: [new(EmailKind.SignInCode), new(EmailKind.SignInCode), new(EmailKind.Invitation)]);

        await PassWithoutError(host);

        var read = await database.EmailAsync(code.Id);
        Assert.Equal((EmailStatus.Waiting, 1, Noon.AddMinutes(1)), (read.Status, read.Tries, read.NextTryAt));
        Assert.Null(read.ClaimId);
        Assert.Equal(EmailStatus.Sent, (await database.EmailAsync(invitation.Id)).Status);
        Assert.Single(host.Sender.Sends);
    }

    [Fact]
    public async Task ASenderThatCannotBeMadeCostsThatRowATryAndTheNextEmailGoes()
    {
        var first = await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-1));
        var second = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        var sender = new PlantedSender();
        var made = 0;
        // The first is made to see whether there is a sender at all, the second for the first email.
        await using var host = new EmailTestHost(database, more: services =>
        {
            services.RemoveAll<IEmailSender>();
            services.AddTransient<IEmailSender>(
                _ => ++made == 2 ? throw new InvalidOperationException("Planted.") : sender);
        });

        await PassWithoutError(host);

        var read = await database.EmailAsync(first.Id);
        Assert.Equal((EmailStatus.Waiting, 1, Noon.AddMinutes(5)), (read.Status, read.Tries, read.NextTryAt));
        Assert.Equal(EmailStatus.Sent, (await database.EmailAsync(second.Id)).Status);
        Assert.Single(sender.Sends);
    }

    [Fact]
    public async Task WhenTheAppIsToldToStopWhileSendingTheRowStaysClaimedAndNothingIsLogged()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(Cancel);
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        host.Sender.During = async token =>
        {
            started.SetResult();
            await Task.Delay(Timeout.InfiniteTimeSpan, token);
        };
        var pass = host.RunOnceAsync(stop.Token);
        await started.Task.WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        await stop.CancelAsync();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => pass.WaitAsync(TimeSpan.FromSeconds(30), Cancel));

        var read = await database.EmailAsync(row.Id);
        Assert.Equal((EmailStatus.Waiting, 1, Noon), (read.Status, read.Tries, read.NextTryAt));
        Assert.Equal(Noon.AddMinutes(2), read.ClaimedUntil);
        Assert.NotNull(read.ClaimId);
        Assert.DoesNotContain(host.Logs.Entries, entry => entry.Level >= LogLevel.Warning);
    }

    [Fact]
    public async Task AnEmailThatHasGoneIsRecordedAlsoWhenTheAppIsToldToStop()
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        await using var host = new EmailTestHost(database);
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(Cancel);
        host.Sender.During = _ =>
        {
            stop.Cancel();
            return Task.CompletedTask;
        };

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => host.RunOnceAsync(stop.Token));

        Assert.Equal(EmailStatus.Sent, (await database.EmailAsync(row.Id)).Status);
    }

    // Also an error that is not of the mail library, whose words the log cleaner would keep.
    [Theory]
    [InlineData(true, "PlantedSendException")]
    [InlineData(false, "InvalidOperationException")]
    public async Task TheLogOfAFailedEmailHoldsIdsAndTheTypeOfTheErrorAndNothingPrivate(bool mail, string type)
    {
        var code = RandomNumberGenerator.GetInt32(100_000, 1_000_000).ToString(CultureInfo.InvariantCulture);
        var link = $"{Site}/reset#{Guid.NewGuid():N}";
        const string Words = "the mailbox of this parishioner is full";
        var message = $"Refused {PlantedHandler.Address} with code {code} and link {link}: {Words}.";
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var host = new EmailTestHost(database);
        host.Handler(EmailKind.SignInCode).Answer = _ => Task.FromResult<AddressedEmail?>(
            new(PlantedHandler.Address, new("Your code", $"{code} {link}", $"<p>{code} {link}</p>")));
        host.Sender.During = _ => throw (mail ? new PlantedSendException(message) : new InvalidOperationException(message));

        foreach (var minute in new[] { 0, 1, 4 })
        {
            host.Clock.SetUtcNow(Noon.AddMinutes(minute));
            await PassWithoutError(host);
        }

        var lines = host.LogFiles.Lines();
        var entries = lines.Select(line => JsonDocument.Parse(line).RootElement)
            .Where(entry => Text(entry, "SourceContext") == typeof(EmailSending).FullName)
            .ToList();
        Assert.Equal(["Warning", "Warning", "Error"], entries.Select(entry => Text(entry, "@l")));
        Assert.All(entries.Index(), pair =>
        {
            var (index, entry) = pair;
            Assert.Equal(
                (row.Id.ToString(), EmailKind.SignInCode, row.AccountId.ToString(), type),
                (Text(entry, "RowId"), Text(entry, "Kind"), Text(entry, "AccountId"), Text(entry, "ErrorType")));
            Assert.Equal(index + 1, entry.GetProperty("Tries").GetInt32());
            Assert.False(entry.TryGetProperty("@x", out _));
        });
        var written = string.Join('\n', lines);
        Assert.All(
            [PlantedHandler.Address, "maria.santos", code, link, Words],
            secret => Assert.DoesNotContain(secret, written, StringComparison.Ordinal));
        Assert.All(host.Logs.Entries, entry => Assert.Null(entry.Error));
        // D-411: it is not an audit entry.
        await using var context = database.Open();
        Assert.Empty(await context.AuditEntries.ToListAsync(Cancel));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task WhenAnotherCopyTookTheRowOverNothingIsRecordedAndTheLogSaysSo(bool sendFails)
    {
        var row = await database.AddEmailAsync(EmailKind.Invitation, Noon);
        var other = Guid.NewGuid();
        await using var host = new EmailTestHost(database);
        host.Sender.During = async _ =>
        {
            await using var context = database.Open();
            await context.WaitingEmails.Where(email => email.Id == row.Id)
                .ExecuteUpdateAsync(set => set.SetProperty(email => email.ClaimId, other), Cancel);
            if (sendFails)
            {
                throw new InvalidOperationException("Planted.");
            }
        };

        await PassWithoutError(host);

        var read = await database.EmailAsync(row.Id);
        Assert.Equal(
            (EmailStatus.Waiting, 1, Noon, (Guid?)other, (DateTimeOffset?)null),
            (read.Status, read.Tries, read.NextTryAt, read.ClaimId, read.FinishedAt));
        var entry = Assert.Single(host.Logs.Entries, logged => logged.Level >= LogLevel.Warning);
        Assert.Contains("took over", entry.Message, StringComparison.Ordinal);
    }

    // What an app leaves when it stops while it sends.
    private static void LeftBehind(WaitingEmail email, int tries)
    {
        email.Tries = tries;
        email.LastTryAt = Noon;
        email.ClaimId = Guid.NewGuid();
        email.ClaimedUntil = Noon.AddMinutes(2);
    }

    // A failed email is not an error of the pass.
    private static async Task PassWithoutError(EmailTestHost host) =>
        Assert.Null(await Record.ExceptionAsync(host.PassAsync));

    private static string? Text(JsonElement entry, string name) =>
        entry.TryGetProperty(name, out var value) ? value.ToString() : null;
}
