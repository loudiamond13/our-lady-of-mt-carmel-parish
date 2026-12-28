namespace OLMCP.Server.Shared.Pages;

internal sealed record PageInfo(string Path, string Title, string Description);

// Addresses, titles and descriptions from the UI contract (D-292). The home description is D-145.
internal static class PageList
{
    private const string Parish = "Our Lady of Mt. Carmel Parish";

    public const string NotFoundTitle = $"Page not found | {Parish}";

    // Any letter case, as the client router reads an address.
    private static readonly Dictionary<string, PageInfo> Pages = new PageInfo[]
    {
        new("/", Parish, $"Mass times, parish news, the weekly bulletin and contact details of {Parish}."),
        new("/news", $"News | {Parish}", $"News at {Parish}."),
    }.ToDictionary(page => page.Path, StringComparer.OrdinalIgnoreCase);

    public static PageInfo? Find(PathString path) => Pages.GetValueOrDefault(path.Value ?? "/");
}
