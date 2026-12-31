using System.Net;
using OLMCP.Server.Shared.Pages;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Pages;

public sealed class PageAnswerTests
{
    private const string Parish = "Our Lady of Mt. Carmel Parish";

    private const string NoIndex = """<meta name="robots" content="noindex" />""";

    private const string AdminNotFound = "Page not found | OLMC Admin";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    // The addresses of the UI contract (D-292), with tab titles and headings. The home page is apart.
    private static readonly (string Path, string Title, string Heading)[] Inner =
    [
        Public("/mass-times", "Mass Times"),
        Public("/news", "News"),
        Public("/bulletin-board", "Bulletin Board"),
        Public("/sacraments", "Sacraments"),
        Public("/about", "About"),
        Public("/contact", "Contact"),
        Public("/give", "Give"),
        Public("/plan-a-visit", "Plan a Visit"),
        Public("/mass-intentions", "Mass Intentions"),
        Public("/privacy", "Privacy"),
        Public("/staff-sign-in", "Staff sign in"),
        Public("/sign-out", "Sign out"),
        Staff("/admin", "Dashboard"),
        Staff("/admin/parish-information", "Parish Information"),
        Staff("/admin/pages-and-links", "Pages and Links"),
        Staff("/admin/mass-schedule", "Mass Schedule"),
        Staff("/admin/news-and-bulletin-board", "News and Bulletin Board"),
        Staff("/admin/weekly-bulletins", "Weekly Bulletins (PDF)"),
        Staff("/admin/users-and-roles", "Users and Roles"),
    ];

    private static readonly (string Path, string Title, string Description)[] Contract =
    [
        ("/", Parish, $"Mass times, parish news, the weekly bulletin and contact details of {Parish}."),
        .. Inner.Select(page => (page.Path, page.Title, $"{page.Heading} at {Parish}.")),
    ];

    public static TheoryData<string, string, string> Pages
    {
        get
        {
            var data = new TheoryData<string, string, string>();
            foreach (var (path, title, description) in Contract)
            {
                data.Add(path, title, description);
            }

            return data;
        }
    }

    // An address too many or too few fails.
    [Fact]
    public void TheListHoldsExactlyTheAddressesOfTheContract()
    {
        Assert.Equal(20, Contract.Length);
        Assert.Equal(
            Contract.Select(page => (page.Path, page.Title)).Order(),
            PageList.All.Select(page => (page.Path, page.Title)).Order());
    }

    [Theory]
    [MemberData(nameof(Pages))]
    public async Task AKnownAddressAnswers200WithItsOwnHead(string path, string title, string description)
    {
        var (status, type, body) = await Ask(HttpMethod.Get, path);

        Assert.Equal(HttpStatusCode.OK, status);
        Assert.Equal("text/html; charset=utf-8", type);
        Assert.Contains($"<title>{title}</title>", body, StringComparison.Ordinal);
        Assert.Contains($"""<meta name="description" content="{description}" />""", body, StringComparison.Ordinal);
        Assert.Contains(PageFolder.Text, body, StringComparison.Ordinal);
        Assert.DoesNotContain(PageFolder.Title, body, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("/NEWS", "/news")]
    [InlineData("/news/", "/news")]
    [InlineData("/Mass-Times/", "/mass-times")]
    [InlineData("/Admin", "/admin")]
    [InlineData("/admin/", "/admin")]
    [InlineData("/ADMIN/Mass-Schedule/", "/admin/mass-schedule")]
    public async Task AnotherLetterCaseAndOneSlashAtTheEndGiveTheSamePage(string asked, string page)
    {
        var answer = await Ask(HttpMethod.Get, asked);

        Assert.Equal(HttpStatusCode.OK, answer.Status);
        Assert.Equal(await Ask(HttpMethod.Get, page), answer);
    }

    [Theory]
    [InlineData("/no-such-page", $"Page not found | {Parish}")]
    [InlineData("/news//", $"Page not found | {Parish}")]
    [InlineData("/news/x", $"Page not found | {Parish}")]
    [InlineData("/administration", $"Page not found | {Parish}")]
    [InlineData("/admin/x", AdminNotFound)]
    [InlineData("/ADMIN/x/", AdminNotFound)]
    [InlineData("/admin//", AdminNotFound)]
    public async Task AnUnknownAddressAnswers404WithThePageInside(string path, string title)
    {
        var (status, type, body) = await Ask(HttpMethod.Get, path);

        Assert.Equal(HttpStatusCode.NotFound, status);
        Assert.Equal("text/html; charset=utf-8", type);
        Assert.Contains(PageFolder.Text, body, StringComparison.Ordinal);
        Assert.Contains($"<title>{title}</title>", body, StringComparison.Ordinal);
        Assert.Contains(NoIndex, body, StringComparison.Ordinal);
    }

    // The home page must stay in search results.
    [Fact]
    public async Task TheHomePageMayBeListed()
    {
        var (_, _, body) = await Ask(HttpMethod.Get, "/");

        Assert.DoesNotContain("noindex", body, StringComparison.Ordinal);
    }

    // The web server drops the body of a HEAD answer. The browser tests ask the real one.
    [Theory]
    [InlineData("/", HttpStatusCode.OK)]
    [InlineData("/news/", HttpStatusCode.OK)]
    [InlineData("/admin/users-and-roles", HttpStatusCode.OK)]
    [InlineData("/no-such-page", HttpStatusCode.NotFound)]
    [InlineData("/admin/x", HttpStatusCode.NotFound)]
    public async Task HeadAnswersLikeGet(string path, HttpStatusCode status)
    {
        var get = await Ask(HttpMethod.Get, path);
        var head = await Ask(HttpMethod.Head, path);

        Assert.Equal(status, get.Status);
        Assert.Equal(status, head.Status);
        Assert.Equal(get.Type, head.Type);
    }

    // Refused as anything without an access rule is.
    [Theory]
    [InlineData("POST", "/")]
    [InlineData("PUT", "/news")]
    [InlineData("DELETE", "/admin")]
    public async Task AnotherMethodIsStillRefused(string method, string path)
    {
        var (status, _, body) = await Ask(new HttpMethod(method), path);

        Assert.Equal(HttpStatusCode.Unauthorized, status);
        Assert.DoesNotContain(PageFolder.Text, body, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("/<script>planted</script>")]
    [InlineData("/news/%22%3E%3Cscript%3Eplanted")]
    [InlineData("/no-such-page?q=<script>planted</script>")]
    public async Task TheAskedAddressNeverShowsInTheAnswer(string address)
    {
        var (_, _, body) = await Ask(HttpMethod.Get, address);

        Assert.Contains(PageFolder.Text, body, StringComparison.Ordinal);
        Assert.DoesNotContain("planted", body, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("<script", body, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task AnAppWithNoClientFilesStillStarts()
    {
        await using var app = AppFactory.WithoutDatabase();
        using var client = app.CreateClient();

        using var page = await client.GetAsync("/", Cancel);
        using var health = await client.GetAsync("/health", Cancel);

        Assert.Equal(HttpStatusCode.NotFound, page.StatusCode);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, health.StatusCode);
    }

    private static (string Path, string Title, string Heading) Public(string path, string heading) =>
        (path, $"{heading} | {Parish}", heading);

    private static (string Path, string Title, string Heading) Staff(string path, string heading) =>
        (path, $"{heading} | OLMC Admin", heading);

    private static async Task<(HttpStatusCode Status, string? Type, string Body)> Ask(HttpMethod method, string address)
    {
        using var page = new PageFolder();
        await using var app = AppFactory.WithoutDatabase(webRoot: page.Path);
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(method, address);

        using var response = await client.SendAsync(request, Cancel);

        return (response.StatusCode, response.Content.Headers.ContentType?.ToString(),
            await response.Content.ReadAsStringAsync(Cancel));
    }
}
