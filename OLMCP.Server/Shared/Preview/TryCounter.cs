namespace OLMCP.Server.Shared.Preview;

internal enum TryOutcome
{
    Right,
    Wrong,
    Closed,
}

// Not built yet: the shape only, so the tests compile and fail.
internal sealed class TryCounter(TimeProvider clock)
{
    public TryOutcome Judge(Func<bool> isRight) => isRight() && clock is not null ? TryOutcome.Right : TryOutcome.Wrong;
}
