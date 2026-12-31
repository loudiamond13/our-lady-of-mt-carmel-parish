using System.Text.RegularExpressions;

namespace OLMCP.Server.Shared.Logging;

// What may not be written down. A safety net only: private values are not to be logged.
internal static class PrivateText
{
    public const string Removed = "[removed]";

    private const int TokenLength = 32;
    private const int CodeLength = 6;

    // A visitor chooses part of the text, so no pattern may go back over it.
    private const RegexOptions Options = RegexOptions.NonBacktracking | RegexOptions.CultureInvariant;

    // A web address up to its first ? or #, and then everything up to the next space.
    private static readonly Regex LinkTail = new(@"([A-Za-z][A-Za-z0-9+.-]*://[^\s?#""<>]*)[?#][^\s""<>]*", Options);

    // Somebody at a host. %40 is an @ as a web address writes it. /, = and ? part a web address, so a name
    // ends at them. Some marks count only after the first character, so {@Order} stays and so do the marks
    // before a name.
    private static readonly Regex Address =
        new(@"[\p{L}\p{M}\p{N}._%+-][\p{L}\p{M}\p{N}._%+'!#$&*^{|}~`-]*(@|%40)[\p{L}\p{M}\p{N}_-]+(\.[\p{L}\p{M}\p{N}_-]+)*", Options);

    // Without the brackets, the first look over a very long row takes seconds.
    private static readonly Regex LongRow = new($"([A-Za-z0-9_-]){{{TokenLength},}}", Options);

    private static readonly string[] PrivateEndings = ["password", "code", "token", "secret", "link", "email"];
    private static readonly string[] PublicNames =
        ["StatusCode", "ErrorCode", "ExitCode", "StatusCodes", "ErrorCodes", "ExitCodes"];

    public static string Clean(string text) =>
        IsCode(text)
            ? Removed
            : LongRow.Replace(
                CleanAddresses(LinkTail.Replace(text, "$1" + Removed)),
                row => IsToken(row.ValueSpan) ? Removed : row.Value);

    public static string CleanAddresses(string text) => Address.Replace(text, Removed);

    public static bool IsCode(string text) => text.Length == CodeLength && !text.AsSpan().ContainsAnyExceptInRange('0', '9');

    // An ending counts in the plural too.
    public static bool IsPrivateName(string name) =>
        !PublicNames.Contains(name, StringComparer.OrdinalIgnoreCase)
        && PrivateEndings.Any(ending => name.EndsWith(ending, StringComparison.OrdinalIgnoreCase)
            || name.EndsWith(ending + "s", StringComparison.OrdinalIgnoreCase));

    private static bool IsToken(ReadOnlySpan<char> row) =>
        row.ContainsAnyInRange('0', '9') && (row.ContainsAnyInRange('a', 'z') || row.ContainsAnyInRange('A', 'Z'));
}
