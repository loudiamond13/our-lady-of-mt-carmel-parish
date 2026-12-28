using Microsoft.Extensions.FileProviders;

namespace OLMCP.Server.Shared.Pages;

// The built client page, with the head of the asked address between its two markers.
internal sealed class PageAnswer
{
    private const string Start = "<!-- page-head -->";
    private const string End = "<!-- /page-head -->";
    private const string Html = "text/html; charset=utf-8";

    private readonly string? page;
    private readonly string? site;

    private PageAnswer(string? page, string? site) => (this.page, this.site) = (page, site);

    // Read once, at the start. An app with no client files still starts.
    public static PageAnswer Read(IFileProvider webRoot, string? site)
    {
        var file = webRoot.GetFileInfo("index.html");
        if (!file.Exists)
        {
            return new PageAnswer(null, site);
        }

        using var reader = new StreamReader(file.CreateReadStream());
        return new PageAnswer(reader.ReadToEnd(), site);
    }

    public IResult For(HttpContext context)
    {
        if (page is null)
        {
            return Results.StatusCode(StatusCodes.Status404NotFound);
        }

        // The browser asks again each time, so a new version shows at once.
        context.Response.Headers.CacheControl = "no-cache";
        var found = PageList.Find(context.Request.Path);
        return found is null
            ? Results.Content(With(page, PageHead.Unlisted(PageList.NotFoundTitle(context.Request.Path))), Html, statusCode: StatusCodes.Status404NotFound)
            : Results.Content(With(page, PageHead.Tags(found, site)), Html);
    }

    // A page without both markers is sent as it is.
    private static string With(string page, string tags)
    {
        var from = page.IndexOf(Start, StringComparison.Ordinal);
        var to = page.IndexOf(End, StringComparison.Ordinal);
        return from < 0 || to < from
            ? page
            : $"{page[..(from + Start.Length)]}\n    {tags}\n    {page[to..]}";
    }
}
