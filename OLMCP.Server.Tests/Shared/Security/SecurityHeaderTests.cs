using System.Net;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.Extensions.DependencyInjection;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Security;

public sealed class SecurityHeaderTests
{
    // Written out in full, so any change to the policy shows up here.
    private const string Policy =
        "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; "
        + "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";

    // HSTS skips localhost, so the tests use a made-up host.
    private const string Site = "https://parish.example.test";

    private const string PageText = "Stand-in page";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    // The page, health, an unknown API path, a missing file and a refused call.
    public static TheoryData<string, HttpStatusCode> Answers => new()
    {
        { "/", HttpStatusCode.OK },
        { "/health", HttpStatusCode.ServiceUnavailable },
        { "/api/v1/nothing", HttpStatusCode.NotFound },
        { "/missing.js", HttpStatusCode.NotFound },
        { "/api/v1/planted/undeclared", HttpStatusCode.Unauthorized },
    };

    [Theory]
    [MemberData(nameof(Answers))]
    public async Task EveryAnswerCarriesTheSecurityHeaders(string path, HttpStatusCode status)
    {
        using var page = new PageFolder();
        await using var app = AppFactory.WithoutDatabase(planted: true, webRoot: page.Path);
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + path, Cancel);

        Assert.Equal(status, response.StatusCode);
        Assert.Equal(Policy, Header(response, "Content-Security-Policy"));
        Assert.Equal("nosniff", Header(response, "X-Content-Type-Options"));
        Assert.Equal("no-referrer", Header(response, "Referrer-Policy"));
        Assert.Equal("max-age=86400", Header(response, "Strict-Transport-Security"));
        Assert.Null(Header(response, "Server"));
        Assert.Null(Header(response, "X-Powered-By"));
        Assert.Null(Header(response, "Set-Cookie"));
    }

    [Fact]
    public async Task ThePageIsTheOneFromTheWebFolder()
    {
        using var page = new PageFolder();
        await using var app = AppFactory.WithoutDatabase(webRoot: page.Path);
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + "/", Cancel);

        Assert.Contains(PageText, await response.Content.ReadAsStringAsync(Cancel), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("unsafe-inline")]
    [InlineData("unsafe-eval")]
    [InlineData("*")]
    [InlineData("//")]
    [InlineData("http")]
    [InlineData("data:")]
    public async Task ThePolicyHasNothingInlineAndNoOutsideAddress(string loose)
    {
        await using var app = AppFactory.WithoutDatabase();
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + "/health", Cancel);

        var policy = Header(response, "Content-Security-Policy");
        Assert.NotNull(policy);
        Assert.DoesNotContain(loose, policy, StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData("/health")]
    [InlineData("/api/v1/nothing")]
    public async Task PlainHttpIsSentToHttps(string path)
    {
        await using var app = AppFactory.WithoutDatabase();
        using var client = app.CreateClient();

        using var response = await client.GetAsync("http://parish.example.test" + path, Cancel);

        Assert.Equal(HttpStatusCode.TemporaryRedirect, response.StatusCode);
        // No port in the address means 443.
        Assert.Equal(Site + path, response.Headers.Location?.ToString());
        Assert.Equal(Policy, Header(response, "Content-Security-Policy"));
        Assert.Null(Header(response, "Strict-Transport-Security"));
    }

    [Fact]
    public async Task DevelopmentSendsNoHsts()
    {
        await using var app = AppFactory.WithoutDatabase("Development");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + "/health", Cancel);

        Assert.Null(Header(response, "Strict-Transport-Security"));
        Assert.Equal(Policy, Header(response, "Content-Security-Policy"));
    }

    // The in-memory test server adds no Server header of its own, so this one runs on Kestrel.
    [Fact]
    public async Task TheWebServerDoesNotNameItself()
    {
        await using var app = AppFactory.WithoutDatabase();
        app.UseKestrel(0);
        app.StartServer();
        var address = app.Services.GetRequiredService<IServer>().Features
            .Get<IServerAddressesFeature>()!.Addresses.First();
        using var handler = new HttpClientHandler { AllowAutoRedirect = false };
        using var client = new HttpClient(handler) { BaseAddress = new Uri(address) };

        using var response = await client.GetAsync("/health", Cancel);

        Assert.Null(Header(response, "Server"));
        Assert.Null(Header(response, "X-Powered-By"));
        Assert.Equal(Policy, Header(response, "Content-Security-Policy"));
    }

    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) || response.Content.Headers.TryGetValues(name, out values)
            ? string.Join(", ", values)
            : null;

    // A small web folder for one test, because the client is not built here.
    private sealed class PageFolder : IDisposable
    {
        public PageFolder()
        {
            Path = Directory.CreateDirectory(System.IO.Path.Combine(AppContext.BaseDirectory, "page-" + Guid.NewGuid().ToString("N"))).FullName;
            File.WriteAllText(System.IO.Path.Combine(Path, "index.html"), $"<!doctype html><title>{PageText}</title>");
        }

        public string Path { get; }

        public void Dispose() => Directory.Delete(Path, recursive: true);
    }
}
