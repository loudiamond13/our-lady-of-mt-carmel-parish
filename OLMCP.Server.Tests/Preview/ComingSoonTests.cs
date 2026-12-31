using System.Net;
using System.Text.RegularExpressions;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Preview;

// The page itself, its share card and its few files, all seen without a pass.
public sealed partial class ComingSoonTests
{
    private const string Parish = "Our Lady of Mt. Carmel Parish";

    private const string Sentence = "Our new website is coming soon.";

    // Made up for these tests.
    private const string Site = "https://site.example.org";

    private static readonly string[] Files =
    [
        "/preview-files/favicon.svg", "/preview-files/preview.css",
        "/preview-files/red-hat-display.woff2", "/preview-files/red-hat-text.woff2", "/preview-files/ridgeline.svg",
    ];

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ThePageHasOneMainOneHeadingAndOneSentence()
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var page = await client.GetStringAsync("/", Cancel);

        Assert.Contains("<html lang=\"en\">", page, StringComparison.Ordinal);
        Assert.Equal(1, Count(page, "<main"));
        Assert.Equal(1, Count(page, "<h1"));
        Assert.Equal(1, Count(page, "<p>"));
        Assert.Equal(1, Count(page, $"<title>{Parish}</title>"));
        Assert.Equal(1, Count(page, $"""<meta name="description" content="{Sentence}" />"""));
        Assert.Equal(1, Count(page, """<meta name="robots" content="noindex" />"""));
        // Every word that shows on the screen.
        var body = page[page.IndexOf("<body", StringComparison.Ordinal)..];
        Assert.Equal($"{Parish} {Sentence}", Spaces().Replace(Tag().Replace(body, " "), " ").Trim());
        // Pictures are decoration.
        Assert.All(Image().Matches(body), image => Assert.Contains("alt=\"\"", image.Value, StringComparison.Ordinal));
        Assert.Equal(1, Image().Count(body));
        Assert.Equal(1, Count(body, "<svg"));
        Assert.Contains("<svg class=\"mark\" aria-hidden=\"true\"", body, StringComparison.Ordinal);
    }

    // Nothing inline, nothing that runs, nothing of the app, and no link anywhere (D-246).
    [Theory]
    [InlineData("<script")]
    [InlineData("<style")]
    [InlineData("style=")]
    [InlineData("<a ")]
    [InlineData("<form")]
    [InlineData("/assets/")]
    [InlineData("/preview\"")]
    [InlineData("tabindex")]
    public async Task ThePageHoldsNone(string text)
    {
        using var web = Web();
        await using var app = Locked(web, Site);
        using var client = app.CreateClient();

        var page = await client.GetStringAsync("/", Cancel);

        Assert.Contains("/preview-files/preview.css", page, StringComparison.Ordinal);
        Assert.DoesNotContain(text, page, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task WithoutASiteAddressTheCardHasNoAddressAndNoPicture()
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var page = await client.GetStringAsync("/news", Cancel);

        Assert.Equal([("og:title", Parish), ("og:description", Sentence), ("og:type", "website")], Card(page));
    }

    // A card can never name a picture that is locked.
    [Fact]
    public async Task WithASiteAddressTheCardNamesThePictureAndThePictureOpens()
    {
        using var web = Web();
        await using var app = Locked(web, Site);
        using var client = app.CreateClient();

        var page = await client.GetStringAsync("/news?from=planted", Cancel);
        var card = Card(page);

        Assert.Equal(
            [
                ("og:title", Parish), ("og:description", Sentence), ("og:type", "website"),
                ("og:url", $"{Site}/"), ("og:image", $"{Site}/share-card.png"), ("og:image:alt", Parish),
            ],
            card);
        var picture = card.Single(tag => tag.Name == "og:image").Value;
        using var response = await client.GetAsync(picture[Site.Length..], Cancel);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("image/png", response.Content.Headers.ContentType?.ToString());
    }

    // A closed address also answers 200, so the type shows that the file itself came.
    [Theory]
    [InlineData(null)]
    [InlineData(Site)]
    public async Task EveryAddressOfThePageAndItsFilesIsOurOwnAndAnswersWithoutAPass(string? site)
    {
        using var web = Web();
        await using var app = Locked(web, site);
        using var client = app.CreateClient();
        var page = await client.GetStringAsync("/", Cancel);

        var named = Attribute().Matches(page).Select(match => match.Groups[1].Value)
            .Concat(Card(page).Select(tag => tag.Value).Where(value => value.Contains("://", StringComparison.Ordinal)))
            .ToList();
        foreach (var path in named.ToList().Where(path => path.StartsWith("/preview-files/", StringComparison.Ordinal)))
        {
            if (path.EndsWith(".css", StringComparison.Ordinal) || path.EndsWith(".svg", StringComparison.Ordinal))
            {
                var text = await client.GetStringAsync(path, Cancel);
                named.AddRange(StylesheetAddress().Matches(text).Select(match => match.Groups[1].Value));
                named.AddRange(Attribute().Matches(text).Select(match => match.Groups[1].Value));
            }
        }

        string[] expected = site is null ? Files : [.. Files, $"{Site}/", $"{Site}/share-card.png"];
        Assert.Equal(expected.Order(StringComparer.Ordinal), named.Distinct().Order(StringComparer.Ordinal));
        foreach (var address in named.Distinct())
        {
            var path = site is not null && address.StartsWith(site, StringComparison.Ordinal)
                ? address[site.Length..]
                : address;
            using var response = await client.GetAsync(path, Cancel);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal(TypeOf(path), response.Content.Headers.ContentType?.ToString());
            Assert.Equal("noindex", string.Join(",", response.Headers.GetValues("X-Robots-Tag")));
            Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
            Assert.Equal("nosniff", string.Join(",", response.Headers.GetValues("X-Content-Type-Options")));
        }
    }

    [Theory]
    [InlineData("/preview-files/red-hat-display.woff2")]
    [InlineData("/preview-files/red-hat-text.woff2")]
    public async Task TheFontIsAFontFile(string path)
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var bytes = await client.GetByteArrayAsync(path, Cancel);

        Assert.Equal("wOF2"u8.ToArray(), bytes[..4]);
        Assert.True(bytes.Length > 10_000, $"{bytes.Length} bytes");
    }

    [Fact]
    public async Task EveryColorOfTheStylesheetIsATokenOfTheContract()
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var css = await client.GetStringAsync("/preview-files/preview.css", Cancel);

        var tokens = Tokens();
        var declared = ColorToken().Matches(css).ToList();
        // The Coming soon page and the code page share this one file.
        Assert.Equal(
            [
                "border-input", "border-panel", "error", "focus-light", "ink", "navy", "on-navy", "page-public",
                "primary", "primary-small", "surface", "text-body",
            ],
            declared.Select(match => match.Groups[1].Value).Order(StringComparer.Ordinal));
        Assert.All(declared, match => Assert.Equal(tokens[match.Groups[1].Value], match.Groups[2].Value));
        // No other color is written anywhere.
        Assert.Equal(declared.Count, Hex().Count(css));
        Assert.DoesNotContain("rgb", css, StringComparison.Ordinal);
        Assert.DoesNotContain("hsl", css, StringComparison.Ordinal);
    }

    // The contract: a phone keeps 20 px at each side. In px, so that large text gets the room and the heading of the
    // code page stays inside its panel.
    [Fact]
    public async Task TheSideSpacesOfTheCodePageStayWhenTheTextGrows()
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var css = (await client.GetStringAsync("/preview-files/preview.css", Cancel)).ReplaceLineEndings("\n");

        Assert.Contains(".code-page main {\n  padding: 20px;\n}", css, StringComparison.Ordinal);
        Assert.Contains(".panel {\n  width: 100%;\n  padding: 20px;\n", css, StringComparison.Ordinal);
    }

    [Fact]
    public async Task TheRidgelineHasThePointsAndColorsOfTheClientDrawing()
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var drawing = await client.GetStringAsync("/preview-files/ridgeline.svg", Cancel);

        var tokens = Tokens();
        var source = RepositoryFiles.Read("olmcp.client", "src", "components", "ridgelineShapes.ts");
        var expected = Shape().Matches(source).Select(shape => (
            tokens[shape.Groups[1].Value],
            string.Join(' ', Point().Matches(shape.Groups[2].Value)
                .Select(point => $"{point.Groups[1].Value},{point.Groups[2].Value}")))).ToList();
        Assert.Equal(11, expected.Count);
        Assert.Equal(
            expected,
            Polygon().Matches(drawing).Select(shape => (shape.Groups[1].Value, shape.Groups[2].Value)));
        Assert.Contains("viewBox=\"0 0 1440 300\"", drawing, StringComparison.Ordinal);
        Assert.Contains("preserveAspectRatio=\"none\"", drawing, StringComparison.Ordinal);
    }

    // D-360: the tab shows the approved icon (D-62). The file of the site itself stays locked.
    [Theory]
    [InlineData("/")]
    [InlineData("/preview")]
    public async Task TheTabShowsTheIconOfTheSite(string address)
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var page = await client.GetStringAsync(address, Cancel);
        var icon = await client.GetStringAsync("/preview-files/favicon.svg", Cancel);

        Assert.Contains(
            """<link rel="icon" type="image/svg+xml" href="/preview-files/favicon.svg" />""", page, StringComparison.Ordinal);
        Assert.Equal(
            RepositoryFiles.Read("olmcp.client", "public", "favicon.svg").ReplaceLineEndings("\n"),
            icon.ReplaceLineEndings("\n"));
    }

    // The logo mark on navy, with the numbers of the contract. It is part of the page, so that high contrast can color
    // its lines (D-398).
    [Fact]
    public async Task TheLogoHasTheNumbersOfTheContract()
    {
        using var web = Web();
        await using var app = Locked(web, site: null);
        using var client = app.CreateClient();

        var page = await client.GetStringAsync("/", Cancel);
        var drawing = page[page.IndexOf("<svg", StringComparison.Ordinal)..page.IndexOf("</svg>", StringComparison.Ordinal)];

        var white = Tokens()["surface"];
        var gold = Tokens()["gold"];
        Assert.Contains("viewBox=\"0 0 44 44\"", drawing, StringComparison.Ordinal);
        Assert.Contains("fill=\"none\"", drawing, StringComparison.Ordinal);
        Assert.Contains("stroke-width=\"2\"", drawing, StringComparison.Ordinal);
        Assert.Equal(
            [
                $"""<circle cx="22" cy="22" r="20" stroke="{white}" />""",
                $"""<polygon points="8,32 18,18 23,24 28,16 36,32" stroke="{white}" stroke-linejoin="round" />""",
                $"""<line x1="22" y1="6" x2="22" y2="14" stroke="{gold}" />""",
                $"""<line x1="18" y1="10" x2="26" y2="10" stroke="{gold}" />""",
            ],
            Part().Matches(drawing).Select(match => match.Value));
    }

    private static PageFolder Web()
    {
        var folder = new PageFolder();
        File.WriteAllBytes(Path.Combine(folder.Path, "share-card.png"), [0x89, 0x50, 0x4E, 0x47]);
        return folder;
    }

    // As on a host: nothing switches the lock, and no code is set yet.
    private static AppFactory Locked(PageFolder web, string? site) => AppFactory.WithoutDatabase(
        webRoot: web.Path,
        settings: site is null ? null : new Dictionary<string, string> { ["Site:Address"] = site },
        previewLock: null);

    private static string TypeOf(string path) => Path.GetExtension(path) switch
    {
        ".css" => "text/css; charset=utf-8",
        ".svg" => "image/svg+xml",
        ".woff2" => "font/woff2",
        ".png" => "image/png",
        _ => "text/html; charset=utf-8",
    };

    private static int Count(string text, string part) => text.Split(part).Length - 1;

    private static List<(string Name, string Value)> Card(string page) =>
        [.. CardTag().Matches(page).Select(match => (match.Groups[1].Value, WebUtility.HtmlDecode(match.Groups[2].Value)))];

    // The color tokens of the client, by name.
    private static Dictionary<string, string> Tokens() =>
        ColorToken().Matches(RepositoryFiles.Read("olmcp.client", "src", "index.css"))
            .ToDictionary(match => match.Groups[1].Value, match => match.Groups[2].Value, StringComparer.Ordinal);

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex Tag();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();

    [GeneratedRegex("<img [^>]*>")]
    private static partial Regex Image();

    [GeneratedRegex("""<meta property="(og:[a-z:]+)" content="([^"]*)" />""")]
    private static partial Regex CardTag();

    [GeneratedRegex("\\s(?:src|href|srcset|xlink:href)=\"([^\"]*)\"")]
    private static partial Regex Attribute();

    [GeneratedRegex("""url\(\s*['"]?([^'")]*)""")]
    private static partial Regex StylesheetAddress();

    [GeneratedRegex("--color-([a-z-]+): (#[0-9a-f]{6});")]
    private static partial Regex ColorToken();

    [GeneratedRegex("#[0-9a-fA-F]{3,8}\\b")]
    private static partial Regex Hex();

    [GeneratedRegex(@"color: '([a-z-]+)',\s*points: \[((?:\s*\[\d+, \d+\],?)+)\s*\]")]
    private static partial Regex Shape();

    [GeneratedRegex(@"\[(\d+), (\d+)\]")]
    private static partial Regex Point();

    [GeneratedRegex("""<polygon fill="(#[0-9a-f]{6})" points="([0-9, ]+)" />""")]
    private static partial Regex Polygon();

    [GeneratedRegex("<(?:circle|polygon|line|path|rect|ellipse|polyline|text) [^>]*/>")]
    private static partial Regex Part();
}
