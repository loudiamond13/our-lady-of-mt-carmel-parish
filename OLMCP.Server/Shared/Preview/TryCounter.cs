namespace OLMCP.Server.Shared.Preview;

internal enum TryOutcome
{
    Right,
    Wrong,
    Closed,
}

// One count of wrong codes for everyone, in memory. It knows no visitor (D-281, D-308).
internal sealed class TryCounter(TimeProvider clock)
{
    private const int Limit = 20;
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(15);

    private readonly Lock gate = new();
    private int wrong;

    // A timestamp, so setting the server's clock does not change the wait.
    private long firstWrong;

    // The code is compared only while open, and one try at a time, so no extra try slips through.
    public TryOutcome Judge(Func<bool> isRight)
    {
        lock (gate)
        {
            if (wrong > 0 && clock.GetElapsedTime(firstWrong) >= Window)
            {
                wrong = 0;
            }

            if (wrong >= Limit)
            {
                return TryOutcome.Closed;
            }

            if (isRight())
            {
                return TryOutcome.Right;
            }

            if (wrong++ == 0)
            {
                firstWrong = clock.GetTimestamp();
            }

            return TryOutcome.Wrong;
        }
    }
}
