namespace OLMCP.Server.Data.Audit;

// One row of the audit log. Only AuditWriter makes one, and it is never changed.
// The names are as they were then, and nothing links the row to a person or an item (D-405).
internal sealed class AuditEntry
{
    internal AuditEntry(
        DateTimeOffset at,
        AuditActor actor,
        string action,
        string? itemKind,
        Guid? itemId,
        string? itemName,
        IReadOnlyList<AuditChange> changes)
    {
        At = at;
        (ActorKind, ActorId, ActorName) = (actor.Kind, actor.Id, actor.Name);
        Action = AuditRules.Kept(action);
        (ItemKind, ItemId, ItemName) = (itemKind, itemId, itemName);
        Changes = changes;
    }

    // For reading from the database.
    private AuditEntry()
    {
    }

    public Guid Id { get; private set; }

    public DateTimeOffset At { get; private set; }

    public AuditActorKind ActorKind { get; private set; }

    public Guid? ActorId { get; private set; }

    public string? ActorName { get; private set; }

    public string Action { get; private set; } = "";

    public string? ItemKind { get; private set; }

    public Guid? ItemId { get; private set; }

    public string? ItemName { get; private set; }

    public IReadOnlyList<AuditChange> Changes { get; private set; } = [];

    // Empty until sign-ins are recorded (D-406).
    public string? IpAddress { get; private set; }

    public byte[] Version { get; private set; } = [];
}
