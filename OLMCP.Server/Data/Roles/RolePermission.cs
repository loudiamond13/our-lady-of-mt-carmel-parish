using System.Diagnostics.CodeAnalysis;

namespace OLMCP.Server.Data.Roles;

// One permission that a role holds.
[SuppressMessage(
    "Naming",
    "CA1711:Identifiers should not have incorrect suffix",
    Justification = "A row of the table RolePermissions, not a permission type of the framework.")]
public sealed class RolePermission
{
    public Guid RoleId { get; set; }

    public required string Permission { get; set; }

    public byte[] Version { get; set; } = [];
}
