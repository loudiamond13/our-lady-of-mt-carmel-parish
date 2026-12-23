namespace OLMCP.Server.Shared.Time;

// Finds a time zone by name, or returns nothing.
internal delegate TimeZoneInfo? TimeZoneFinder(string id);

// The parish date and time, whatever zone the server is in.
internal sealed class ParishClock(TimeProvider time, TimeZoneInfo zone)
{
    private const string ZoneName = "Asia/Manila";

    public DateTimeOffset Now => TimeZoneInfo.ConvertTime(time.GetUtcNow(), zone);

    public DateOnly Today => DateOnly.FromDateTime(Now.DateTime);

    public static TimeZoneInfo? FindSystemZone(string id) =>
        TimeZoneInfo.TryFindSystemTimeZoneById(id, out var found) ? found : null;

    // No other zone stands in for a missing one.
    public static ParishClock Create(TimeProvider time, TimeZoneFinder find) =>
        new(time, find(ZoneName) ?? throw new InvalidOperationException(
            $"The parish time zone '{ZoneName}' was not found. The app does not start without it."));
}
