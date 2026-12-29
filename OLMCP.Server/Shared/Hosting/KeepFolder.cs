namespace OLMCP.Server.Shared.Hosting;

// The folder that a deploy leaves alone (D-304). IIS refuses every request for it.
internal static class KeepFolder
{
    public const string Name = "keep";

    public static bool? Mark(string root) => null;
}
