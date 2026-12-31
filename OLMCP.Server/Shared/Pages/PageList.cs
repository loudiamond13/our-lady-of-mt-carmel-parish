namespace OLMCP.Server.Shared.Pages;

// A listed page may show in search results. A page that is not built is not listed.
internal sealed record PageInfo(string Path, string Title, string Description, bool Listed = false);

// Addresses, titles and descriptions from the UI contract (D-292). The home description is D-145.
internal static class PageList
{
    public const string Parish = "Our Lady of Mt. Carmel Parish";

    private const string AdminName = "OLMC Admin";

    // The app keeps the public ones in pageList.ts, and a browser test compares the two.
    public static IReadOnlyList<PageInfo> All { get; } =
    [
        new("/", Parish, $"Mass times, parish news, the weekly bulletin and contact details of {Parish}.", Listed: true),
        Public("/mass-times", "Mass Times"),
        Public("/news", "News"),
        Public("/bulletin-board", "Bulletin Board"),
        Public("/sacraments", "Sacraments"),
        Public("/about", "About"),
        Public("/contact", "Contact"),
        Public("/give", "Give"),
        Public("/plan-a-visit", "Plan a Visit"),
        Public("/mass-intentions", "Mass Intentions"),
        Public("/privacy", "Privacy"),
        Public("/staff-sign-in", "Staff sign in"),
        Public("/sign-out", "Sign out"),
        Admin("/admin", "Dashboard"),
        Admin("/admin/parish-information", "Parish Information"),
        Admin("/admin/pages-and-links", "Pages and Links"),
        Admin("/admin/mass-schedule", "Mass Schedule"),
        Admin("/admin/news-and-bulletin-board", "News and Bulletin Board"),
        Admin("/admin/weekly-bulletins", "Weekly Bulletins (PDF)"),
        Admin("/admin/users-and-roles", "Users and Roles"),
    ];

    // Any letter case, as the client router reads an address.
    private static readonly Dictionary<string, PageInfo> Pages =
        All.ToDictionary(page => page.Path, StringComparer.OrdinalIgnoreCase);

    // One slash at the end gives the same page.
    public static PageInfo? Find(PathString path)
    {
        var address = path.Value is { Length: > 0 } value ? value : "/";
        if (address.Length > 1 && address[^1] == '/' && address[^2] != '/')
        {
            address = address[..^1];
        }

        return Pages.GetValueOrDefault(address);
    }

    public static string NotFoundTitle(PathString path) =>
        $"Page not found | {(path.StartsWithSegments("/admin") ? AdminName : Parish)}";

    private static PageInfo Public(string path, string heading) => Page(path, heading, Parish);

    private static PageInfo Admin(string path, string heading) => Page(path, heading, AdminName);

    private static PageInfo Page(string path, string heading, string site) =>
        new(path, $"{heading} | {site}", $"{heading} at {Parish}.");
}
