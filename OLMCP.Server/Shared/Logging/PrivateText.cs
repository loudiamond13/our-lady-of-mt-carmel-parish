namespace OLMCP.Server.Shared.Logging;

// What may not be written down.
internal static class PrivateText
{
    public const string Removed = "[removed]";

    public static string Clean(string text) => text;

    public static string CleanAddresses(string text) => text;

    public static bool IsCode(string text) => false;

    public static bool IsPrivateName(string name) => false;
}
