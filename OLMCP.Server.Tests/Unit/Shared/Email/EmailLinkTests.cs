using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Email;

public sealed class EmailLinkTests
{
    private const string Site = "https://example.test";

    [Theory]
    [InlineData(Site)]
    [InlineData(Site + "/")]
    public void ALinkStartsWithTheAddressOfTheSiteAndTheTokenStandsAfterTheHash(string address)
    {
        var links = Links(address);

        Assert.True(links.Ready);
        Assert.Equal("https://example.test/set-password#sample", links.For("/set-password", "sample"));
    }

    [Theory]
    [InlineData("two words")]
    [InlineData("a+b/c=")]
    [InlineData("a#b?c&d")]
    [InlineData("100%")]
    [InlineData("Niño")]
    [InlineData("a line\r\nbreak")]
    public void ATokenIsEncodedAndReadsBackTheSame(string token)
    {
        var link = Links(Site).For("/set-password", token);

        const string Start = Site + "/set-password#";
        Assert.StartsWith(Start, link, StringComparison.Ordinal);
        var secret = link[Start.Length..];
        Assert.Matches(@"^[A-Za-z0-9._~%-]+$", secret);
        Assert.Equal(token, Uri.UnescapeDataString(secret));
    }

    [Fact]
    public void APublicPageNeedsNoToken() =>
        Assert.Equal("https://example.test/contact", Links(Site).To("/contact"));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("http://planted.example.test")]
    [InlineData("https://planted.example.test/path")]
    public void WithoutAValidAddressOfTheSiteNoLinkCanBeMade(string? address)
    {
        var links = Links(address);

        Assert.False(links.Ready);
        var errors = new[]
        {
            Assert.Throws<InvalidOperationException>(() => links.For("/set-password", "sample")),
            Assert.Throws<InvalidOperationException>(() => links.To("/contact")),
        };
        Assert.All(errors, error =>
        {
            Assert.Contains("Site:Address", error.Message, StringComparison.Ordinal);
            Assert.DoesNotContain("planted", error.Message, StringComparison.Ordinal);
        });
    }

    [Theory]
    [InlineData("")]
    [InlineData("contact")]
    [InlineData("//other.example.test")]
    [InlineData("https://other.example.test/contact")]
    [InlineData("/set-password#other")]
    public void APathThatDoesNotStartWithOneSlashOrHoldsAHashIsRefused(string path)
    {
        var links = Links(Site);

        Assert.Throws<ArgumentException>(() => links.For(path, "sample"));
        Assert.Throws<ArgumentException>(() => links.To(path));
    }

    [Fact]
    public void AnEmptyTokenIsRefused() =>
        Assert.Throws<ArgumentException>(() => Links(Site).For("/set-password", ""));

    [Fact]
    public async Task TheAppHasOneAndStillWarnsOnceAboutAMissingAddress()
    {
        await using var app = AppFactory.WithoutDatabase();
        using var client = app.CreateClient();

        var links = app.Services.GetService<EmailLink>();

        Assert.NotNull(links);
        Assert.False(links.Ready);
        Assert.Single(
            app.Logs.Entries,
            entry => entry.Message.StartsWith("Site:Address is missing", StringComparison.Ordinal));
    }

    private static EmailLink Links(string? address) =>
        new(new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Site:Address"] = address })
            .Build());
}
