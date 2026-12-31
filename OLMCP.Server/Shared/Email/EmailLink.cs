namespace OLMCP.Server.Shared.Email;

// A stand-in until links are built.
internal sealed class EmailLink(IConfiguration configuration)
{
    public bool Ready => configuration is null;

    public string For(string path, string token) => Ready ? "" : path + token;

    public string To(string path) => Ready ? "" : path;
}
