using System.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using OLMCP.Server.Data;
using OLMCP.Server.Shared.Preview;

namespace OLMCP.Server.Shared.Hosting;

// The lines that answer what only the host can tell (DEP-11): numbers and yes or no, never a value.
internal sealed partial class HostReport(
    ILogger<HostReport> logger,
    IConfiguration configuration,
    IHostEnvironment environment,
    IServiceScopeFactory scopes,
    TimeProvider clock) : IHostedLifecycleService, IDisposable
{
    private const string NoAnswer = "no answer";

    // Late enough for the first requests to show in the numbers, early enough to come before a stop.
    private static readonly TimeSpan FirstMemory = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan NextMemory = TimeSpan.FromHours(1);
    private static readonly TimeSpan DatabaseLimit = TimeSpan.FromSeconds(30);

    private readonly CancellationTokenSource stop = new();
    private Task questions = Task.CompletedTask;
    private ITimer? memory;
    private int stopped;

    public Task StartingAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    public Task StartAsync(CancellationToken cancellationToken)
    {
        var address = Arrived(configuration["Site:Address"]);
        var code = configuration["Preview:Code"];
        var codeArrived = Arrived(code);
        // The same rule as the lock uses.
        var codeValid = YesNo(PreviewPass.For(code, clock) is not null);
        var database = Arrived(configuration.GetConnectionString("AppDb"));
        LogAddressSetting(logger, address);
        LogCodeSetting(logger, codeArrived, codeValid);
        LogDatabaseSetting(logger, database);
        return Task.CompletedTask;
    }

    public Task StartedAsync(CancellationToken cancellationToken)
    {
        LogStarted(logger);
        memory = clock.CreateTimer(_ => ReportMemory(), null, FirstMemory, NextMemory);
        // Away from the start, which they must not hold up.
        questions = Task.Run(AskAsync, CancellationToken.None);
        return Task.CompletedTask;
    }

    public async Task StoppingAsync(CancellationToken cancellationToken)
    {
        // A host can be asked to stop more than once.
        if (Interlocked.Exchange(ref stopped, 1) != 0)
        {
            return;
        }

        LogStopping(logger);
        await stop.CancelAsync();
        if (memory is not null)
        {
            await memory.DisposeAsync();
        }
    }

    public Task StopAsync(CancellationToken cancellationToken) => questions.WaitAsync(cancellationToken);

    public Task StoppedAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    public void Dispose()
    {
        memory?.Dispose();
        stop.Dispose();
    }

    private static string Arrived(string? value) => YesNo(!string.IsNullOrEmpty(value));

    private static string YesNo(bool value) => value ? "yes" : "no";

    private static long Megabytes(long bytes) => bytes / (1024 * 1024);

    private void ReportMemory()
    {
        // An error inside a timer would end the app.
        try
        {
            using var process = Process.GetCurrentProcess();
            var privateMb = Megabytes(process.PrivateMemorySize64);
            var workingSetMb = Megabytes(process.WorkingSet64);
            var managedMb = Megabytes(GC.GetTotalMemory(forceFullCollection: false));
            LogMemory(logger, privateMb, workingSetMb, managedMb);
        }
        catch (Exception)
        {
            LogNoMemory(logger);
        }
    }

    private async Task AskAsync()
    {
        if (KeepFolder.Mark(environment.ContentRootPath) is { } there)
        {
            var answer = YesNo(there);
            LogMarker(logger, answer);
        }
        else
        {
            LogNoMarker(logger);
        }

        if (await DatabaseVersionAsync() is { } version)
        {
            LogDatabaseVersion(logger, version);
        }
    }

    // Nothing when the app stops first.
    private async Task<string?> DatabaseVersionAsync()
    {
        try
        {
            // A silent database can hold a call long after it is cancelled, so the wait ends by itself.
            return await Task.Run(ReadVersionAsync).WaitAsync(DatabaseLimit, stop.Token);
        }
        catch (Exception)
        {
            // The error text can name the server, so nothing of it is kept.
            return stop.IsCancellationRequested ? null : NoAnswer;
        }
    }

    private async Task<string> ReadVersionAsync()
    {
        await using var scope = scopes.CreateAsyncScope();
        // Its own context, which logs nothing: a failed connection would name the server.
        var silent = new DbContextOptionsBuilder<AppDbContext>(
                scope.ServiceProvider.GetRequiredService<DbContextOptions<AppDbContext>>())
            .UseLoggerFactory(NullLoggerFactory.Instance);
        await using var context = new AppDbContext(silent.Options);
        var connection = context.Database.GetDbConnection();
        await connection.OpenAsync();
        // The opened connection already holds it, so no question is sent. Only numbers are kept.
        return Version.TryParse(connection.ServerVersion, out var version) ? version.ToString() : NoAnswer;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Host setting for the website address arrived: {Arrived}")]
    private static partial void LogAddressSetting(ILogger logger, string arrived);

    [LoggerMessage(
        Level = LogLevel.Information,
        Message = "Host setting for the preview code arrived: {Arrived}. Valid form: {Valid}")]
    private static partial void LogCodeSetting(ILogger logger, string arrived, string valid);

    [LoggerMessage(Level = LogLevel.Information, Message = "Host setting for the database connection arrived: {Arrived}")]
    private static partial void LogDatabaseSetting(ILogger logger, string arrived);

    [LoggerMessage(Level = LogLevel.Information, Message = "The app started.")]
    private static partial void LogStarted(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "The app is stopping.")]
    private static partial void LogStopping(ILogger logger);

    [LoggerMessage(
        Level = LogLevel.Information,
        Message = "Memory: private {PrivateMb} MB, working set {WorkingSetMb} MB, managed {ManagedMb} MB")]
    private static partial void LogMemory(ILogger logger, long privateMb, long workingSetMb, long managedMb);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Memory: the app cannot read its own numbers.")]
    private static partial void LogNoMemory(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "Marker in the folder keep is there: {There}")]
    private static partial void LogMarker(ILogger logger, string there);

    [LoggerMessage(Level = LogLevel.Information, Message = "Marker in the folder keep: not written inside a code repository")]
    private static partial void LogNoMarker(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "Database version: {Version}")]
    private static partial void LogDatabaseVersion(ILogger logger, string version);
}
