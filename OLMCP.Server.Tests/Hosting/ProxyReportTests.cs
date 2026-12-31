using System.Net;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Hosting;

public sealed class ProxyReportTests
{
    private const string Line = "First request:";
    private const string Https = "https://parish.example.test";
    private const string Http = "http://parish.example.test";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(Https, null, "no", "yes")]
    [InlineData(Http, null, "no", "no")]
    [InlineData(Http, "X-Forwarded-Proto", "yes", "no")]
    [InlineData(Https, "X-Forwarded-For", "yes", "yes")]
    [InlineData(Https, "X-Forwarded-Host", "yes", "yes")]
    [InlineData(Https, "Forwarded", "yes", "yes")]
    // The names the framework gives the headers it has used.
    [InlineData(Https, "X-Original-For", "yes", "yes")]
    [InlineData(Https, "X-Original-Proto", "yes", "yes")]
    [InlineData(Https, "X-Original-Host", "yes", "yes")]
    [InlineData(Https, "X-Planted", "no", "yes")]
    public async Task TheFirstRequestGetsOneLineOfYesAndNo(string site, string? header, string forwarded, string https)
    {
        await using var app = AppFactory.WithoutDatabase("Production");
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, site + "/api/v1/nothing");
        if (header is not null)
        {
            request.Headers.Add(header, "planted-value");
        }

        using var answer = await client.SendAsync(request, Cancel);

        Assert.Equal($"{Line} forwarded header {forwarded}, HTTPS {https}", Assert.Single(Lines(app)));
        Assert.DoesNotContain(app.Logs.Entries, entry => entry.Message.Contains("planted", StringComparison.Ordinal));
        // Nothing of the request comes along unseen, as its path would.
        var line = Assert.Single(app.Logs.Entries, entry => entry.Message.StartsWith(Line, StringComparison.Ordinal));
        Assert.Equal(["EventId", "Forwarded", "Https", "SourceContext"], line.Fields);
    }

    [Fact]
    public async Task OnlyTheFirstRequestGetsTheLine()
    {
        await using var app = AppFactory.WithoutDatabase("Production");
        using var client = app.CreateClient();
        Assert.Empty(Lines(app));

        var answers = await Task.WhenAll(
            Enumerable.Range(0, 20).Select(_ => client.GetAsync(Https + "/api/v1/nothing", Cancel)));

        Assert.Single(Lines(app));
        Assert.All(answers, answer => answer.Dispose());
    }

    // The lock answers most requests itself, and the line is still there. It changes no answer.
    [Theory]
    [InlineData(Https, "/", HttpStatusCode.OK)]
    [InlineData(Https, "/keep/marker.txt", HttpStatusCode.OK)]
    [InlineData(Http, "/news", HttpStatusCode.TemporaryRedirect)]
    public async Task WithTheLockOnTheLineIsWrittenAndTheAnswerStays(string site, string path, HttpStatusCode status)
    {
        await using var app = AppFactory.WithoutDatabase("Production", previewLock: null);
        using var client = app.CreateClient();

        using var first = await client.GetAsync(site + path, Cancel);
        using var second = await client.GetAsync(site + path, Cancel);

        Assert.Single(Lines(app));
        Assert.Equal(status, first.StatusCode);
        Assert.Equal(status, second.StatusCode);
        Assert.Equal(first.Headers.Location, second.Headers.Location);
        Assert.Equal(
            await first.Content.ReadAsStringAsync(Cancel), await second.Content.ReadAsStringAsync(Cancel));
    }

    // The log puts quotes around a value of text.
    private static List<string> Lines(AppFactory app) =>
        [.. app.Logs.Entries.Select(entry => entry.Message.Replace("\"", "", StringComparison.Ordinal))
            .Where(message => message.StartsWith(Line, StringComparison.Ordinal))];
}
