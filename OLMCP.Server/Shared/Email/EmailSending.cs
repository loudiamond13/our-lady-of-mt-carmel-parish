using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Shared.Email;

// Sends the emails that are due, one by one. Two copies of the app may do this at once.
internal sealed class EmailSending(
    IServiceScopeFactory scopes, MailSettings settings, EmailLink link, TimeProvider clock)
{
    // Longer than a send can take, so a live claim is never taken over.
    private static readonly TimeSpan ClaimTime = TimeSpan.FromMinutes(2);

    private static readonly TimeSpan SendTime = TimeSpan.FromSeconds(8);

    private static readonly string[] First =
        [.. EmailRules.ByKind.Where(rule => rule.Value.GoesFirst).Select(rule => rule.Key)];

    // Works until nothing is due.
    public async Task RunOnceAsync(CancellationToken cancel)
    {
        // Nothing is claimed, so no try is used.
        if (!settings.MaySend)
        {
            return;
        }

        var kinds = await SendableKindsAsync();
        while (kinds.Length > 0)
        {
            var now = clock.GetUtcNow();
            if (await NextAsync(kinds, now, cancel) is not { } row)
            {
                return;
            }

            // No claim means that another copy has it.
            if (await ClaimAsync(row, now, cancel) is { } claim)
            {
                await SendAsync(row, claim, cancel);
            }
        }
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

    // One conditional update, so of two copies only one changes the row. The try is counted here,
    // so an app that stops while it sends cannot try for ever.
    private async Task<Guid?> ClaimAsync(WaitingEmail next, DateTimeOffset now, CancellationToken cancel)
    {
        var claim = Guid.NewGuid();
        var changed = await InDatabaseAsync(db => Due(db, now)
            .Where(row => row.Id == next.Id)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(row => row.ClaimId, claim)
                    .SetProperty(row => row.ClaimedUntil, now + ClaimTime)
                    .SetProperty(row => row.LastTryAt, now)
                    .SetProperty(row => row.Tries, row => row.Tries + 1),
                cancel));
        return changed == 1 ? claim : null;
    }

    // In a scope of its own, and with no open transaction.
    private async Task SendAsync(WaitingEmail row, Guid claim, CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        var handler = scope.ServiceProvider.GetServices<IEmailHandler>().Single(one => one.Kind == row.Kind);
        var sender = scope.ServiceProvider.GetRequiredService<IEmailSender>();
        using var limit = new CancellationTokenSource(SendTime, clock);
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(cancel, limit.Token);

        if (await handler.WriteAsync(row, stop.Token) is not { } written)
        {
            return;
        }

        // Also a sender that does not listen to the token is left after the time.
        await sender.SendAsync(written.Address, written.Email, stop.Token).WaitAsync(stop.Token);

        // The email has gone, so this is recorded also when the app is told to stop.
        var sentAt = clock.GetUtcNow();
        await InDatabaseAsync(db => db.WaitingEmails
            .Where(mine => mine.Id == row.Id && mine.ClaimId == claim)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(mine => mine.Status, EmailStatus.Sent)
                    .SetProperty(mine => mine.FinishedAt, sentAt)
                    .SetProperty(mine => mine.ClaimId, (Guid?)null)
                    .SetProperty(mine => mine.ClaimedUntil, (DateTimeOffset?)null),
                CancellationToken.None));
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
}
