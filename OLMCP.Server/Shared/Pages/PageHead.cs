using System.Text.Encodings.Web;

namespace OLMCP.Server.Shared.Pages;

// The head tags of one page. Every value is encoded.
internal static class PageHead
{
    public static string Tags(PageInfo page) =>
        $"""<meta name="description" content="{Encode(page.Description)}" />""" + "\n    "
        + $"<title>{Encode(page.Title)}</title>";

    private static string Encode(string value) => HtmlEncoder.Default.Encode(value);
}
