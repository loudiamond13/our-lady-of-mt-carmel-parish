using System.Text;
using Microsoft.Extensions.FileProviders;
using OLMCP.Server.Shared.Pages;

namespace OLMCP.Server.Shared.Preview;

// The "Coming soon" page, held in the program, and the picture of its share card.
internal static class PreviewFiles
{
    private const string Folder = "preview/";

    // One page for every address, so every shared link shows the same card (D-247).
    public static byte[] ComingSoon(string? site)
    {
        var card = new PageInfo("/", PageList.Parish, "Our new website is coming soon.");
        var page = Encoding.UTF8.GetString(Held("coming-soon.html"));
        return Encoding.UTF8.GetBytes(
            page.Replace("<!-- page-head -->", PageHead.Tags(card, site), StringComparison.Ordinal));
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

    private static byte[] Held(string name)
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
