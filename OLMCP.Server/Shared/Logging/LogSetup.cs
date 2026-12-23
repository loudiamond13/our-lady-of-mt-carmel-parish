using System.Diagnostics;
using System.Globalization;
using Serilog;
using Serilog.Configuration;
using Serilog.Core;
using Serilog.Debugging;
using Serilog.Formatting.Compact;
using ILogger = Microsoft.Extensions.Logging.ILogger;

namespace OLMCP.Server.Shared.Logging;

// Log files on the host: one a day, one JSON entry to a line, and never many.
internal static partial class LogSetup
{
    private const long FileSize = 10 * 1024 * 1024;
    private const int FilesKept = 14;

    // Under the content root, which is not served to anyone.
    private const string DefaultFolder = "logs";

    private static string? lastNote;

    // Each app has its own logger. The static one of Serilog stays unused.
    public static IServiceCollection AddLogFiles(this IServiceCollection services)
    {
        // Says so on the error output when a file cannot be written.
        SelfLog.Enable(WriteNote);
        return services.AddSerilog(Configure, preserveStaticLogger: true);
    }

    // The logger repeats its note for every entry, so the same one is written only once in a row.
    private static void WriteNote(string note)
    {
        // The time comes first.
        var text = note[(note.IndexOf(' ', StringComparison.Ordinal) + 1)..];
        if (Interlocked.Exchange(ref lastNote, text) != text)
        {
            Console.Error.WriteLine(note);
        }
    }

    // One line for each request. Of the request it holds the method and the path, without the query.
    public static void UseRequestLines(this WebApplication app)
    {
        var logger = Logger(app);
        app.Use(async (context, next) =>
        {
            var started = Stopwatch.GetTimestamp();
            var method = context.Request.Method;
            // Read first, because the page fallback changes it. Encoded, so it holds no line break.
            var path = context.Request.PathBase.Add(context.Request.Path).ToUriComponent();
            // Stays when an error gets past every handler.
            var status = StatusCodes.Status500InternalServerError;
            try
            {
                await next(context);
                status = context.Response.StatusCode;
            }
            catch (BadHttpRequestException bad)
            {
                status = bad.StatusCode;
                throw;
            }
            finally
            {
                var took = Math.Round(Stopwatch.GetElapsedTime(started).TotalMilliseconds, 1);
                LogRequest(logger, method, path, status, took);
            }
        });
    }

    // Writes why the app could not start, and closes the log file.
    public static void LogFailedStart(this WebApplication app, Exception error)
    {
        var logger = Logger(app);
        LogStartFailed(logger, error);
        ((IDisposable)app).Dispose();
    }

    private static ILogger Logger(WebApplication app) =>
        app.Services.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(LogSetup));

    private static void Configure(IServiceProvider services, LoggerConfiguration log)
    {
        var configuration = services.GetRequiredService<IConfiguration>();
        var environment = services.GetRequiredService<IHostEnvironment>();
        var folder = Path.Combine(
            environment.ContentRootPath,
            configuration["Logs:Folder"] is { Length: > 0 } chosen ? chosen : DefaultFolder);

        // The settings say only which levels are logged. What is written, and where, is decided here.
        var levels = new ConfigurationBuilder()
            .AddInMemoryCollection(configuration.GetSection("Serilog:MinimumLevel").AsEnumerable())
            .Build();
        log.ReadFrom.Configuration(levels);

        log.WriteTo.Sink(new SafeSink(LoggerSinkConfiguration.CreateSink(write =>
        {
            write.File(
                new CompactJsonFormatter(),
                Path.Combine(folder, "olmcp-.log"),
                rollingInterval: RollingInterval.Day,
                fileSizeLimitBytes: FileSize,
                rollOnFileSizeLimit: true,
                retainedFileCountLimit: FilesKept);

            if (environment.IsDevelopment())
            {
                write.Console(formatProvider: CultureInfo.InvariantCulture);
            }

            // The app registers none. A test adds one to read what is logged.
            foreach (var sink in services.GetServices<ILogEventSink>())
            {
                write.Sink(sink);
            }
        })));
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "{Method} {Path} answered {Status} in {ElapsedMs} ms")]
    private static partial void LogRequest(ILogger logger, string method, string path, int status, double elapsedMs);

    [LoggerMessage(Level = LogLevel.Critical, Message = "The app could not start.")]
    private static partial void LogStartFailed(ILogger logger, Exception error);
}
