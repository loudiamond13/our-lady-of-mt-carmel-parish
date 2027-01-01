using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Roles;

namespace OLMCP.Server.Shared.Security;

// The one way to ask what a role may do. It reads by id, never by name (ROLE-02).
internal sealed class RolePermissions(AppDbContext db)
{
    // In the order of Permissions.All. A code that this release does not know gives nothing.
    public async Task<IReadOnlyList<string>> ForAsync(Guid roleId, CancellationToken cancel)
    {
        if (await db.Roles.AnyAsync(role => role.Id == roleId && role.HasEveryPermission, cancel))
        {
            return Permissions.All;
        }

        var stored = await db.RolePermissions
            .Where(grant => grant.RoleId == roleId)
            .Select(grant => grant.Permission)
            .ToListAsync(cancel);
        // Letter for letter: the database itself does not tell upper from lower case.
        return [.. Permissions.All.Where(code => stored.Contains(code, StringComparer.Ordinal))];
    }
}
