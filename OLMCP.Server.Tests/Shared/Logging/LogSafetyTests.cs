using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Logging;

// Everything here is read back from the written files.
public sealed partial class LogSafetyTests
{
    private const int MegaByte = 1024 * 1024;

    // HSTS skips localhost, so the tests use a made-up host.
    private const string Site = "https://parish.example.test";
    private const string Errors = Site + "/api/v1/planted-errors/";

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
        using var client = app.CreateClient();

        using var health = await client.GetAsync(Site + "/health", Cancel);
        using var error = await client.GetAsync(Errors + "throws", Cancel);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, health.StatusCode);
        Assert.Equal(HttpStatusCode.InternalServerError, error.StatusCode);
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

    private static AppFactory App(params (string Key, string Value)[] settings) =>
        AppFactory.WithoutDatabase("Production", planted: true, settings: settings.ToDictionary(set => set.Key, set => set.Value));

    private static string Today() => TimeProvider.System.GetLocalNow().ToString("yyyyMMdd", null);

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
}
