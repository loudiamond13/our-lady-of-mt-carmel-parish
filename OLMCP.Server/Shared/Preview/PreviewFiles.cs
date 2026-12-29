using System.Text;
using Microsoft.Extensions.FileProviders;
using OLMCP.Server.Shared.Pages;

namespace OLMCP.Server.Shared.Preview;

// The "Coming soon" page and its few files, held in the program, and the picture of its share card.
internal static class PreviewFiles
{
    private const string Folder = "preview/";

    // The only files the page asks for, with the type of each.
    public static readonly IReadOnlyList<(string Name, string Type)> OfThePage =
    [
        ("preview.css", "text/css; charset=utf-8"),
        ("ridgeline.svg", "image/svg+xml"),
        ("logo.svg", "image/svg+xml"),
        ("red-hat-display.woff2", "font/woff2"),
        ("red-hat-text.woff2", "font/woff2"),
    ];

    // One page for every address, so every shared link shows the same card (D-247).
    public static byte[] ComingSoon(string? site)
    {
        var card = new PageInfo("/", PageList.Parish, "Our new website is coming soon.");
        var page = Encoding.UTF8.GetString(Held("coming-soon.html"));
        return Encoding.UTF8.GetBytes(
            page.Replace("<!-- page-head -->", PageHead.Tags(card, site), StringComparison.Ordinal));
    }

    // The code page, plain or with the sentence about a mistake. The field is always empty.
    public static string CodePage(string? mistake)
    {
        var page = Encoding.UTF8.GetString(Held("preview.html"));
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

    private static byte[] Bytes(Stream stream)
    {
        using var copy = new MemoryStream();
        stream.CopyTo(copy);
        return copy.ToArray();
    }
}
