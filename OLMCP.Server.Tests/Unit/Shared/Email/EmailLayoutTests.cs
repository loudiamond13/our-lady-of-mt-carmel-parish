using System.Net;
using System.Text.RegularExpressions;
using OLMCP.Server.Shared.Email;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Email;

public sealed partial class EmailLayoutTests
{
    private const string Parish = "Our Lady of Mt. Carmel Parish";
    private const string Replies = "Nobody reads replies to this email.";
    private const string Contact = "Parish office, office@example.test";
    private const string Link = "https://example.test/reset?page=1&lang=en#sample-token";

    [Fact]
    public void BothVersionsHoldThePartsOfAnEmailWithACodeInTheSameOrder()
    {
        var email = EmailLayout.Write(WithCode());

        string[] parts = [Parish, "A heading", "Hello Maria,", "A short text.", "000000", "A note.", Replies, Contact];
        Assert.Equal(parts, Lines(email.Text));
        Assert.Equal(parts, Seen(email.Html));
    }

    [Fact]
    public void BothVersionsHoldThePartsOfAnEmailWithAButtonInTheSameOrder()
    {
        var email = EmailLayout.Write(WithButton());

        Assert.Equal(
            [Parish, "A heading", "Hello Maria,", "A short text.", "Press here:", Link, "A note.", Replies, Contact],
            Lines(email.Text));
        Assert.Equal(
            [Parish, "A heading", "Hello Maria,", "A short text.", "Press here", Link, "A note.", Replies, Contact],
            Seen(email.Html));
    }

    [Fact]
    public void TheSubjectIsTheHeading() => Assert.Equal("A heading", EmailLayout.Write(WithCode()).Subject);

    [Fact]
    public void TheLinkStandsInTheButtonAndAsTextUnderItAndEqualsTheOneInThePlainText()
    {
        var email = EmailLayout.Write(WithButton());

        var target = Assert.Single(Target().Matches(email.Html)).Groups[1].Value;
        Assert.DoesNotContain("&lang", target, StringComparison.Ordinal);
        Assert.Equal(Link, WebUtility.HtmlDecode(target));
        Assert.Single(Seen(email.Html), line => line == Link);
        Assert.Single(Lines(email.Text), line => line == Link);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void WithNoFirstNameTheEmailStartsWithHello(string? name)
    {
        var email = EmailLayout.Write(WithCode() with { FirstName = name });

        Assert.Equal("Hello,", Lines(email.Text)[2]);
        Assert.Equal("Hello,", Seen(email.Html)[2]);
    }

    [Theory]
    [InlineData("<script>alert(1)</script>")]
    [InlineData("Niño 🌸")]
    public void ANameReadsTheSameInBothVersionsAndNeverBecomesATag(string name)
    {
        var email = EmailLayout.Write(WithCode() with { FirstName = name });

        Assert.Contains($"Hello {name},", Lines(email.Text));
        Assert.Contains($"Hello {name},", Seen(email.Html));
        Assert.DoesNotContain("<script", email.Html, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void NoValueCanBecomeATagInTheHtml()
    {
        const string Planted = "<script>\"&'";
        var email = EmailLayout.Write(new EmailContent
        {
            Heading = "1" + Planted,
            FirstName = "2" + Planted,
            Text = "3" + Planted,
            ButtonLabel = "4" + Planted,
            Link = "https://example.test/5" + Planted,
            Note = "6" + Planted,
            Contact = "7" + Planted,
        });
        var withCode = EmailLayout.Write(WithCode() with { Code = "8" + Planted });

        foreach (var html in new[] { email.Html, withCode.Html })
        {
            Assert.DoesNotContain("<script", html, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("\"&'", html, StringComparison.Ordinal);
        }

        Assert.Contains("7" + Planted, Seen(email.Html));
        Assert.Contains("8" + Planted, Seen(withCode.Html));
    }

    [Theory]
    [InlineData("Maria\r\nSantos")]
    [InlineData("Maria\nSantos")]
    [InlineData("Maria\rSantos")]
    [InlineData("Maria\u2028Santos")]
    public void ALineBreakInANameBecomesASpaceInBothVersions(string name)
    {
        var email = EmailLayout.Write(WithCode() with { FirstName = name });

        Assert.Contains("Hello Maria Santos,", Lines(email.Text));
        Assert.Contains("Hello Maria Santos,", Seen(email.Html));
    }

    [Theory]
    [InlineData("")]
    [InlineData("  ")]
    public void AnEmailWithoutAContactIsRefused(string contact) =>
        Refused(WithCode() with { Contact = contact }, "Contact", "contact");

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void AnEmailWithoutACodeAndWithoutALinkIsRefused(string? code) =>
        Refused(WithCode() with { Code = code }, "Code", "code or link");

    [Fact]
    public void AnEmailWithBothACodeAndALinkIsRefused() =>
        Refused(WithButton() with { Code = "000000" }, "Code", "code and a link");

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void AButtonWithoutALinkIsRefused(string? link) =>
        Refused(WithButton() with { Link = link }, "Link", "no link");

    [Fact]
    public void ALinkWithoutAButtonLabelIsRefused() =>
        Refused(WithButton() with { ButtonLabel = " " }, "ButtonLabel", "button");

    [Theory]
    [InlineData("http://example.test/reset")]
    [InlineData("example.test/reset")]
    [InlineData("/reset")]
    [InlineData("javascript:alert(1)")]
    [InlineData(" https://example.test/reset")]
    [InlineData("https://example.test/re set")]
    [InlineData("https://example.test/reset\nmore")]
    public void ALinkThatIsNotOneHttpsAddressIsRefused(string link) =>
        Refused(WithButton() with { Link = link }, "Link", "https://");

    [Fact]
    public void TheHtmlIsInEnglishWithOneHeadingAndTablesThatOnlyLayOut()
    {
        var html = EmailLayout.Write(WithButton()).Html;

        Assert.Contains("<html lang=\"en\">", html, StringComparison.Ordinal);
        Assert.Single(Heading().Matches(html));
        var tables = Table().Matches(html);
        Assert.NotEmpty(tables);
        Assert.All(tables, table => Assert.Contains("role=\"presentation\"", table.Value, StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("<img")]
    [InlineData("<link")]
    [InlineData("<script")]
    [InlineData("<style")]
    [InlineData("url(")]
    [InlineData("@import")]
    [InlineData(" src=")]
    public void TheHtmlLoadsNothingFromOutside(string part)
    {
        foreach (var content in new[] { WithCode(), WithButton() })
        {
            var html = EmailLayout.Write(content).Html;

            Assert.Contains("<html", html, StringComparison.Ordinal);
            Assert.DoesNotContain(part, html, StringComparison.OrdinalIgnoreCase);
        }
    }

    [Fact]
    public void BothVersionsEndTheirLinesWithALineFeedOnly()
    {
        var email = EmailLayout.Write(WithButton());

        foreach (var version in new[] { email.Text, email.Html })
        {
            Assert.EndsWith("\n", version, StringComparison.Ordinal);
            Assert.DoesNotContain("\r", version, StringComparison.Ordinal);
        }
    }

    private static EmailContent WithCode() => new()
    {
        Heading = "A heading",
        FirstName = "Maria",
        Text = "A short text.",
        Code = "000000",
        Note = "A note.",
        Contact = Contact,
    };

    private static EmailContent WithButton() => WithCode() with
    {
        Code = null,
        ButtonLabel = "Press here",
        Link = Link,
    };

    private static void Refused(EmailContent content, string missing, string words)
    {
        var error = Assert.Throws<ArgumentException>(() => EmailLayout.Write(content));

        Assert.Equal(missing, error.ParamName);
        Assert.Contains(words, error.Message, StringComparison.Ordinal);
    }

    private static string[] Lines(string text) => text.Split('\n', StringSplitOptions.RemoveEmptyEntries);

    // What a reader sees in the body of the HTML, one line for each part.
    private static string[] Seen(string html)
    {
        var body = html[Math.Max(0, html.IndexOf("<body", StringComparison.Ordinal))..];
        return
        [
            .. Tag().Split(body)
                .Select(part => WebUtility.HtmlDecode(part).Trim())
                .Where(part => part.Length > 0),
        ];
    }

    [GeneratedRegex("<[^>]*>")]
    private static partial Regex Tag();

    [GeneratedRegex("href=\"([^\"]*)\"")]
    private static partial Regex Target();

    [GeneratedRegex("<h1[ >]")]
    private static partial Regex Heading();

    [GeneratedRegex("<table[^>]*>")]
    private static partial Regex Table();
}
