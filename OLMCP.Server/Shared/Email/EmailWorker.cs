namespace OLMCP.Server.Shared.Email;

// Sends the waiting emails in the background of the app, and removes the old ones.
// No error here stops the app.
internal sealed partial class EmailWorker(
    EmailSending sending, EmailCleanUp cleanUp, IConfiguration configuration, TimeProvider clock,
    ILogger<EmailWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Sleep = TimeSpan.FromMinutes(1);

    // After a failed pass, and then after each further one.
    private static readonly TimeSpan[] Pauses = [.. new[] { 1, 2, 4, 8, 15 }.Select(m => TimeSpan.FromMinutes(m))];

    // How long a stop waits for a pass. An email that has just gone is still recorded in it.
    private static readonly TimeSpan StopLimit = TimeSpan.FromSeconds(5);

    private static readonly TimeSpan CleanUpEvery = TimeSpan.FromDays(1);

    private DateTimeOffset nextCleanUp;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (string.IsNullOrEmpty(configuration.GetConnectionString("AppDb")))
        {
            LogCannotSend(logger, "ConnectionStrings:AppDb is missing, so emails wait.");
            return;
        }

        var failed = 0;
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await UntilStoppedAsync(Task.Run(() => PassAsync(stoppingToken), CancellationToken.None), stoppingToken);
                failed = 0;
                await Task.Delay(Sleep, clock, stoppingToken);
            }
            // Whatever ends the pass of an app that stops is not an error.
            catch (Exception) when (stoppingToken.IsCancellationRequested)
            {
                return;
            }
            catch (Exception error)
            {
                LogPassFailed(logger, error);
                // Here, so that a pass that keeps failing never runs in a tight loop.
                await Task.Delay(Pauses[Math.Min(failed++, Pauses.Length - 1)], clock, stoppingToken)
                    .ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);
            }
        }
    }

    private async Task PassAsync(CancellationToken cancel)
    {
        await sending.RunOnceAsync(cancel);
        if (clock.GetUtcNow() >= nextCleanUp)
        {
            await cleanUp.RunAsync(cancel);
            nextCleanUp = clock.GetUtcNow() + CleanUpEvery;
        }
    }

    // A call to a silent database can go on long after it is cancelled, so a stop does not wait for it for ever.
    private async Task UntilStoppedAsync(Task pass, CancellationToken stop)
    {
        try
        {
            await pass.WaitAsync(stop);
        }
        catch (OperationCanceledException) when (stop.IsCancellationRequested)
        {
            await pass.WaitAsync(StopLimit, clock, CancellationToken.None);
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "A pass of the email worker failed.")]
    private static partial void LogPassFailed(ILogger logger, Exception error);

    [LoggerMessage(Level = LogLevel.Warning, Message = "{Reason}")]
    private static partial void LogCannotSend(ILogger logger, string reason);
}
