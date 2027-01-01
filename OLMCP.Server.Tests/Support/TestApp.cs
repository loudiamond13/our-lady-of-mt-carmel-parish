using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using OLMCP.Server.Shared.Email;

namespace OLMCP.Server.Tests.Support;

// A temporary folder for one test app's log files. It is there only once something is written.
public sealed class LogFolder : IDisposable
{
    public string Path { get; } =
        System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"olmcp-test-logs-{Guid.NewGuid():N}");

    public string[] Files() =>
        Directory.Exists(Path) ? [.. Directory.GetFiles(Path, "*", SearchOption.AllDirectories).Order(StringComparer.Ordinal)] : [];

    // Every whole line of every file, also while the app still writes. Only a line feed ends a line.
    public IReadOnlyList<string> Lines() => [.. Files().SelectMany(ReadLines)];

    public void Dispose() => Delete(Path);

    // The app also stops on its own thread, so a file may still be closing for a moment.
    private static void Delete(string folder)
    {
        for (var attempt = 1; Directory.Exists(folder); attempt++)
        {
            try
            {
                Directory.Delete(folder, recursive: true);
            }
            catch (IOException) when (attempt < 100)
            {
                Thread.Sleep(50);
            }
        }
    }

    private static IEnumerable<string> ReadLines(string file)
    {
        using var stream = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        using var reader = new StreamReader(stream);
        // The last piece is empty, or a line that is not finished.
        return reader.ReadToEnd().Split('\n')[..^1].Select(line => line.TrimEnd('\r'));
    }
}

// Every app under test is one of these, so none writes to the project's own log folder.
public class TestApp(Action<IWebHostBuilder>? configure = null) : WebApplicationFactory<Program>
{
    public LogFolder LogFiles { get; } = new();

    // The "Coming soon" lock (D-263), off unless a test says otherwise. Null leaves the setting out.
    public string? PreviewLock { get; init; } = "off";

    // The email worker, off unless a test says otherwise (MAIL-04). Some tests start this class itself,
    // so the switch is here.
    public bool RunEmailWorker { get; init; }

    // The source that AddUserSecrets adds. Only its name is looked at, never a value.
    public static bool IsOwnersSecrets(JsonConfigurationSource source) => source.Path == "secrets.json";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Logs:Folder", LogFiles.Path);
        if (PreviewLock is not null)
        {
            builder.UseSetting("Preview:Lock", PreviewLock);
        }

        // Development would load the owner's user secrets, and tests must not use them.
        builder.ConfigureAppConfiguration((_, configuration) =>
        {
            var secrets = configuration.Sources.OfType<JsonConfigurationSource>().Where(IsOwnersSecrets).ToList();
            secrets.ForEach(source => configuration.Sources.Remove(source));
        });

        if (!RunEmailWorker)
        {
            // Exactly this one. It fails if the app registers the worker another way.
            builder.ConfigureTestServices(services => services.Remove(services.Single(service =>
                service.ServiceType == typeof(IHostedService)
                && service.ImplementationType == typeof(EmailWorker))));
        }

        configure?.Invoke(builder);
    }

    // After the app, which holds its log file open until then.
    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        LogFiles.Dispose();
    }
}
