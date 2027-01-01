using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Shared.Security;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// What the migrations put into an empty database. These tests only read.
public sealed class RoleSeedTests(DatabaseFixture database)
{
    // Written by hand, in the order of ROLE-14.
    private static readonly string[] TheTen =
    [
        "parish-info.edit",
        "schedule.manage",
        "news.manage",
        "bulletin-board.manage",
        "weekly-bulletins.manage",
        "pages.manage",
        "users.view",
        "users.manage",
        "roles.manage",
        "audit.view",
    ];

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ANewDatabaseHoldsExactlyTheTwoRoles()
    {
        await using var context = await ContextAsync();

        var roles = await context.Roles.OrderBy(role => role.Name).ToListAsync(Cancel);

        Assert.Equal(
            [(SeededRoles.ItAdmin, "IT Admin", true), (SeededRoles.ParishAdmin, "Parish Admin", false)],
            roles.Select(role => (role.Id, role.Name, role.HasEveryPermission)));
    }

    [Fact]
    public async Task TheItAdminHasARowForEachOfTheTenPermissions()
    {
        await using var context = await ContextAsync();

        var stored = await context.RolePermissions
            .Where(grant => grant.RoleId == SeededRoles.ItAdmin)
            .Select(grant => grant.Permission)
            .ToListAsync(Cancel);

        Assert.Equal(TheTen.Order(StringComparer.Ordinal), stored.Order(StringComparer.Ordinal));
    }

    [Fact]
    public async Task TheAppGivesTheParishAdminAllButManagingRolesAndViewingTheLog()
    {
        var temporary = await database.DatabaseAsync();
        using var app = new AppFactory(temporary.Name, temporary.ConnectionString);
        await using var scope = app.Services.CreateAsyncScope();

        var permissions = await scope.ServiceProvider.GetRequiredService<RolePermissions>()
            .ForAsync(SeededRoles.ParishAdmin, Cancel);

        Assert.Equal(TheTen[..8], permissions);
    }

    [Fact]
    public void TheTenCodesStandInTheOrderOfTheRequirement() => Assert.Equal(TheTen, Permissions.All);

    [Fact]
    public void NoTwoCodesAreEqualAlsoWithoutRegardToCase()
    {
        Assert.Equal(10, Permissions.All.Distinct(StringComparer.OrdinalIgnoreCase).Count());
        Assert.Equal(10, Permissions.All.Count);
    }

    [Fact]
    public void NoCodeIsEmptyOrHoldsASpace()
    {
        Assert.NotEmpty(Permissions.All);
        Assert.All(Permissions.All, code =>
        {
            Assert.NotEmpty(code);
            Assert.DoesNotContain(code, char.IsWhiteSpace);
        });
    }

    private async Task<AppDbContext> ContextAsync() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseSqlServer((await database.DatabaseAsync()).ConnectionString)
        .Options);
}
