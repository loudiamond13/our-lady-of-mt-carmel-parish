using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Shared.Email;

// How one kind of email is sent. Waits holds the pause after each failed try but the last.
internal sealed record EmailRule(bool GoesFirst, bool NeedsLink, IReadOnlyList<TimeSpan> Waits)
{
    public int Tries => Waits.Count + 1;
}

// The rules of every kind, in one table.
internal static class EmailRules
{
    // D-410, D-426: tries at 0, 1 and 4 minutes.
    private static readonly IReadOnlyList<TimeSpan> Soon = [TimeSpan.FromMinutes(1), TimeSpan.FromMinutes(3)];

    // D-410: tries at 0 and 5 minutes, then at 1, 6 and 24 hours.
    private static readonly IReadOnlyList<TimeSpan> OverADay =
        [TimeSpan.FromMinutes(5), TimeSpan.FromMinutes(55), TimeSpan.FromHours(5), TimeSpan.FromHours(18)];

    // Only codes and resets go first (D-413). All but the sign-in code carry a link.
    public static IReadOnlyDictionary<string, EmailRule> ByKind { get; } = new Dictionary<string, EmailRule>
    {
        [EmailKind.SignInCode] = new(GoesFirst: true, NeedsLink: false, Soon),
        [EmailKind.Reset] = new(GoesFirst: true, NeedsLink: true, Soon),
        // Provisional: B-147 is open.
        [EmailKind.ConfirmAddress] = new(GoesFirst: false, NeedsLink: true, Soon),
        [EmailKind.Invitation] = new(GoesFirst: false, NeedsLink: true, OverADay),
        [EmailKind.AddressChanged] = new(GoesFirst: false, NeedsLink: true, OverADay),
        [EmailKind.PaymentDetailsChanged] = new(GoesFirst: false, NeedsLink: true, OverADay),
    };
}
