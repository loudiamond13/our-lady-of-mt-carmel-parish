using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using OLMCP.Server.Data;
using OLMCP.Server.Tests.Support.Planted;
using Serilog.Core;

namespace OLMCP.Server.Tests.Support;

// The app under test, tied to the temporary database.
public sealed class AppFactory : TestApp
{
    private const string NoDatabase = "no-such-test-database";

    private readonly string databaseName;
    private readonly string connectionString;

    public AppFactory(string databaseName, string connectionString)
    {
        this.databaseName = databaseName;
        this.connectionString = connectionString;
        ClientOptions.BaseAddress = new Uri("https://localhost");
        ClientOptions.AllowAutoRedirect = false;
    }

    public string EnvironmentName { get; init; } = "Testing";

    // Adds the controllers of the test project. The real app never has them.
    public bool WithPlantedEndpoints { get; init; }

    // The sample's own database. Set, it adds what the planted sample controller needs.
    public string? SampleNotesConnection { get; init; }

    // A folder that stands in for the built client. Null means an empty one.
    public string? WebRoot { get; init; }

    // Settings of this app only, over those of the server.
    public IReadOnlyDictionary<string, string> Settings { get; init; } = new Dictionary<string, string>();

    // Replaces or adds services after the app has added its own: a sender, a handler, a clock.
    public Action<IServiceCollection>? ExtraServices { get; init; }

    // What the app under test logs.
    public CapturedLogs Logs { get; } = new();

    // For tests that need no database. Nothing listens at the address, so they need no server.
    public static AppFactory WithoutDatabase(
        string environment = "Testing", bool planted = false, string? webRoot = null,
        IReadOnlyDictionary<string, string>? settings = null, string? previewLock = "off",
        bool emailWorker = false) =>
        new(NoDatabase, new SqlConnectionStringBuilder
        {
            DataSource = "127.0.0.1,1",
            InitialCatalog = NoDatabase,
            IntegratedSecurity = true,
            ConnectTimeout = 2,
        }.ConnectionString)
        {
            EnvironmentName = environment,
            WithPlantedEndpoints = planted,
            WebRoot = webRoot,
            Settings = settings ?? new Dictionary<string, string>(),
            PreviewLock = previewLock,
            RunEmailWorker = emailWorker,
        };

    // The built client is not there in a test run, so the app gets an empty web root.
    public static string EmptyWebRoot() =>
        Directory.CreateDirectory(Path.Combine(AppContext.BaseDirectory, "web-root")).FullName;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseEnvironment(EnvironmentName);
        // In memory, for this app only.
        builder.UseSetting("ConnectionStrings:AppDb", connectionString);
        builder.UseWebRoot(WebRoot ?? EmptyWebRoot());
        builder.ConfigureServices(services => services.AddSingleton<ILogEventSink>(Logs));
        foreach (var (key, value) in Settings)
        {
            builder.UseSetting(key, value);
        }

        // Development would load the owner's user secrets, and tests must not use them.
        builder.ConfigureAppConfiguration((_, configuration) =>
        {
            var secrets = configuration.Sources.OfType<JsonConfigurationSource>()
                .Where(source => source.Path == "secrets.json").ToList();
            secrets.ForEach(source => configuration.Sources.Remove(source));
        });

        if (SampleNotesConnection is { } sample)
        {
            builder.ConfigureServices(services =>
            {
                services.AddDbContext<SampleNoteContext>(options => options.UseSqlServer(sample));
                services.AddSingleton<SaveMeeting>();
            });
        }

        if (WithPlantedEndpoints)
        {
            builder.ConfigureServices(services =>
            {
                services.AddControllers().AddApplicationPart(typeof(AppFactory).Assembly);
                services.AddAuthorizationBuilder()
                    .AddPolicy(PlantedAccessController.Policy, policy => policy.RequireAssertion(_ => true));
            });
        }

        if (ExtraServices is { } extra)
        {
            builder.ConfigureTestServices(extra);
        }
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        var host = base.CreateHost(builder);
        if (UsedDatabase(host.Services) == databaseName)
        {
            return host;
        }

        host.Dispose();
        throw new InvalidOperationException(
            "The app under test is not connected to the temporary database, so it does not start.");
    }

    private static string UsedDatabase(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var used = scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.GetConnectionString();
        return new SqlConnectionStringBuilder(used).InitialCatalog;
    }
}
