using System.Data.Common;
using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using OLMCP.Server.Data;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Health;

public sealed partial class HealthTests(DatabaseFixture database)
{
    private const string Unavailable = """{"app":"ok","database":"unavailable"}""";
    private const string DatabaseName = "no-such-test-database";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ARefusedDatabaseAddressGivesTheUnavailableAnswer()
    {
        await using var app = new App(ConnectionTo(UnusedPort()));
        using var client = app.Client();

        using var response = await client.GetAsync("/health", Cancel);

        await AssertUnavailable(response);
    }

    [Fact]
    public async Task ARealDatabaseGivesTheOkAnswer()
    {
        var temporary = await database.DatabaseAsync();
        await using var app = new AppFactory(temporary.Name, temporary.ConnectionString);
        using var client = app.CreateClient();

        using var response = await client.GetAsync("/health", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("""{"app":"ok","database":"ok"}""", await response.Content.ReadAsStringAsync(Cancel));
        using var scope = app.Services.CreateScope();
        var used = scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.GetDbConnection().Database;
        Assert.Equal(temporary.Name, used);
    }

    [Fact]
    public void AnAppThatIsNotOnTheTemporaryDatabaseDoesNotStart()
    {
        using var app = new AppFactory("another-test-database", ConnectionTo(UnusedPort()));

        var refusal = Assert.Throws<InvalidOperationException>(() => app.CreateClient());

        Assert.Contains("temporary database", refusal.Message, StringComparison.Ordinal);
        Assert.DoesNotContain(DatabaseName, refusal.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task TheServersUserSecretsAreNotLoadedInTesting()
    {
        await using var app = new App(connectionString: "");

        var configuration = (IConfigurationRoot)app.Services.GetRequiredService<IConfiguration>();

        Assert.DoesNotContain(configuration.Providers.OfType<JsonConfigurationProvider>(), provider => IsUserSecrets(provider.Source));
    }

    [Fact]
    public async Task AReachableDatabaseGivesTheOkAnswer()
    {
        await using var app = new App(connectionString: "");
        // Stands in for the database check: these tests open no database.
        await using var reachable = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.Configure<HealthCheckServiceOptions>(options =>
                Assert.Single(options.Registrations, check => check.Name == "database").Factory = _ => new Reachable())));
        using var client = reachable.CreateClient(new() { BaseAddress = new Uri("https://localhost") });

        using var response = await client.GetAsync("/health", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("""{"app":"ok","database":"ok"}""", await response.Content.ReadAsStringAsync(Cancel));
    }

    [Fact]
    public async Task NoConnectionStringGivesTheSameAnswerAndTheAppStarts()
    {
        await using var app = new App(connectionString: "");
        using var client = app.Client();

        using var response = await client.GetAsync("/health", Cancel);

        await AssertUnavailable(response);
    }

    [Fact]
    public async Task TheAnswerRevealsNothingAboutTheServer()
    {
        var port = UnusedPort();
        await using var app = new App(ConnectionTo(port));
        using var client = app.Client();

        using var response = await client.GetAsync("/health", Cancel);

        await AssertUnavailable(response);
        var headers = response.Headers.Concat(response.Content.Headers)
            .Select(header => $"{header.Key}: {string.Join(", ", header.Value)}");
        var all = string.Join('\n', headers) + '\n' + await response.Content.ReadAsStringAsync(Cancel);

        string[] secrets = ["127.0.0.1", port.ToString(CultureInfo.InvariantCulture), DatabaseName, "SqlException", "Microsoft"];
        Assert.All(secrets, secret => Assert.DoesNotContain(secret, all, StringComparison.OrdinalIgnoreCase));
        Assert.DoesNotMatch(VersionNumber(), all);
    }

    [Fact]
    public async Task TheLogNamesTheKindOfErrorAndItsNumberOnly()
    {
        await using var app = AppFactory.WithoutDatabase();
        using var client = app.CreateClient();

        using var response = await client.GetAsync("/health", Cancel);

        await AssertUnavailable(response);
        var failure = Assert.Single(app.Logs.Entries, entry => entry.Message.Contains("SqlException", StringComparison.Ordinal));
        Assert.Matches(SqlErrorKind(), failure.Message);
        Assert.Null(failure.Error);
        string[] secrets = ["127.0.0.1", DatabaseName];
        Assert.All(app.Logs.Entries, entry => Assert.All(
            secrets, secret => Assert.DoesNotContain(secret, entry.Message, StringComparison.OrdinalIgnoreCase)));
    }

    [Theory]
    [InlineData(233)]
    [InlineData(5120)]
    public async Task AnErrorThatComesWithTheAnswerIsLoggedByItsNumber(int number)
    {
        await using var server = new FakeSqlServer { QuestionError = number };
        await using var app = new AppFactory(DatabaseName, server.ConnectionString);
        using var client = app.CreateClient();

        for (var request = 1; request <= 2; request++)
        {
            using var response = await client.GetAsync("/health", Cancel);

            await AssertUnavailable(response);
            Assert.Equal(request, server.Questions);
        }

        var logged = string.Create(CultureInfo.InvariantCulture, $"SqlException, number {number}");
        Assert.Equal(2, app.Logs.Entries.Count(entry => entry.Message.Contains(logged, StringComparison.Ordinal)));
        string[] secrets = [FakeSqlServer.ErrorText, FakeSqlServer.ErrorServer, "127.0.0.1", DatabaseName];
        Assert.All(app.Logs.Entries, entry => Assert.All(
            secrets, secret => Assert.DoesNotContain(secret, $"{entry.Message} {entry.Error}", StringComparison.OrdinalIgnoreCase)));
    }

    [Fact]
    public async Task TenRequestsAtOnceAllGetTheSameAnswer()
    {
        await using var app = new App(ConnectionTo(UnusedPort()));
        using var client = app.Client();

        var responses = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => client.GetAsync("/health", Cancel)));

        foreach (var response in responses)
        {
            using (response)
            {
                await AssertUnavailable(response);
            }
        }
    }

    [Fact]
    public async Task ADatabaseThatNeverAnswersDoesNotHoldTheRequest()
    {
        // Takes the connection and then says nothing.
        using var silent = new TcpListener(IPAddress.Loopback, 0);
        silent.Start();
        await using var app = new App(ConnectionTo(((IPEndPoint)silent.LocalEndpoint).Port, connectSeconds: 30));
        using var client = app.Client();
        var clock = Stopwatch.StartNew();

        using var response = await client.GetAsync("/health", Cancel);

        await AssertUnavailable(response);
        Assert.InRange(clock.Elapsed, TimeSpan.Zero, TimeSpan.FromSeconds(12));
    }

    [Fact]
    public async Task ADatabaseThatStopsAnsweringIsReportedEachTime()
    {
        await using var server = new FakeSqlServer();
        await using var app = new AppFactory(DatabaseName, server.ConnectionString);
        using var client = app.CreateClient();
        using var before = await client.GetAsync("/health", Cancel);
        Assert.Equal(HttpStatusCode.OK, before.StatusCode);
        Assert.Equal(1, server.Questions);

        // The app still holds its open connection.
        server.Silent = true;

        for (var attempt = 0; attempt < 2; attempt++)
        {
            var clock = Stopwatch.StartNew();
            using var after = await client.GetAsync("/health", Cancel);

            await AssertUnavailable(after);
            Assert.InRange(clock.Elapsed, TimeSpan.Zero, TimeSpan.FromSeconds(8));
        }

        Assert.Equal(2, app.Logs.Entries.Count(entry => entry.Message.Contains("TimeoutException", StringComparison.Ordinal)));
        Assert.All(app.Logs.Entries, entry =>
        {
            Assert.DoesNotContain("127.0.0.1", $"{entry.Message} {entry.Error}", StringComparison.Ordinal);
            Assert.DoesNotContain(DatabaseName, $"{entry.Message} {entry.Error}", StringComparison.Ordinal);
        });
    }

    [Theory]
    [InlineData(0)]
    [InlineData(1000)]
    public async Task ASilentDatabaseDoesNotCollectOpenConnections(int lateMilliseconds)
    {
        await using var server = new FakeSqlServer { Silent = true };
        await using var app = new AppFactory(DatabaseName, server.ConnectionString);
        // On a busy machine the question can go out late.
        var late = new LateQuestion(TimeSpan.FromMilliseconds(lateMilliseconds));
        await using var busy = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.ConfigureDbContext<AppDbContext>(options => options.AddInterceptors(late))));
        using var client = busy.CreateClient(app.ClientOptions);

        var responses = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => client.GetAsync("/health", Cancel)));

        Assert.All(responses, response => Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode));
        Assert.NotEqual(0, server.Questions);
        var clock = Stopwatch.StartNew();
        while (server.WaitingConnections > 0 && clock.Elapsed < TimeSpan.FromSeconds(20))
        {
            await Task.Delay(100, Cancel);
        }

        // The pool may keep a spare connection that was never asked, so only the asked ones count.
        Assert.Equal(0, server.WaitingConnections);
        // A retry starts after a short pause, so no connections once is not proof enough.
        var questions = server.Questions;
        await Task.Delay(TimeSpan.FromSeconds(2), Cancel);
        Assert.Equal(questions, server.Questions);
        Assert.Equal(10, server.Questions);
        Assert.Equal(10, late.Calls);
        Assert.Equal(0, server.WaitingConnections);
        Assert.InRange(server.OpenConnections, 0, 1);
        // The given-up calls end late, maybe after the app closed its log, so they log nothing.
        Assert.DoesNotContain(app.Logs.Entries, entry => entry.Message.Contains("DbCommand", StringComparison.Ordinal));
    }

    [Fact]
    public async Task ADatabaseThatAnswersTheCancelIsAskedOnce()
    {
        // Too slow to answer the question, it answers the cancel and then says nothing more.
        await using var server = new FakeSqlServer { Silent = true, AnswersNextCancel = true };
        // Without a pool, a connection that the app lets go of closes at once.
        var connection = new SqlConnectionStringBuilder(server.ConnectionString) { Pooling = false }.ConnectionString;
        await using var app = new AppFactory(DatabaseName, connection);
        using var client = app.CreateClient();

        using var response = await client.GetAsync("/health", Cancel);

        await AssertUnavailable(response);
        // Long enough for any later question and its cancel.
        await Task.Delay(TimeSpan.FromSeconds(5), Cancel);
        Assert.False(server.AnswersNextCancel);
        Assert.Equal(1, server.Questions);
        Assert.Equal(0, server.OpenConnections);
    }

    [Theory]
    [InlineData("GET", "/api/v1/anything")]
    [InlineData("POST", "/api/v1/anything")]
    [InlineData("GET", "/api/weatherforecast.json")]
    public async Task AnUnknownApiPathIsNotFoundAsProblemDetails(string method, string path)
    {
        await using var app = new App(connectionString: "");
        using var client = app.Client();
        using var request = new HttpRequestMessage(new HttpMethod(method), path);

        using var response = await client.SendAsync(request, Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Theory]
    [InlineData("GET", "/no-such-file.txt")]
    [InlineData("HEAD", "/no-such-file.txt")]
    [InlineData("GET", "/assets/index-old.js")]
    [InlineData("GET", "/openapi/v1.json")]
    public async Task AMissingFileIsNotFound(string method, string path)
    {
        await using var app = new App(connectionString: "");
        using var client = app.Client();
        using var request = new HttpRequestMessage(new HttpMethod(method), path);

        using var response = await client.SendAsync(request, Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("/robots.txt")]
    [InlineData("/nobody-declared-this")]
    public async Task ACallThatNobodyDeclaredIsRefused(string path)
    {
        await using var app = new App(connectionString: "");
        using var client = app.Client();

        using var response = await client.PostAsync(path, null, Cancel);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task TheApiDescriptionIsServedInDevelopment()
    {
        await using var app = new App(connectionString: "", environment: "Development");
        // Development loads the owner's user secrets, and this test must not use them.
        await using var withoutSecrets = app.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration(
            (_, configuration) => configuration.Sources.Remove(Assert.Single(configuration.Sources, IsUserSecrets))));
        using var client = withoutSecrets.CreateClient(new() { BaseAddress = new Uri("https://localhost") });

        using var response = await client.GetAsync("/openapi/v1.json", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private static async Task AssertUnavailable(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("application/json; charset=utf-8", response.Content.Headers.ContentType?.ToString());
        Assert.Equal(Unavailable, await response.Content.ReadAsStringAsync(Cancel));
    }

    private static bool IsUserSecrets(IConfigurationSource source) =>
        source is JsonConfigurationSource { Path: "secrets.json" };

    private static int UnusedPort()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        return ((IPEndPoint)listener.LocalEndpoint).Port;
    }

    private static string ConnectionTo(int port, int connectSeconds = 2) => new SqlConnectionStringBuilder
    {
        DataSource = string.Create(CultureInfo.InvariantCulture, $"127.0.0.1,{port}"),
        InitialCatalog = DatabaseName,
        IntegratedSecurity = true,
        ConnectTimeout = connectSeconds,
    }.ConnectionString;

    [GeneratedRegex(@"\d+\.\d+")]
    private static partial Regex VersionNumber();

    [GeneratedRegex(@"SqlException, number -?\d+")]
    private static partial Regex SqlErrorKind();

    private sealed class Reachable : IHealthCheck
    {
        public Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default) =>
            Task.FromResult(HealthCheckResult.Healthy());
    }

    private sealed class App(string connectionString, string environment = "Testing") : TestApp
    {
        public HttpClient Client() => CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseEnvironment(environment);
            builder.UseSetting("ConnectionStrings:AppDb", connectionString);
            builder.UseWebRoot(AppFactory.EmptyWebRoot());
        }
    }

    private sealed class LateQuestion(TimeSpan delay) : DbCommandInterceptor
    {
        private int calls;

        public int Calls => Volatile.Read(ref calls);

        public override async ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(
            DbCommand command, CommandEventData eventData, InterceptionResult<int> result,
            CancellationToken cancellationToken = default)
        {
            Interlocked.Increment(ref calls);
            await Task.Delay(delay, CancellationToken.None);
            return result;
        }
    }
}
