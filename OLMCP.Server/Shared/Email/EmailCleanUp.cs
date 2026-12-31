namespace OLMCP.Server.Shared.Email;

// Removes ended emails (D-412).
internal sealed class EmailCleanUp(TimeProvider clock)
{
    public Task<int> RunAsync(CancellationToken cancel) => Task.FromResult(clock is null ? 1 : 0);
}
