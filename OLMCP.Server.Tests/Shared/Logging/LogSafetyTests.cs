using System.Data.Common;
using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using MailKit.Planted;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MailKitten;
using MimeKit;
using OLMCP.Server.Shared.Time;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Logging;

// Everything here is read back from the written files.
public sealed partial class LogSafetyTests(DatabaseFixture database)
{
    private const int MegaByte = 1024 * 1024;

    // HSTS skips localhost, so the tests use a made-up host.
    private const string Site = "https://parish.example.test";
    private const string Errors = Site + "/api/v1/planted-errors/";
    private const string InTheText = "planted-in-the-text@example.test";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task EachDayHasItsOwnFile()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var before = Today();

        Write(app, "An entry.");

        var name = Path.GetFileName(Assert.Single(app.LogFiles.Files()));
        Assert.Matches(DailyFile(), name);
        Assert.Contains(name, new[] { $"olmcp-{before}.log", $"olmcp-{Today()}.log" });
    }

    [Fact]
    public async Task AFullFileGetsASecondOneAtTenMegabytes()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var large = new string('x', MegaByte);

        for (var entry = 0; entry < 11; entry++)
        {
            Write(app, large);
        }

        var files = app.LogFiles.Files();
        Assert.Equal(2, files.Length);
        // A file may pass the limit by the entry that filled it.
        Assert.InRange(new FileInfo(files[0]).Length, 10 * MegaByte, (11 * MegaByte) + 1024);
    }

    [Fact]
    public async Task OnlyFourteenFilesAreKept()
    {
        await using var app = App();
        Directory.CreateDirectory(app.LogFiles.Path);
        for (var day = 1; day <= 20; day++)
        {
            await File.WriteAllTextAsync(Path.Combine(app.LogFiles.Path, $"olmcp-202001{day:00}.log"), "old\n", Cancel);
        }

        using var client = app.CreateClient();
        Write(app, "An entry.");

        var names = app.LogFiles.Files().Select(Path.GetFileName).ToList();
        Assert.Equal(14, names.Count);
        Assert.DoesNotContain("olmcp-20200107.log", names);
        Assert.Contains("olmcp-20200108.log", names);
    }

    [Fact]
    public async Task AMissingFolderIsCreated()
    {
        using var parent = new LogFolder();
        var folder = Path.Combine(parent.Path, "not", "there");
        await using var app = App(("Logs:Folder", folder));
        using var client = app.CreateClient();

        Write(app, "An entry.");

        Assert.Single(Directory.GetFiles(folder, "olmcp-*.log"));
    }

    [Fact]
    public async Task ARelativeFolderIsUnderTheContentRoot()
    {
        using var folder = new LogFolder();
        await using var app = App();
        await using var relative = app.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration(
            (context, configuration) => configuration.AddInMemoryCollection(
                [new("Logs:Folder", Path.GetRelativePath(context.HostingEnvironment.ContentRootPath, folder.Path))])));
        using var client = relative.CreateClient();

        Write(relative.Services, "An entry.");

        Assert.Single(folder.Files());
    }

    [Fact]
    public async Task AFolderThatCannotBeWrittenDoesNotStopTheApp()
    {
        using var folder = new LogFolder();
        Directory.CreateDirectory(folder.Path);
        var file = Path.Combine(folder.Path, "a-file");
        await File.WriteAllTextAsync(file, "kept", Cancel);
        // A folder cannot be made below a file.
        await using var app = App(("Logs:Folder", Path.Combine(file, "logs")));
        var errors = new StringWriter();
        var before = Console.Error;
        Console.SetError(TextWriter.Synchronized(errors));
        try
        {
            using var client = app.CreateClient();
            using var health = await client.GetAsync(Site + "/health", Cancel);
            using var error = await client.GetAsync(Errors + "throws", Cancel);

            Assert.Equal(HttpStatusCode.ServiceUnavailable, health.StatusCode);
            Assert.Equal(HttpStatusCode.InternalServerError, error.StatusCode);
        }
        finally
        {
            Console.SetError(before);
        }

        // The error output names the folder, and does not repeat itself for every entry.
        var notes = errors.ToString();
        Assert.Contains(Path.GetFileName(folder.Path), notes, StringComparison.Ordinal);
        Assert.Single(notes.Split('\n'), line => line.Contains("could not be opened", StringComparison.Ordinal));
        Assert.Equal("kept", await File.ReadAllTextAsync(file, Cancel));
        Assert.Equal([file], folder.Files());
    }

    [Fact]
    public async Task TheReferenceIsInTheFileBesideTheFullError()
    {
        await using var app = App();
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + "throws", Cancel);
        var reference = await ReferenceOf(response);

        var entry = Assert.Single(Entries(app.LogFiles), logged => Text(logged, "ReferenceId") == reference);
        Assert.Equal("Error", Text(entry, "@l"));
        var error = Text(entry, "@x");
        Assert.Contains("InvalidOperationException", error, StringComparison.Ordinal);
        Assert.Contains("planted-db-server", error, StringComparison.Ordinal);
        Assert.Contains("PlantedErrorController.Throws", error, StringComparison.Ordinal);
    }

    [Fact]
    public async Task NothingAVisitorSendsIsWritten()
    {
        var inQuery = Planted();
        var inHeader = Planted();
        var inBody = Planted();
        const string Address = "203.0.113.77";
        await using var app = App();
        await using var visited = app.WithWebHostBuilder(builder => builder.ConfigureServices(
            services => services.AddSingleton<IStartupFilter>(new Visitor(Address))));
        using var client = visited.CreateClient();
        foreach (var header in new[] { "User-Agent", "Referer", "Cookie", "Authorization", "X-Forwarded-For", "X-Planted" })
        {
            client.DefaultRequestHeaders.TryAddWithoutValidation(header, inHeader);
        }

        using var content = new StringContent($"{{\"text\": \"{inBody}\", ", Encoding.UTF8, "application/json");
        using var failed = await client.GetAsync($"{Errors}throws?name={inQuery}", Cancel);
        using var refused = await client.PostAsync($"{Errors}read?name={inQuery}", content, Cancel);
        using var missing = await client.GetAsync($"{Site}/api/v1/nothing?name={inQuery}", Cancel);

        var requests = await RequestLines(app.LogFiles, 3);
        Assert.Equal(
            [
                "GET /api/v1/planted-errors/throws 500",
                "POST /api/v1/planted-errors/read 400",
                "GET /api/v1/nothing 404",
            ],
            requests.Select(line => $"{Text(line, "Method")} {Text(line, "Path")} {Text(line, "Status")}"));
        // A request line is never an error entry, so one failed request gives one.
        Assert.All(requests, line => Assert.Equal("", Text(line, "@l")));
        Assert.All(requests, line => Assert.True(line.GetProperty("ElapsedMs").GetDouble() >= 0));
        var written = Written(app.LogFiles);
        foreach (var value in new[] { inQuery, inHeader, inBody, Address })
        {
            Assert.DoesNotContain(value, written, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task ALongAddressIsCutToTwoHundredCharacters()
    {
        var start = "/api/v1/" + Planted();
        var asked = start + new string('a', 5000);
        await using var app = App();
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(new HttpMethod(new string('M', 3000)), Site + asked);

        using var missing = await client.GetAsync(Site + asked, Cancel);
        using var odd = await client.SendAsync(request, Cancel);

        var lines = await RequestLines(app.LogFiles, 2);
        Assert.All(lines, line => Assert.Equal(asked[..200], Text(line, "Path")));
        Assert.All(lines, line => Assert.Equal(asked[..200], Text(line, "RequestPath")));
        Assert.All(lines, line => Assert.InRange(line.GetRawText().Length, 1, 1500));
    }

    [Fact]
    public async Task OnlyDevelopmentWritesToTheConsole()
    {
        var inDevelopment = Planted();
        var inProduction = Planted();
        var output = new StringWriter();
        var before = Console.Out;
        await using var development = AppFactory.WithoutDatabase("Development");
        await using var production = App();
        using var first = development.CreateClient();
        using var second = production.CreateClient();
        Console.SetOut(TextWriter.Synchronized(output));
        try
        {
            Write(development, inDevelopment);
            Write(production, inProduction);
        }
        finally
        {
            Console.SetOut(before);
        }

        Assert.Contains(inDevelopment, output.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain(inProduction, output.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task APageKeepsTheAskedPathInItsLine()
    {
        var page = Directory.CreateTempSubdirectory("olmcp-test-page-");
        try
        {
            await File.WriteAllTextAsync(
                Path.Combine(page.FullName, "index.html"), "<!-- page-head --><!-- /page-head --><p>planted</p>", Cancel);
            await using var app = AppFactory.WithoutDatabase("Production", webRoot: page.FullName);
            using var client = app.CreateClient();

            using var response = await client.GetAsync(Site + "/some/page", Cancel);

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            Assert.Equal("/some/page", Text(Assert.Single(await RequestLines(app.LogFiles, 1)), "Path"));
        }
        finally
        {
            page.Delete(recursive: true);
        }
    }

    [Fact]
    public async Task SettingsThatAskForMoreStillWriteNoVisitorText()
    {
        var planted = Planted();
        await using var app = App(
            ("Serilog:MinimumLevel:Default", "Verbose"),
            ("Serilog:MinimumLevel:Override:Microsoft.AspNetCore", "Verbose"),
            ("Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Hosting.Diagnostics", "Verbose"));
        using var client = app.CreateClient();
        using var content = new StringContent($"{{\"text\": \"{planted}\", ", Encoding.UTF8, "application/json");

        using var refused = await client.PostAsync($"{Errors}read?name={planted}", content, Cancel);
        using var missing = await client.GetAsync($"{Site}/api/v1/nothing?name={planted}", Cancel);

        await RequestLines(app.LogFiles, 2);
        var entries = Entries(app.LogFiles);
        Assert.DoesNotContain(entries, entry => Text(entry, "@l") is "Debug" or "Verbose");
        Assert.DoesNotContain(
            entries,
            entry => Text(entry, "@l") == ""
                && Text(entry, "SourceContext").StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal));
        Assert.DoesNotContain(planted, Written(app.LogFiles), StringComparison.Ordinal);
    }

    [Fact]
    public async Task AFailedConnectionIsLoggedWithoutItsNames()
    {
        var server = Planted() + ".invalid";
        var name = Planted();
        var user = Planted();
        var connection = new SqlConnectionStringBuilder
        {
            DataSource = server,
            InitialCatalog = name,
            UserID = user,
            Password = Planted(),
            ConnectTimeout = 2,
            ConnectRetryCount = 0,
        };
        await using var app = new AppFactory(name, connection.ConnectionString)
        {
            EnvironmentName = "Production",
            WithPlantedEndpoints = true,
        };
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + "database", Cancel);
        var reference = await ReferenceOf(response);

        var entries = Entries(app.LogFiles);
        var error = Text(Assert.Single(entries, entry => Text(entry, "ReferenceId") == reference), "@x");
        Assert.Contains("Microsoft.Data.SqlClient.SqlException: Number ", error, StringComparison.Ordinal);
        Assert.Contains("   at ", error, StringComparison.Ordinal);
        // The framework's own entry carries the names as values of their own.
        var framework = Assert.Single(
            entries,
            entry => Text(entry, "SourceContext") == "Microsoft.EntityFrameworkCore.Database.Connection");
        Assert.Equal("[removed]", Text(framework, "server"));
        Assert.Equal("[removed]", Text(framework, "database"));
        var written = Written(app.LogFiles);
        foreach (var value in new[] { server, name, user })
        {
            Assert.DoesNotContain(value, written, StringComparison.OrdinalIgnoreCase);
        }
    }

    [Fact]
    public async Task ADuplicateKeyIsLoggedWithoutTheTypedValue()
    {
        var temporary = await database.DatabaseAsync();
        var typed = Planted();
        var name = "";
        var connection = "";
        await DatabaseFixture.WithoutServerWords(async () =>
        {
            name = await temporary.Guard.CreateAsync(Cancel);
            connection = await temporary.Guard.CreateTablesAsync<WordContext>(name, options => new(options), Cancel);
        });

        try
        {
            await using var app = App();
            using var client = app.CreateClient();
            var factory = app.Services.GetRequiredService<ILoggerFactory>();
            var options = new DbContextOptionsBuilder<WordContext>().UseSqlServer(connection).UseLoggerFactory(factory).Options;
            await Save(options, typed);

            var refused = await Assert.ThrowsAsync<DbUpdateException>(() => Save(options, typed));
            var cause = Assert.IsType<SqlException>(refused.InnerException);
            Assert.Contains(typed, cause.Message, StringComparison.Ordinal);

            // The same error as a text, as a value, and deep inside other errors.
            var logger = factory.CreateLogger("Planted");
            var wrapped = new AggregateException(
                new InvalidOperationException("No database error here."),
                new InvalidOperationException($"Wrapped: {cause.Message}", refused));
            LogFailed(logger, cause.Message, refused, wrapped);
            // Only as a value, so nothing but the printed text shows what it is.
            LogValue(logger, refused);

            var entries = Entries(app.LogFiles);
            var error = Text(Assert.Single(entries, entry => Text(entry, "SourceContext") == "Planted" && Text(entry, "@x") != ""), "@x");
            Assert.Contains("System.AggregateException", error, StringComparison.Ordinal);
            Assert.Contains("System.InvalidOperationException", error, StringComparison.Ordinal);
            Assert.Contains("Microsoft.EntityFrameworkCore.DbUpdateException", error, StringComparison.Ordinal);
            Assert.Contains("Microsoft.Data.SqlClient.SqlException: Number 2627", error, StringComparison.Ordinal);
            Assert.Contains("   at ", error, StringComparison.Ordinal);
            Assert.Contains(entries, entry => Text(entry, "SourceContext").StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal) && Text(entry, "@l") == "Error");
            // Of the database commands, only the failed one is written.
            var command = Assert.Single(
                entries, entry => Text(entry, "SourceContext") == "Microsoft.EntityFrameworkCore.Database.Command");
            Assert.Equal("Error", Text(command, "@l"));
            Assert.Contains("INSERT", Text(command, "commandText"), StringComparison.Ordinal);
            Assert.Contains(entries, entry => Text(entry, "Error") == "[removed]" && Text(entry, "@x") == "");
            Assert.DoesNotContain(typed, Written(app.LogFiles), StringComparison.Ordinal);
        }
        finally
        {
            await DatabaseFixture.WithoutServerWords(() => temporary.Guard.DropAsync(name, CancellationToken.None));
        }
    }

    // D-454: only a connection that was dropped before the answer (233) is worth another try.
    [Theory]
    [InlineData(233, 3)]
    [InlineData(4060, 1)]
    public async Task OnlyADroppedConnectionIsTriedAgainForARefusedLogin(int number, int tries)
    {
        await using var server = new FakeSqlServer { SignInError = number };

        var error = await Refusal(new(server.ConnectionString) { Pooling = false, ConnectRetryCount = 0 });

        Assert.Equal((number, tries), (error.Number, server.SignIns));
    }

    [Fact]
    public async Task ARefusedLoginIsLoggedWithoutTheNames()
    {
        var temporary = await database.DatabaseAsync();
        var missing = Planted();
        var user = Planted();
        var noSuchDatabase = await Refusal(new(temporary.ConnectionString) { InitialCatalog = missing, Pooling = false });
        var noSuchUser = await Refusal(new(temporary.ConnectionString)
        {
            IntegratedSecurity = false,
            UserID = user,
            Password = Planted(),
            InitialCatalog = "master",
            Pooling = false,
        });
        // The server's own texts do name them.
        Assert.True(noSuchDatabase.Message.Contains(missing, StringComparison.Ordinal), $"The database is not named: number {noSuchDatabase.Number}.");
        Assert.True(noSuchUser.Message.Contains(user, StringComparison.Ordinal), $"The user is not named: number {noSuchUser.Number}.");
        await using var app = App();
        using var client = app.CreateClient();
        var logger = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Planted");

        LogRefused(logger, noSuchDatabase);
        LogRefused(logger, noSuchUser);

        var errors = Entries(app.LogFiles).Where(entry => Text(entry, "SourceContext") == "Planted")
            .Select(entry => Text(entry, "@x")).ToList();
        Assert.Contains($"SqlException: Number {noSuchDatabase.Number}", errors[0], StringComparison.Ordinal);
        Assert.Contains($"SqlException: Number {noSuchUser.Number}", errors[1], StringComparison.Ordinal);
        var written = Written(app.LogFiles);
        foreach (var value in new[] { missing, user, "Login failed", "Cannot open database" })
        {
            Assert.DoesNotContain(value, written, StringComparison.OrdinalIgnoreCase);
        }
    }

    [Fact]
    public async Task ALineBreakNeverStartsANewEntry()
    {
        const string Broken = "first\r\nsecond\nthird";
        await using var app = App();
        using var client = app.CreateClient();

        using var feed = await client.GetAsync(Site + "/api/v1/nothing%0Aplanted", Cancel);
        using var both = await client.GetAsync(Site + "/api/v1/nothing%0D%0Aplanted", Cancel);
        var requests = await RequestLines(app.LogFiles, 2);
        // The last line that the app writes by itself after its start, so the count below holds still.
        var waited = Stopwatch.StartNew();
        while (!app.Logs.Entries.Any(entry => entry.Message.StartsWith("Database version:", StringComparison.Ordinal)))
        {
            Assert.True(waited.Elapsed < TimeSpan.FromSeconds(30), "The app's line about the database is missing.");
            await Task.Delay(50, Cancel);
        }

        Write(app, Broken);

        Assert.Equal(
            ["/api/v1/nothing%0Aplanted", "/api/v1/nothing%0D%0Aplanted"],
            requests.Select(line => Text(line, "Path")));
        var lines = app.LogFiles.Lines();
        // One line for each entry that was logged.
        Assert.Equal(app.Logs.Entries.Count, lines.Count);
        Assert.DoesNotContain(lines, line => line.Contains('\r', StringComparison.Ordinal));
        Assert.Equal(Broken, Text(Entries(app.LogFiles)[^1], "Value"));
    }

    [Fact]
    public async Task AStartThatFailsIsInTheFile()
    {
        await using var app = App();
        await using var broken = app.WithWebHostBuilder(builder => builder.ConfigureServices(
            services => services.AddSingleton(new TimeZoneFinder(_ => null))));

        // Which error the test host reports depends on timing. The log does not.
        Assert.ThrowsAny<Exception>(() => broken.CreateClient());

        var entry = Assert.Single(Entries(app.LogFiles), logged => Text(logged, "@l") == "Fatal");
        Assert.Contains("parish time zone", Text(entry, "@x"), StringComparison.Ordinal);
    }

    [Fact]
    public async Task TheLastEntryIsThereAfterTheAppStops()
    {
        using var folder = new LogFolder();
        var last = Planted();
        await using (var app = App(("Logs:Folder", folder.Path)))
        {
            using var client = app.CreateClient();
            Write(app, last);
        }

        Assert.Contains(Entries(folder), entry => Text(entry, "Value") == last);
    }

    [Fact]
    public async Task ADatabaseMessageInsideAListAMapOrAnObjectIsRemovedToo()
    {
        var message = Planted();
        await using var app = App();
        using var client = app.CreateClient();
        var logger = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Planted");

        LogShapes(logger, [message], new() { ["first"] = message }, new(message), new PlantedDatabaseError(message));

        var logged = Assert.Single(Entries(app.LogFiles), entry => Text(entry, "SourceContext") == "Planted");
        Assert.All(["List", "Map", "Item"], field => Assert.Equal("[removed]", Text(logged, field)));
        Assert.DoesNotContain(message, Written(app.LogFiles), StringComparison.Ordinal);
    }

    // Code can put the message of an error straight into the text of the entry.
    [Fact]
    public async Task ADatabaseOrMailMessageInTheTextOfAnEntryIsRemovedToo()
    {
        var data = Planted();
        var mail = Planted();
        var printed = Planted();
        await using var app = App();
        using var client = app.CreateClient();
        var logger = Planting(app);

        LogText(logger, "Save failed: " + data, new PlantedDatabaseError(data));
        LogText(logger, "Send failed: " + mail, Thrown(new PlantedSendException(mail)));
        // With the error itself not at hand.
        LogText(logger, "Send failed: " + new PlantedSendException(printed), null);

        var logged = PlantedEntries(app);
        Assert.Equal(["[removed]", "[removed]", "[removed]"], logged.Select(entry => Text(entry, "@mt")));
        foreach (var value in new[] { data, mail, printed })
        {
            Assert.DoesNotContain(value, Written(app.LogFiles), StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task AMailErrorInTheKeyOfAMapIsRemovedToo()
    {
        var said = Planted();
        await using var app = App();
        using var client = app.CreateClient();

        LogMap(Planting(app), new() { [new PlantedSendException(said).ToString()] = "one" });

        Assert.Equal("[removed]", Text(Assert.Single(PlantedEntries(app)), "Map"));
        Assert.DoesNotContain(said, Written(app.LogFiles), StringComparison.Ordinal);
    }

    // Outside Development the error handler answers first. Here the refusal passes the request line itself.
    [Fact]
    public async Task InDevelopmentARefusedRequestKeepsItsStatusInTheLine()
    {
        await using var app = AppFactory.WithoutDatabase("Development", planted: true);
        using var client = app.CreateClient();

        using var refused = await client.GetAsync(Errors + "too-large", Cancel);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, refused.StatusCode);
        var line = Assert.Single(await RequestLines(app.LogFiles, 1));
        Assert.Equal("413", Text(line, "Status"));
    }

    [Fact]
    public async Task APrivateValueIsRemovedWhereverItStands()
    {
        var name = Planted();
        var tail = Planted();
        var token = "a1" + Guid.NewGuid().ToString("N");
        var code = RandomNumberGenerator.GetInt32(100_000, 1_000_000).ToString(CultureInfo.InvariantCulture);
        (string Planted, string Written)[] values =
        [
            (name + "@example.test", "[removed]"),
            ("https://example.test/reset#" + tail, "https://example.test/reset[removed]"),
            (token, "[removed]"),
            (code, "[removed]"),
        ];
        await using var app = App();
        using var client = app.CreateClient();
        var logger = Planting(app);

        foreach (var (planted, _) in values)
        {
            LogPlaces(logger, planted, [planted], new() { ["first"] = planted }, new() { [planted] = "kept" }, new(planted));
        }

        LogValue(logger, new Uri("https://example.test/reset?key=" + tail));

        var logged = PlantedEntries(app);
        Assert.Equal(values.Length + 1, logged.Count);
        Assert.All(values.Zip(logged), pair =>
        {
            var (value, entry) = pair;
            Assert.Equal(value.Written, Text(entry, "Value"));
            Assert.Equal(value.Written, entry.GetProperty("List")[0].GetString());
            Assert.Equal(value.Written, entry.GetProperty("Map").GetProperty("first").GetString());
            Assert.Equal("kept", entry.GetProperty("Keys").GetProperty(value.Written).GetString());
            Assert.Equal(value.Written, entry.GetProperty("Item").GetProperty("Word").GetString());
        });
        Assert.Equal("https://example.test/reset[removed]", Text(logged[^1], "Error"));
        var written = Written(app.LogFiles);
        foreach (var secret in new[] { name, tail, token })
        {
            Assert.DoesNotContain(secret, written, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task TwoPrivateKeysOfOneMapAreBothKept()
    {
        var first = Planted();
        var second = Planted();
        await using var app = App();
        using var client = app.CreateClient();

        LogMap(Planting(app), new() { [first + "@example.test"] = "one", [second + "@example.test"] = "two" });

        var map = Assert.Single(PlantedEntries(app)).GetProperty("Map").EnumerateObject().ToList();
        Assert.Equal(["one", "two"], map.Select(pair => pair.Value.GetString()));
        Assert.All(map, pair => Assert.StartsWith("[removed]", pair.Name, StringComparison.Ordinal));
    }

    [Fact]
    public async Task APrivateNameIsRemovedWhateverItHolds()
    {
        var word = Planted();
        await using var app = App();
        using var client = app.CreateClient();

        var logger = Planting(app);
        LogNames(logger, word, 4711, null, word, 503);
        LogHeld(logger, new(word, word, 503), new() { ["apiSecret"] = word });

        var logged = PlantedEntries(app);
        var entry = logged[0];
        Assert.All(
            ["Password", "SignInCode", "ResetLink", "NewEmail"],
            field => Assert.Equal("[removed]", Text(entry, field)));
        Assert.Equal("503", Text(entry, "StatusCode"));
        var item = logged[1].GetProperty("Item");
        Assert.Equal("[removed]", Text(item, "Password"));
        Assert.Equal("[removed]", Text(item, "Token"));
        Assert.Equal("503", Text(item, "StatusCode"));
        Assert.Equal("[removed]", Text(logged[1].GetProperty("Map"), "apiSecret"));
        Assert.DoesNotContain(word, Written(app.LogFiles), StringComparison.Ordinal);
    }

    [Fact]
    public async Task AnAddressInTheTextOrInAnErrorIsGoneAndTheRestStays()
    {
        var outer = Planted();
        var inner = Planted();
        await using var app = App();
        using var client = app.CreateClient();
        var error = Thrown(new InvalidOperationException(
            $"Send to {outer}@example.test failed.", Thrown(new ArgumentException($"No box for {inner}@example.test."))));

        LogTyped(Planting(app), 3, error);

        var entry = Assert.Single(PlantedEntries(app));
        Assert.StartsWith("Send to [removed] failed after ", Text(entry, "@mt"), StringComparison.Ordinal);
        Assert.Equal("3", Text(entry, "Tries"));
        var written = Text(entry, "@x");
        Assert.Contains("System.InvalidOperationException: Send to [removed] failed.", written, StringComparison.Ordinal);
        Assert.Contains("System.ArgumentException: No box for [removed].", written, StringComparison.Ordinal);
        Assert.Contains("   at ", written, StringComparison.Ordinal);
        foreach (var value in new[] { InTheText, outer, inner })
        {
            Assert.DoesNotContain(value, Written(app.LogFiles), StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task AnErrorWithNothingPrivateStaysWhole()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var error = Thrown(new InvalidOperationException("Row 123456 is locked."));

        LogRefused(Planting(app), error);

        Assert.Same(error, Assert.Single(app.Logs.Entries, entry => entry.Message == "Could not connect.").Error);
    }

    [Fact]
    public async Task AMailErrorIsWrittenAsTypeAndStackOnly()
    {
        var said = Planted();
        var below = Planted();
        var parsed = Planted();
        var other = Planted();
        await using var app = App();
        using var client = app.CreateClient();
        var logger = Planting(app);
        var mail = Thrown(new PlantedSendException(
            $"Mailbox refused: {said}", Thrown(new InvalidOperationException($"The server said {below}"))));
        var tree = new AggregateException(
            new InvalidOperationException("No mail here."),
            new InvalidOperationException($"Wrapped: {mail.Message}", mail),
            Thrown(new PlantedParseException($"Cannot read {parsed}")));

        LogFailed(logger, mail.Message, mail, tree);
        // Only as a value, so nothing but the printed text shows what it is.
        LogValue(logger, mail);
        LogRefused(logger, Thrown(new PlantedOtherException($"Kept {other}")));

        var logged = PlantedEntries(app);
        var error = Text(logged[0], "@x");
        foreach (var part in new[] { "System.AggregateException", "MailKit.Planted.PlantedSendException", "MimeKit.PlantedParseException", "   at " })
        {
            Assert.Contains(part, error, StringComparison.Ordinal);
        }

        Assert.Equal("[removed]", Text(logged[0], "Reason"));
        Assert.Equal("[removed]", Text(logged[0], "Error"));
        Assert.Equal("[removed]", Text(logged[1], "Error"));
        Assert.Contains("Kept " + other, Text(logged[2], "@x"), StringComparison.Ordinal);
        var written = Written(app.LogFiles);
        foreach (var value in new[] { said, below, parsed, "Mailbox refused", "No mail here" })
        {
            Assert.DoesNotContain(value, written, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task AMailErrorKeepsItsNumbers()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var mail = Thrown(new PlantedSendException("Mailbox refused.") { StatusCode = PlantedStatus.Refused, ErrorCode = 7 });

        LogRefused(Planting(app), mail);

        var error = Text(Assert.Single(PlantedEntries(app)), "@x");
        Assert.StartsWith("MailKit.Planted.PlantedSendException: StatusCode 550, ErrorCode 7", error, StringComparison.Ordinal);
        Assert.DoesNotContain("Mailbox refused", Written(app.LogFiles), StringComparison.Ordinal);
    }

    [Fact]
    public async Task NumbersTimesAndRowIdsStayReadable()
    {
        var id = Guid.NewGuid();
        var at = new DateTimeOffset(2027, 1, 1, 12, 34, 56, TimeSpan.FromHours(8));
        await using var app = App();
        using var client = app.CreateClient();

        LogFacts(Planting(app), 123456, at, id);

        var entry = Assert.Single(PlantedEntries(app));
        Assert.Equal(123456, entry.GetProperty("Count").GetInt32());
        Assert.Equal(at, entry.GetProperty("At").GetDateTimeOffset());
        Assert.Equal(id, entry.GetProperty("RowId").GetGuid());
    }

    [Fact]
    public async Task TheIdOfAnActionStaysReadable()
    {
        var token = "a1" + Guid.NewGuid().ToString("N");
        await using var app = App();
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + "answers", Cancel);
        var reference = await ReferenceOf(response);
        LogAction(Planting(app), token);

        var entry = Assert.Single(Entries(app.LogFiles), logged => Text(logged, "ReferenceId") == reference);
        Assert.True(Guid.TryParse(Text(entry, "ActionId"), out _), "The id of the action is gone.");
        // Only something shaped like an id is let through under that name.
        Assert.Equal("[removed]", Text(Assert.Single(PlantedEntries(app)), "ActionId"));
    }

    [Fact]
    public async Task ARequestPathLosesAnAddressAndKeepsALongToken()
    {
        var name = Planted();
        // A long token in a path stays (D-437).
        var asked = "/api/v1/a1" + Guid.NewGuid().ToString("N") + "/" + new string('a', 5000);
        await using var app = App();
        using var client = app.CreateClient();

        using var withAddress = await client.GetAsync($"{Site}/api/v1/nothing/{name}@example.test/more", Cancel);
        await RequestLines(app.LogFiles, 1);
        using var withToken = await client.GetAsync(Site + asked, Cancel);

        var lines = await RequestLines(app.LogFiles, 2);
        foreach (var field in new[] { "Path", "RequestPath" })
        {
            Assert.Equal(["/api/v1/nothing/[removed]/more", asked[..200]], lines.Select(line => Text(line, field)));
        }

        Assert.DoesNotContain(name, Written(app.LogFiles), StringComparison.Ordinal);
    }

    // A visitor chooses the path, so what looks like a printed error there must not hide it.
    [Theory]
    [InlineData("Microsoft.Data.SqlClient.SqlException")]
    [InlineData("MailKit.PlantedException")]
    [InlineData("MimeKit.Planted.ParseException")]
    public async Task APathThatLooksLikeAPrintedErrorStaysInTheLine(string asked)
    {
        var path = "/api/v1/nothing/" + asked;
        await using var app = App();
        using var client = app.CreateClient();

        using var missing = await client.GetAsync(Site + path, Cancel);

        var line = Assert.Single(await RequestLines(app.LogFiles, 1));
        Assert.Equal((path, path), (Text(line, "Path"), Text(line, "RequestPath")));
    }

    [Fact]
    public async Task APathThatIsNoAddressOfARequestOrHoldsTheTextOfTheErrorIsRemoved()
    {
        var said = Planted();
        await using var app = App();
        using var client = app.CreateClient();
        var logger = Planting(app);
        var mail = Thrown(new PlantedSendException(said));

        // A printed error under the name of a path, with the error itself not at hand.
        LogPath(logger, mail.ToString());
        // And the text of the error at hand, inside a path.
        LogPathAndError(logger, "/api/v1/" + said, mail);

        var logged = PlantedEntries(app);
        Assert.All(logged, entry => Assert.Equal("[removed]", Text(entry, "Path")));
        Assert.DoesNotContain(said, Written(app.LogFiles), StringComparison.Ordinal);
    }

    private static AppFactory App(params (string Key, string Value)[] settings) =>
        AppFactory.WithoutDatabase("Production", planted: true, settings: settings.ToDictionary(set => set.Key, set => set.Value));

    private static string Planted() => "planted-" + Guid.NewGuid().ToString("N")[..12];

    // The request line is written after the answer is sent, so it may land a moment later.
    private static async Task<List<JsonElement>> RequestLines(LogFolder folder, int count)
    {
        for (var tries = 0; ; tries++)
        {
            var lines = Entries(folder).Where(entry => entry.TryGetProperty("ElapsedMs", out _)).ToList();
            if (lines.Count >= count || tries == 200)
            {
                Assert.Equal(count, lines.Count);
                return lines;
            }

            await Task.Delay(25, Cancel);
        }
    }

    // Every value of every entry, as it reads once the file format is undone.
    private static string Written(LogFolder folder) =>
        string.Join('\n', Entries(folder).SelectMany(entry => entry.EnumerateObject()).Select(field => field.Value.ToString()));

    private static async Task Save(DbContextOptions<WordContext> options, string word)
    {
        await using var words = new WordContext(options);
        words.Add(new Word { Id = word });
        await words.SaveChangesAsync(Cancel);
    }

    // The shared local database now and then drops a connection before it answers (233). Then, and only
    // then, it is asked again (D-454).
    private static async Task<SqlException> Refusal(SqlConnectionStringBuilder connection)
    {
        for (var tries = 1; ; tries++)
        {
            await using var refused = new SqlConnection(connection.ConnectionString);
            var error = await Assert.ThrowsAsync<SqlException>(() => refused.OpenAsync(Cancel));
            if (error.Number != 233 || tries == 3)
            {
                return error;
            }
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Save failed: {Reason} {Error}")]
    private static partial void LogFailed(ILogger logger, string reason, object error, Exception exception);

    [LoggerMessage(Level = LogLevel.Error, Message = "Save failed: {Error}")]
    private static partial void LogValue(ILogger logger, object error);

    [LoggerMessage(Level = LogLevel.Error, Message = "Read {Path}")]
    private static partial void LogPath(ILogger logger, string path);

    [LoggerMessage(Level = LogLevel.Error, Message = "Read {Path}")]
    private static partial void LogPathAndError(ILogger logger, string path, Exception exception);

    [LoggerMessage(Level = LogLevel.Error, Message = "Could not connect.")]
    private static partial void LogRefused(ILogger logger, Exception exception);

    [LoggerMessage(Level = LogLevel.Error, Message = "Rows {List} {Map} {@Item}")]
    private static partial void LogShapes(
        ILogger logger, List<string> list, Dictionary<string, string> map, PlantedRow item, Exception exception);

    [LoggerMessage(Level = LogLevel.Error, Message = "Places {Value} {List} {Map} {Keys} {@Item}")]
    private static partial void LogPlaces(
        ILogger logger,
        string value,
        List<string> list,
        Dictionary<string, string> map,
        Dictionary<string, string> keys,
        PlantedRow item);

    // The text as given, the way a call without a fixed text logs it.
    private static void LogText(ILogger logger, string text, Exception? exception) => logger.Log(
        LogLevel.Error,
        default,
        new KeyValuePair<string, object?>[] { new("{OriginalFormat}", text) },
        exception,
        (_, _) => text);

    [LoggerMessage(Level = LogLevel.Error, Message = "Map {Map}")]
    private static partial void LogMap(ILogger logger, Dictionary<string, string> map);

    [LoggerMessage(
        Level = LogLevel.Error,
        Message = "Names {Password} {SignInCode} {ResetLink} {NewEmail} {StatusCode}")]
    private static partial void LogNames(
        ILogger logger, string password, int signInCode, string? resetLink, string newEmail, int statusCode);

    [LoggerMessage(Level = LogLevel.Error, Message = "Held {@Item} {Map}")]
    private static partial void LogHeld(ILogger logger, PlantedSignIn item, Dictionary<string, string> map);

    [LoggerMessage(Level = LogLevel.Error, Message = "Send to " + InTheText + " failed after {Tries} tries.")]
    private static partial void LogTyped(ILogger logger, int tries, Exception exception);

    [LoggerMessage(Level = LogLevel.Error, Message = "{Count} rows at {At} for {RowId}")]
    private static partial void LogFacts(ILogger logger, int count, DateTimeOffset at, Guid rowId);

    [LoggerMessage(Level = LogLevel.Error, Message = "Action {ActionId}")]
    private static partial void LogAction(ILogger logger, string actionId);

    private static ILogger Planting(AppFactory app) =>
        app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Planted");

    private static List<JsonElement> PlantedEntries(AppFactory app) =>
        [.. Entries(app.LogFiles).Where(entry => Text(entry, "SourceContext") == "Planted")];

    // Thrown once, so that the error has a stack.
    private static T Thrown<T>(T error)
        where T : Exception
    {
        try
        {
            throw error;
        }
        catch (T caught)
        {
            return caught;
        }
    }

#pragma warning disable RS0030 // The log library names its files by the computer's own date.
    private static string Today() => TimeProvider.System.GetLocalNow().ToString("yyyyMMdd", null);
#pragma warning restore RS0030

    private static void Write(AppFactory app, string value) => Write(app.Services, value);

    private static void Write(IServiceProvider services, string value)
    {
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("Planted");
        LogPlanted(logger, value);
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Planted {Value}")]
    private static partial void LogPlanted(ILogger logger, string value);

    private static async Task<string> ReferenceOf(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(Cancel));
        return json.RootElement.GetProperty("referenceId").GetString()!;
    }

    // Each line of a file is one entry.
    private static List<JsonElement> Entries(LogFolder folder) =>
        [.. folder.Lines().Select(line =>
        {
            using var json = JsonDocument.Parse(line);
            return json.RootElement.Clone();
        })];

    private static string Text(JsonElement entry, string field) =>
        entry.TryGetProperty(field, out var value) ? value.ToString() : "";

    [GeneratedRegex(@"^olmcp-\d{8}\.log$")]
    private static partial Regex DailyFile();

    // Gives every request an address, as a real visitor has one.
    private sealed class Visitor(string address) : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, then) =>
            {
                context.Connection.RemoteIpAddress = IPAddress.Parse(address);
                return then(context);
            });
            next(app);
        };
    }

    private sealed record PlantedRow(string Word);

    private sealed record PlantedSignIn(string Password, string Token, int StatusCode);

    // Stands for any database error.
    private sealed class PlantedDatabaseError(string message) : DbException(message);

    // A made-up table whose key is what somebody typed.
    private sealed class Word
    {
        public required string Id { get; set; }
    }

    private sealed class WordContext(DbContextOptions<WordContext> options) : DbContext(options)
    {
        public DbSet<Word> Words => Set<Word>();
    }
}
