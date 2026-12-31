namespace OLMCP.Server.Shared.Email;

// How one kind of email is sent. Waits holds the pause after each failed try but the last.
internal sealed record EmailRule(bool GoesFirst, bool NeedsLink, IReadOnlyList<TimeSpan> Waits)
{
    public int Tries => Waits.Count + 1;
}

internal static class EmailRules
{
    public static IReadOnlyDictionary<string, EmailRule> ByKind { get; } = new Dictionary<string, EmailRule>();
}
