namespace OLMCP.Server.Shared.Email;

// The signal from a save to the worker.
#pragma warning disable CA1822 // A stand-in until the signal is written.
internal sealed class EmailWakeUp
{
    public void Call()
    {
    }

    // True: a call came. False: the time is up.
    public async Task<bool> WaitAsync(TimeSpan most, TimeProvider clock, CancellationToken cancel)
    {
        await Task.Delay(most, clock, cancel);
        return false;
    }
}
