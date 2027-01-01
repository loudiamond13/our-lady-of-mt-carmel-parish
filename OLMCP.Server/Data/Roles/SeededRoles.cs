namespace OLMCP.Server.Data.Roles;

// The ids of the two roles that the migration makes. Only the seeding, its tests and ROLE-07 may use them.
internal static class SeededRoles
{
    public static readonly Guid ItAdmin = new("1b8f4468-d360-4798-b163-e24495826470");
    public static readonly Guid ParishAdmin = new("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2");
}
