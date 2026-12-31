using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using OLMCP.Server.Shared.Preview;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Preview;

// The code page and its form, with the lock on.
public sealed partial class PreviewFormTests
{
    // Made up for these tests. They open nothing.
    private const string Code = "AAAAA-BBBBB-CCCCC-SSSSS";
    private const string WrongCode = "EEEEE-FFFFF-GGGGG-HHHHH";

    private const string Site = "https://parish.example.org";
    private const string Address = Site + "/preview";
    private const string FormType = "application/x-www-form-urlencoded";

    // The words of the UI contract, "Code page".
    private const string Heading = "Preview the new website";
    private const string Sentence = "Enter the code to see the website before it opens.";
    private const string Label = "Preview code";
    private const string Button = "Open the website";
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

    [Fact]
    public async Task ThePageHasTheWordsOfTheContractInTheirOrder()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        var page = await client.GetStringAsync(Address, Cancel);

        Assert.Equal($"{Heading} {Sentence} {Label} {Button}", Words(page));
        Assert.Contains($"<title>{Heading}</title>", page, StringComparison.Ordinal);
        Assert.Contains("<html lang=\"en\">", page, StringComparison.Ordinal);
        Assert.Contains($"<h1>{Heading}</h1>", page, StringComparison.Ordinal);
        Assert.Contains($"<p>{Sentence}</p>", page, StringComparison.Ordinal);
        Assert.Contains($"<label for=\"code\">{Label}</label>", page, StringComparison.Ordinal);
        Assert.Contains($"<button type=\"submit\">{Button}</button>", page, StringComparison.Ordinal);
        Assert.Single(Regex.Matches(page, "<main"));
    }

    [Theory]
    [InlineData("", 0, EnterTheCode)]
    [InlineData(WrongCode, 0, NotRight)]
    [InlineData(Code, 20, TooMany)]
    public async Task AfterAMistakeTheErrorStandsAboveTheFieldAndTheTabTitleSaysSo(
        string typed, int wrongBefore, string sentence)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();
        for (var time = 0; time < wrongBefore; time++)
        {
            using var wrong = await Send(client, WrongCode);
        }

        using var response = await Send(client, typed);
        var page = await response.Content.ReadAsStringAsync(Cancel);

        Assert.Equal($"{Heading} {Sentence} {Label} {sentence} {Button}", Words(page));
        Assert.Contains($"<title>Error: {Heading}</title>", page, StringComparison.Ordinal);
        var error = page.IndexOf($"<p class=\"error\" id=\"code-error\">{sentence}</p>", StringComparison.Ordinal);
        Assert.InRange(error, 0, page.IndexOf("<input", StringComparison.Ordinal));
        // Tied to the field, the field marked as wrong, and focus in it without any script.
        var field = Assert.Single(Field().Matches(page)).Value;
        Assert.Contains(" aria-describedby=\"code-error\"", field, StringComparison.Ordinal);
        Assert.Contains(" aria-invalid=\"true\"", field, StringComparison.Ordinal);
        Assert.Contains(" autofocus", field, StringComparison.Ordinal);
    }

    // Focus starts at the top of the page, and no field is marked.
    [Theory]
    [InlineData("autofocus")]
    [InlineData("aria-invalid")]
    [InlineData("aria-describedby")]
    [InlineData("class=\"error\"")]
    [InlineData("Error:")]
    [InlineData("tabindex")]
    public async Task ThePlainPageHasNo(string text)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        var page = await client.GetStringAsync(Address, Cancel);

        Assert.Contains("<input", page, StringComparison.Ordinal);
        Assert.DoesNotContain(text, page, StringComparison.OrdinalIgnoreCase);
    }

    // It hides the code, takes a paste and a password manager, and never stops the form in the browser.
    [Fact]
    public async Task TheFieldHidesTheCodeAndLetsTheFormGo()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        var page = await client.GetStringAsync(Address, Cancel);
        var field = Assert.Single(Field().Matches(page)).Value;

        Assert.Equal(
            "<input id=\"code\" name=\"code\" type=\"password\" autocomplete=\"current-password\" />", field);
        Assert.Contains("<form method=\"post\" action=\"/preview\">", page, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("<style")]
    [InlineData("style=")]
    [InlineData(" on[a-z]+=")]
    [InlineData("<a ")]
    [InlineData("/assets/")]
    [InlineData("type=\"checkbox\"")]
    [InlineData("Show code")]
    public async Task ThePageHoldsNone(string pattern)
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        var page = await client.GetStringAsync(Address, Cancel);

        Assert.Contains("/preview-files/preview.css", page, StringComparison.Ordinal);
        Assert.DoesNotMatch(pattern, page);
    }

    // "Show code" comes from this one file, so without scripts nothing useless shows.
    [Fact]
    public async Task TheOnlyScriptIsAFileThatOpensWithoutAPass()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        var page = await client.GetStringAsync(Address, Cancel);
        using var script = await client.GetAsync(Site + "/preview-files/show-code.js", Cancel);

        Assert.Single(Regex.Matches(page, "<script"));
        Assert.Contains(
            "<script src=\"/preview-files/show-code.js\" defer></script>", page, StringComparison.Ordinal);
        Assert.Equal(HttpStatusCode.OK, script.StatusCode);
        Assert.Equal("text/javascript; charset=utf-8", script.Content.Headers.ContentType?.ToString());
        AssertNotKeptNotListed(script);
        Assert.Contains("Show code", await script.Content.ReadAsStringAsync(Cancel), StringComparison.Ordinal);
    }

    [Fact]
    public async Task EveryFileOfThePageIsOurOwnAndAnswersWithoutAPass()
    {
        using var web = Web();
        await using var app = Locked(web);
        using var client = app.CreateDefaultClient();

        var page = await client.GetStringAsync(Address, Cancel);
        var named = FileAddress().Matches(page).Select(match => match.Groups[1].Value).ToList();

        Assert.Equal(
            ["/preview-files/favicon.svg", "/preview-files/preview.css", "/preview-files/show-code.js"], named);
        foreach (var path in named)
        {
            using var response = await client.GetAsync(Site + path, Cancel);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.NotEqual("text/html", response.Content.Headers.ContentType?.MediaType);
        }
    }

    // Search engines are told not to list it, and a shared link shows the card of every address (D-247).
    [Fact]
    public async Task ThePageIsNotListedAndItsShareCardSaysNothingOfIt()
    {
        using var web = Web();
        await using var app = Locked(web, site: Site);
        using var client = app.CreateDefaultClient();

        using var response = await client.GetAsync(Address, Cancel);
        var page = await response.Content.ReadAsStringAsync(Cancel);
        var comingSoon = await client.GetStringAsync(Site + "/", Cancel);

        AssertNotKeptNotListed(response);
        Assert.Contains("<meta name=\"robots\" content=\"noindex\" />", page, StringComparison.Ordinal);
        var card = Metas(page);
        Assert.Contains("og:title", card, StringComparison.Ordinal);
        Assert.Equal(Metas(comingSoon), card);
    }

    private static PageFolder Web() => new();

    // As on a host: the code is set and nothing switches the lock.
    private static AppFactory Locked(PageFolder web, string? code = Code, string? site = null)
    {
        var settings = new Dictionary<string, string>();
        if (code is not null)
        {
            settings["Preview:Code"] = code;
        }

        if (site is not null)
        {
            settings["Site:Address"] = site;
        }

        return AppFactory.WithoutDatabase(webRoot: web.Path, settings: settings, previewLock: null);
    }

    // Every word that shows on the screen.
    private static string Words(string page)
    {
        var body = page[page.IndexOf("<body", StringComparison.Ordinal)..];
        return Spaces().Replace(Tag().Replace(body, " "), " ").Trim();
    }

    private static string Metas(string page) => string.Join('\n', Meta().Matches(page).Select(match => match.Value));

    [GeneratedRegex("<input [^>]*>")]
    private static partial Regex Field();

    [GeneratedRegex("<meta (?:name|property)=\"(?:description|robots|og:[a-z:]+)\"[^>]*>")]
    private static partial Regex Meta();

    [GeneratedRegex("\\s(?:src|href)=\"([^\"]*)\"")]
    private static partial Regex FileAddress();

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex Tag();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();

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
