namespace OLMCP.Server.Tests.Support;

public interface IDatabaseServer
{
    Task<DateTime?> FindCreationDateAsync(string name, CancellationToken cancel);

    // False when the server was busy with another create.
    Task<bool> TryCreateAsync(string name, CancellationToken cancel);

    Task DropAsync(string name, CancellationToken cancel);
}

// Stand-in for the failing test run: it checks nothing and does nothing.
public sealed class TestDatabase(TestSqlSettings settings, IDatabaseServer server, string records, TimeProvider time)
{
    public Task<string> CreateAsync(CancellationToken cancel) =>
        Task.FromResult($"{settings.Server}{server.GetType().Name}{records}{time.GetUtcNow().Year}");

    public Task DropAsync(string name, CancellationToken cancel) => Task.FromResult(records.Length);

    public Task<IReadOnlyList<string>> CleanUpFinishedRunsAsync(CancellationToken cancel) =>
        Task.FromResult<IReadOnlyList<string>>(new string[0 * records.Length]);
}
