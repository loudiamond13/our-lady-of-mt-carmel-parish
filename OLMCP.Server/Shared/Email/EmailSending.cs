namespace OLMCP.Server.Shared.Email;

internal sealed class EmailSending(TimeProvider clock)
{
    public Task RunOnceAsync(CancellationToken cancel) => Task.Delay(TimeSpan.Zero, clock, cancel);
}
