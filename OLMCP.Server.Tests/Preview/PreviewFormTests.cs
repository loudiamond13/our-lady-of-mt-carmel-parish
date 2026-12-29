using System.Net;
using System.Text;
using OLMCP.Server.Shared.Preview;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Preview;

// The code page and its form, with the lock on.
public sealed class PreviewFormTests
{
    // Made up for these tests. They open nothing.
    private const string Code = "AAAAA-BBBBB-CCCCC-SSSSS";
    private const string WrongCode = "EEEEE-FFFFF-GGGGG-HHHHH";

    private const string Site = "https://parish.example.org";
    private const string Address = Site + "/preview";
    private const string FormType = "application/x-www-form-urlencoded";

    // The words of the UI contract, "Code page".
    private const string EnterTheCode = "Enter the code.";
    private const string NotRight = "That code is not right. Check it and try again.";
    private const string TooMany = "Too many tries. Wait 15 minutes, then try again.";

    private const int BodyLimit = 1024;

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(Code)]
    [InlineData("AAAAABBBBBCCCCCSSSSS")]
    [InlineData("aaaaa-bbbbb-ccccc-sssss")]
    [InlineData("  aaaaa bbbbb\tccccc SSSSS  ")]
    public async Task TheRightCodeGoesToTheHomePage(string typed)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        using var response = await Send(client, typed);

        AssertHome(response);
        Assert.Single(Cookies(response));
    }

    // 30 days, for this host only, never to a script or over plain HTTP (D-245).
    [Fact]
    public async Task TheRightCodeGivesACookieThatOpensTheSite()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        using var response = await Send(client, Code);
        var parts = Assert.Single(Cookies(response)).Split("; ");
        using var page = await Get(client, "/news", parts[0]);

        Assert.StartsWith("__Host-preview=", parts[0], StringComparison.Ordinal);
        Assert.Equal(
            ["httponly", "max-age=2592000", "path=/", "samesite=lax", "secure"],
            parts.Skip(1).Order(StringComparer.Ordinal));
        Assert.Equal(HttpStatusCode.OK, page.StatusCode);
        Assert.Contains(PageFolder.Text, await page.Content.ReadAsStringAsync(Cancel), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(WrongCode)]
    [InlineData("AAAAA")]
    [InlineData("AAAAA-BBBBB-CCCCC-SSSSS-A")]
    [InlineData("%ZZ")]
    public async Task AWrongCodeGives400AndSaysSo(string typed)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        using var response = await Send(client, typed);

        await AssertMistake(response, HttpStatusCode.BadRequest, NotRight);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(" - - ")]
    public async Task AnEmptyCodeGives400AndAsksForIt(string typed)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        using var response = await Send(client, typed);

        await AssertMistake(response, HttpStatusCode.BadRequest, EnterTheCode);
    }

    [Fact]
    public async Task EmptyCodesAreNotCountedAsTries()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        for (var time = 0; time < 30; time++)
        {
            using var empty = await Send(client, "");
            await AssertMistake(empty, HttpStatusCode.BadRequest, EnterTheCode);
        }

        using var response = await Send(client, Code);

        AssertHome(response);
    }

    // One count for everyone, so another visitor waits too (D-281, D-315).
    [Fact]
    public async Task AfterTwentyWrongCodesEveryNewTryGives429()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        using var other = app.CreateDefaultClient();

        for (var time = 0; time < 20; time++)
        {
            using var wrong = await Send(client, WrongCode);
            await AssertMistake(wrong, HttpStatusCode.BadRequest, NotRight);
        }

        using var next = await Send(client, WrongCode);
        using var right = await Send(other, Code);
        using var empty = await Send(other, "");
        using var page = await other.GetAsync(Address, Cancel);

        await AssertMistake(next, HttpStatusCode.TooManyRequests, TooMany);
        await AssertMistake(right, HttpStatusCode.TooManyRequests, TooMany);
        await AssertMistake(empty, HttpStatusCode.BadRequest, EnterTheCode);
        Assert.Equal(HttpStatusCode.OK, page.StatusCode);
    }

    [Fact]
    public async Task AnOpenBrowserStillSeesTheSiteWhileNewTriesWait()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        for (var time = 0; time < 21; time++)
        {
            using var wrong = await Send(client, WrongCode);
        }

        using var page = await Get(client, "/news", $"__Host-preview={Pass()}");

        Assert.Equal(HttpStatusCode.OK, page.StatusCode);
        Assert.Contains(PageFolder.Text, await page.Content.ReadAsStringAsync(Cancel), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("GET")]
    [InlineData("HEAD")]
    [InlineData("POST")]
    public async Task AnOpenBrowserGoesFromTheCodePageToTheHomePage(string method)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        using var request = new HttpRequestMessage(new HttpMethod(method), Address);
        request.Headers.Add("Cookie", $"__Host-preview={Pass()}");

        using var response = await client.SendAsync(request, Cancel);

        AssertHome(response);
        Assert.Empty(Cookies(response));
    }

    // The cookie is looked at before the counter.
    [Fact]
    public async Task AnOpenBrowserSendingTheFormIsNotCounted()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        for (var time = 0; time < 25; time++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, Address) { Content = Form(WrongCode) };
            request.Headers.Add("Cookie", $"__Host-preview={Pass()}");
            using var sent = await client.SendAsync(request, Cancel);
            AssertHome(sent);
        }

        using var response = await Send(client, Code);

        AssertHome(response);
    }

    [Theory]
    [InlineData("too large", FormType, "code=" + Code + "&more=")]
    [InlineData("plain text", "text/plain", "code=" + Code)]
    [InlineData("parts", "multipart/form-data; boundary=x", "--x\r\nContent-Disposition: form-data; name=\"code\"\r\n\r\n" + Code + "\r\n--x--\r\n")]
    [InlineData("json", "application/json", "{\"code\":\"" + Code + "\"}")]
    [InlineData("no type", null, "code=" + Code)]
    [InlineData("two fields", FormType, "code=" + Code + "&code=" + Code)]
    [InlineData("two fields, other case", FormType, "code=" + Code + "&CODE=" + Code)]
    [InlineData("no code field", FormType, "other=" + Code)]
    [InlineData("broken", FormType, "=%&&=&")]
    [InlineData("nothing", FormType, "")]
    public async Task ARefusedFormOpensNothing(string kind, string? type, string body)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        var sent = kind == "too large" ? body + new string('x', 2 * BodyLimit) : body;

        using var response = await Send(client, Content(sent, type));

        await AssertMistake(response, HttpStatusCode.BadRequest, NotRight);
    }

    // Nothing was compared, so there was no try.
    [Fact]
    public async Task RefusedFormsAreNotCountedAsTries()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        for (var time = 0; time < 30; time++)
        {
            using var refused = await Send(client, Content("code=" + Code, "text/plain"));
            Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);
        }

        using var response = await Send(client, Code);

        AssertHome(response);
    }

    [Fact]
    public async Task ABodyAtTheLimitIsReadAndOneByteMoreIsNot()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        // A plus is a space in a form, and spaces are not part of a code.
        var atLimit = ("code=" + Code).PadRight(BodyLimit, '+');

        using var over = await Send(client, Content(atLimit + "+", FormType));
        using var fits = await Send(client, Content(atLimit, FormType + "; charset=UTF-8"));

        await AssertMistake(over, HttpStatusCode.BadRequest, NotRight);
        AssertHome(fits);
    }

    [Theory]
    [InlineData("planted-typed-text", HttpStatusCode.BadRequest)]
    [InlineData(WrongCode, HttpStatusCode.BadRequest)]
    public async Task ThePageAfterAMistakeNeverHoldsTheTypedText(string typed, HttpStatusCode status)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        using var response = await Send(client, typed);
        var page = await response.Content.ReadAsStringAsync(Cancel);

        Assert.Equal(status, response.StatusCode);
        Assert.DoesNotContain(typed, page, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("value=", page, StringComparison.OrdinalIgnoreCase);
    }

    // A fresh host has no code, or a wrong setting. The answers are those of any other app.
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("planted-not-a-code")]
    [InlineData("aaaaa-bbbbb-ccccc-sssss")]
    public async Task WithoutAValidCodeNoTryGetsIn(string? setting)
    {
        using var web = Web();
        await using var app = Locked(web, setting);
        using var client = app.CreateDefaultClient();

        using var shown = await client.GetAsync(Address, Cancel);
        using var response = await Send(client, setting is { Length: > 0 } ? setting : Code);
        using var open = await Get(client, "/preview", $"__Host-preview={Pass()}");

        Assert.Equal(HttpStatusCode.OK, shown.StatusCode);
        await AssertMistake(response, HttpStatusCode.BadRequest, NotRight);
        Assert.Equal(HttpStatusCode.OK, open.StatusCode);
    }

    [Fact]
    public async Task NoCodeAndNoTypedTextReachesALog()
    {
        const string planted = "planted-typed-text";
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        using var shown = await client.GetAsync(Address, Cancel);
        using var wrong = await Send(client, WrongCode);
        using var broken = await Send(client, Content("code=" + planted + "&code=" + planted, FormType));
        using var right = await Send(client, Code.ToLowerInvariant());
        for (var time = 0; time < 21; time++)
        {
            using var again = await Send(client, WrongCode);
        }

        var pass = Assert.Single(Cookies(right)).Split(';')[0].Split('=')[1];
        var lines = app.Logs.Entries.Select(entry => entry.Message).Concat(app.LogFiles.Lines()).ToList();
        Assert.Contains(lines, line => line.Contains("/preview", StringComparison.Ordinal));
        foreach (var secret in new[] { Code, WrongCode, planted, pass, pass.Split('.')[1] })
        {
            var bare = secret.Replace("-", "", StringComparison.Ordinal);
            Assert.DoesNotContain(lines, line => line.Contains(secret, StringComparison.OrdinalIgnoreCase));
            Assert.DoesNotContain(lines, line => line.Contains(bare, StringComparison.OrdinalIgnoreCase));
        }
    }

    private static PageFolder Web() => new();

    // As on a host: the code is set and nothing switches the lock.
    private static AppFactory Locked(PageFolder web, string? code = Code) => AppFactory.WithoutDatabase(
        webRoot: web.Path,
        settings: code is null ? null : new Dictionary<string, string> { ["Preview:Code"] = code },
        previewLock: null);

    private static string Pass() => PreviewPass.For(Code, TimeProvider.System)!.Issue();

    private static FormUrlEncodedContent Form(string typed) => new([new("code", typed)]);

    private static ByteArrayContent Content(string body, string? type)
    {
        var content = new ByteArrayContent(Encoding.UTF8.GetBytes(body));
        if (type is not null)
        {
            content.Headers.TryAddWithoutValidation("Content-Type", type);
        }

        return content;
    }

    private static Task<HttpResponseMessage> Send(HttpClient client, string typed) => Send(client, Form(typed));

    private static async Task<HttpResponseMessage> Send(HttpClient client, HttpContent body)
    {
        using var content = body;
        return await client.PostAsync(Address, content, Cancel);
    }

    private static async Task<HttpResponseMessage> Get(HttpClient client, string path, string cookie)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, Site + path);
        request.Headers.Add("Cookie", cookie);
        return await client.SendAsync(request, Cancel);
    }

    private static string[] Cookies(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Set-Cookie", out var values) ? [.. values] : [];

    private static void AssertHome(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.SeeOther, response.StatusCode);
        Assert.Equal("/", response.Headers.Location?.OriginalString);
        AssertNotKeptNotListed(response);
    }

    private static async Task AssertMistake(HttpResponseMessage response, HttpStatusCode status, string sentence)
    {
        Assert.Equal(status, response.StatusCode);
        AssertNotKeptNotListed(response);
        Assert.Empty(Cookies(response));
        Assert.Equal("text/html; charset=utf-8", response.Content.Headers.ContentType?.ToString());
        var page = await response.Content.ReadAsStringAsync(Cancel);
        Assert.Contains($">{sentence}<", page, StringComparison.Ordinal);
    }

    private static void AssertNotKeptNotListed(HttpResponseMessage response)
    {
        Assert.Equal("noindex", string.Join(",", response.Headers.GetValues("X-Robots-Tag")));
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
    }
}
