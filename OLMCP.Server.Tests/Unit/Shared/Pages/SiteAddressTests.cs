using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using OLMCP.Server.Shared.Pages;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Pages;

public sealed class SiteAddressTests
{
    [Theory]
    [InlineData("https://example.org", "https://example.org")]
    [InlineData("https://example.org/", "https://example.org")]
    [InlineData("https://www.site.example.org", "https://www.site.example.org")]
    [InlineData("HTTPS://Site.Example.ORG", "https://site.example.org")]
    public void AnHttpsAddressWithAHostNameAloneIsTaken(string value, string address) =>
        Assert.Equal(address, Read(value));

    [Theory]
    // Nothing, and free text.
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("planted text")]
    [InlineData("example.org")]
    [InlineData("//example.org")]
    [InlineData("https://")]
    [InlineData("https:example.org")]
    [InlineData("https:/example.org")]
    [InlineData("""https:\\example.org""")]
    [InlineData("https://exa mple.org")]
    [InlineData(" https://example.org")]
    [InlineData("https://example.org ")]
    // Another kind of address.
    [InlineData("http://example.org")]
    [InlineData("ftp://example.org")]
    // More than a host name.
    [InlineData("https://example.org/path")]
    [InlineData("https://example.org//")]
    [InlineData("https://example.org/.")]
    [InlineData("""https://example.org\""")]
    [InlineData("https://user@example.org")]
    [InlineData("https://example.org?q=1")]
    [InlineData("https://example.org?")]
    [InlineData("https://example.org#top")]
    [InlineData("https://example.org:8443")]
    [InlineData("https://example.org:443")]
    // Not a host name.
    [InlineData("https://127.0.0.1")]
    public void AnythingElseCountsAsMissing(string? value) => Assert.Null(Read(value));

    private static string? Read(string? value)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Site:Address"] = value })
            .Build();

        return SiteAddress.Read(configuration, NullLogger.Instance);
    }
}
