using System.ComponentModel;
using System.Data.Common;
using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.UserSecrets;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Unit.Support;

// No database server is used: a fake stands in, and the records go to a temporary folder.
public sealed class TestDatabaseRefusalTests : IDisposable
{
    private const string Server = "fake-server";
    private const string Name = "OLMCP_Test_20261223010203_0123456789abcdef0123456789abcdef";
    private const string OtherName = "OLMCP_Test_20261223010203_fedcba9876543210fedcba9876543210";

    private static readonly DateTime Created = new(2026, 12, 23, 9, 2, 3, 457);
    private static readonly TestSqlSettings Settings = new(Server, null, null);

    private readonly string folder = Directory.CreateTempSubdirectory("olmcp-tests-").FullName;
    private readonly FakeServer server = new();
    private readonly FakeTimeProvider clock = new(new DateTimeOffset(2026, 12, 23, 1, 2, 3, TimeSpan.Zero));

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    private TestDatabase Guard => new(Settings, server, folder, clock);

    public void Dispose() => Directory.Delete(folder, recursive: true);

    [Theory]
    [InlineData("")]
    [InlineData("OLMCP")]
    [InlineData("Another_Project")]
    [InlineData(Name + "]")]
    [InlineData(Name + "'")]
    [InlineData(Name + " ")]
    [InlineData(Name + "\n")]
    [InlineData("[" + Name)]
    [InlineData("OLMCP_Test_20261223010203_0123456789ABCDEF0123456789ABCDEF")]
    [InlineData("OLMCP_Test_٢٠٢٦١٢٢٣٠١٠٢٠٣_0123456789abcdef0123456789abcdef")]
    public async Task ANameTheTestsCannotHaveMadeIsRefusedBeforeAnyConnection(string name)
    {
        server.Databases[name] = Created;

        var refusal = await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.DropAsync(name, Cancel));

        Assert.Equal("Not a test database name.", refusal.Message);
        Assert.Empty(server.Calls);
    }

    [Fact]
    public async Task ADropWithNoRecordIsRefused()
    {
        server.Databases[Name] = Created;

        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.DropAsync(Name, Cancel));

        Assert.Empty(server.Calls);
        Assert.Contains(Name, server.Databases.Keys);
    }

    [Fact]
    public async Task ARecordForAnotherServerIsRefused()
    {
        server.Databases[Name] = Created;
        Finished(Name, on: "another-fake-server").Save(folder);

        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.DropAsync(Name, Cancel));

        Assert.Empty(server.Calls);
        Assert.NotNull(DatabaseRecord.Find(folder, Name));
    }

    [Fact]
    public async Task ARecordWithNoCreationDateIsRefusedAndAsksForTheOwner()
    {
        server.Databases[Name] = Created;
        (Finished(Name) with { CreatedAt = null }).Save(folder);

        var refusal = await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.DropAsync(Name, Cancel));

        Assert.Contains(Name, refusal.Message, StringComparison.Ordinal);
        Assert.Contains("Ask the owner", refusal.Message, StringComparison.Ordinal);
        Assert.Empty(server.Calls);
    }

    [Fact]
    public async Task ADatabaseCreatedAtAnotherTimeIsRefused()
    {
        server.Databases[Name] = Created.AddMilliseconds(3);
        Finished(Name).Save(folder);

        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.DropAsync(Name, Cancel));

        Assert.DoesNotContain($"drop {Name}", server.Calls);
        Assert.Contains(Name, server.Databases.Keys);
        Assert.NotNull(DatabaseRecord.Find(folder, Name));
    }

    [Fact]
    public async Task ARecordThatNamesAnotherDatabaseIsRefused()
    {
        server.Databases[Name] = Created;
        Finished(OtherName).Save(folder);
        File.Move(RecordFile(OtherName), RecordFile(Name));

        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.DropAsync(Name, Cancel));

        Assert.Empty(server.Calls);
    }

    [Fact]
    public async Task ADatabaseThatMatchesItsRecordIsDroppedAndTheRecordRemoved()
    {
        server.Databases[Name] = Created;
        Finished(Name).Save(folder);

        await Guard.DropAsync(Name, Cancel);

        Assert.Empty(server.Databases);
        Assert.Null(DatabaseRecord.Find(folder, Name));
    }

    // Tables and migrations are added under the same proof as a drop.
    [Theory]
    [InlineData("not ours")]
    [InlineData("no record")]
    [InlineData("another server")]
    [InlineData("no creation date")]
    [InlineData("another database in the record")]
    [InlineData("created at another time")]
    [InlineData("gone")]
    public async Task TablesAreNotAddedToADatabaseWithoutProof(string flaw)
    {
        var name = flaw == "not ours" ? "Another_Project" : Name;
        if (flaw != "gone")
        {
            server.Databases[name] = flaw == "created at another time" ? Created.AddMilliseconds(3) : Created;
        }

        if (flaw == "another database in the record")
        {
            Finished(OtherName).Save(folder);
            File.Move(RecordFile(OtherName), RecordFile(Name));
        }
        else if (flaw is not ("not ours" or "no record"))
        {
            var record = flaw == "another server" ? Finished(Name, on: "another-fake-server") : Finished(Name);
            (flaw == "no creation date" ? record with { CreatedAt = null } : record).Save(folder);
        }

        var opened = false;

        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.CreateTablesAsync<DbContext>(
            name,
            options =>
            {
                opened = true;
                return new DbContext(options);
            },
            Cancel));

        Assert.False(opened);
        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.MigrateAsync(name, Cancel));
    }

    [Fact]
    public async Task TheRecordOfADatabaseThatIsGoneIsRemoved()
    {
        Finished(Name).Save(folder);

        await Guard.DropAsync(Name, Cancel);

        Assert.DoesNotContain($"drop {Name}", server.Calls);
        Assert.Null(DatabaseRecord.Find(folder, Name));
    }

    [Fact]
    public async Task TheRecordStaysWhenTheDatabaseIsStillThereAfterTheDrop()
    {
        server.Databases[Name] = Created;
        server.DropDoesNothing = true;
        Finished(Name).Save(folder);

        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.DropAsync(Name, Cancel));

        Assert.NotNull(DatabaseRecord.Find(folder, Name));
    }

    [Fact]
    public async Task CleanUpKeepsTheRecordOfAProcessThatIsStillRunning()
    {
        server.Databases[Name] = Created;
        Running(Name).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Empty(server.Calls);
        Assert.NotNull(DatabaseRecord.Find(folder, Name));
    }

    // Linux can give a slightly different start time for the same process.
    [Theory]
    [InlineData(-900)]
    [InlineData(900)]
    public async Task CleanUpKeepsTheRecordWhenTheStartTimeIsLessThanASecondAway(int milliseconds)
    {
        var record = Running(Name);
        var guard = new TestDatabase(
            Settings, server, folder, clock, _ => record.ProcessStartedAt.AddMilliseconds(milliseconds));
        server.Databases[Name] = Created;
        record.Save(folder);

        var left = await guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Empty(server.Calls);
        Assert.NotNull(DatabaseRecord.Find(folder, Name));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task CleanUpDropsTheDatabaseOfAFinishedProcess(bool idIsReused)
    {
        server.Databases[Name] = Created;
        // The same id with another start time is another process. No process has the largest id.
        (idIsReused ? Finished(Name) : Running(Name) with { ProcessId = int.MaxValue }).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Empty(server.Databases);
        Assert.Null(DatabaseRecord.Find(folder, Name));
    }

    [Fact]
    public async Task CleanUpNamesWhatItMayNotDropAndGoesOn()
    {
        server.Databases[Name] = Created;
        server.Databases[OtherName] = Created;
        (Finished(Name) with { CreatedAt = null }).Save(folder);
        Finished(OtherName).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Contains(Name, Assert.Single(left), StringComparison.Ordinal);
        Assert.Equal([Name], server.Databases.Keys);
        Assert.NotNull(DatabaseRecord.Find(folder, Name));
    }

    // D-68: the record of a database that was never made is removed without asking.
    [Fact]
    public async Task CleanUpRemovesTheRecordOfADatabaseThatWasNeverMade()
    {
        Undated(Finished(Name)).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Equal([$"find {Name}"], server.Calls);
        Assert.False(File.Exists(RecordFile(Name)));
    }

    [Fact]
    public async Task CleanUpKeepsAnUndatedRecordWhenTheDatabaseExists()
    {
        server.Databases[Name] = Created;
        Undated(Finished(Name)).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Contains("Ask the owner", Assert.Single(left), StringComparison.Ordinal);
        Assert.DoesNotContain($"drop {Name}", server.Calls);
        Assert.Contains(Name, server.Databases.Keys);
        Assert.True(File.Exists(RecordFile(Name)));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task CleanUpKeepsAnUndatedRecordWhenTheServerCallFails(bool wrapped)
    {
        var failure = new FakeServerFailure();
        server.FindFailure = wrapped ? new InvalidOperationException("fake-outer-words", failure) : failure;
        Undated(Finished(Name)).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        var line = Assert.Single(left);
        Assert.Contains(Name, line, StringComparison.Ordinal);
        Assert.DoesNotContain("fake-", line, StringComparison.Ordinal);
        Assert.True(File.Exists(RecordFile(Name)));
    }

    [Fact]
    public async Task CleanUpKeepsAnUndatedRecordOfAProcessThatIsStillRunning()
    {
        Undated(Running(Name)).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Empty(server.Calls);
        Assert.True(File.Exists(RecordFile(Name)));
    }

    [Fact]
    public async Task CleanUpKeepsAnUndatedRecordOfAProcessThatCannotBeRead()
    {
        var guard = new TestDatabase(Settings, server, folder, clock, _ => throw new Win32Exception());
        Undated(Finished(Name)).Save(folder);

        var left = await guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Empty(server.Calls);
        Assert.True(File.Exists(RecordFile(Name)));
    }

    [Fact]
    public async Task CleanUpKeepsAnUndatedRecordForAnotherServer()
    {
        Undated(Finished(Name, on: "another-fake-server")).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Contains(Name, Assert.Single(left), StringComparison.Ordinal);
        Assert.Empty(server.Calls);
        Assert.True(File.Exists(RecordFile(Name)));
    }

    [Fact]
    public async Task CleanUpKeepsAnUndatedRecordThatNamesAnotherDatabase()
    {
        Undated(Finished(OtherName)).Save(folder);
        File.Move(RecordFile(OtherName), RecordFile(Name));

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Contains(Name, Assert.Single(left), StringComparison.Ordinal);
        Assert.Empty(server.Calls);
        Assert.True(File.Exists(RecordFile(Name)));
    }

    [Fact]
    public async Task CleanUpLeavesAnUndatedRecordWithAnotherKindOfName()
    {
        const string Other = "Another_Project";
        Undated(Finished(Other)).Save(folder);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Empty(server.Calls);
        Assert.True(File.Exists(RecordFile(Other)));
    }

    [Fact]
    public async Task CleanUpNamesARecordItCannotRead()
    {
        server.Databases[Name] = Created;
        await File.WriteAllTextAsync(RecordFile(Name), "{ half a record", Cancel);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Contains(Name, Assert.Single(left), StringComparison.Ordinal);
        Assert.Empty(server.Calls);
    }

    [Fact]
    public async Task TwoCleanUpsAtOnceDropADatabaseOnce()
    {
        server.Databases[Name] = Created;
        Finished(Name).Save(folder);
        var release = new TaskCompletionSource();
        server.DropWaitsFor = release.Task;

        var first = Guard.CleanUpFinishedRunsAsync(Cancel);
        var second = Guard.CleanUpFinishedRunsAsync(Cancel);
        release.SetResult();
        var left = await Task.WhenAll(first, second);

        Assert.All(left, Assert.Empty);
        Assert.Single(server.Calls, $"drop {Name}");
        Assert.Empty(Directory.GetFiles(folder));
    }

    [Fact]
    public async Task ARecordIsSavedAlsoWhileAnotherRunReadsIt()
    {
        Finished(Name).Save(folder);
        Task saving;

        await using (File.OpenRead(RecordFile(Name)))
        {
            saving = Task.Run(() => Running(Name).Save(folder), Cancel);
            // Nothing outside shows that the change is trying, so it gets time to try while the file is open.
            await Task.Delay(TimeSpan.FromMilliseconds(200), Cancel);
        }

        await saving;
        Assert.Equal(Running(Name), DatabaseRecord.Find(folder, Name));
    }

    [Fact]
    public async Task ARecordIsRemovedAlsoWhileAnotherRunReadsIt()
    {
        Finished(Name).Save(folder);
        Task removing;

        await using (File.OpenRead(RecordFile(Name)))
        {
            removing = Task.Run(() => DatabaseRecord.Delete(folder, Name), Cancel);
            // Nothing outside shows that the change is trying, so it gets time to try while the file is open.
            await Task.Delay(TimeSpan.FromMilliseconds(200), Cancel);
        }

        await removing;
        Assert.False(File.Exists(RecordFile(Name)));
    }

    // The first connection to LocalDB starts it, which can take long.
    [Fact]
    public void TheConnectionWaitsLongEnoughForAColdServer() =>
        Assert.Equal(60, new SqlConnectionStringBuilder(Settings.For(Name)).ConnectTimeout);

    [Fact]
    public async Task CleanUpReadsOnlyRecordsOfTestDatabases()
    {
        await File.WriteAllTextAsync(Path.Combine(folder, "notes.json"), "not a record", Cancel);

        var left = await Guard.CleanUpFinishedRunsAsync(Cancel);

        Assert.Empty(left);
        Assert.Empty(server.Calls);
    }

    [Fact]
    public async Task TheRecordIsWrittenBeforeTheCreateAndDatedAfterIt()
    {
        DatabaseRecord? duringCreate = null;
        server.OnCreate = name => duringCreate = DatabaseRecord.Find(folder, name);

        var name = await Guard.CreateAsync(Cancel);

        Assert.Matches(@"^OLMCP_Test_20261223010203_[0-9a-f]{32}\z", name);
        Assert.NotNull(duringCreate);
        Assert.Null(duringCreate.CreatedAt);
        var record = DatabaseRecord.Find(folder, name);
        Assert.Equal(Running(name), record);
    }

    [Fact]
    public async Task ADatabaseThatAlreadyExistsIsNeverReused()
    {
        server.EveryNameExists = true;

        await Assert.ThrowsAsync<InvalidOperationException>(() => Guard.CreateAsync(Cancel));

        Assert.DoesNotContain(server.Calls, call => call.StartsWith("create ", StringComparison.Ordinal));
        Assert.Empty(Directory.GetFiles(folder));
    }

    [Fact]
    public async Task ABusyServerIsTriedAgain()
    {
        server.BusyAnswers = 2;

        var name = await WithTimePassing(Guard.CreateAsync(Cancel));

        Assert.Equal(3, server.Calls.Count(call => call == $"create {name}"));
    }

    [Fact]
    public async Task AServerThatStaysBusyIsGivenUpOnAndNoRecordIsLeft()
    {
        server.BusyAnswers = int.MaxValue;

        await Assert.ThrowsAsync<InvalidOperationException>(() => WithTimePassing(Guard.CreateAsync(Cancel)));

        Assert.Empty(server.Databases);
        Assert.Empty(Directory.GetFiles(folder));
    }

    [Fact]
    public async Task TheRecordFileHoldsNoServerName()
    {
        var name = await Guard.CreateAsync(Cancel);

        var text = await File.ReadAllTextAsync(RecordFile(name), Cancel);

        Assert.DoesNotContain(Server, text, StringComparison.OrdinalIgnoreCase);
        Assert.Contains(DatabaseRecord.Hash(Server), text, StringComparison.Ordinal);
        Assert.Equal(64, DatabaseRecord.Hash(Server).Length);
    }

    [Fact]
    public void RecordsHaveAFolderOfTheirOwnInLocalApplicationData()
    {
        var local = Environment.GetFolderPath(
            Environment.SpecialFolder.LocalApplicationData, Environment.SpecialFolderOption.DoNotVerify);

        Assert.Equal(Path.Combine(local, "OLMCP", "test-databases"), DatabaseRecord.DefaultFolder());
    }

    // A connection failure has the server error in the middle of the chain, not at its root.
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task AServerErrorIsPassedOnWithoutItsWords(bool wrapped)
    {
        Exception error = new FakeServerFailure(new Win32Exception(5, "fake-inner-words"));
        if (wrapped)
        {
            error = new InvalidOperationException("fake-outer-words", error);
        }

        var refusal = await Assert.ThrowsAsync<InvalidOperationException>(
            () => DatabaseFixture.WithoutServerWords(() => Task.FromException(error)));

        Assert.DoesNotContain("fake-", refusal.Message, StringComparison.Ordinal);
        Assert.Null(refusal.InnerException);
    }

    [Fact]
    public async Task AnErrorThatIsNotFromTheServerIsPassedOnAsItIs()
    {
        var error = new InvalidOperationException("The model has changes.");

        var thrown = await Assert.ThrowsAsync<InvalidOperationException>(
            () => DatabaseFixture.WithoutServerWords(() => Task.FromException(error)));

        Assert.Same(error, thrown);
    }

    [Theory]
    [InlineData("fake-server;Initial Catalog=other")]
    [InlineData("fake-server;Database=other")]
    [InlineData("fake-server;AttachDbFilename=other")]
    public void AServerSettingThatNamesADatabaseIsRefused(string value)
    {
        var refusal = Assert.Throws<InvalidOperationException>(() => From(("TestSql:Server", value)));

        Assert.Contains("TestSql:Server", refusal.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("fake-server", refusal.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("other", refusal.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void AMissingServerSettingSaysWhatToSetAndShowsNoValue(string? value)
    {
        var refusal = Assert.Throws<InvalidOperationException>(() =>
            From(("TestSql:Server", value), ("TestSql:User", "fake-user"), ("TestSql:Password", "fake-value")));

        Assert.Contains("Set TestSql:Server", refusal.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("fake-", refusal.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void ASqlUserWithoutAPasswordIsRefused()
    {
        var refusal = Assert.Throws<InvalidOperationException>(() =>
            From(("TestSql:Server", Server), ("TestSql:User", "fake-user")));

        Assert.Contains("Set TestSql:Password", refusal.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("fake-", refusal.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void WithNoSqlUserWindowsSignsInAndTheCertificateIsChecked()
    {
        var connection = new SqlConnectionStringBuilder(From(("TestSql:Server", Server)).For(Name));

        Assert.Equal(Server, connection.DataSource);
        Assert.Equal(Name, connection.InitialCatalog);
        Assert.True(connection.IntegratedSecurity);
        Assert.False(connection.TrustServerCertificate);
    }

    [Fact]
    public void ASqlUserSignsInAndTrustsTheServerCertificate()
    {
        var settings = From(("TestSql:Server", Server), ("TestSql:User", "fake-user"), ("TestSql:Password", "fake-value"));

        var connection = new SqlConnectionStringBuilder(settings.For("master"));

        Assert.False(connection.IntegratedSecurity);
        Assert.Equal("fake-user", connection.UserID);
        Assert.True(connection.TrustServerCertificate);
    }

    [Fact]
    public void PrintedSettingsShowNoValue()
    {
        var printed = new TestSqlSettings(Server, "fake-user", "fake-value").ToString();

        Assert.DoesNotContain("fake-", printed, StringComparison.Ordinal);
    }

    // Without these ids the owner's settings cannot be stored or read. No value is read here.
    [Fact]
    public void BothProjectsHaveTheirOwnUserSecrets()
    {
        var tests = typeof(TestDatabaseRefusalTests).Assembly.GetCustomAttribute<UserSecretsIdAttribute>();
        var app = typeof(Program).Assembly.GetCustomAttribute<UserSecretsIdAttribute>();

        Assert.NotNull(tests);
        Assert.NotNull(app);
        Assert.NotEqual(app.UserSecretsId, tests.UserSecretsId);
    }

    private static TestSqlSettings From(params (string Key, string? Value)[] settings) =>
        TestSqlSettings.From(new ConfigurationBuilder()
            .AddInMemoryCollection(settings.Select(setting => KeyValuePair.Create(setting.Key, setting.Value)))
            .Build());

    private static DatabaseRecord Running(string name, string on = Server)
    {
        using var process = Process.GetCurrentProcess();
        return new(name, process.Id, process.StartTime.ToUniversalTime(), DatabaseRecord.Hash(on), Created);
    }

    private static DatabaseRecord Finished(string name, string on = Server)
    {
        var record = Running(name, on);
        return record with { ProcessStartedAt = record.ProcessStartedAt.AddHours(-1) };
    }

    private static DatabaseRecord Undated(DatabaseRecord record) => record with { CreatedAt = null };

    private string RecordFile(string name) =>
        Path.Combine(folder, string.Create(CultureInfo.InvariantCulture, $"{name}.json"));

    private async Task<string> WithTimePassing(Task<string> creating)
    {
        while (!creating.IsCompleted)
        {
            clock.Advance(TimeSpan.FromSeconds(1));
            await Task.Yield();
        }

        return await creating;
    }

    // Its words stand in for a server error, which can name private things.
    private sealed class FakeServerFailure(Exception? cause = null) : DbException("fake-server-words", cause);

    private sealed class FakeServer : IDatabaseServer
    {
        public Dictionary<string, DateTime> Databases { get; } = new(StringComparer.Ordinal);

        public List<string> Calls { get; } = [];

        public Action<string>? OnCreate { get; set; }

        public int BusyAnswers { get; set; }

        public bool EveryNameExists { get; set; }

        public bool DropDoesNothing { get; set; }

        public Exception? FindFailure { get; set; }

        public Task DropWaitsFor { get; set; } = Task.CompletedTask;

        public Task<DateTime?> FindCreationDateAsync(string name, CancellationToken cancel)
        {
            Calls.Add($"find {name}");
            if (FindFailure is not null)
            {
                throw FindFailure;
            }

            return Task.FromResult(
                EveryNameExists ? Created : Databases.TryGetValue(name, out var created) ? created : (DateTime?)null);
        }

        public Task<bool> TryCreateAsync(string name, CancellationToken cancel)
        {
            Calls.Add($"create {name}");
            OnCreate?.Invoke(name);
            if (BusyAnswers > 0)
            {
                BusyAnswers--;
                return Task.FromResult(false);
            }

            Databases.Add(name, Created);
            return Task.FromResult(true);
        }

        public async Task DropAsync(string name, CancellationToken cancel)
        {
            Calls.Add($"drop {name}");
            await DropWaitsFor;
            if (!DropDoesNothing)
            {
                Databases.Remove(name);
            }
        }
    }
}
