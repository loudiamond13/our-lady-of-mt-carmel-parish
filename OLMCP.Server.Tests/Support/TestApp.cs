using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace OLMCP.Server.Tests.Support;

// A temporary folder for one test app's log files. It is there only once something is written.
public sealed class LogFolder : IDisposable
{
    public string Path { get; } =
        System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"olmcp-test-logs-{Guid.NewGuid():N}");

    public string[] Files() =>
        Directory.Exists(Path) ? [.. Directory.GetFiles(Path, "*", SearchOption.AllDirectories).Order(StringComparer.Ordinal)] : [];

    // Every line of every file, also while the app still writes.
    public IReadOnlyList<string> Lines() => [.. Files().SelectMany(ReadLines)];

    public void Dispose()
    {
        if (Directory.Exists(Path))
        {
            Directory.Delete(Path, recursive: true);
        }
    }

    private static IEnumerable<string> ReadLines(string file)
    {
        using var stream = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        using var reader = new StreamReader(stream);
        while (reader.ReadLine() is { } line)
        {
            yield return line;
        }
    }
}

// Every app under test is one of these, so none writes to the project's own log folder.
public class TestApp(Action<IWebHostBuilder>? configure = null) : WebApplicationFactory<Program>
{
    public LogFolder LogFiles { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Logs:Folder", LogFiles.Path);
        configure?.Invoke(builder);
    }

    // After the app, which holds its log file open until then.
    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        LogFiles.Dispose();
    }
}
