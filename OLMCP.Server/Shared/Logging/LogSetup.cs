using Serilog;
using Serilog.Core;
using Serilog.Formatting.Compact;

namespace OLMCP.Server.Shared.Logging;

// Log files on the host: one a day, one JSON entry to a line, and never many.
internal static class LogSetup
{
    private const long FileSize = 10 * 1024 * 1024;
    private const int FilesKept = 14;

    // Under the content root, which is not served to anyone.
    private const string DefaultFolder = "logs";

    // Each app has its own logger. The static one of Serilog stays unused.
    public static IServiceCollection AddLogFiles(this IServiceCollection services) =>
        services.AddSerilog(Configure, preserveStaticLogger: true);

    private static void Configure(IServiceProvider services, LoggerConfiguration log)
    {
        var configuration = services.GetRequiredService<IConfiguration>();
        var folder = Path.Combine(
            services.GetRequiredService<IHostEnvironment>().ContentRootPath,
            configuration["Logs:Folder"] is { Length: > 0 } chosen ? chosen : DefaultFolder);

        // The settings say only which levels are logged. What is written, and where, is decided here.
        var levels = new ConfigurationBuilder()
            .AddInMemoryCollection(configuration.GetSection("Serilog:MinimumLevel").AsEnumerable())
            .Build();
        log.ReadFrom.Configuration(levels);

        log.WriteTo.File(
            new CompactJsonFormatter(),
            Path.Combine(folder, "olmcp-.log"),
            rollingInterval: RollingInterval.Day,
            fileSizeLimitBytes: FileSize,
            rollOnFileSizeLimit: true,
            retainedFileCountLimit: FilesKept);

        // The app registers none. A test adds one to read what is logged.
        foreach (var sink in services.GetServices<ILogEventSink>())
        {
            log.WriteTo.Sink(sink);
        }
    }
}
