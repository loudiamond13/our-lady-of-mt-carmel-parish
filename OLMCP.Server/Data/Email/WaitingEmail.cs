namespace OLMCP.Server.Data.Email;

internal sealed class WaitingEmail
{
    public Guid Id { get; set; }

    public required string Kind { get; init; }

    public Guid? AccountId { get; init; }

    public Guid? Reference { get; init; }

    public string? OldAddress { get; private set; }

    public EmailStatus Status { get; set; }

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset NextTryAt { get; set; }

    public int Tries { get; set; }

    public DateTimeOffset? LastTryAt { get; set; }

    public DateTimeOffset? FinishedAt { get; set; }

    public Guid? ClaimId { get; set; }

    public DateTimeOffset? ClaimedUntil { get; set; }

    public byte[] Version { get; set; } = [];
}
