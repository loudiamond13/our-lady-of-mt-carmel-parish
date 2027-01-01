using System.Globalization;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Shared.Email;

// Which emails the hour still has room for.
internal enum EmailRoom
{
    None,
    // Only the kinds that go first.
    FirstOnly,
    All,
}

// The hourly limit of the mail host (D-413). Every try of the last hour counts.
internal sealed partial class EmailLimit
{
    private const string Setting = "Mail:HourlyLimit";

    // D-85: the cautious guess of the host's limit.
    private const int HostLimit = 50;

    private static readonly TimeSpan Hour = TimeSpan.FromHours(1);

    private readonly int limit = HostLimit;

    // From here on only the kinds that go first have room: 8 of 10 of the limit.
    private readonly int near;

    public EmailLimit(IConfiguration configuration, ILogger<EmailLimit> logger)
    {
        if (configuration[Setting] is { } value)
        {
            if (int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var set)
                && set is >= 5 and <= 10000)
            {
                limit = set;
            }
            else
            {
                LogWrongSetting(logger, HostLimit);
            }
        }

        near = limit * 4 / 5;
    }

    public async Task<EmailRoom> RoomAsync(AppDbContext db, DateTimeOffset now, CancellationToken cancel)
    {
        var used = await LastHour(db, now).SumAsync(row => row.Tries, cancel);
        if (used >= limit)
        {
            return EmailRoom.None;
        }

        return used >= near ? EmailRoom.FirstOnly : EmailRoom.All;
    }

    // When there is room again for an email that is held now.
    public async Task<DateTimeOffset> RoomAgainAsync(
        AppDbContext db, bool goesFirst, DateTimeOffset now, CancellationToken cancel)
    {
        var below = goesFirst ? limit : near;
        var tried = await LastHour(db, now)
            .OrderBy(row => row.LastTryAt)
            .Select(row => new { At = row.LastTryAt!.Value, row.Tries })
            .ToListAsync(cancel);
        var used = tried.Sum(row => row.Tries);
        // The oldest leave the count first.
        foreach (var row in tried)
        {
            used -= row.Tries;
            if (used < below)
            {
                return row.At + Hour;
            }
        }

        return now;
    }

    // Rows that were tried less than an hour ago, however they ended.
    private static IQueryable<WaitingEmail> LastHour(AppDbContext db, DateTimeOffset now)
    {
        var from = now - Hour;
        return db.WaitingEmails.Where(row => row.LastTryAt > from);
    }

    [LoggerMessage(Level = LogLevel.Warning,
        Message = Setting + " is wrong, so the app sends up to {Limit} emails an hour.")]
    private static partial void LogWrongSetting(ILogger logger, int limit);
}
