using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Shared.Email;

// Sends the emails that are due, one by one. Two copies of the app may do this at once.
internal sealed partial class EmailSending(
    IServiceScopeFactory scopes, MailSettings settings, EmailLink link, EmailLimit limit, TimeProvider clock,
    ILogger<EmailSending> logger)
{
    // Longer than a send can take, so a live claim is never taken over.
    private static readonly TimeSpan ClaimTime = TimeSpan.FromMinutes(2);

    private static readonly TimeSpan SendTime = TimeSpan.FromSeconds(8);

    private static readonly string[] First =
        [.. EmailRules.ByKind.Where(rule => rule.Value.GoesFirst).Select(rule => rule.Key)];

    // Works until nothing is due, or until the hourly limit holds the rest. The time is the earliest
    // at which another pass can send: a next try, the end of a claim or new room. Null: none is known.
    public async Task<DateTimeOffset?> RunOnceAsync(CancellationToken cancel)
    {
        // Nothing is claimed, so no try is used.
        if (!settings.MaySend)
        {
            return null;
        }

        var kinds = await SendableKindsAsync();
        while (kinds.Length > 0)
        {
            var now = clock.GetUtcNow();
            // Asked before each claim (D-413).
            var room = await InDatabaseAsync(db => limit.RoomAsync(db, now, cancel));
            string[] open = room switch
            {
                EmailRoom.All => kinds,
                EmailRoom.FirstOnly => [.. kinds.Where(kind => First.Contains(kind))],
                _ => [],
            };
            if (await NextAsync(open, now, cancel) is not { } row)
            {
                var held = await HeldUntilAsync([.. kinds.Except(open)], now, cancel);
                // The smaller one. A missing time does not count.
                return new[] { held, await FreeLaterAsync(kinds, now, cancel) }.Min();
            }

            // A row with no try left: its last try was never recorded, because the app stopped or the database
            // was lost. The email may have gone.
            var spent = row.Tries >= EmailRules.ByKind[row.Kind].Tries;
            // No claim means that another copy has it.
            if (await ClaimAsync(row, now, newTry: !spent, cancel) is not { } claim)
            {
                continue;
            }

            if (!spent)
            {
                await SendAsync(row, claim, cancel);
            }
            else if (await EndAsync(row, claim, EmailStatus.Failed))
            {
                LogLastTryNotRecorded(logger, row.Id, row.Kind, row.AccountId, row.Tries);
            }
        }

        return null;
    }

    // Why emails cannot go, as a sentence for the log. Null: nothing stands in their way.
    public async Task<string?> WhyHeldAsync()
    {
        if (!settings.MaySend)
        {
            return settings.WhyNot;
        }

        await using var scope = scopes.CreateAsyncScope();
        if (scope.ServiceProvider.GetService<IEmailSender>() is null)
        {
            return "The app has no part that sends email, so emails wait.";
        }

        return !link.Ready && scope.ServiceProvider.GetServices<IEmailHandler>()
            .Any(handler => EmailRules.ByKind.TryGetValue(handler.Kind, out var rule) && rule.NeedsLink)
            ? "Site:Address is missing or wrong, so emails with a link wait."
            : null;
    }

    // The other kinds stay waiting: no sender, no handler, or a link that cannot be made yet.
    private async Task<string[]> SendableKindsAsync()
    {
        await using var scope = scopes.CreateAsyncScope();
        if (scope.ServiceProvider.GetService<IEmailSender>() is null)
        {
            return [];
        }

        return [.. scope.ServiceProvider.GetServices<IEmailHandler>()
            .Select(handler => handler.Kind)
            .Where(kind => EmailRules.ByKind.TryGetValue(kind, out var rule) && (link.Ready || !rule.NeedsLink))];
    }

    private Task<WaitingEmail?> NextAsync(string[] kinds, DateTimeOffset now, CancellationToken cancel) =>
        InDatabaseAsync(db => Due(db, now)
            .AsNoTracking()
            .Where(row => kinds.Contains(row.Kind))
            .OrderByDescending(row => First.Contains(row.Kind))
            .ThenBy(row => row.NextTryAt)
            .ThenBy(row => row.CreatedAt)
            .ThenBy(row => row.Id)
            .FirstOrDefaultAsync(cancel));

    // When there is room for a due email that only the limit holds. Null: it holds none.
    private Task<DateTimeOffset?> HeldUntilAsync(string[] held, DateTimeOffset now, CancellationToken cancel) =>
        InDatabaseAsync<DateTimeOffset?>(async db =>
        {
            var due = await Due(db, now)
                .Where(row => held.Contains(row.Kind))
                .Select(row => row.Kind)
                .Distinct()
                .ToListAsync(cancel);
            return due.Count == 0
                ? null
                : await limit.RoomAgainAsync(db, due.Exists(kind => First.Contains(kind)), now, cancel);
        });

    // The first time after now at which an email of these kinds is free: its next try has come and
    // no other copy holds it. What is free now is sent or held above, so it is not asked for here.
    private Task<DateTimeOffset?> FreeLaterAsync(string[] kinds, DateTimeOffset now, CancellationToken cancel) =>
        InDatabaseAsync(db => db.WaitingEmails
            .Where(row => row.Status == EmailStatus.Waiting && kinds.Contains(row.Kind)
                && (row.NextTryAt > now || row.ClaimedUntil > now))
            .MinAsync(row => row.ClaimedUntil > row.NextTryAt ? row.ClaimedUntil : row.NextTryAt, cancel));

    // One conditional update, so of two copies only one changes the row. The try is counted here,
    // so an app that stops while it sends cannot try for ever.
    private async Task<Guid?> ClaimAsync(WaitingEmail next, DateTimeOffset now, bool newTry, CancellationToken cancel)
    {
        var claim = Guid.NewGuid();
        var changed = await InDatabaseAsync(db => Due(db, now)
            .Where(row => row.Id == next.Id)
            .ExecuteUpdateAsync(
                set =>
                {
                    set.SetProperty(row => row.ClaimId, claim)
                        .SetProperty(row => row.ClaimedUntil, now + ClaimTime);
                    if (newTry)
                    {
                        set.SetProperty(row => row.LastTryAt, now)
                            .SetProperty(row => row.Tries, row => row.Tries + 1);
                    }
                },
                cancel));
        return changed == 1 ? claim : null;
    }

    // In a scope of its own, and with no open transaction. A handler or a sender that cannot be had
    // fails this try, like a send that fails.
    private async Task SendAsync(WaitingEmail row, Guid claim, CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        using var limit = new CancellationTokenSource(SendTime, clock);
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(cancel, limit.Token);

        AddressedEmail? written = null;
        var taken = false;
        try
        {
            var handler = scope.ServiceProvider.GetServices<IEmailHandler>().Single(one => one.Kind == row.Kind);
            var sender = scope.ServiceProvider.GetRequiredService<IEmailSender>();
            // Also a handler or a sender that does not listen to the token is left after the time.
            written = await handler.WriteAsync(row, stop.Token).WaitAsync(stop.Token);
            if (written is not null)
            {
                await sender.SendAsync(written.Address, written.Email, () => taken = true, stop.Token)
                    .WaitAsync(stop.Token);
            }
        }
        catch (Exception error)
        {
            // An email that the server has taken counts as sent, also when the time or the app ends during the goodbye.
            if (!taken)
            {
                // An app that is told to stop leaves the row claimed. It is taken again later.
                cancel.ThrowIfCancellationRequested();
                // Only the kind of error: its words can quote an address, a code or a link.
                // A MailSendException holds nothing but that kind.
                await FailedAsync(row, claim, error is MailSendException ? error.Message : error.GetType().Name);
                return;
            }
        }

        if (written is null)
        {
            // Nothing was sent, so this look gives its try back (D-414).
            await EndAsync(row, claim, EmailStatus.NotNeeded, triesBack: 1);
        }
        else
        {
            await EndAsync(row, claim, EmailStatus.Sent);
        }
    }

    // Waits for the next try, or gives up after the last one.
    private async Task FailedAsync(WaitingEmail row, Guid claim, string errorType)
    {
        var rule = EmailRules.ByKind[row.Kind];
        var tries = row.Tries + 1;
        if (tries < rule.Tries)
        {
            var next = clock.GetUtcNow() + rule.Waits[tries - 1];
            var waits = await RecordAsync(row, claim, set => set
                .SetProperty(mine => mine.NextTryAt, next)
                .SetProperty(mine => mine.ClaimId, (Guid?)null)
                .SetProperty(mine => mine.ClaimedUntil, (DateTimeOffset?)null));
            if (waits)
            {
                LogTryFailed(logger, row.Id, row.Kind, row.AccountId, tries, errorType);
            }
        }
        else if (await EndAsync(row, claim, EmailStatus.Failed))
        {
            LogGaveUp(logger, row.Id, row.Kind, row.AccountId, tries, errorType);
        }
    }

    // The one way a row ends. In the same update it loses its old address (D-429) and its claim.
    private Task<bool> EndAsync(WaitingEmail row, Guid claim, EmailStatus status, int triesBack = 0)
    {
        var now = clock.GetUtcNow();
        return RecordAsync(row, claim, set => set
            .SetProperty(mine => mine.Status, status)
            .SetProperty(mine => mine.FinishedAt, now)
            .SetProperty(mine => mine.Tries, mine => mine.Tries - triesBack)
            .SetProperty(mine => mine.OldAddress, (string?)null)
            .SetProperty(mine => mine.ClaimId, (Guid?)null)
            .SetProperty(mine => mine.ClaimedUntil, (DateTimeOffset?)null));
    }

    // Changes the row only while this pass still holds it. It is not cancelled with the pass,
    // so an email that has gone is recorded also when the app is told to stop.
    private async Task<bool> RecordAsync(
        WaitingEmail row, Guid claim, Action<UpdateSettersBuilder<WaitingEmail>> changes)
    {
        var changed = await InDatabaseAsync(db => db.WaitingEmails
            .Where(mine => mine.Id == row.Id && mine.ClaimId == claim)
            .ExecuteUpdateAsync(changes, CancellationToken.None));
        if (changed == 0)
        {
            LogTakenOver(logger, row.Id, row.Kind);
        }

        return changed > 0;
    }

    // Still waiting, due, and claimed by nobody.
    private static IQueryable<WaitingEmail> Due(AppDbContext db, DateTimeOffset now) =>
        db.WaitingEmails.Where(row => row.Status == EmailStatus.Waiting
            && row.NextTryAt <= now
            && (row.ClaimedUntil == null || row.ClaimedUntil <= now));

    private async Task<T> InDatabaseAsync<T>(Func<AppDbContext, Task<T>> work)
    {
        await using var scope = scopes.CreateAsyncScope();
        return await work(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    [LoggerMessage(Level = LogLevel.Warning,
        Message = "A try to send email {RowId} of kind {Kind} failed. Account {AccountId}, tries {Tries}, error {ErrorType}.")]
    private static partial void LogTryFailed(
        ILogger logger, Guid rowId, string kind, Guid? accountId, int tries, string errorType);

    [LoggerMessage(Level = LogLevel.Error,
        Message = "Email {RowId} of kind {Kind} failed for good. Account {AccountId}, tries {Tries}, error {ErrorType}.")]
    private static partial void LogGaveUp(
        ILogger logger, Guid rowId, string kind, Guid? accountId, int tries, string errorType);

    [LoggerMessage(Level = LogLevel.Error,
        Message = "Email {RowId} of kind {Kind} failed for good: its last try was not recorded, "
            + "so the email may have gone. Account {AccountId}, tries {Tries}.")]
    private static partial void LogLastTryNotRecorded(ILogger logger, Guid rowId, string kind, Guid? accountId, int tries);

    [LoggerMessage(Level = LogLevel.Warning,
        Message = "Another copy of the app took over email {RowId} of kind {Kind}, so nothing was recorded here.")]
    private static partial void LogTakenOver(ILogger logger, Guid rowId, string kind);
}
