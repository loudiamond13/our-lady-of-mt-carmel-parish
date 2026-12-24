using System.Globalization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Shared.Time;
using OLMCP.Server.Tests.Support;
using Serilog.Core;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Time;

public sealed class ParishClockTests
{
    private static readonly TimeSpan ManilaOffset = TimeSpan.FromHours(8);
    private static readonly DateOnly NewYear = new(2027, 1, 1);

    public static MatrixTheoryData<string, string> TimesAndServerZones => new(
        ["00:30", "04:30", "07:59", "08:00", "23:59"],
        ["America/New_York", "Pacific/Auckland", "UTC"]);

    [Theory]
    [MemberData(nameof(TimesAndServerZones))]
    public void TodayIsTheManilaDateWhereverTheServerIs(string manilaTime, string serverZone)
    {
        var clock = ClockFrom(ServerAt(NewYear, manilaTime, serverZone));

        Assert.Equal(NewYear, clock.Today);
    }

    [Theory]
    [InlineData("America/New_York")]
    [InlineData("Pacific/Auckland")]
    [InlineData("UTC")]
    public void NowIsTheManilaTimeWithItsOffset(string serverZone)
    {
        var now = ClockFrom(ServerAt(NewYear, "00:30", serverZone)).Now;

        Assert.Equal(new DateTime(2027, 1, 1, 0, 30, 0), now.DateTime);
        Assert.Equal(ManilaOffset, now.Offset);
    }

    [Fact]
    public void TheDateChangesAtMidnightInManilaAndNotAtMidnightUtc()
    {
        var time = ServerAt(NewYear.AddDays(-1), "23:59", "UTC");
        var clock = ClockFrom(time);
        Assert.Equal(NewYear.AddDays(-1), clock.Today);

        time.Advance(TimeSpan.FromMinutes(1));
        Assert.Equal(NewYear, clock.Today);

        // 07:59 to 08:00 in Manila is midnight UTC.
        time.Advance(new TimeSpan(7, 59, 0));
        Assert.Equal(NewYear, clock.Today);

        time.Advance(TimeSpan.FromMinutes(1));
        Assert.Equal(NewYear, clock.Today);
    }

    [Fact]
    public void LaterMomentsNeverGiveEarlierDates()
    {
        var time = ServerAt(NewYear.AddDays(-1), "00:00", "America/New_York");
        var clock = ClockFrom(time);
        var dates = new List<DateOnly>();

        for (var quarterHour = 0; quarterHour < 3 * 24 * 4; quarterHour++)
        {
            dates.Add(clock.Today);
            time.Advance(TimeSpan.FromMinutes(15));
        }

        Assert.Equal(dates.Order(), dates);
        Assert.Equal([NewYear.AddDays(-1), NewYear, NewYear.AddDays(1)], dates.Distinct());
    }

    [Fact]
    public void AZoneNameThatDoesNotExistGivesNothing() =>
        Assert.Null(ParishClock.FindSystemZone("Asia/No-Such-Place"));

    [Fact]
    public async Task TheAppDoesNotStartWithoutTheParishTimeZone()
    {
        var logs = new CapturedLogs();
        await using var app = App(services => services
            .AddSingleton(new TimeZoneFinder(_ => null))
            .AddSingleton<ILogEventSink>(logs));

        // Which error the test host reports depends on timing. The log does not.
        Assert.ThrowsAny<Exception>(() => app.CreateClient());

        var failure = Assert.IsType<InvalidOperationException>(
            Assert.Single(logs.Entries, entry => entry.Level == LogLevel.Critical).Error);
        Assert.Equal("The parish time zone 'Asia/Manila' was not found. The app does not start without it.", failure.Message);
        Assert.Null(failure.InnerException);
    }

    [Fact]
    public async Task TheAppHasOneParishClockOnItsRegisteredTime()
    {
        var time = ServerAt(NewYear, "00:30", "UTC");
        await using var app = App(services => services.AddSingleton<TimeProvider>(time));

        var clock = app.Services.GetRequiredService<ParishClock>();

        Assert.Equal(NewYear, clock.Today);
        Assert.Same(clock, app.Services.GetRequiredService<ParishClock>());
    }

    // A fake server: the moment is given in Manila time, the server keeps its own zone.
    private static FakeTimeProvider ServerAt(DateOnly date, string manilaTime, string serverZone)
    {
        var moment = new DateTimeOffset(date.ToDateTime(TimeOnly.Parse(manilaTime, CultureInfo.InvariantCulture)), ManilaOffset);
        var time = new FakeTimeProvider(moment.ToUniversalTime());
        time.SetLocalTimeZone(TimeZoneInfo.FindSystemTimeZoneById(serverZone));
        return time;
    }

    private static ParishClock ClockFrom(TimeProvider time) => ParishClock.Create(time, ParishClock.FindSystemZone);

    private static TestApp App(Action<IServiceCollection> replace) =>
        new(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseWebRoot(Directory.CreateDirectory(Path.Combine(AppContext.BaseDirectory, "web-root")).FullName);
            builder.ConfigureServices(replace);
        });
}
