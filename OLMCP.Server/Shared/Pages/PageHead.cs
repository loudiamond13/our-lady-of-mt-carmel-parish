using System.Text.Encodings.Web;

namespace OLMCP.Server.Shared.Pages;

// The head tags of one page. Every value is encoded.
internal static class PageHead
{
    public static string Tags(PageInfo page) =>
        $"""<meta name="description" content="{Encode(page.Description)}" />""" + "\n    "
        + Title(page.Title);

    // For an address with no page. Search engines are told not to list it.
    public static string Unlisted(string title) => """<meta name="robots" content="noindex" />""" + "\n    " + Title(title);

    private static string Title(string title) => $"<title>{Encode(title)}</title>";

    private static string Encode(string value) => HtmlEncoder.Default.Encode(value);
}
