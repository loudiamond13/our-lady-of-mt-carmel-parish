using System.Text.Encodings.Web;

namespace OLMCP.Server.Shared.Pages;

// The head tags of one page. Every value is encoded.
internal static class PageHead
{
    private const string NoIndex = """<meta name="robots" content="noindex" />""";

    // The picture of every page that has none of its own (D-289). It lies in the client's public folder.
    private const string Picture = "/share-card.png";

    // The site is the address of SiteAddress. Without it a shared link has no address and no picture.
    // A tab title of its own leaves the title of the share card as it is.
    public static string Tags(PageInfo page, string? site, string? tabTitle = null)
    {
        List<string> tags =
        [
            Meta("name", "description", page.Description),
            Meta("property", "og:title", page.Title),
            Meta("property", "og:description", page.Description),
            Meta("property", "og:type", "website"),
        ];
        if (site is not null)
        {
            tags.Add(Meta("property", "og:url", site + page.Path));
            tags.Add(Meta("property", "og:image", site + Picture));
            tags.Add(Meta("property", "og:image:alt", PageList.Parish));
        }

        if (!page.Listed)
        {
            tags.Add(NoIndex);
        }

        tags.Add(Title(tabTitle ?? page.Title));
        return Join(tags);
    }

    // For an address with no page. Search engines are told not to list it.
    public static string Unlisted(string title) => Join([NoIndex, Title(title)]);

    private static string Join(IEnumerable<string> tags) => string.Join("\n    ", tags);

    private static string Meta(string kind, string name, string value) =>
        $"""<meta {kind}="{name}" content="{Encode(value)}" />""";

    private static string Title(string title) => $"<title>{Encode(title)}</title>";

    private static string Encode(string value) => HtmlEncoder.Default.Encode(value);
}
