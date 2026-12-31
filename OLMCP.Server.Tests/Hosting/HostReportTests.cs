using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data;
using OLMCP.Server.Shared.Hosting;
using OLMCP.Server.Tests.Support;
using Serilog.Core;
using Xunit;

namespace OLMCP.Server.Tests.Hosting;

public sealed partial class HostReportTests(DatabaseFixture databases)
{
    private const string Site = "https://parish.example.test";
    private const string Started = "The app started.";
    private const string Stopping = "The app is stopping.";
    private const string Database = "Database version:";
    private const string Marker = "Marker in the folder keep";
    private const string Memory = "Memory:";

    // Clearly made up, and of the form of a code.
    private const string Code = "AAAAA-BBBBB-CCCCC-DDDDD";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task MemoryIsReportedSoonAfterTheStartAndThenEachHour()
    {
        var logs = new CapturedLogs();
        var clock = new FakeTimeProvider(new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero));
        await using var app = App(logs, clock: clock);
        using var client = app.CreateClient();

        clock.Advance(TimeSpan.FromSeconds(59));
        Assert.Empty(Lines(logs, Memory));
        clock.Advance(TimeSpan.FromSeconds(1));
        Assert.Single(Lines(logs, Memory));
        clock.Advance(TimeSpan.FromMinutes(59));
        Assert.Single(Lines(logs, Memory));
        clock.Advance(TimeSpan.FromMinutes(1));
        Assert.Equal(2, Lines(logs, Memory).Count);
        for (var hour = 0; hour < 5; hour++)
        {
            clock.Advance(TimeSpan.FromHours(1));
        }

        var lines = Lines(logs, Memory);
        Assert.Equal(7, lines.Count);
        Assert.All(lines, line =>
        {
            var numbers = MemoryLine().Match(line);
            Assert.True(numbers.Success, line);
            Assert.All(numbers.Groups.Cast<Group>().Skip(1), number =>
                Assert.InRange(int.Parse(number.Value, CultureInfo.InvariantCulture), 1, 100_000));
        });
    }

    [Fact]
    public async Task OneLineAtStartAndOneAtStop()
    {
        var logs = new CapturedLogs();
        await using (var app = App(logs))
        {
            using var client = app.CreateClient();
            Assert.Single(logs.Entries, entry => entry.Message == Started);
            Assert.DoesNotContain(logs.Entries, entry => entry.Message == Stopping);
        }

        Assert.Single(logs.Entries, entry => entry.Message == Started);
        Assert.Single(logs.Entries, entry => entry.Message == Stopping);
        // The framework says the same in lines of its own, which are not kept.
        Assert.DoesNotContain(logs.Entries, entry => entry.Message.StartsWith("Application ", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("", "", "", "no", "no", "no", "no")]
    [InlineData("https://parish.example.test", Code, "Server=127.0.0.1,1;Connect Timeout=2", "yes", "yes", "yes", "yes")]
    [InlineData("not an address", "planted-not-a-code", "not a connection string", "yes", "yes", "no", "yes")]
    [InlineData("", "aaaaa-bbbbb-ccccc-ddddd", "", "no", "yes", "no", "no")]
    [InlineData("", "AAAAABBBBBCCCCCDDDDD", "", "no", "yes", "yes", "no")]
    public async Task EachSettingOfTheHostGetsOneLineThatSaysWhetherItArrived(
        string address, string code, string connection,
        string addressArrived, string codeArrived, string codeValid, string connectionArrived)
    {
        var logs = new CapturedLogs();
        await using var app = App(
            logs,
            new() { ["Site:Address"] = address, ["Preview:Code"] = code, ["ConnectionStrings:AppDb"] = connection });
        using var client = app.CreateClient();

        Assert.Equal(
            [
                $"Host setting for the website address arrived: {addressArrived}",
                $"Host setting for the preview code arrived: {codeArrived}. Valid form: {codeValid}",
                $"Host setting for the database connection arrived: {connectionArrived}",
            ],
            Lines(logs, "Host setting"));
    }

    [Fact]
    public async Task BesideTheLockItsWarningAndTheLineSayTheSame()
    {
        var logs = new CapturedLogs();
        await using var app = App(logs, new() { ["Preview:Code"] = "planted-not-a-code" }, previewLock: "on");
        using var client = app.CreateClient();

        var warning = Assert.Single(logs.Entries, entry => entry.Message.Contains("Preview:Code", StringComparison.Ordinal));
        Assert.Equal(LogLevel.Warning, warning.Level);
        Assert.Contains("Host setting for the preview code arrived: yes. Valid form: no", Lines(logs, "Host setting"));
    }

    [Fact]
    public async Task TheDatabaseVersionIsReadFromTheOpenConnection()
    {
        var temporary = await databases.DatabaseAsync();
        var logs = new CapturedLogs();
        await using var app = App(logs, new() { ["ConnectionStrings:AppDb"] = temporary.ConnectionString });
        using var client = app.CreateClient();

        var line = await LineAsync(logs, Database);

        using var scope = app.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<AppDbContext>().Database;
        await database.OpenConnectionAsync(Cancel);
        var version = Version.Parse(database.GetDbConnection().ServerVersion);
        Assert.Equal($"{Database} {version}", line);
    }

    [Fact]
    public async Task NoQuestionIsSentForTheVersion()
    {
        await using var server = new FakeSqlServer();
        var logs = new CapturedLogs();
        await using var app = App(logs, new() { ["ConnectionStrings:AppDb"] = server.ConnectionString });
        using var client = app.CreateClient();

        Assert.Equal($"{Database} 17.0.0", await LineAsync(logs, Database));
        Assert.Equal(0, server.Questions);
    }

    [Theory]
    [InlineData("")]
    [InlineData("Server=127.0.0.1,1;Database=no-such-database;Integrated Security=true;Connect Timeout=2")]
    [InlineData("not a connection string")]
    public async Task ADatabaseThatDoesNotAnswerIsSaidSoAndTheAppRunsOn(string connection)
    {
        var logs = new CapturedLogs();
        await using var app = App(logs, new() { ["ConnectionStrings:AppDb"] = connection });
        using var client = app.CreateClient();

        Assert.Equal($"{Database} no answer", await LineAsync(logs, Database));
        using var answer = await client.GetAsync(Site + "/api/v1/nothing", Cancel);
        Assert.Equal(HttpStatusCode.NotFound, answer.StatusCode);
        Assert.DoesNotContain(logs.Entries, entry => entry.Level >= LogLevel.Error);
        Assert.Single(Lines(logs, Database));
    }

    [Fact]
    public async Task ASilentDatabaseHoldsNeitherTheStartNorTheStop()
    {
        // Takes the connection and then says nothing.
        using var silent = new TcpListener(IPAddress.Loopback, 0);
        silent.Start();
        var connection = new SqlConnectionStringBuilder
        {
            DataSource = string.Create(CultureInfo.InvariantCulture, $"127.0.0.1,{((IPEndPoint)silent.LocalEndpoint).Port}"),
            IntegratedSecurity = true,
            ConnectTimeout = 60,
        }.ConnectionString;
        var logs = new CapturedLogs();
        var watch = Stopwatch.StartNew();
        await using (var app = App(logs, new() { ["ConnectionStrings:AppDb"] = connection }))
        {
            using var client = app.CreateClient();
            // The stop comes while the app waits for the database.
            while (!silent.Pending())
            {
                Assert.True(watch.Elapsed < TimeSpan.FromSeconds(15), "The app never asked the database.");
                await Task.Delay(20, Cancel);
            }
        }

        Assert.InRange(watch.Elapsed, TimeSpan.Zero, TimeSpan.FromSeconds(20));
        Assert.Single(logs.Entries, entry => entry.Message == Stopping);
        Assert.Empty(Lines(logs, Database));
    }

    [Fact]
    public async Task TheMarkerIsWrittenWhenItIsNotThere()
    {
        using var root = new Root();
        var logs = new CapturedLogs();
        await using var app = App(logs, root: root.Path);
        using var client = app.CreateClient();

        Assert.Equal($"{Marker} is there: yes", await LineAsync(logs, Marker));
        Assert.True(File.Exists(root.MarkerFile));
    }

    [Fact]
    public async Task TheMarkerIsLeftAloneWhenItIsThere()
    {
        using var root = new Root();
        Directory.CreateDirectory(Path.GetDirectoryName(root.MarkerFile)!);
        await File.WriteAllTextAsync(root.MarkerFile, "kept", Cancel);
        var logs = new CapturedLogs();
        await using var app = App(logs, root: root.Path);
        using var client = app.CreateClient();

        Assert.Equal($"{Marker} is there: yes", await LineAsync(logs, Marker));
        Assert.Equal("kept", await File.ReadAllTextAsync(root.MarkerFile, Cancel));
    }

    [Fact]
    public async Task AFolderThatCannotBeWrittenDoesNotStopTheApp()
    {
        using var root = new Root();
        // A folder cannot be made where a file has its name.
        await File.WriteAllTextAsync(Path.Combine(root.Path, KeepFolder.Name), "a file", Cancel);
        var logs = new CapturedLogs();
        await using var app = App(logs, root: root.Path);
        using var client = app.CreateClient();

        Assert.Equal($"{Marker} is there: no", await LineAsync(logs, Marker));
        using var answer = await client.GetAsync(Site + "/api/v1/nothing", Cancel);
        Assert.Equal(HttpStatusCode.NotFound, answer.StatusCode);
    }

    // A clone has a folder of this name, a worktree a file.
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void NothingIsWrittenInsideACodeRepository(bool folder)
    {
        using var root = new Root();
        var git = Path.Combine(root.Path, ".git");
        if (folder)
        {
            Directory.CreateDirectory(git);
        }
        else
        {
            File.WriteAllText(git, "gitdir: nowhere");
        }

        var below = Directory.CreateDirectory(Path.Combine(root.Path, "app", "below")).FullName;

        Assert.Null(KeepFolder.Mark(root.Path));
        Assert.Null(KeepFolder.Mark(below));
        Assert.Empty(Directory.GetDirectories(root.Path, KeepFolder.Name, SearchOption.AllDirectories));
    }

    // As from Visual Studio or dotnet run, where the app's folder is the project folder.
    [Fact]
    public async Task RunFromTheProjectFolderNothingIsWritten()
    {
        var logs = new CapturedLogs();
        await using var app = App(logs);
        using var client = app.CreateClient();

        Assert.Equal($"{Marker}: not written inside a code repository", await LineAsync(logs, Marker));
        Assert.False(Directory.Exists(RepositoryFiles.PathOf("OLMCP.Server", KeepFolder.Name)));
    }

    [Theory]
    [InlineData("off", "/keep/marker.txt")]
    [InlineData("off", "/KEEP/MARKER.TXT")]
    [InlineData("on", "/keep/marker.txt")]
    [InlineData("on", "/KEEP/MARKER.TXT")]
    public async Task TheMarkerOpensAtNoAddress(string previewLock, string path)
    {
        using var root = new Root();
        var logs = new CapturedLogs();
        await using var app = App(logs, root: root.Path, previewLock: previewLock);
        using var client = app.CreateClient();
        Assert.Equal($"{Marker} is there: yes", await LineAsync(logs, Marker));
        var written = await File.ReadAllTextAsync(root.MarkerFile, Cancel);

        using var answer = await client.GetAsync(Site + path, Cancel);

        var body = await answer.Content.ReadAsStringAsync(Cancel);
        Assert.DoesNotContain(written.Trim(), body, StringComparison.Ordinal);
        if (previewLock == "on")
        {
            Assert.Equal(HttpStatusCode.OK, answer.StatusCode);
            Assert.Contains("coming soon", body, StringComparison.OrdinalIgnoreCase);
        }
        else
        {
            Assert.Equal(HttpStatusCode.NotFound, answer.StatusCode);
        }
    }

    [Fact]
    public void TheFolderIsTheOneThatADeployKeepsAndTheHostRefuses()
    {
        var kept = JsonSerializer.Deserialize<string[]>(RepositoryFiles.Read("tools", "deploy", "keep-list.json"));

        Assert.Contains(KeepFolder.Name, kept!);
        Assert.Contains(
            $"<add segment=\"{KeepFolder.Name}\" />",
            RepositoryFiles.Read("OLMCP.Server", "web.config"),
            StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task NoLineHoldsAValueAHeaderAPathOrAnErrorText(bool readable)
    {
        // Made up for this run, so it is in no file.
        var typed = $"planted-{Guid.NewGuid():N}";
        // A server that is not there, or a setting that the database library cannot read.
        var connection = readable
            ? new SqlConnectionStringBuilder
            {
                DataSource = "planted-server.invalid",
                InitialCatalog = "planted-database",
                UserID = "planted-user",
                Password = typed,
                ConnectTimeout = 2,
                ConnectRetryCount = 0,
            }.ConnectionString
            : "Planted-Keyword=planted-value";
        using var root = new Root("planted-folder");
        await File.WriteAllTextAsync(Path.Combine(root.Path, KeepFolder.Name), "a file", Cancel);
        var logs = new CapturedLogs();
        var clock = new FakeTimeProvider(new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero));
        IReadOnlyList<string> file;
        await using (var app = App(
            logs,
            new()
            {
                ["Site:Address"] = "http://planted-login@planted-site.example.test:8123/planted-path",
                ["Preview:Code"] = "planted-code-value",
                ["ConnectionStrings:AppDb"] = connection,
            },
            root.Path,
            clock,
            previewLock: "on"))
        {
            using var client = app.CreateClient();
            client.DefaultRequestHeaders.Add("X-Forwarded-For", "203.0.113.77");
            client.DefaultRequestHeaders.Add("X-Forwarded-Host", "planted-host.example.test");
            using var answer = await client.GetAsync(Site + "/news", Cancel);
            await LineAsync(logs, Database);
            await LineAsync(logs, Marker);
            clock.Advance(TimeSpan.FromMinutes(1));
            app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Microsoft.Hosting.Lifetime")
                .Log(LogLevel.Information, default, "Now listening on: https://planted-listen.example.test", null, (text, _) => text);
            file = app.LogFiles.Lines();
        }

        Assert.NotEmpty(Lines(logs, Memory));
        Assert.NotEmpty(file);
        var all = file.Concat(logs.Entries.Select(entry => $"{entry.Message} {entry.Error}")).ToList();
        string[] secrets = ["planted", "203.0.113.77", "127.0.0.1", ":8123", "Content root", root.Path];
        foreach (var secret in secrets)
        {
            Assert.DoesNotContain(all, line => line.Contains(secret, StringComparison.OrdinalIgnoreCase));
        }

        // No length either: the lines on the settings hold no number at all.
        Assert.All(Lines(logs, "Host setting"), line => Assert.DoesNotMatch(@"\d", line));
    }

    // The framework's lines at start name the folder of the app and its addresses.
    [Fact]
    public async Task OfTheFrameworksStartLinesOnlyTheEnvironmentIsKept()
    {
        var logs = new CapturedLogs();
        await using var app = App(logs);
        using var client = app.CreateClient();

        var folder = app.Services.GetRequiredService<IHostEnvironment>().ContentRootPath.TrimEnd('\\', '/');
        Assert.Contains(logs.Entries, entry => entry.Message.StartsWith("Hosting environment:", StringComparison.Ordinal));
        Assert.DoesNotContain(logs.Entries, entry => entry.Message.Contains(folder, StringComparison.OrdinalIgnoreCase));
    }

    private static TestApp App(
        CapturedLogs logs,
        Dictionary<string, string>? settings = null,
        string? root = null,
        TimeProvider? clock = null,
        string previewLock = "off") =>
        new(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseWebRoot(AppFactory.EmptyWebRoot());
            if (root is not null)
            {
                builder.UseContentRoot(root);
            }

            // With no connection string the app starts and reaches no database.
            builder.UseSetting("ConnectionStrings:AppDb", "");
            foreach (var (key, value) in settings ?? [])
            {
                builder.UseSetting(key, value);
            }

            builder.ConfigureServices(services =>
            {
                services.AddSingleton<ILogEventSink>(logs);
                if (clock is not null)
                {
                    services.AddSingleton(clock);
                }
            });
        })
        {
            PreviewLock = previewLock,
        };

    // The log puts quotes around a value of text.
    private static List<string> Lines(CapturedLogs logs, string start) =>
        [.. logs.Entries.Select(entry => entry.Message.Replace("\"", "", StringComparison.Ordinal))
            .Where(message => message.StartsWith(start, StringComparison.Ordinal))];

    // Some lines are written after the start, away from it.
    private static async Task<string> LineAsync(CapturedLogs logs, string start)
    {
        var watch = Stopwatch.StartNew();
        while (true)
        {
            if (Lines(logs, start) is [var line, ..])
            {
                return line;
            }

            Assert.True(watch.Elapsed < TimeSpan.FromSeconds(30), $"No line starts with '{start}'.");
            await Task.Delay(50, Cancel);
        }
    }

    [GeneratedRegex(@"^Memory: private (\d+) MB, working set (\d+) MB, managed (\d+) MB$")]
    private static partial Regex MemoryLine();

    // A folder of its own that stands in for the app's folder on the host.
    private sealed class Root : IDisposable
    {
        public Root(string name = "olmcp-test-root") =>
            Path = Directory.CreateTempSubdirectory(name + "-").FullName;

        public string Path { get; }

        public string MarkerFile => System.IO.Path.Combine(Path, "keep", "marker.txt");

        public void Dispose() => Directory.Delete(Path, recursive: true);
    }
}
