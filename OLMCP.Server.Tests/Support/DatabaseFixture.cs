using System.Data.Common;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Tests.Support;
using Xunit;

[assembly: AssemblyFixture(typeof(DatabaseFixture))]

namespace OLMCP.Server.Tests.Support;

public sealed record TemporaryDatabase(
    string Name, string ConnectionString, TestDatabase Guard, IReadOnlyList<string> LeftInPlace);

// One temporary database for the whole run. It is made when the first test asks for it,
// so the tests that need no database run with no server.
public sealed class DatabaseFixture : IAsyncDisposable
{
    private readonly Lazy<Task<TemporaryDatabase>> database;
    private TemporaryDatabase? made;

    public DatabaseFixture() => database = new(PrepareAsync);

    public Task<TemporaryDatabase> DatabaseAsync() => database.Value;

    public async ValueTask DisposeAsync()
    {
        if (made is not null)
        {
            // Not cancelled with the run: the database is removed also then.
            await WithoutServerWords(() => made.Guard.DropAsync(made.Name, CancellationToken.None));
        }
    }

    private async Task<TemporaryDatabase> PrepareAsync()
    {
        var cancel = TestContext.Current.CancellationToken;
        var settings = TestSqlSettings.Load();
        var guard = new TestDatabase(settings);

        await WithoutServerWords(async () =>
        {
            var left = await guard.CleanUpFinishedRunsAsync(cancel);
            var name = await guard.CreateAsync(cancel);
            made = new(name, settings.For(name), guard, left);

            var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(made.ConnectionString);
            await using var context = new AppDbContext(options.Options);
            await context.Database.MigrateAsync(cancel);
        });

        return made!;
    }

    // A server error can name the server or the Windows user, so only its number is passed on.
    internal static async Task WithoutServerWords(Func<Task> work)
    {
        try
        {
            await work();
        }
        catch (Exception error) when (Chain(error).Any(cause => cause is DbException))
        {
            var number = Chain(error).OfType<SqlException>().FirstOrDefault()?.Number;
            throw new InvalidOperationException(
                $"A call to the test server failed (SQL error {number}). Check TestSql:Server and that the server runs.");
        }
    }

    private static IEnumerable<Exception> Chain(Exception error)
    {
        for (var cause = error; cause is not null; cause = cause.InnerException)
        {
            yield return cause;
        }
    }
}
