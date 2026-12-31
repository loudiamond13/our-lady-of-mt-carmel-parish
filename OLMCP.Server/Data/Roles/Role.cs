namespace OLMCP.Server.Data.Roles;

// A role that staff hold. What it may do is data, never its name (ROLE-02).
public sealed class Role
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    // Every permission, whatever rows the role has. Only the migration sets it.
    public bool HasEveryPermission { get; init; }

    public byte[] Version { get; set; } = [];
}
