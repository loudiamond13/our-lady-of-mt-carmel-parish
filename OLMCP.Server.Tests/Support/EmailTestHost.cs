using System.Collections.Concurrent;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Hosting.Internal;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Shared.Logging;
using Serilog.Core;
using Xunit;

namespace OLMCP.Server.Tests.Support;

// Only what sending needs, on the database of one test class. There is no web app.
internal sealed class EmailTestHost : IAsyncDisposable
{
    public const string Site = "https://parish.example.test";

    public static readonly DateTimeOffset Noon = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private readonly ServiceProvider services;

    public EmailTestHost(
        OwnDatabase database,
        FakeTimeProvider? clock = null,
        PlantedSender? sender = null,
        IReadOnlyList<PlantedHandler>? handlers = null,
        bool withSender = true,
        IReadOnlyDictionary<string, string?>? settings = null,
        IInterceptor? interceptor = null,
        Action<IServiceCollection>? more = null,
        bool realSender = false)
    {
        Clock = clock ?? new FakeTimeProvider(Noon);
        Sender = sender ?? new PlantedSender();
        Handlers = handlers ?? [.. EmailKind.All.Select(kind => new PlantedHandler(kind))];

        // A server on the same machine that no test ever calls.
        var values = new Dictionary<string, string?>
        {
            ["Mail:Host"] = "localhost",
            ["Mail:Port"] = "1025",
            ["Mail:Security"] = "none",
            ["Mail:From"] = "parish@example.test",
            ["Site:Address"] = Site,
            ["Logs:Folder"] = LogFiles.Path,
        };
        foreach (var (key, value) in settings ?? new Dictionary<string, string?>())
        {
            values[key] = value;
        }

        var collection = new ServiceCollection();
        collection.AddSingleton<IConfiguration>(new ConfigurationBuilder().AddInMemoryCollection(values).Build());
        collection.AddSingleton<IHostEnvironment>(new HostingEnvironment
        {
            EnvironmentName = "Testing",
            ContentRootPath = AppContext.BaseDirectory,
        });
        collection.AddSingleton<TimeProvider>(Clock);
        collection.AddLogging();
        // The real log, with its cleaning and its files.
        collection.AddLogFiles();
        collection.AddSingleton<ILogEventSink>(Logs);
        collection.AddDbContext<AppDbContext>(options =>
        {
            options.UseSqlServer(database.ConnectionString);
            if (interceptor is not null)
            {
                options.AddInterceptors(interceptor);
            }
        });
        collection.AddEmail();
        // The sender of the app is used only by a test that asks for it, with a mail server on this machine.
        if (!realSender)
        {
            collection.RemoveAll<IEmailSender>();
            if (withSender)
            {
                collection.AddSingleton<IEmailSender>(Sender);
            }
        }

        foreach (var handler in Handlers)
        {
            collection.AddSingleton<IEmailHandler>(handler);
        }

        more?.Invoke(collection);
        services = collection.BuildServiceProvider(validateScopes: true);
    }

    public FakeTimeProvider Clock { get; }

    public PlantedSender Sender { get; }

    public IReadOnlyList<PlantedHandler> Handlers { get; }

    public CapturedLogs Logs { get; } = new();

    public LogFolder LogFiles { get; } = new();

    public PlantedHandler Handler(string kind) => Handlers.Single(handler => handler.Kind == kind);

    public T Service<T>()
        where T : notnull => services.GetRequiredService<T>();

    // One pass, as the worker makes it.
    public Task<DateTimeOffset?> PassAsync() => RunOnceAsync(TestContext.Current.CancellationToken);

    public Task<DateTimeOffset?> RunOnceAsync(CancellationToken cancel) =>
        services.GetRequiredService<EmailSending>().RunOnceAsync(cancel);

    public Task<int> CleanUpAsync() =>
        services.GetRequiredService<EmailCleanUp>().RunAsync(TestContext.Current.CancellationToken);

    public async ValueTask DisposeAsync()
    {
        await services.DisposeAsync();
        LogFiles.Dispose();
    }
}

// Writes a made-up email, and counts how often it was asked.
internal sealed class PlantedHandler(string kind) : IEmailHandler
{
    public const string Address = "maria.santos@example.test";

    private readonly ConcurrentQueue<WaitingEmail> asked = new();

    public string Kind => kind;

    // The row of each call.
    public IReadOnlyList<WaitingEmail> Asked => [.. asked];

    // Null: it writes the email below. It may answer "not needed", or fail.
    public Func<WaitingEmail, Task<AddressedEmail?>>? Answer { get; set; }

    public async Task<AddressedEmail?> WriteAsync(WaitingEmail row, CancellationToken cancel)
    {
        asked.Enqueue(row);
        // The subject names the row and counts the writing, as a new code would.
        return Answer is { } answer
            ? await answer(row)
            : new(row.OldAddress ?? Address, new($"{row.Id} writing {asked.Count}", "Planted.", "<p>Planted.</p>"));
    }
}

// Holds two copies after their first read of a waiting email, until both have read it.
// So only the database can tell them apart.
internal sealed class ReadMeeting
{
    private readonly TaskCompletionSource both = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private int missing = 2;

    public bool Met => both.Task.IsCompletedSuccessfully;

    // One for each copy.
    public IInterceptor Seat() => new OneSeat(this);

    private Task ArriveAsync(CancellationToken cancel)
    {
        if (Interlocked.Decrement(ref missing) == 0)
        {
            both.SetResult();
        }

        // A guard against a hang, not a pause.
        return both.Task.WaitAsync(TimeSpan.FromSeconds(30), cancel);
    }

    private sealed class OneSeat(ReadMeeting meeting) : DbCommandInterceptor
    {
        private int taken;

        public override async ValueTask<DbDataReader> ReaderExecutedAsync(
            DbCommand command, CommandExecutedEventData eventData, DbDataReader result,
            CancellationToken cancellationToken = default)
        {
            // Only the read of a row asks for its old address. The hourly count comes before it.
            if (result.HasRows && Names(result, nameof(WaitingEmail.OldAddress))
                && Interlocked.Exchange(ref taken, 1) == 0)
            {
                await meeting.ArriveAsync(cancellationToken);
            }

            return result;
        }

        private static bool Names(DbDataReader result, string column) =>
            Enumerable.Range(0, result.FieldCount).Any(field => result.GetName(field) == column);
    }
}

// The waiting emails of one test database.
internal static class EmailRows
{
    // The tests of a class share a database, so each one starts with no row.
    public static async Task ClearEmailsAsync(this OwnDatabase database)
    {
        await using var context = database.Open();
        await context.WaitingEmails.ExecuteDeleteAsync(TestContext.Current.CancellationToken);
    }

    // A row that is due at the given time. The notice to an old address gets one.
    public static async Task<WaitingEmail> AddEmailAsync(
        this OwnDatabase database, string kind, DateTimeOffset due, Action<WaitingEmail>? change = null)
    {
        await using var context = database.Open();
        WaitingEmail row;
        if (kind == EmailKind.AddressChanged)
        {
            new EmailQueue(context, new FakeTimeProvider(due))
                .AddToOldAddress(Guid.NewGuid(), null, "juan.cruz@example.test");
            row = context.ChangeTracker.Entries<WaitingEmail>().Single().Entity;
        }
        else
        {
            row = new() { Kind = kind, AccountId = Guid.NewGuid(), CreatedAt = due, NextTryAt = due };
            context.Add(row);
        }

        change?.Invoke(row);
        await context.SaveChangesAsync(TestContext.Current.CancellationToken);
        return row;
    }

    public static async Task<WaitingEmail> EmailAsync(this OwnDatabase database, Guid id)
    {
        await using var context = database.Open();
        return await context.WaitingEmails.AsNoTracking()
            .SingleAsync(row => row.Id == id, TestContext.Current.CancellationToken);
    }
}
