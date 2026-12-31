using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Shared.Email;

// Removes ended emails after 30 full days (D-412). It touches no other table.
internal sealed partial class EmailCleanUp(
    IServiceScopeFactory scopes, TimeProvider clock, ILogger<EmailCleanUp> logger)
{
    private static readonly TimeSpan Kept = TimeSpan.FromDays(30);

    // Returns how many rows it removed.
    public async Task<int> RunAsync(CancellationToken cancel)
    {
        var last = clock.GetUtcNow() - Kept;
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        // A waiting row is never removed, also not one that holds an end time.
        var removed = await db.WaitingEmails
            .Where(row => row.Status != EmailStatus.Waiting && row.FinishedAt <= last)
            .ExecuteDeleteAsync(cancel);
        if (removed > 0)
        {
            LogRemoved(logger, removed);
        }

        return removed;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Removed {Count} ended emails.")]
    private static partial void LogRemoved(ILogger logger, int count);
}
