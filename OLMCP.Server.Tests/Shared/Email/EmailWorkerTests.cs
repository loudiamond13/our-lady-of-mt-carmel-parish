using System.Data.Common;
using System.Net;
using System.Threading.Channels;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;
using static OLMCP.Server.Tests.Support.EmailTestHost;

namespace OLMCP.Server.Tests.Email;

// The work in the background: it survives its errors, wakes on time and stops cleanly.
// The clock moves only when a test moves it, and only while the worker sleeps.
public sealed class EmailWorkerTests(OwnDatabase database) : IClassFixture<OwnDatabase>, IAsyncLifetime
{
    private const string PassFailed = "A pass of the email worker failed.";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    private static TimeSpan Minutes(int count) => TimeSpan.FromMinutes(count);

    public async ValueTask InitializeAsync() => await database.ClearEmailsAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Fact]
    public async Task APassThatThrowsIsLoggedOnceAndTheAppStillAnswersAndTheNextPassWorks()
    {
        var clock = new SleepingClock();
        var parts = new Parts { Fails = true };
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        Assert.Equal(Minutes(1), await clock.SleepAsync());

        var entry = Assert.Single(app.Logs.Entries, one => one.Message == PassFailed);
        Assert.Equal(LogLevel.Error, entry.Level);
        using var answer = await client.GetAsync("/api/v1/nothing", Cancel);
        Assert.Equal(HttpStatusCode.NotFound, answer.StatusCode);

        parts.Fails = false;
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await clock.AfterAsync(Minutes(1));

        Assert.Single(parts.Sender.Sends);
        Assert.Equal(EmailStatus.Sent, (await database.EmailAsync(row.Id)).Status);
        Assert.Single(app.Logs.Entries, one => one.Message == PassFailed);
    }

    [Fact]
    public async Task PassesThatKeepFailingPauseLongerEachTimeUpToFifteenMinutes()
    {
        var clock = new SleepingClock();
        var parts = new Parts { Fails = true };
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        var pauses = new List<TimeSpan> { await clock.SleepAsync() };

        while (pauses.Count < 6)
        {
            pauses.Add(await clock.AfterAsync(pauses[^1]));
        }

        Assert.Equal([Minutes(1), Minutes(2), Minutes(4), Minutes(8), Minutes(15), Minutes(15)], pauses);
        Assert.Equal(6, app.Logs.Entries.Count(one => one.Message == PassFailed));

        // One that works, and then the pauses start short again.
        parts.Fails = false;
        Assert.Equal(Minutes(1), await clock.AfterAsync(Minutes(15)));
        Assert.Equal(6, app.Logs.Entries.Count(one => one.Message == PassFailed));
        parts.Fails = true;
        Assert.Equal(Minutes(1), await clock.AfterAsync(Minutes(1)));
        Assert.Equal(Minutes(2), await clock.AfterAsync(Minutes(1)));
        Assert.Equal(8, app.Logs.Entries.Count(one => one.Message == PassFailed));
    }

    [Fact]
    public async Task WithNoConnectionStringTheWorkerAsksTheDatabaseNothing()
    {
        var asked = new ConnectionCounter();
        var logs = new CapturedLogs();
        await using var app = new TestApp(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseWebRoot(AppFactory.EmptyWebRoot());
            builder.UseSetting("ConnectionStrings:AppDb", "");
            builder.ConfigureServices(services =>
            {
                services.AddSingleton<Serilog.Core.ILogEventSink>(logs);
                services.ConfigureDbContext<AppDbContext>(options => options.AddInterceptors(asked));
            });
        })
        {
            RunEmailWorker = true,
        };

        await Worker(app.Services).ExecuteTask!.WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        Assert.Equal(0, asked.Count);
        Assert.Single(logs.Entries, one => one.Message.Contains("ConnectionStrings:AppDb", StringComparison.Ordinal)
            && one.Level == LogLevel.Warning);
        Assert.DoesNotContain(logs.Entries, one => one.Level >= LogLevel.Error);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task AStopDuringAPauseEndsTheWorkerWithNoNewError(bool afterAFailure)
    {
        var clock = new SleepingClock();
        var parts = new Parts { Fails = afterAFailure };
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        await clock.SleepAsync();
        var worker = Worker(app.Services);

        await worker.StopAsync(Cancel);

        Assert.True(worker.ExecuteTask!.IsCompletedSuccessfully);
        Assert.Equal(afterAFailure ? 1 : 0, app.Logs.Entries.Count(one => one.Level >= LogLevel.Error));
    }

    [Fact]
    public async Task AStopDuringASendEndsTheWorkerWithNoErrorAndTheEmailStaysWaiting()
    {
        var clock = new SleepingClock();
        var parts = new Parts();
        var sending = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        parts.Sender.During = token =>
        {
            sending.SetResult();
            return Task.Delay(Timeout.InfiniteTimeSpan, token);
        };
        var row = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        await sending.Task.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
        var worker = Worker(app.Services);

        await worker.StopAsync(Cancel);

        Assert.True(worker.ExecuteTask!.IsCompletedSuccessfully);
        Assert.DoesNotContain(app.Logs.Entries, one => one.Level >= LogLevel.Error);
        Assert.Equal(EmailStatus.Waiting, (await database.EmailAsync(row.Id)).Status);
    }

    // A silent database, or a handler that does not listen, must not hold up the end of the app.
    [Fact]
    public async Task APassThatDoesNotEndHoldsTheStopForFiveSecondsAtMost()
    {
        var clock = new SleepingClock();
        var parts = new Parts();
        var writing = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var never = new TaskCompletionSource<AddressedEmail?>(TaskCreationOptions.RunContinuationsAsynchronously);
        parts.Handler.Answer = _ =>
        {
            writing.SetResult();
            return never.Task;
        };
        await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        await writing.Task.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
        var worker = Worker(app.Services);

        var stopping = worker.StopAsync(Cancel);

        Assert.Equal(TimeSpan.FromSeconds(5), await clock.SleepAsync());
        Assert.False(stopping.IsCompleted);
        clock.Advance(TimeSpan.FromSeconds(5));
        await stopping.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
        Assert.True(worker.ExecuteTask!.IsCompletedSuccessfully);
        Assert.DoesNotContain(app.Logs.Entries, one => one.Level >= LogLevel.Error);
        // Let go, so that nothing is left waiting.
        never.SetResult(null);
    }

    [Fact]
    public async Task EndedEmailsAreRemovedAtTheStartAndAgainAfterADay()
    {
        var clock = new SleepingClock();
        var old = await EndedAsync(Noon.AddDays(-31));
        await using var app = App(clock, new Parts().Into);
        using var client = app.CreateClient();
        await clock.SleepAsync();
        Assert.False(await IsThereAsync(old));

        var later = await EndedAsync(Noon.AddDays(-31));
        await clock.AfterAsync(Minutes(1));
        Assert.True(await IsThereAsync(later));

        await clock.AfterAsync(TimeSpan.FromDays(1));
        Assert.False(await IsThereAsync(later));
    }

    // The app with the worker on, on the database of this class and on the test's clock.
    private AppFactory App(
        SleepingClock clock,
        Action<IServiceCollection>? parts = null,
        Dictionary<string, string>? settings = null,
        string environment = "Testing")
    {
        // A mail server on the same machine that no test ever calls.
        var values = new Dictionary<string, string>
        {
            ["Mail:Host"] = "localhost",
            ["Mail:Port"] = "1025",
            ["Mail:Security"] = "none",
            ["Mail:From"] = "parish@example.test",
            ["Site:Address"] = Site,
        };
        foreach (var (key, value) in settings ?? [])
        {
            values[key] = value;
        }

        return new(database.Name, database.ConnectionString)
        {
            EnvironmentName = environment,
            RunEmailWorker = true,
            Settings = values,
            ExtraServices = services =>
            {
                services.AddSingleton<TimeProvider>(clock);
                parts?.Invoke(services);
            },
        };
    }

    private static EmailWorker Worker(IServiceProvider services) =>
        services.GetServices<IHostedService>().OfType<EmailWorker>().Single();

    private async Task<Guid> EndedAsync(DateTimeOffset finished)
    {
        var row = await database.AddEmailAsync(EmailKind.SignInCode, finished, one =>
        {
            one.Status = EmailStatus.Sent;
            one.FinishedAt = finished;
        });
        return row.Id;
    }

    private async Task<bool> IsThereAsync(Guid id)
    {
        await using var context = database.Open();
        return await context.WaitingEmails.AnyAsync(row => row.Id == id, Cancel);
    }

    // The test's clock, which also says when the worker has gone to sleep, and for how long.
    private sealed class SleepingClock() : FakeTimeProvider(Noon)
    {
        // The time limit of a send, which is not a sleep.
        private static readonly TimeSpan SendTime = TimeSpan.FromSeconds(8);

        private readonly Channel<TimeSpan> sleeps = Channel.CreateUnbounded<TimeSpan>();

        public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period)
        {
            var timer = base.CreateTimer(callback, state, dueTime, period);
            // A timer that fires once. The app's other timers repeat.
            if (period == Timeout.InfiniteTimeSpan && dueTime > TimeSpan.Zero && dueTime != SendTime)
            {
                sleeps.Writer.TryWrite(dueTime);
            }

            return timer;
        }

        // A guard against a hang, not a pause.
        public Task<TimeSpan> SleepAsync() =>
            sleeps.Reader.ReadAsync(Cancel).AsTask().WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        // Moves the clock and waits until the worker sleeps again.
        public Task<TimeSpan> AfterAsync(TimeSpan step)
        {
            Advance(step);
            return SleepAsync();
        }
    }

    // A sender, and a handler for codes. Making the handler can fail, which fails the pass.
    private sealed class Parts
    {
        public bool Fails { get; set; }

        public PlantedSender Sender { get; } = new();

        public PlantedHandler Handler { get; } = new(EmailKind.SignInCode);

        public void Into(IServiceCollection services)
        {
            services.RemoveAll<IEmailSender>();
            services.AddSingleton<IEmailSender>(Sender);
            services.AddScoped<IEmailHandler>(
                _ => Fails ? throw new InvalidOperationException("Planted fault.") : Handler);
        }
    }

    private sealed class ConnectionCounter : DbConnectionInterceptor
    {
        private int count;

        public int Count => Volatile.Read(ref count);

        public override ValueTask<InterceptionResult> ConnectionOpeningAsync(
            DbConnection connection, ConnectionEventData eventData, InterceptionResult result,
            CancellationToken cancellationToken = default)
        {
            Interlocked.Increment(ref count);
            return ValueTask.FromResult(result);
        }
    }
}
