namespace OLMCP.Server.Shared.Email;

// Sends the waiting emails in the background of the app, and removes the old ones.
// No error here stops the app.
internal sealed partial class EmailWorker(
    EmailSending sending, EmailCleanUp cleanUp, EmailWakeUp wakeUp, IConfiguration configuration,
    TimeProvider clock, ILogger<EmailWorker> logger) : BackgroundService
{
    // So a row that another copy of the app added is found.
    private static readonly TimeSpan LongestSleep = TimeSpan.FromMinutes(1);

    // So nothing can make the worker spin.
    private static readonly TimeSpan ShortestSleep = TimeSpan.FromSeconds(1);

    // After a failed pass, and then after each further one. A save ends a pause early.
    private static readonly TimeSpan[] Pauses = [.. new[] { 1, 2, 4, 8, 15 }.Select(m => TimeSpan.FromMinutes(m))];

    // How long a stop waits for a pass. An email that has just gone is still recorded in it.
    private static readonly TimeSpan StopLimit = TimeSpan.FromSeconds(5);

    private static readonly TimeSpan CleanUpEvery = TimeSpan.FromDays(1);

    // After a clean-up that failed.
    private static readonly TimeSpan CleanUpAgain = TimeSpan.FromHours(1);

    private DateTimeOffset nextCleanUp;

    // Logged, and not to be logged again until it changes (D-418).
    private string? why;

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
                var next = await UntilStoppedAsync(
                    Task.Run(() => PassAsync(stoppingToken), CancellationToken.None), stoppingToken);
                failed = 0;
                await wakeUp.WaitAsync(SleepUntil(next), clock, stoppingToken);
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
                await PauseAsync(Pauses[Math.Min(failed++, Pauses.Length - 1)], stoppingToken)
                    .ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);
            }
        }
    }

    // A save that works shows that the database is back (D-438). A save during the failed pass counts too.
    private async Task PauseAsync(TimeSpan most, CancellationToken stop)
    {
        var started = clock.GetTimestamp();
        if (await wakeUp.WaitAsync(most, clock, stop))
        {
            // Still the shortest sleep, so that saves cannot make the worker spin.
            var left = ShortestSleep - clock.GetElapsedTime(started);
            if (left > TimeSpan.Zero)
            {
                await Task.Delay(left, clock, stop);
            }
        }
    }

    private async Task<DateTimeOffset?> PassAsync(CancellationToken cancel)
    {
        Say(await sending.WhyHeldAsync());
        var next = await sending.RunOnceAsync(cancel);
        if (clock.GetUtcNow() >= nextCleanUp)
        {
            await CleanUpAsync(cancel);
        }

        return next;
    }

    // It has its own catch: a clean-up that fails must not hold the emails back.
    private async Task CleanUpAsync(CancellationToken cancel)
    {
        var again = CleanUpEvery;
        try
        {
            await cleanUp.RunAsync(cancel);
        }
        // A stop passes through.
        catch (Exception error) when (!cancel.IsCancellationRequested)
        {
            LogCleanUpFailed(logger, error);
            again = CleanUpAgain;
        }

        nextCleanUp = clock.GetUtcNow() + again;
    }

    private void Say(string? reason)
    {
        if (reason is not null && reason != why)
        {
            LogCannotSend(logger, reason);
        }

        why = reason;
    }

    // Until the time that the pass gave, between the shortest and the longest sleep.
    private TimeSpan SleepUntil(DateTimeOffset? next)
    {
        var left = next - clock.GetUtcNow() ?? LongestSleep;
        var sleep = TimeSpan.FromTicks(Math.Clamp(left.Ticks, ShortestSleep.Ticks, LongestSleep.Ticks));
        // A timer counts whole milliseconds, so a part of one is rounded up.
        return TimeSpan.FromMilliseconds(Math.Ceiling(sleep.TotalMilliseconds));
    }

    // A call to a silent database can go on long after it is cancelled, so a stop does not wait for it for ever.
    private async Task<T> UntilStoppedAsync<T>(Task<T> pass, CancellationToken stop)
    {
        try
        {
            return await pass.WaitAsync(stop);
        }
        catch (OperationCanceledException) when (stop.IsCancellationRequested)
        {
            return await pass.WaitAsync(StopLimit, clock, CancellationToken.None);
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "A pass of the email worker failed.")]
    private static partial void LogPassFailed(ILogger logger, Exception error);

    [LoggerMessage(Level = LogLevel.Error, Message = "Ended emails could not be removed. The app tries again in an hour.")]
    private static partial void LogCleanUpFailed(ILogger logger, Exception error);

    [LoggerMessage(Level = LogLevel.Warning, Message = "{Reason}")]
    private static partial void LogCannotSend(ILogger logger, string reason);
}
