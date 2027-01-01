using System.Data.Common;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using OLMCP.Server.Data;

namespace OLMCP.Server.Tests.Support;

public interface IDatabaseServer
{
    Task<DateTime?> FindCreationDateAsync(string name, CancellationToken cancel);

    // False when the server was busy with another create.
    Task<bool> TryCreateAsync(string name, CancellationToken cancel);

    Task DropAsync(string name, CancellationToken cancel);
}

// The only code that creates or drops a database. Another project uses the same instance,
// so a database is dropped only when a record proves that the tests made it.
public sealed partial class TestDatabase(
    TestSqlSettings settings,
    IDatabaseServer server,
    string records,
    TimeProvider time,
    Func<int, DateTime>? startTimeOf = null)
{
    private const int CreateAttempts = 5;
    private const int TurnAttempts = 600;
    private static readonly TimeSpan BusyWait = TimeSpan.FromSeconds(1);
    private static readonly TimeSpan TurnWait = TimeSpan.FromMilliseconds(100);
    private static readonly SemaphoreSlim OneCreateAtATime = new(1, 1);

    public TestDatabase(TestSqlSettings settings)
        : this(settings, new SqlDatabaseServer(settings), DatabaseRecord.DefaultFolder(), TimeProvider.System)
    {
    }

    public async Task<bool> ExistsAsync(string name, CancellationToken cancel) =>
        await server.FindCreationDateAsync(name, cancel) is not null;

    public async Task<string> CreateAsync(CancellationToken cancel)
    {
        var name = string.Create(
            CultureInfo.InvariantCulture, $"OLMCP_Test_{time.GetUtcNow():yyyyMMddHHmmss}_{Guid.NewGuid():N}");

        await OneCreateAtATime.WaitAsync(cancel);
        try
        {
            if (await server.FindCreationDateAsync(name, cancel) is not null)
            {
                throw new InvalidOperationException($"{name} already exists. It is never used again.");
            }

            // Before the create, so that a crash cannot leave a database with no record.
            var record = DatabaseRecord.ForThisProcess(name, settings.Server);
            record.Save(records);

            for (var attempt = 1; !await server.TryCreateAsync(name, cancel); attempt++)
            {
                if (attempt == CreateAttempts)
                {
                    if (await server.FindCreationDateAsync(name, cancel) is null)
                    {
                        DatabaseRecord.Delete(records, name);
                    }

                    throw new InvalidOperationException($"The server stayed busy, so {name} was not created.");
                }

                await Task.Delay(BusyWait, time, cancel);
            }

            var created = await server.FindCreationDateAsync(name, cancel)
                ?? throw new InvalidOperationException($"{name} was created but cannot be found. Ask the owner.");
            (record with { CreatedAt = created }).Save(records);
            return name;
        }
        finally
        {
            OneCreateAtATime.Release();
        }
    }

    // Adds a context's tables to a database that the record proves is ours. Returns how to reach it.
    public async Task<string> CreateTablesAsync<TContext>(
        string name, Func<DbContextOptions<TContext>, TContext> open, CancellationToken cancel)
        where TContext : DbContext
    {
        var connection = await ProvenConnectionAsync(name, cancel);
        await using var context = open(new DbContextOptionsBuilder<TContext>().UseSqlServer(connection).Options);
#pragma warning disable RS0030 // Tables only, from the model, in a database that the record proves is ours.
        await context.GetService<IRelationalDatabaseCreator>().CreateTablesAsync(cancel);
#pragma warning restore RS0030
        return connection;
    }

    // Applies the app's migrations to a database that the record proves is ours. Returns how to reach it.
    public async Task<string> MigrateAsync(string name, CancellationToken cancel)
    {
        var connection = await ProvenConnectionAsync(name, cancel);
        var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(connection).Options;
        await using var context = new AppDbContext(options);
        await context.Database.MigrateAsync(cancel);
        return connection;
    }

    // Only for a database that its record proves is ours, and that is still the one the record names.
    private async Task<string> ProvenConnectionAsync(string name, CancellationToken cancel)
    {
        var created = ProvenCreationDate(name);
        if (await server.FindCreationDateAsync(name, cancel) is not { } live || live != created)
        {
            throw new InvalidOperationException($"{name} is not the database its record names. Ask the owner.");
        }

        return settings.For(name);
    }

    public async Task DropAsync(string name, CancellationToken cancel)
    {
        var created = ProvenCreationDate(name);
        if (await server.FindCreationDateAsync(name, cancel) is { } live)
        {
            if (live != created)
            {
                throw new InvalidOperationException($"{name} was not created when its record says. Ask the owner.");
            }

            await server.DropAsync(name, cancel);

            if (await server.FindCreationDateAsync(name, cancel) is not null)
            {
                throw new InvalidOperationException($"{name} is still there after the drop.");
            }
        }

        DatabaseRecord.Delete(records, name);
    }

    // The creation date from a record that proves the tests made this database, before any connection.
    private DateTime ProvenCreationDate(string name)
    {
        // A name that fails here is not repeated: it may be another project's.
        if (!OwnName().IsMatch(name))
        {
            throw new InvalidOperationException("Not a test database name.");
        }

        var record = DatabaseRecord.Find(records, name)
            ?? throw new InvalidOperationException($"There is no record of {name}, so it is not dropped.");

        if (record.Name != name)
        {
            throw new InvalidOperationException($"The record of {name} names another database. Ask the owner.");
        }

        if (record.ServerHash != DatabaseRecord.Hash(settings.Server))
        {
            throw new InvalidOperationException($"The record of {name} is for another server. Ask the owner.");
        }

        return record.CreatedAt ?? throw new InvalidOperationException(
            $"The record of {name} has no creation date. Ask the owner about this database.");
    }

    // Drops what finished runs left behind. Returns a line for each database that was left in place.
    public async Task<IReadOnlyList<string>> CleanUpFinishedRunsAsync(CancellationToken cancel)
    {
        await using var turn = await WaitForTurnAsync(cancel);
        var left = new List<string>();
        foreach (var name in DatabaseRecord.Names(records).Where(name => OwnName().IsMatch(name)))
        {
            try
            {
                if (DatabaseRecord.Find(records, name) is { } record && !record.ProcessIsRunning(startTimeOf))
                {
                    if (await WasNeverMadeAsync(name, record, cancel))
                    {
                        // D-68: only the record is removed. There is nothing to drop.
                        DatabaseRecord.Delete(records, name);
                    }
                    else
                    {
                        await DropAsync(name, cancel);
                    }
                }
            }
            catch (Exception error) when (HasServerError(error))
            {
                // The server's own words can hold private names, so they are not passed on.
                left.Add($"{name} was not dropped: a call to the server failed.");
            }
            catch (InvalidOperationException refusal)
            {
                left.Add(refusal.Message);
            }
            catch (Exception error) when (error is JsonException or IOException or UnauthorizedAccessException)
            {
                left.Add($"The record of {name} cannot be used. Ask the owner about this database.");
            }
        }

        return left;
    }

    // A server error often arrives wrapped in another one.
    private static bool HasServerError(Exception? error) =>
        error is not null && (error is DbException || HasServerError(error.InnerException));

    // One clean up at a time, also across runs, so that two never drop the same database.
    private async Task<FileStream> WaitForTurnAsync(CancellationToken cancel)
    {
        Directory.CreateDirectory(records);
        var file = Path.Combine(records, "cleanup.lock");
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                return new FileStream(
                    file, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None, 1, FileOptions.DeleteOnClose);
            }
            // Another run has its turn. Windows can answer with either error.
            catch (Exception error) when (attempt < TurnAttempts && error is IOException or UnauthorizedAccessException)
            {
                await Task.Delay(TurnWait, cancel);
            }
        }
    }

    // True only for a sound undated record whose database the server says does not exist.
    private async Task<bool> WasNeverMadeAsync(string name, DatabaseRecord record, CancellationToken cancel) =>
        record.CreatedAt is null
        && record.Name == name
        && record.ServerHash == DatabaseRecord.Hash(settings.Server)
        && await server.FindCreationDateAsync(name, cancel) is null;

    [GeneratedRegex(@"^OLMCP_Test_[0-9]{14}_[0-9a-f]{32}\z")]
    private static partial Regex OwnName();

    // Private, so that the only way to a drop is through the checks above.
    private sealed class SqlDatabaseServer(TestSqlSettings settings) : IDatabaseServer
    {
        public async Task<DateTime?> FindCreationDateAsync(string name, CancellationToken cancel)
        {
            await using var connection = new SqlConnection(settings.For("master"));
            await connection.OpenAsync(cancel);
            using var found = await connection.GetSchemaAsync("Databases", [name], cancel);
            return found.Rows.Count == 0 ? null : (DateTime)found.Rows[0]["create_date"];
        }

        public async Task<bool> TryCreateAsync(string name, CancellationToken cancel)
        {
            await using var context = ContextFor(name);
            try
            {
#pragma warning disable RS0030 // The only allowed create: the name is new and its record is already saved.
                await context.GetService<IRelationalDatabaseCreator>().CreateAsync(cancel);
#pragma warning restore RS0030
                return true;
            }
            // 1807: another create holds the model database.
            catch (Exception error) when (error.GetBaseException() is SqlException { Number: 1807 })
            {
                return false;
            }
        }

        public async Task DropAsync(string name, CancellationToken cancel)
        {
            await using var context = ContextFor(name);
#pragma warning disable RS0030 // The only allowed drop: the checks above prove that the tests made this database.
            await context.Database.EnsureDeletedAsync(cancel);
#pragma warning restore RS0030
        }

        private DbContext ContextFor(string name) =>
            new(new DbContextOptionsBuilder().UseSqlServer(settings.For(name)).Options);
    }
}
