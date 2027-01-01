using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Shared.Security;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Security;

// How the permissions of a role are read. Each test puts back what it changed, or adds a role of its own.
public sealed class RolePermissionsTests(OwnDatabase database) : IClassFixture<OwnDatabase>
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    // The Parish Admin's eight: every code but managing roles and viewing the log.
    private static IEnumerable<string> ParishAdminCodes =>
        Permissions.All.Except([Permissions.ManageRoles, Permissions.ViewAuditLog]);

    [Theory]
    [InlineData("it admin", "Parish Admiñ")]
    [InlineData("Administrator Niño", "IT Admin")]
    public async Task RenamingBothRolesChangesNoPermission(string itAdminName, string parishAdminName)
    {
        try
        {
            await RenameAsync(SeededRoles.ItAdmin, itAdminName);
            await RenameAsync(SeededRoles.ParishAdmin, parishAdminName);

            Assert.Equal(Permissions.All, await ReadAsync(SeededRoles.ItAdmin));
            Assert.Equal(ParishAdminCodes, await ReadAsync(SeededRoles.ParishAdmin));
        }
        finally
        {
            // The Parish Admin first, because it may hold the other name.
            await RenameAsync(SeededRoles.ParishAdmin, "Parish Admin");
            await RenameAsync(SeededRoles.ItAdmin, "IT Admin");
        }
    }

    [Fact]
    public async Task TheItAdminKeepsAllTenInOrderWhenItsGrantRowsAreGone()
    {
        var rows = await RowsAsync(SeededRoles.ItAdmin);
        try
        {
            // Stored and also given by the flag, and still each once.
            Assert.Equal(10, rows.Count);
            Assert.Equal(Permissions.All, await ReadAsync(SeededRoles.ItAdmin));

            await RemoveAsync(SeededRoles.ItAdmin, Permissions.ManageNews);
            Assert.Equal(Permissions.All, await ReadAsync(SeededRoles.ItAdmin));

            await RemoveAsync(SeededRoles.ItAdmin);
            Assert.Empty(await RowsAsync(SeededRoles.ItAdmin));
            Assert.Equal(Permissions.All, await ReadAsync(SeededRoles.ItAdmin));
        }
        finally
        {
            await PutBackAsync(SeededRoles.ItAdmin, rows);
        }
    }

    [Fact]
    public async Task RemovingAGrantOfTheParishAdminTakesOnlyThatCode()
    {
        var rows = await RowsAsync(SeededRoles.ParishAdmin);
        try
        {
            await RemoveAsync(SeededRoles.ParishAdmin, Permissions.ManageNews);

            Assert.Equal(
                ParishAdminCodes.Where(code => code != Permissions.ManageNews),
                await ReadAsync(SeededRoles.ParishAdmin));
        }
        finally
        {
            await PutBackAsync(SeededRoles.ParishAdmin, rows);
        }
    }

    [Fact]
    public async Task CodesThatThisReleaseDoesNotKnowGiveNothing()
    {
        var role = await AddRoleAsync("A role with unknown codes", "sample.unknown", "News.Manage");

        Assert.Empty(await ReadAsync(role));
    }

    [Fact]
    public async Task KnownCodesComeInTheOrderOfTheListWhateverOrderTheyWereStoredIn()
    {
        var role = await AddRoleAsync(
            "A role with mixed codes", Permissions.ViewUsers, "sample.unknown", Permissions.ManageSchedule);

        Assert.Equal([Permissions.ManageSchedule, Permissions.ViewUsers], await ReadAsync(role));
    }

    [Fact]
    public async Task ARoleWithNoGrantsGivesAnEmptyList()
    {
        var role = await AddRoleAsync("A role with no grants");

        Assert.Empty(await ReadAsync(role));
    }

    [Fact]
    public async Task AnIdThatNoRoleHasGivesAnEmptyList() => Assert.Empty(await ReadAsync(Guid.NewGuid()));

    private async Task<IReadOnlyList<string>> ReadAsync(Guid role)
    {
        await using var context = database.Open();
        return await new RolePermissions(context).ForAsync(role, Cancel);
    }

    private async Task RenameAsync(Guid id, string name)
    {
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = name;
        Writer(context).Record(role, "test role renamed", AuditActor.System);
        await context.SaveChangesAsync(Cancel);
        Assert.Equal(1, await context.Roles.CountAsync(entry => entry.Id == id && entry.Name == name, Cancel));
    }

    private async Task<Guid> AddRoleAsync(string name, params string[] codes)
    {
        await using var context = database.Open();
        var role = new Role { Id = Guid.NewGuid(), Name = name };
        context.Roles.Add(role);
        context.RolePermissions.AddRange(
            codes.Select(code => new RolePermission { RoleId = role.Id, Permission = code }));
        Writer(context).Record(role, "test role added", AuditActor.System);
        await context.SaveChangesAsync(Cancel);
        return role.Id;
    }

    private async Task<List<string>> RowsAsync(Guid role)
    {
        await using var context = database.Open();
        return await context.RolePermissions.Where(grant => grant.RoleId == role)
            .Select(grant => grant.Permission)
            .ToListAsync(Cancel);
    }

    // With no code, every row of the role.
    private async Task RemoveAsync(Guid role, string? code = null)
    {
        await using var context = database.Open();
        context.RolePermissions.RemoveRange(await context.RolePermissions
            .Where(grant => grant.RoleId == role && (code == null || grant.Permission == code))
            .ToListAsync(Cancel));
        var owner = await context.Roles.SingleAsync(entry => entry.Id == role, Cancel);
        Writer(context).Record(owner, "test grants removed", AuditActor.System);
        await context.SaveChangesAsync(Cancel);
    }

    private async Task PutBackAsync(Guid role, IEnumerable<string> codes)
    {
        var missing = codes.Except(await RowsAsync(role));
        await using var context = database.Open();
        context.RolePermissions.AddRange(
            missing.Select(code => new RolePermission { RoleId = role, Permission = code }));
        var owner = await context.Roles.SingleAsync(entry => entry.Id == role, CancellationToken.None);
        Writer(context).Record(owner, "test grants put back", AuditActor.System);
        await context.SaveChangesAsync(CancellationToken.None);
    }

    private static AuditWriter Writer(AppDbContext context) =>
        new(context, TimeProvider.System, AuditRules.App, new HttpContextAccessor());
}
