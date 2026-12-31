using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Shared.Preview;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Preview;

// D-281, D-308: 20 wrong tries for everyone together, then a wait until 15 minutes after the first one.
public sealed class TryCounterTests
{
    private static readonly TimeSpan OneMinute = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan FifteenMinutes = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan OneTick = TimeSpan.FromTicks(1);

    private readonly FakeTimeProvider time = new(new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero));
    private readonly TryCounter counter;

    public TryCounterTests() => counter = new(time);

    [Fact]
    public void NineteenWrongTriesLeaveTheFormOpenAndTheTwentiethClosesIt()
    {
        Wrong(19);
        Assert.Equal(TryOutcome.Right, Right());

        // The twentieth is still answered. The one after it is not.
        Wrong(1);

        Assert.Equal(TryOutcome.Closed, counter.Judge(() => false));
    }

    [Fact]
    public void ClosedRefusesARightTryWithoutLookingAtIt()
    {
        Wrong(20);
        var looked = false;

        var outcome = counter.Judge(() => looked = true);

        Assert.Equal(TryOutcome.Closed, outcome);
        Assert.False(looked);
    }

    [Fact]
    public void TheWaitEndsFifteenMinutesAfterTheFirstWrongTry()
    {
        Wrong(1);
        time.Advance(10 * OneMinute);
        Wrong(19);

        time.Advance((5 * OneMinute) - OneTick);
        Assert.Equal(TryOutcome.Closed, Right());

        time.Advance(OneTick);
        Assert.Equal(TryOutcome.Right, Right());
    }

    [Fact]
    public void AfterTheWaitTheCountIsZero()
    {
        Wrong(20);
        time.Advance(FifteenMinutes);

        Wrong(20);

        Assert.Equal(TryOutcome.Closed, Right());
    }

    [Fact]
    public void WrongTriesThatDidNotCloseItAreForgottenAfterFifteenMinutes()
    {
        Wrong(19);
        time.Advance(FifteenMinutes);

        Wrong(19);

        Assert.Equal(TryOutcome.Right, Right());
    }

    [Fact]
    public void ARightTryDoesNotCountAndDoesNotSetTheCountBack()
    {
        for (var repeat = 0; repeat < 100; repeat++)
        {
            Assert.Equal(TryOutcome.Right, Right());
        }

        Wrong(10);
        Assert.Equal(TryOutcome.Right, Right());
        Wrong(10);

        Assert.Equal(TryOutcome.Closed, Right());
    }

    [Fact]
    public void ARightTryDoesNotStartTheFifteenMinutes()
    {
        Assert.Equal(TryOutcome.Right, Right());
        time.Advance(10 * OneMinute);
        Wrong(20);

        time.Advance(5 * OneMinute);

        Assert.Equal(TryOutcome.Closed, Right());
    }

    [Fact]
    public void TriesWhileClosedDoNotMakeTheWaitLonger()
    {
        Wrong(20);
        for (var minute = 1; minute < 15; minute++)
        {
            time.Advance(OneMinute);
            Assert.Equal(TryOutcome.Closed, counter.Judge(() => false));
            Assert.Equal(TryOutcome.Closed, Right());
        }

        time.Advance(OneMinute);

        Assert.Equal(TryOutcome.Right, Right());
    }

    [Fact]
    public void SettingTheServersClockDoesNotChangeTheWait()
    {
        var server = new ServerClock();
        var onServer = new TryCounter(server);
        for (var number = 0; number < 20; number++)
        {
            onServer.Judge(() => false);
        }

        server.Date = server.Date.AddHours(1);
        Assert.Equal(TryOutcome.Closed, onServer.Judge(() => true));

        server.Date = server.Date.AddHours(-2);
        server.Running = FifteenMinutes;
        Assert.Equal(TryOutcome.Right, onServer.Judge(() => true));
    }

    [Fact]
    public void AHundredTriesAtTheSameTimeNeverLetMoreThanTwentyThrough()
    {
        const int Tries = 100;
        var outcomes = new TryOutcome[Tries];
        var looked = 0;
        using var start = new Barrier(Tries);
        var threads = Enumerable.Range(0, Tries).Select(number => new Thread(() =>
        {
            start.SignalAndWait();
            outcomes[number] = counter.Judge(() =>
            {
                Interlocked.Increment(ref looked);
                // Slow, so that tries overlap.
                Thread.Sleep(1);
                return false;
            });
        })).ToList();

        threads.ForEach(thread => thread.Start());
        threads.ForEach(thread => thread.Join());

        Assert.Equal(20, looked);
        Assert.Equal(20, outcomes.Count(outcome => outcome == TryOutcome.Wrong));
        Assert.Equal(80, outcomes.Count(outcome => outcome == TryOutcome.Closed));
    }

    private void Wrong(int tries)
    {
        for (var number = 0; number < tries; number++)
        {
            Assert.Equal(TryOutcome.Wrong, counter.Judge(() => false));
        }
    }

    private TryOutcome Right() => counter.Judge(() => true);

    // As on a real server: the date can be set, and the time the machine has run does not move with it.
    // The fake clock of the other tests moves both together.
    private sealed class ServerClock : TimeProvider
    {
        public DateTimeOffset Date { get; set; } = new(2027, 1, 1, 0, 0, 0, TimeSpan.Zero);

        public TimeSpan Running { get; set; }

        public override long TimestampFrequency => TimeSpan.TicksPerSecond;

        public override DateTimeOffset GetUtcNow() => Date;

        public override long GetTimestamp() => Running.Ticks;
    }
}
