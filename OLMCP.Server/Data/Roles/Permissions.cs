namespace OLMCP.Server.Data.Roles;

// The codes of ROLE-14. The database stores the text, so a code never changes.
internal static class Permissions
{
    public const string EditParishInfo = "parish-info.edit";
    public const string ManageSchedule = "schedule.manage";
    public const string ManageNews = "news.manage";
    public const string ManageBulletinBoard = "bulletin-board.manage";
    public const string ManageWeeklyBulletins = "weekly-bulletins.manage";
    public const string ManagePages = "pages.manage";
    public const string ViewUsers = "users.view";
    public const string ManageUsers = "users.manage";
    public const string ManageRoles = "roles.manage";
    public const string ViewAuditLog = "audit.view";

    public static IReadOnlyList<string> All { get; } =
    [
        EditParishInfo,
        ManageSchedule,
        ManageNews,
        ManageBulletinBoard,
        ManageWeeklyBulletins,
        ManagePages,
        ViewUsers,
        ManageUsers,
        ManageRoles,
        ViewAuditLog,
    ];
}
