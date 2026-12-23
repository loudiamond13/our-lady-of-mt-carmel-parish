using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Xunit;

namespace OLMCP.Server.Tests.Health;

public sealed partial class HealthTests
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

    [Fact]
    public async Task APathThatNobodyDeclaredIsRefused()
    {
        await using var app = new App(connectionString: "");
        using var client = app.Client();

        using var response = await client.GetAsync("/openapi/v1.json", Cancel);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task TheApiDescriptionIsServedInDevelopment()
    {
        await using var app = new App(connectionString: "", environment: "Development");
        using var client = app.Client();

        using var response = await client.GetAsync("/openapi/v1.json", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private static async Task AssertUnavailable(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("application/json; charset=utf-8", response.Content.Headers.ContentType?.ToString());
        Assert.Equal(Unavailable, await response.Content.ReadAsStringAsync(Cancel));
    }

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

    private sealed class Reachable : IHealthCheck
    {
        public Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default) =>
            Task.FromResult(HealthCheckResult.Healthy());
    }

    private sealed class App(string connectionString, string environment = "Testing") : WebApplicationFactory<Program>
    {
        public HttpClient Client() => CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment(environment);
            builder.UseSetting("ConnectionStrings:AppDb", connectionString);

            // The built client is not there in a test run, so the app gets an empty web root.
            builder.UseWebRoot(Directory.CreateDirectory(Path.Combine(AppContext.BaseDirectory, "web-root")).FullName);
        }
    }
}
