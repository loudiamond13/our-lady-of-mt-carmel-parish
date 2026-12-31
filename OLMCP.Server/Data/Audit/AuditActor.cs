namespace OLMCP.Server.Data.Audit;

internal enum AuditActorKind
{
    Person,
    System,
    Unknown,
}

// Who did it: a person, the app itself, or somebody we do not know.
internal sealed class AuditActor
{
    private AuditActor(AuditActorKind kind, Guid? id, string? name) => (Kind, Id, Name) = (kind, id, name);

    public static AuditActor System { get; } = new(AuditActorKind.System, null, "System");

    public static AuditActor Unknown { get; } = new(AuditActorKind.Unknown, null, null);

    public AuditActorKind Kind { get; }

    public Guid? Id { get; }

    public string? Name { get; }

    // The name is cleaned here, so no caller can forget it.
    public static AuditActor Person(Guid id, string name) => new(AuditActorKind.Person, id, AuditRules.Kept(name));
}
