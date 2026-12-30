using System.Text;
using Microsoft.Extensions.FileProviders;
using OLMCP.Server.Shared.Pages;

namespace OLMCP.Server.Shared.Preview;

// The "Coming soon" page, the code page and their few files, held in the program, and the share picture.
internal static class PreviewFiles
{
    private const string Folder = "preview/";

    // The only files the two pages ask for, with the type of each.
    public static readonly IReadOnlyList<(string Name, string Type)> OfThePage =
    [
        ("preview.css", "text/css; charset=utf-8"),
        ("show-code.js", "text/javascript; charset=utf-8"),
        ("favicon.svg", "image/svg+xml"),
        ("ridgeline.svg", "image/svg+xml"),
        ("logo.svg", "image/svg+xml"),
        ("red-hat-display.woff2", "font/woff2"),
        ("red-hat-text.woff2", "font/woff2"),
    ];

    // One card for every locked address, so no shared link tells what a page is for (D-247).
    private static readonly PageInfo Card = new("/", PageList.Parish, "Our new website is coming soon.");

    public static byte[] ComingSoon(string? site) => Encoding.UTF8.GetBytes(WithHead("coming-soon.html", site, null));

    // The code page, plain or with the sentence about a mistake. The field is always empty.
    public static string CodePage(string? site, string? mistake)
    {
        var title = mistake is null ? "Preview the new website" : "Error: Preview the new website";
        var page = WithHead("preview.html", site, title);
        var error = mistake is null ? "" : $"""<p class="error" id="code-error">{mistake}</p>""";
        var state = mistake is null ? "" : """ aria-invalid="true" aria-describedby="code-error" autofocus""";
        return page.Replace("<!-- error -->", error, StringComparison.Ordinal)
            .Replace(" data-field-state", state, StringComparison.Ordinal);
    }

    // Read once, at the start. Nothing when the client is not built.
    public static byte[]? ShareCard(IFileProvider webRoot)
    {
        var file = webRoot.GetFileInfo("share-card.png");
        if (!file.Exists)
        {
            return null;
        }

        using var stream = file.CreateReadStream();
        return Bytes(stream);
    }

    public static byte[] Held(string name)
    {
        using var stream = typeof(PreviewFiles).Assembly.GetManifestResourceStream(Folder + name)
            ?? throw new InvalidOperationException($"The file {name} is not in the program.");
        return Bytes(stream);
    }

    // Without a title of its own, the tab shows the one of the card.
    private static string WithHead(string name, string? site, string? title) =>
        Encoding.UTF8.GetString(Held(name))
            .Replace("<!-- page-head -->", PageHead.Tags(Card, site, title), StringComparison.Ordinal);

    private static byte[] Bytes(Stream stream)
    {
        using var copy = new MemoryStream();
        stream.CopyTo(copy);
        return copy.ToArray();
    }
}
