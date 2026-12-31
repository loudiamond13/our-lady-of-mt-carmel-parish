using System.Net;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using OLMCP.Server.Shared.Pages;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Pages;

public sealed partial class PageHeadTests
{
    private const string Parish = "Our Lady of Mt. Carmel Parish";

    // Made up for these tests.
    private const string Site = "https://site.example.org";

    private const string NoIndex = """<meta name="robots" content="noindex" />""";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    // The address is that of the page, not the one that was typed.
    [Theory]
    [InlineData("/", "/", Parish,
        $"Mass times, parish news, the weekly bulletin and contact details of {Parish}.")]
    [InlineData("/NEWS/?from=planted", "/news", $"News | {Parish}", $"News at {Parish}.")]
    [InlineData("/admin", "/admin", "Dashboard | OLMC Admin", $"Dashboard at {Parish}.")]
    public async Task WithTheSiteAddressEveryCardTagIsThereOnce(
        string asked, string path, string title, string description)
    {
        var body = await Body(asked, Site);

        Assert.Equal(
            [
                ("og:title", title), ("og:description", description), ("og:type", "website"),
                ("og:url", Site + path), ("og:image", $"{Site}/share-card.png"), ("og:image:alt", Parish),
            ],
            Card(body));
        Assert.DoesNotContain("planted", body, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("planted text")]
    [InlineData("http://planted.example.org")]
    public async Task WithoutAUsableAddressTheCardHasNoAddressAndNoPicture(string? value)
    {
        var body = await Body("/news", value);

        Assert.Equal(
            [("og:title", $"News | {Parish}"), ("og:description", $"News at {Parish}."), ("og:type", "website")],
            Card(body));
        Assert.DoesNotContain("planted", body, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(null, 1)]
    [InlineData("", 1)]
    [InlineData("http://planted.example.org", 1)]
    [InlineData("https://planted.example.org/path", 1)]
    [InlineData(Site, 0)]
    public async Task TheStartWritesOneLineThatNamesTheSettingOnly(string? value, int lines)
    {
        using var page = new PageFolder();
        await using var app = App(page, value);
        using var client = app.CreateClient();

        using var first = await client.GetAsync("/", Cancel);
        using var second = await client.GetAsync("/news", Cancel);

        var about = app.Logs.Entries.Where(entry => entry.Message.Contains("Site:Address", StringComparison.Ordinal));
        Assert.Equal(Enumerable.Repeat(LogLevel.Warning, lines), about.Select(entry => entry.Level));
        Assert.DoesNotContain(app.Logs.Entries, entry => entry.Message.Contains("planted", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData(null)]
    [InlineData(Site)]
    public async Task AFalseHostHeaderGivesTheSameTags(string? value)
    {
        using var page = new PageFolder();
        await using var app = App(page, value);
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/news");
        request.Headers.Host = "other.example.org";
        request.Headers.Add("X-Forwarded-Host", "other.example.org");
        request.Headers.Add("Forwarded", "host=other.example.org");

        using var answer = await client.SendAsync(request, Cancel);

        var body = await answer.Content.ReadAsStringAsync(Cancel);
        Assert.Equal(HttpStatusCode.OK, answer.StatusCode);
        Assert.Equal(await client.GetStringAsync("/news", Cancel), body);
        Assert.DoesNotContain("other.example.org", body, StringComparison.Ordinal);
    }

    [Fact]
    public void NoValueCanEndATag()
    {
        var tags = PageHead.Tags(new PageInfo("/x", """A & "B" <C>""", """D"><script>"""), Site);

        Assert.Contains("<title>A &amp; &quot;B&quot; &lt;C&gt;</title>", tags, StringComparison.Ordinal);
        Assert.Contains(
            """<meta property="og:title" content="A &amp; &quot;B&quot; &lt;C&gt;" />""", tags, StringComparison.Ordinal);
        Assert.Contains(
            """<meta name="description" content="D&quot;&gt;&lt;script&gt;" />""", tags, StringComparison.Ordinal);
        Assert.DoesNotContain("<script", tags, StringComparison.Ordinal);
    }

    // Only the home page is built. The others tell search engines not to list them.
    [Fact]
    public void EveryPageButHomeAsksNotToBeListed()
    {
        var listed = PageList.All.Where(page => !PageHead.Tags(page, Site).Contains(NoIndex, StringComparison.Ordinal));

        Assert.Equal(["/"], listed.Select(page => page.Path));
    }

    [Fact]
    public async Task APageNotFoundAsksNotToBeListedAndHasNoCard()
    {
        var body = await Body("/no-such-page", Site, HttpStatusCode.NotFound);

        Assert.Contains(NoIndex, body, StringComparison.Ordinal);
        Assert.Empty(Card(body));
        Assert.DoesNotContain("example.org", body, StringComparison.Ordinal);
    }

    private static AppFactory App(PageFolder page, string? site) => AppFactory.WithoutDatabase(
        webRoot: page.Path,
        settings: site is null ? null : new Dictionary<string, string> { ["Site:Address"] = site });

    private static async Task<string> Body(string address, string? site, HttpStatusCode status = HttpStatusCode.OK)
    {
        using var page = new PageFolder();
        await using var app = App(page, site);
        using var client = app.CreateClient();

        using var answer = await client.GetAsync(address, Cancel);

        Assert.Equal(status, answer.StatusCode);
        return await answer.Content.ReadAsStringAsync(Cancel);
    }

    private static (string Name, string Value)[] Card(string body) =>
        [.. CardTag().Matches(body).Select(tag => (tag.Groups[1].Value, tag.Groups[2].Value))];

    [GeneratedRegex("""<meta property="([^"]*)" content="([^"]*)" />""")]
    private static partial Regex CardTag();
}
