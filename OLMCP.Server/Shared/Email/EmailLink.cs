using OLMCP.Server.Shared.Pages;

namespace OLMCP.Server.Shared.Email;

// The full link of an email. It starts with Site:Address and never with the address of a request (D-309).
internal sealed class EmailLink(IConfiguration configuration)
{
    // Find logs nothing: the start of the app already warns about a missing address.
    private readonly string? site = SiteAddress.Find(configuration);

    // False without a valid Site:Address. Asking for a link then is an error.
    public bool Ready => site is not null;

    // The secret stands after "#", which a browser never sends to a server.
    public string For(string path, string token)
    {
        ArgumentException.ThrowIfNullOrEmpty(token);
        return $"{To(path)}#{Uri.EscapeDataString(token)}";
    }

    // A page of the site, such as "/contact".
    public string To(string path)
    {
        if (!path.StartsWith('/') || path.StartsWith("//", StringComparison.Ordinal) || path.Contains('#'))
        {
            throw new ArgumentException("A path starts with one slash and holds no hash.", nameof(path));
        }

        return site is null
            ? throw new InvalidOperationException("Site:Address is missing or wrong, so no link can be made.")
            : site + path;
    }
}
