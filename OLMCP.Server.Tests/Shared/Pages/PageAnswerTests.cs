using System.Net;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Pages;

public sealed class PageAnswerTests
{
    private const string Parish = "Our Lady of Mt. Carmel Parish";

    private const string NoIndex = """<meta name="robots" content="noindex" />""";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("/", $"<title>{Parish}</title>")]
    [InlineData("/news", $"<title>News | {Parish}</title>")]
    public async Task AKnownAddressAnswers200WithItsOwnHead(string path, string title)
    {
        var (status, type, body) = await Ask(HttpMethod.Get, path);

        Assert.Equal(HttpStatusCode.OK, status);
        Assert.Equal("text/html; charset=utf-8", type);
        Assert.Contains(title, body, StringComparison.Ordinal);
        Assert.Contains(PageFolder.Text, body, StringComparison.Ordinal);
        Assert.DoesNotContain(PageFolder.Title, body, StringComparison.Ordinal);
    }

    [Fact]
    public async Task AnUnknownAddressAnswers404WithThePageInside()
    {
        var (status, type, body) = await Ask(HttpMethod.Get, "/no-such-page");

        Assert.Equal(HttpStatusCode.NotFound, status);
        Assert.Equal("text/html; charset=utf-8", type);
        Assert.Contains(PageFolder.Text, body, StringComparison.Ordinal);
        Assert.Contains($"<title>Page not found | {Parish}</title>", body, StringComparison.Ordinal);
        Assert.Contains(NoIndex, body, StringComparison.Ordinal);
    }

    // The home page must stay in search results.
    [Fact]
    public async Task TheHomePageMayBeListed()
    {
        var (_, _, body) = await Ask(HttpMethod.Get, "/");

        Assert.DoesNotContain("noindex", body, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("/", HttpStatusCode.OK)]
    [InlineData("/news", HttpStatusCode.OK)]
    [InlineData("/no-such-page", HttpStatusCode.NotFound)]
    public async Task HeadAnswersTheSameStatusAsGet(string path, HttpStatusCode status)
    {
        Assert.Equal(status, (await Ask(HttpMethod.Get, path)).Status);
        Assert.Equal(status, (await Ask(HttpMethod.Head, path)).Status);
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
