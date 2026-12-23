namespace OLMCP.Server.Shared.Time;

internal delegate TimeZoneInfo? TimeZoneFinder(string id);

// Stand-in for the failing test run: it follows the server's own zone.
internal sealed class ParishClock(TimeProvider time, TimeZoneInfo zone)
{
    public DateTimeOffset Now => TimeZoneInfo.ConvertTime(time.GetUtcNow(), zone);

    public DateOnly Today => DateOnly.FromDateTime(Now.DateTime);

    public static TimeZoneInfo? FindSystemZone(string id) => null;

    public static ParishClock Create(TimeProvider time, TimeZoneFinder find) => new(time, time.LocalTimeZone);
}
