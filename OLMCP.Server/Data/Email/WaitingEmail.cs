namespace OLMCP.Server.Data.Email;

// One email that waits, or that has ended. It never holds a code or a link: they are made
// when the email is sent (D-409).
internal sealed class WaitingEmail
{
    public const int AddressLength = 254;

    public Guid Id { get; set; }

    // One of EmailKind. A newer release may write a kind that this one does not know.
    public required string Kind { get; init; }

    public Guid? AccountId { get; init; }

    // The invitation or change it belongs to.
    public Guid? Reference { get; init; }

    // Only for the notice to an old address (D-429). Only EmailQueue sets it.
    public string? OldAddress { get; private set; }

    public EmailStatus Status { get; set; }

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset NextTryAt { get; set; }

    public int Tries { get; set; }

    public DateTimeOffset? LastTryAt { get; set; }

    public DateTimeOffset? FinishedAt { get; set; }

    // Who is sending it now, and until when, so two copies of the app can agree.
    public Guid? ClaimId { get; set; }

    public DateTimeOffset? ClaimedUntil { get; set; }

    public byte[] Version { get; set; } = [];
}
