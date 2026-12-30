using System.Net;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Shared.Preview;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Preview;

public sealed class PreviewLockTests
{
    // Made up for these tests. They open nothing.
    private const string Code = "AAAAA-BBBBB-CCCCC-SSSSS";
    private const string OtherCode = "EEEEE-FFFFF-GGGGG-HHHHH";

    private const string Site = "https://parish.example.org";

    private const string Policy =
        "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; "
        + "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";

    // A stand-in picture: the start of a PNG file and a few bytes.
    private static readonly byte[] Picture = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3];

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    // Pages, admin pages, unknown pages, scripts, the page file, API paths, and other forms of the open addresses.
    [Theory]
    [InlineData("/")]
    [InlineData("/?from=planted")]
    [InlineData("/news")]
    [InlineData("/admin")]
    [InlineData("/admin/users-and-roles")]
    [InlineData("/no-such-page")]
    [InlineData("/assets/index-Ab12.js")]
    [InlineData("/favicon.svg")]
    [InlineData("/index.html")]
    [InlineData("/INDEX.HTML")]
    [InlineData("/index.html.br")]
    [InlineData("/api/v1/x")]
    [InlineData("/api/v1/planted/named")]
    [InlineData("/openapi/v1.json")]
    [InlineData("/preview/")]
    [InlineData("/Preview")]
    [InlineData("//preview")]
    [InlineData("/preview-files/")]
    [InlineData("/preview-files/nothing.css")]
    [InlineData("/preview-files/coming-soon.html")]
    [InlineData("/preview-files/preview.html")]
    [InlineData("/preview-files/Show-Code.js")]
    [InlineData("/preview-files%2Fpreview.css")]
    [InlineData("/share-card.png/x")]
    [InlineData("/share-card.png/")]
    [InlineData("//share-card.png")]
    [InlineData("/Share-Card.png")]
    [InlineData("/HEALTH")]
    [InlineData("/HEALTH/x")]
    [InlineData("/health/")]
    [InlineData("//health")]
    [InlineData("/healthz")]
    [InlineData("/Robots.txt")]
    [InlineData("/robots.txt/")]
    public async Task EveryClosedAddressGivesTheSamePage(string path)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + path, Cancel);

        await AssertComingSoon(response);
    }

    // In Development the API description and the planted actions would answer without the lock.
    [Theory]
    [InlineData("/openapi/v1.json")]
    [InlineData("/api/v1/planted/open")]
    public async Task SwitchedOnInDevelopmentItClosesTheSameWay(string path)
    {
        using var web = Web();
        await using var app = AppFactory.WithoutDatabase(
            "Development", planted: true, webRoot: web.Path, settings: CodeSetting(Code), previewLock: "on");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + path, Cancel);

        await AssertComingSoon(response, hsts: false);
    }

    // The planted action answers 200 to a POST when the lock is off.
    [Theory]
    [InlineData("POST", "/")]
    [InlineData("POST", "/api/v1/planted/open")]
    [InlineData("PUT", "/api/v1/planted/open")]
    [InlineData("PATCH", "/admin")]
    [InlineData("DELETE", "/api/v1/x")]
    [InlineData("OPTIONS", "/")]
    [InlineData("POST", "/preview/")]
    [InlineData("POST", "/Preview")]
    [InlineData("POST", "//preview")]
    [InlineData("PUT", "/preview")]
    [InlineData("PATCH", "/preview")]
    [InlineData("DELETE", "/preview")]
    [InlineData("OPTIONS", "/preview")]
    [InlineData("POST", "/health")]
    [InlineData("POST", "/robots.txt")]
    [InlineData("POST", "/share-card.png")]
    [InlineData("DELETE", "/preview-files/preview.css")]
    public async Task OtherMethodsReachNoCodeOfOurs(string method, string path)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(new HttpMethod(method), Site + path);
        request.Content = new StringContent("code=planted");

        using var response = await client.SendAsync(request, Cancel);

        await AssertComingSoon(response);
    }

    [Theory]
    [InlineData("/health")]
    [InlineData("/robots.txt")]
    public async Task HealthAndRobotsGiveTheirOwnAnswers(string path)
    {
        using var web = Web();
        await using var locked = Locked(web);
        await using var unlocked = AppFactory.WithoutDatabase(webRoot: web.Path);
        using var lockedClient = locked.CreateClient();
        using var unlockedClient = unlocked.CreateClient();

        using var response = await lockedClient.GetAsync(Site + path, Cancel);
        using var expected = await unlockedClient.GetAsync(Site + path, Cancel);

        Assert.Equal(expected.StatusCode, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync(Cancel);
        Assert.Equal(await expected.Content.ReadAsStringAsync(Cancel), body);
        Assert.DoesNotContain("coming soon", body, StringComparison.Ordinal);
        Assert.Null(Header(response, "X-Robots-Tag"));
    }

    [Fact]
    public async Task TheShareCardOpensByItsExactName()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + "/share-card.png", Cancel);
        using var head = new HttpRequestMessage(HttpMethod.Head, Site + "/share-card.png");
        using var headResponse = await client.SendAsync(head, Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("image/png", response.Content.Headers.ContentType?.ToString());
        Assert.Equal(Picture, await response.Content.ReadAsByteArrayAsync(Cancel));
        AssertNotKeptNotListed(response);
        Assert.Equal(HttpStatusCode.OK, headResponse.StatusCode);
        Assert.Equal("image/png", headResponse.Content.Headers.ContentType?.ToString());
    }

    // A fresh host sets nothing (D-313).
    [Theory]
    [InlineData("Production", null, true)]
    [InlineData("Testing", null, true)]
    [InlineData("Staging", null, true)]
    [InlineData("Production", "", true)]
    [InlineData("Production", "Off", true)]
    [InlineData("Development", null, false)]
    [InlineData("Development", "on", true)]
    [InlineData("Production", "off", false)]
    public async Task TheLockIsOnUnlessSwitchedOffOrInDevelopmentWithNothingSet(
        string environment, string? value, bool locked)
    {
        using var web = Web();
        await using var app = AppFactory.WithoutDatabase(environment, webRoot: web.Path, previewLock: value);
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + "/", Cancel);

        if (locked)
        {
            await AssertComingSoon(response, hsts: environment != "Development");
            return;
        }

        // In Development the framework may serve the built page in place of the test's own.
        Assert.Null(Header(response, "X-Robots-Tag"));
        Assert.DoesNotContain("coming soon", await response.Content.ReadAsStringAsync(Cancel), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/news")]
    [InlineData("/no-such-page")]
    [InlineData("/api/v1/x")]
    [InlineData("/api/v1/planted/named")]
    [InlineData("/assets/index-Ab12.js")]
    [InlineData("/index.html")]
    [InlineData("/health")]
    public async Task WithAValidPassTheSiteAnswersAsIfThereWereNoLock(string path)
    {
        using var web = Web();
        await using var locked = Locked(web);
        await using var unlocked = AppFactory.WithoutDatabase(planted: true, webRoot: web.Path);
        using var lockedClient = locked.CreateClient();
        using var unlockedClient = unlocked.CreateClient();

        using var response = await Get(lockedClient, path, $"__Host-preview={PassOf(Code, TimeProvider.System)}");
        using var expected = await unlockedClient.GetAsync(Site + path, Cancel);

        Assert.Equal(expected.StatusCode, response.StatusCode);
        Assert.Equal(expected.Content.Headers.ContentType, response.Content.Headers.ContentType);
        Assert.Null(Header(response, "X-Robots-Tag"));
        Assert.Equal(
            await expected.Content.ReadAsStringAsync(Cancel), await response.Content.ReadAsStringAsync(Cancel));
    }

    [Theory]
    [InlineData("ended")]
    [InlineData("changed end")]
    [InlineData("changed signature")]
    [InlineData("of another code")]
    [InlineData("empty")]
    [InlineData("other text")]
    [InlineData("other cookie name")]
    public async Task APassThatIsNotGoodStaysOutside(string kind)
    {
        var now = TimeProvider.System.GetUtcNow();
        var good = PassOf(Code, TimeProvider.System);
        var cookie = kind switch
        {
            "ended" => $"__Host-preview={PassOf(Code, new FakeTimeProvider(now.AddDays(-31)))}",
            "changed end" => $"__Host-preview=9{good}",
            "changed signature" => $"__Host-preview={good[..^1]}{(good[^1] == 'A' ? 'B' : 'A')}",
            "of another code" => $"__Host-preview={PassOf(OtherCode, TimeProvider.System)}",
            "empty" => "__Host-preview=",
            "other text" => "__Host-preview=planted",
            _ => $"preview={good}",
        };
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateClient();

        using var response = await Get(client, "/news", cookie);

        await AssertComingSoon(response);
    }

    [Theory]
    [InlineData("/preview")]
    [InlineData("/preview-files/preview.css")]
    [InlineData("/")]
    public async Task WithTheLockOffTheSiteIsAsBefore(string path)
    {
        using var web = Web();
        await using var app = AppFactory.WithoutDatabase(webRoot: web.Path, settings: CodeSetting(Code));
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + path, Cancel);

        Assert.Equal(path == "/" ? HttpStatusCode.OK : HttpStatusCode.NotFound, response.StatusCode);
        Assert.Null(Header(response, "X-Robots-Tag"));
        Assert.DoesNotContain("coming soon", await response.Content.ReadAsStringAsync(Cancel), StringComparison.Ordinal);
    }

    // The value is never repeated, and a pass of a real code opens nothing.
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("planted-not-a-code")]
    [InlineData("aaaaa-bbbbb-ccccc-sssss")]
    public async Task WithoutAValidCodeNobodyGetsInAndOneLineSaysSo(string? value)
    {
        using var web = Web();
        await using var app = AppFactory.WithoutDatabase(
            webRoot: web.Path, settings: value is null ? null : CodeSetting(value), previewLock: null);
        using var client = app.CreateClient();

        using var first = await client.GetAsync(Site + "/", Cancel);
        using var second = await Get(client, "/news", $"__Host-preview={PassOf(Code, TimeProvider.System)}");

        await AssertComingSoon(first);
        await AssertComingSoon(second);
        var line = Assert.Single(
            app.Logs.Entries, entry => entry.Message.Contains("Preview:Code", StringComparison.Ordinal));
        Assert.Equal(LogLevel.Warning, line.Level);
        if (value is { Length: > 0 })
        {
            Assert.DoesNotContain(app.Logs.Entries, entry => entry.Message.Contains(value, StringComparison.Ordinal));
        }
    }

    [Fact]
    public async Task TheCodeAndThePassReachNoLog()
    {
        var pass = PassOf(Code, TimeProvider.System);
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateClient();

        using var closed = await client.GetAsync(Site + "/", Cancel);
        using var open = await Get(client, "/", $"__Host-preview={pass}");
        using var wrong = await Get(client, "/news", $"__Host-preview={pass}planted");

        var messages = app.Logs.Entries.Select(entry => entry.Message).ToList();
        var file = app.LogFiles.Lines();
        // Both hold the line of the request that brought the wrong pass.
        Assert.Contains(messages, line => line.Contains("/news", StringComparison.Ordinal));
        Assert.Contains(file, line => line.Contains("/news", StringComparison.Ordinal));
        var lines = messages.Concat(file).ToList();
        foreach (var secret in new[] { Code, Code.Replace("-", "", StringComparison.Ordinal), pass, pass.Split('.')[1] })
        {
            Assert.DoesNotContain(lines, line => line.Contains(secret, StringComparison.Ordinal));
        }

        Assert.DoesNotContain(lines, line => line.Contains("Preview:", StringComparison.Ordinal));
    }

    private static PageFolder Web()
    {
        var folder = new PageFolder();
        File.WriteAllBytes(Path.Combine(folder.Path, "share-card.png"), Picture);
        // The real one: a local build lists this file, and the list holds its length.
        File.Copy(
            RepositoryFiles.PathOf("olmcp.client", "public", "robots.txt"),
            Path.Combine(folder.Path, "robots.txt"));
        return folder;
    }

    private static Dictionary<string, string> CodeSetting(string code) => new() { ["Preview:Code"] = code };

    // As on a host: the code is set and nothing switches the lock.
    private static AppFactory Locked(PageFolder web) =>
        AppFactory.WithoutDatabase(planted: true, webRoot: web.Path, settings: CodeSetting(Code), previewLock: null);

    private static string PassOf(string code, TimeProvider clock) => PreviewPass.For(code, clock)!.Issue();

    private static async Task<HttpResponseMessage> Get(HttpClient client, string path, string cookie)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, Site + path);
        request.Headers.Add("Cookie", cookie);
        return await client.SendAsync(request, Cancel);
    }

    // The tracked page with its head filled, and not one word more. No site address is set here.
    private static string ComingSoonPage() =>
        RepositoryFiles.Read("OLMCP.Server", "Shared", "Preview", "Files", "coming-soon.html")
            .Replace("<!-- page-head -->", string.Join(
                "\n    ",
                """<meta name="description" content="Our new website is coming soon." />""",
                """<meta property="og:title" content="Our Lady of Mt. Carmel Parish" />""",
                """<meta property="og:description" content="Our new website is coming soon." />""",
                """<meta property="og:type" content="website" />""",
                """<meta name="robots" content="noindex" />""",
                "<title>Our Lady of Mt. Carmel Parish</title>"), StringComparison.Ordinal);

    private static async Task AssertComingSoon(HttpResponseMessage response, bool hsts = true)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        AssertNotKeptNotListed(response);
        Assert.Equal(Policy, Header(response, "Content-Security-Policy"));
        Assert.Equal("nosniff", Header(response, "X-Content-Type-Options"));
        Assert.Equal("no-referrer", Header(response, "Referrer-Policy"));
        Assert.Equal(hsts ? "max-age=86400" : null, Header(response, "Strict-Transport-Security"));
        Assert.Null(Header(response, "Set-Cookie"));
        Assert.Equal("text/html; charset=utf-8", response.Content.Headers.ContentType?.ToString());
        Assert.Equal(ComingSoonPage(), await response.Content.ReadAsStringAsync(Cancel));
    }

    private static void AssertNotKeptNotListed(HttpResponseMessage response)
    {
        Assert.Equal("noindex", Header(response, "X-Robots-Tag"));
        Assert.Equal("no-store", Header(response, "Cache-Control"));
    }

    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) || response.Content.Headers.TryGetValues(name, out values)
            ? string.Join(", ", values)
            : null;
}
