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
    private const string CleanUpFailed = "Ended emails could not be removed. The app tries again in an hour.";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    private static TimeSpan Minutes(int count) => TimeSpan.FromMinutes(count);

    private static TimeSpan Second => TimeSpan.FromSeconds(1);

    // As a feature does it: the email is saved, and the save signals the worker.
    private static async Task SaveAnEmailAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        scope.ServiceProvider.GetRequiredService<EmailQueue>().Add(EmailKind.SignInCode, Guid.NewGuid(), null);
        await scope.ServiceProvider.GetRequiredService<AppDbContext>().SaveChangesAsync(Cancel);
    }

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
    public async Task ASavedEmailEndsALongPause()
    {
        var clock = new SleepingClock();
        var parts = new Parts { Fails = true };
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        var pause = await clock.SleepAsync();
        // Four more failed passes reach the longest pause. A count, so that pauses that do not grow cannot loop.
        for (var more = 0; more < 4; more++)
        {
            pause = await clock.AfterAsync(pause);
        }

        Assert.Equal(Minutes(15), pause);
        parts.Fails = false;
        await SaveAnEmailAsync(app.Services);

        // The shortest sleep is still kept.
        Assert.Equal(Second, await clock.SleepAsync());
        Assert.Empty(parts.Sender.Sends);
        Assert.Equal(Minutes(1), await clock.AfterAsync(Second));
        Assert.Single(parts.Sender.Sends);
    }

    [Fact]
    public async Task ASaveThatEndsAPauseDoesNotStartThePausesOverAndTheWorkerDoesNotSpin()
    {
        var clock = new SleepingClock();
        var parts = new Parts { Fails = true };
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        Assert.Equal(Minutes(1), await clock.SleepAsync());
        var passes = 1;

        foreach (var next in new[] { Minutes(2), Minutes(4), Minutes(8) })
        {
            // Two saves close together are one signal.
            await SaveAnEmailAsync(app.Services);
            await SaveAnEmailAsync(app.Services);
            Assert.Equal(Second, await clock.SleepAsync());
            clock.Advance(Second - TimeSpan.FromMilliseconds(1));
            Assert.Equal(passes, app.Logs.Entries.Count(one => one.Message == PassFailed));

            Assert.Equal(next, await clock.AfterAsync(TimeSpan.FromMilliseconds(1)));
            Assert.Equal(++passes, app.Logs.Entries.Count(one => one.Message == PassFailed));
        }
    }

    [Fact]
    public async Task AnEmailSavedWhileAPassFailsIsNotLeftForTheWholePause()
    {
        var clock = new SleepingClock();
        var parts = new Parts { Fails = true };
        await using var app = App(clock, parts.Into);
        var saved = 0;
        // The app's own services: the factory of the test is not ready while its first pass runs.
        parts.BeforeFault = services =>
        {
            if (Interlocked.Exchange(ref saved, 1) == 0)
            {
                SaveAnEmailAsync(services).GetAwaiter().GetResult();
            }
        };
        using var client = app.CreateClient();

        Assert.Equal(Minutes(1), await clock.SleepAsync());
        Assert.Equal(Second, await clock.SleepAsync());
        parts.Fails = false;
        await clock.AfterAsync(Second);

        Assert.Single(parts.Sender.Sends);
    }

    [Fact]
    public async Task AStopInTheShortestSleepAfterASaveEndsTheWorkerAtOnce()
    {
        var clock = new SleepingClock();
        var parts = new Parts { Fails = true };
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        await clock.SleepAsync();
        await SaveAnEmailAsync(app.Services);
        Assert.Equal(Second, await clock.SleepAsync());
        var worker = Worker(app.Services);

        // The clock does not move.
        await worker.StopAsync(Cancel).WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        Assert.True(worker.ExecuteTask!.IsCompletedSuccessfully);
        Assert.Single(app.Logs.Entries, one => one.Level >= LogLevel.Error);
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

    // Nothing listens at the address. The app starts, answers and stops, and the worker waits longer each time.
    [Fact]
    public async Task WithADatabaseThatCannotBeReachedTheAppRunsOnAndTheWorkerWaits()
    {
        var clock = new SleepingClock();
        var logs = new CapturedLogs();
        await using var app = new TestApp(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseWebRoot(AppFactory.EmptyWebRoot());
            builder.UseSetting(
                "ConnectionStrings:AppDb",
                "Server=127.0.0.1,1;Database=no-such-database;Integrated Security=true;Connect Timeout=2");
            foreach (var (key, value) in MailOnThisMachine())
            {
                builder.UseSetting(key, value);
            }

            builder.ConfigureServices(services =>
            {
                services.AddSingleton<Serilog.Core.ILogEventSink>(logs);
                services.AddSingleton<TimeProvider>(clock);
                // With a sender and a handler, so that the send pass itself asks the database.
                new Parts().Into(services);
            });
        })
        {
            RunEmailWorker = true,
        };
        using var client = app.CreateClient(new() { BaseAddress = new Uri("https://localhost") });

        Assert.Equal(Minutes(1), await clock.SleepAsync());
        Assert.Equal(Minutes(2), await clock.AfterAsync(Minutes(1)));
        using var answer = await client.GetAsync("/api/v1/nothing", Cancel);
        var worker = Worker(app.Services);
        await worker.StopAsync(Cancel);

        Assert.Equal(HttpStatusCode.NotFound, answer.StatusCode);
        Assert.True(worker.ExecuteTask!.IsCompletedSuccessfully);
        Assert.Equal(2, logs.Entries.Count(one => one.Message == PassFailed));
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

    // A silent database can go on long after it is cancelled, and must not hold up the end of the app.
    [Fact]
    public async Task APassThatDoesNotEndHoldsTheStopForFiveSecondsAtMost()
    {
        var clock = new SleepingClock();
        var silent = new SilentDatabase();
        await using var app = App(clock, services =>
        {
            new Parts().Into(services);
            services.ConfigureDbContext<AppDbContext>(options => options.AddInterceptors(silent));
        });
        using var client = app.CreateClient();
        await silent.Asked.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
        var worker = Worker(app.Services);

        var stopping = worker.StopAsync(Cancel);

        Assert.Equal(TimeSpan.FromSeconds(5), await clock.SleepAsync());
        Assert.False(stopping.IsCompleted);
        clock.Advance(TimeSpan.FromSeconds(5));
        await stopping.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
        Assert.True(worker.ExecuteTask!.IsCompletedSuccessfully);
        Assert.DoesNotContain(app.Logs.Entries, one => one.Level >= LogLevel.Error);
        // Let go as cancelled, so that the left pass ends and writes nothing.
        silent.LetGo();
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

    [Fact]
    public async Task ACleanUpThatFailsHoldsNoEmailBackAndIsTriedAgainAfterAnHour()
    {
        var clock = new SleepingClock();
        var parts = new Parts();
        var removal = new Removal { Fails = true };
        var old = await EndedAsync(Noon.AddDays(-31));
        await database.AddEmailAsync(EmailKind.SignInCode, Noon.AddSeconds(30));
        await using var app = App(clock, services => Watched(services, parts, removal));
        using var client = app.CreateClient();

        // The time of the next email, not the pause after a failed pass.
        Assert.Equal(TimeSpan.FromSeconds(30), await clock.SleepAsync());
        await clock.AfterAsync(TimeSpan.FromSeconds(30));
        Assert.Single(parts.Sender.Sends);
        var entry = Assert.Single(app.Logs.Entries, one => one.Message == CleanUpFailed);
        Assert.Equal(LogLevel.Error, entry.Level);

        removal.Fails = false;
        await clock.AfterAsync(Minutes(58));
        Assert.Equal(1, removal.Tried);
        Assert.True(await IsThereAsync(old));

        await clock.AfterAsync(Minutes(2));
        Assert.Equal(2, removal.Tried);
        Assert.False(await IsThereAsync(old));
        Assert.DoesNotContain(app.Logs.Entries, one => one.Message == PassFailed);
    }

    [Fact]
    public async Task AStopDuringACleanUpEndsTheWorkerWithNoError()
    {
        var clock = new SleepingClock();
        var removal = new Removal { Hangs = true };
        await using var app = App(clock, services => Watched(services, new Parts(), removal));
        using var client = app.CreateClient();
        await removal.Started.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
        var worker = Worker(app.Services);

        await worker.StopAsync(Cancel);

        Assert.True(worker.ExecuteTask!.IsCompletedSuccessfully);
        Assert.DoesNotContain(app.Logs.Entries, one => one.Level >= LogLevel.Error);
    }

    // The test holds the sender, gets the answer, and only then lets the sender go.
    [Fact]
    public async Task APageAnswersWhileTheMailServerHangsAndTheEmailGoesWithoutTheClockMoving()
    {
        var clock = new SleepingClock();
        var parts = new Parts();
        var sending = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var held = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        parts.Sender.During = _ =>
        {
            sending.SetResult();
            return held.Task;
        };
        await using var app = App(clock, parts.Into, planted: true);
        using var client = app.CreateClient();
        await clock.SleepAsync();

        using var answer = await client.PostAsync("/api/v1/planted-emails", null, Cancel)
            .WaitAsync(TimeSpan.FromSeconds(30), Cancel);

        Assert.Equal(HttpStatusCode.OK, answer.StatusCode);
        await sending.Task.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
        var row = await SingleRowAsync();
        Assert.Equal(EmailStatus.Waiting, row.Status);

        held.SetResult();
        await clock.SleepAsync();

        Assert.Equal(EmailStatus.Sent, (await SingleRowAsync()).Status);
        Assert.Equal(Noon, clock.GetUtcNow());
    }

    [Fact]
    public async Task OnlyASaveThatWorkedAndThatHeldAnEmailGivesASignal()
    {
        var clock = new SleepingClock();
        var wakeUp = new EmailWakeUp();
        var taken = await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        await using var context = database.Open();
        new EmailQueue(context, clock, wakeUp).Add(EmailKind.SignInCode, Guid.NewGuid(), null);
        var twice = context.Add(new WaitingEmail
        {
            Id = taken.Id,
            Kind = EmailKind.SignInCode,
            CreatedAt = Noon,
            NextTryAt = Noon,
        });

        await Assert.ThrowsAsync<DbUpdateException>(() => context.SaveChangesAsync(Cancel));
        Assert.False(await CalledAsync(wakeUp, clock));

        twice.State = EntityState.Detached;
        await context.SaveChangesAsync(Cancel);
        Assert.True(await CalledAsync(wakeUp, clock));

        // A later save of the same context holds no new email.
        context.Add(new WaitingEmail { Kind = EmailKind.SignInCode, CreatedAt = Noon, NextTryAt = Noon });
        await context.SaveChangesAsync(Cancel);
        Assert.False(await CalledAsync(wakeUp, clock));
    }

    // 150 seconds is not a whole number of the worker's longest sleeps.
    [Fact]
    public async Task AnEmailThatWaitsForItsNextTryGoesAtThatTimeAndNotBefore()
    {
        var clock = new SleepingClock();
        var parts = new Parts();
        await database.AddEmailAsync(EmailKind.SignInCode, Noon.AddSeconds(150));
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();

        Assert.Equal(Minutes(1), await clock.SleepAsync());
        Assert.Equal(Minutes(1), await clock.AfterAsync(Minutes(1)));
        Assert.Equal(TimeSpan.FromSeconds(30), await clock.AfterAsync(Minutes(1)));
        clock.Advance(TimeSpan.FromSeconds(29));
        Assert.Empty(parts.Sender.Sends);
        await clock.AfterAsync(TimeSpan.FromSeconds(1));

        Assert.Single(parts.Sender.Sends);
    }

    // A timer counts whole milliseconds. Cut off, it would fire just before the email is due.
    [Fact]
    public async Task ADueTimeBetweenTwoMillisecondsIsNotWokenForTooEarly()
    {
        var clock = new SleepingClock();
        var parts = new Parts();
        await database.AddEmailAsync(EmailKind.SignInCode, Noon.AddSeconds(30).AddTicks(5000));
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();

        Assert.Equal(TimeSpan.FromMilliseconds(30_001), await clock.SleepAsync());
        await clock.AfterAsync(TimeSpan.FromMilliseconds(30_001));

        Assert.Single(parts.Sender.Sends);
    }

    [Fact]
    public async Task AnEmailThatAnotherCopyAddedIsFoundWithinAMinute()
    {
        var clock = new SleepingClock();
        var parts = new Parts();
        await using var app = App(clock, parts.Into);
        using var client = app.CreateClient();
        Assert.Equal(Minutes(1), await clock.SleepAsync());

        // Put straight into the table, so no signal is given here.
        await database.AddEmailAsync(EmailKind.SignInCode, Noon);
        clock.Advance(TimeSpan.FromSeconds(59));
        Assert.Empty(parts.Sender.Sends);
        await clock.AfterAsync(TimeSpan.FromSeconds(1));

        Assert.Single(parts.Sender.Sends);
    }

    // No handler for the invitation, no address of the site for the reset, and another copy holds the code.
    [Fact]
    public async Task EmailsThatCannotGoNowDoNotKeepTheWorkerBusy()
    {
        var clock = new SleepingClock();
        var parts = new Parts(EmailKind.SignInCode, EmailKind.Reset);
        var rows = new[]
        {
            await database.AddEmailAsync(EmailKind.Invitation, Noon.AddMinutes(-1)),
            await database.AddEmailAsync(EmailKind.Reset, Noon.AddMinutes(-1)),
            await database.AddEmailAsync(EmailKind.SignInCode, Noon.AddMinutes(-1), row =>
            {
                row.ClaimId = Guid.NewGuid();
                row.ClaimedUntil = Noon.AddMinutes(30);
            }),
        };
        await using var app = App(clock, parts.Into, settings: new() { ["Site:Address"] = "" });
        using var client = app.CreateClient();
        Assert.Equal(Minutes(1), await clock.SleepAsync());
        var eachPass = parts.Made;

        for (var pass = 2; pass <= 6; pass++)
        {
            Assert.Equal(Minutes(1), await clock.AfterAsync(Minutes(1)));
            Assert.Equal(pass * eachPass, parts.Made);
        }

        Assert.Empty(parts.Sender.Sends);
        foreach (var row in rows)
        {
            Assert.Equal(0, (await database.EmailAsync(row.Id)).Tries);
        }
    }

    [Theory]
    [InlineData("no sender", "The app has no part that sends email, so emails wait.")]
    [InlineData("missing setting", "Mail:Port is missing or wrong, so emails wait.")]
    [InlineData("not live", "Mail:LiveSite does not mark this run as the live site, so no email is sent.")]
    [InlineData("no site address", "Site:Address is missing or wrong, so emails with a link wait.")]
    public async Task EmailsThatCannotGoGetOneLineThatSaysWhyAndNoValue(string why, string line)
    {
        var clock = new SleepingClock();
        var parts = new Parts(EmailKind.Invitation) { HasSender = why != "no sender" };
        // Made-up values, so that the test can look for them in the log.
        var settings = new Dictionary<string, string>
        {
            ["Mail:From"] = "planted-from@example.test",
            ["Mail:User"] = "planted-user",
            ["Mail:Password"] = "planted-word",
        };
        if (why == "missing setting")
        {
            settings["Mail:Port"] = "planted-port";
        }
        else if (why == "not live")
        {
            settings["Mail:LiveSite"] = "planted-yes";
        }
        else if (why == "no site address")
        {
            settings["Site:Address"] = "http://planted-site.example.test";
        }

        await using var app = App(clock, parts.Into, settings, why == "not live" ? "Production" : "Testing");
        using var client = app.CreateClient();
        await clock.SleepAsync();

        for (var pass = 0; pass < 10; pass++)
        {
            await clock.AfterAsync(Minutes(1));
        }

        Assert.Equal([line], AboutEmail(app.Logs));
        Assert.DoesNotContain(app.Logs.Entries, one => one.Message.Contains("planted", StringComparison.Ordinal));
    }

    [Fact]
    public async Task ANewReasonGetsOneNewLine()
    {
        const string NoSender = "The app has no part that sends email, so emails wait.";
        const string NoSite = "Site:Address is missing or wrong, so emails with a link wait.";
        var clock = new SleepingClock();
        var parts = new Parts(EmailKind.Invitation) { HasSender = false };
        await using var app = App(clock, parts.Into, settings: new() { ["Site:Address"] = "" });
        using var client = app.CreateClient();
        await clock.SleepAsync();

        foreach (var hasSender in new[] { false, true, true, false, false })
        {
            parts.HasSender = hasSender;
            await clock.AfterAsync(Minutes(1));
        }

        Assert.Equal([NoSender, NoSite, NoSender], AboutEmail(app.Logs));
    }

    // The warnings that speak of email. The log puts quotes around a value of text.
    private static List<string> AboutEmail(CapturedLogs logs) =>
        [.. logs.Entries
            .Where(one => one.Level == LogLevel.Warning && one.Message.Contains("email", StringComparison.Ordinal))
            .Select(one => one.Message.Trim('"'))];

    // Whether a signal is waiting. Without one, the test's clock ends the wait.
    private static async Task<bool> CalledAsync(EmailWakeUp wakeUp, SleepingClock clock)
    {
        var wait = wakeUp.WaitAsync(Minutes(1), clock, Cancel);
        if (!wait.IsCompleted)
        {
            clock.Advance(Minutes(1));
        }

        return await wait.WaitAsync(TimeSpan.FromSeconds(30), Cancel);
    }

    private async Task<WaitingEmail> SingleRowAsync()
    {
        await using var context = database.Open();
        return await context.WaitingEmails.AsNoTracking().SingleAsync(Cancel);
    }

    // The app with the worker on, on the database of this class and on the test's clock.
    private AppFactory App(
        SleepingClock clock,
        Action<IServiceCollection>? parts = null,
        Dictionary<string, string>? settings = null,
        string environment = "Testing",
        bool planted = false)
    {
        var values = MailOnThisMachine();
        foreach (var (key, value) in settings ?? [])
        {
            values[key] = value;
        }

        return new(database.Name, database.ConnectionString)
        {
            EnvironmentName = environment,
            WithPlantedEndpoints = planted,
            RunEmailWorker = true,
            Settings = values,
            ExtraServices = services =>
            {
                services.AddSingleton<TimeProvider>(clock);
                parts?.Invoke(services);
            },
        };
    }

    // A mail server on the same machine that no test ever calls.
    private static Dictionary<string, string> MailOnThisMachine() => new()
    {
        ["Mail:Host"] = "localhost",
        ["Mail:Port"] = "1025",
        ["Mail:Security"] = "none",
        ["Mail:From"] = "parish@example.test",
        ["Site:Address"] = Site,
    };

    private static void Watched(IServiceCollection services, Parts parts, IInterceptor database)
    {
        parts.Into(services);
        services.ConfigureDbContext<AppDbContext>(options => options.AddInterceptors(database));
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

    // A sender, and handlers. Making a handler can fail, which fails the pass.
    private sealed class Parts
    {
        private readonly string[] kinds;
        private int made;

        public Parts(params string[] kinds)
        {
            this.kinds = kinds.Length > 0 ? kinds : [EmailKind.SignInCode];
            Handler = new(this.kinds[0]);
        }

        public bool Fails { get; set; }

        // Runs inside a pass, just before it fails.
        public Action<IServiceProvider>? BeforeFault { get; set; }

        public bool HasSender { get; set; } = true;

        // How often a handler was asked for. A worker that does not rest would raise it fast.
        public int Made => Volatile.Read(ref made);

        public PlantedSender Sender { get; } = new();

        // The handler of the first kind.
        public PlantedHandler Handler { get; }

        public void Into(IServiceCollection services)
        {
            services.RemoveAll<IEmailSender>();
            services.AddTransient<IEmailSender>(_ => HasSender ? Sender : null!);
            foreach (var kind in kinds)
            {
                var handler = kind == Handler.Kind ? Handler : new PlantedHandler(kind);
                services.AddScoped<IEmailHandler>(provider =>
                {
                    Interlocked.Increment(ref made);
                    if (Fails)
                    {
                        BeforeFault?.Invoke(provider);
                    }

                    return Fails ? throw new InvalidOperationException("Planted fault.") : handler;
                });
            }
        }
    }

    // Holds the first query of the app, which is the worker's, and does not listen to the token.
    private sealed class SilentDatabase : DbCommandInterceptor
    {
        private readonly TaskCompletionSource asked = new(TaskCreationOptions.RunContinuationsAsynchronously);
        private readonly TaskCompletionSource answer = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public Task Asked => asked.Task;

        public void LetGo() => answer.TrySetCanceled();

        public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result,
            CancellationToken cancellationToken = default)
        {
            if (eventData.CommandSource == CommandSource.LinqQuery && asked.TrySetResult())
            {
                await answer.Task;
            }

            return result;
        }
    }

    // The removal of ended emails: it can fail, or hang until it is cancelled.
    private sealed class Removal : DbCommandInterceptor
    {
        private readonly TaskCompletionSource started = new(TaskCreationOptions.RunContinuationsAsynchronously);
        private int tried;

        public bool Fails { get; set; }

        public bool Hangs { get; set; }

        public int Tried => Volatile.Read(ref tried);

        public Task Started => started.Task;

        public override async ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(
            DbCommand command, CommandEventData eventData, InterceptionResult<int> result,
            CancellationToken cancellationToken = default)
        {
            if (eventData.CommandSource == CommandSource.ExecuteDelete)
            {
                Interlocked.Increment(ref tried);
                started.TrySetResult();
                if (Hangs)
                {
                    await Task.Delay(Timeout.InfiniteTimeSpan, cancellationToken);
                }

                if (Fails)
                {
                    throw new InvalidOperationException("Planted fault.");
                }
            }

            return result;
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
