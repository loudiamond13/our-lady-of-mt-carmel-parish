using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// Only audited data that this context read, or added and saved, may be changed or removed (D-459).
// The tests share one database, so each uses its own roles.
public sealed class AuditReadTests(OwnDatabase database) : IClassFixture<OwnDatabase>
{
    private static readonly DateTimeOffset Noon = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private static readonly AuditActor Maria =
        AuditActor.Person(new Guid("7d3f1c52-0a4b-4f0e-9a6d-2b1c8e5f3a90"), "Maria Santos");

    private static readonly string[] Ways =
    [
        "a copy removed",
        "a copy passed to Update",
        "a copy marked as changed",
        "a copy added and only accepted",
        "a copy that a later query finds tracked",
        "a read item detached and removed",
        "a read item cleared and removed",
        "an item read without tracking",
        "an item read by another context",
        "a copy of a permission removed",
        "a permission given to a copy",
    ];

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public static TheoryData<string, bool> EveryWayByAPersonAndByAJob()
    {
        var data = new TheoryData<string, bool>();
        foreach (var way in Ways)
        {
            data.Add(way, false);
            data.Add(way, true);
        }

        return data;
    }

    [Theory]
    [MemberData(nameof(EveryWayByAPersonAndByAJob))]
    public async Task WhatWasNotReadCannotBeChangedOrRemoved(string way, bool job)
    {
        var name = $"{way}, {job}";
        // Without a permission the database would let a removal of the role through.
        var granted = way == "a copy of a permission removed";
        var (id, version, grantVersion) = await AddRoleAsync(name, granted);
        await using var context = database.Open();
        var madeUp = $"Made up, {name}";
        var copy = new Role { Id = id, Name = madeUp, Version = version };
        var type = nameof(Role);
        var recorded = copy;
        switch (way)
        {
            case "a copy removed":
                context.Remove(copy);
                break;
            case "a copy passed to Update":
                Update(context, copy);
                break;
            case "a copy marked as changed":
                context.Entry(copy).State = EntityState.Modified;
                break;
            case "a copy added and only accepted":
                context.Add(copy);
                context.ChangeTracker.AcceptAllChanges();
                copy.Name = $"{madeUp}, changed";
                break;
            case "a copy that a later query finds tracked":
                context.Remove(copy);
                Assert.Same(copy, await ReadAsync(context, id));
                break;
            case "a read item detached and removed":
                recorded = await ReadAsync(context, id);
                context.Entry(recorded).State = EntityState.Detached;
                recorded.Name = madeUp;
                context.Remove(recorded);
                break;
            case "a read item cleared and removed":
                recorded = await ReadAsync(context, id);
                context.ChangeTracker.Clear();
                recorded.Name = madeUp;
                context.Remove(recorded);
                break;
            case "an item read without tracking":
                recorded = await context.Roles.AsNoTracking().SingleAsync(role => role.Id == id, Cancel);
                context.Remove(recorded);
                break;
            case "an item read by another context":
                await using (var other = database.Open())
                {
                    recorded = await ReadAsync(other, id);
                }

                context.Remove(recorded);
                break;
            case "a copy of a permission removed":
                recorded = await ReadAsync(context, id);
                context.Remove(new RolePermission
                {
                    RoleId = id,
                    Permission = Permissions.ManageNews,
                    Version = grantVersion,
                });
                type = nameof(RolePermission);
                break;
            default:
                context.Add(copy);
                context.ChangeTracker.AcceptAllChanges();
                context.Add(new RolePermission { RoleId = id, Permission = Permissions.ViewUsers });
                break;
        }

        if (job)
        {
            Writer(context).RecordJob("role", "not read");
        }
        else
        {
            Writer(context).Record(recorded, "not read", Maria);
        }

        var error = await Assert.ThrowsAsync<AuditRefusedException>(() => context.SaveChangesAsync(Cancel));

        Assert.Equal(
            $"An item that was not read from the database cannot be changed or removed. Type: {type}.",
            error.Message);
        Assert.Equal((name, granted ? 1 : 0), await StoredAsync(id));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task WhatWasAddedAndSavedHereCanBeChangedAndRemoved(bool accept)
    {
        await using var context = database.Open();
        var role = new Role { Name = $"Added here, {accept}" };
        context.Add(role);
        var grant = new RolePermission { RoleId = role.Id, Permission = Permissions.ManageNews };
        context.Add(grant);
        Writer(context).Record(role, "added", Maria);
        await context.SaveChangesAsync(accept, Cancel);
        context.ChangeTracker.AcceptAllChanges();

        role.Name = $"Added here, {accept}, renamed";
        Writer(context).Record(role, "renamed", Maria);
        await context.SaveChangesAsync(Cancel);
        context.Remove(grant);
        context.Remove(role);
        Writer(context).Record(role, "removed", Maria);
        await context.SaveChangesAsync(Cancel);

        Assert.Equal((null, 0), await StoredAsync(role.Id));
    }

    [Fact]
    public async Task AnItemCanBeChangedAfterTheSaveThatAddsItWasTriedAgain()
    {
        await AddRoleAsync("A name that is taken");
        await using var context = database.Open();
        var role = new Role { Name = "A name that is taken" };
        context.Add(role);
        Writer(context).RecordJob("role", "added on the second try");
        await Assert.ThrowsAsync<DbUpdateException>(() => context.SaveChangesAsync(Cancel));
        role.Name = "A free name";
        await context.SaveChangesAsync(Cancel);

        role.Name = "A free name, renamed";
        Writer(context).Record(role, "renamed after the retry", Maria);
        await context.SaveChangesAsync(Cancel);

        Assert.Equal(("A free name, renamed", 0), await StoredAsync(role.Id));
    }

    // The row is not there, so the database refuses what the context still believes.
    [Fact]
    public async Task AChangeOfAnItemWhoseAddWasRolledBackFails()
    {
        await using var context = database.Open();
        var role = new Role { Name = "Rolled back" };
#pragma warning disable RS0030 // The app starts no transaction (D-463). This shows what one would leave.
        await using (var transaction = await context.Database.BeginTransactionAsync(Cancel))
#pragma warning restore RS0030
        {
            context.Add(role);
            Writer(context).Record(role, "added and rolled back", Maria);
            await context.SaveChangesAsync(Cancel);
            await transaction.RollbackAsync(Cancel);
        }

        role.Name = "Rolled back, renamed";
        Writer(context).Record(role, "renamed after the rollback", Maria);

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => context.SaveChangesAsync(Cancel));
        Assert.Equal((null, 0), await StoredAsync(role.Id));
    }

    [Fact]
    public async Task AnItemReadAgainAfterTheContextWasClearedCanBeRemoved()
    {
        var (id, _, _) = await AddRoleAsync("Read again");
        await using var context = database.Open();
        await ReadAsync(context, id);
        context.ChangeTracker.Clear();
        var role = await ReadAsync(context, id);
        await context.RolePermissions.Where(grant => grant.RoleId == id).LoadAsync(Cancel);
        context.Remove(role);
        Writer(context).Record(role, "removed", Maria);

        await context.SaveChangesAsync(Cancel);

        Assert.Equal((null, 0), await StoredAsync(id));
    }

    // The step that compares the version of an edit (D-458) works on a read item.
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task AnEditOfAReadItemCanStillCompareItsVersion(bool stale)
    {
        var (id, version, _) = await AddRoleAsync($"Edited, {stale}");
        await using var context = database.Open();
        var role = await ReadAsync(context, id);
        context.Entry(role).Property(entry => entry.Version).OriginalValue = stale ? new byte[8] : version;
        context.Entry(role).Property(entry => entry.Name).IsModified = true;
        role.Name = $"Edited, {stale}, renamed";
        Writer(context).Record(role, "edited", Maria);

        var error = await Record.ExceptionAsync(() => context.SaveChangesAsync(Cancel));

        Assert.Equal(stale ? typeof(DbUpdateConcurrencyException) : null, error?.GetType());
        Assert.Equal((stale ? $"Edited, {stale}" : $"Edited, {stale}, renamed", 1), await StoredAsync(id));
    }

    // As a library may call it. The app's own code cannot (D-447).
    private static void Update<T>(DbContext context, T item)
        where T : class
    {
#pragma warning disable RS0030 // The check has to hold also for this call.
        context.Update(item);
#pragma warning restore RS0030
    }

    private static Task<Role> ReadAsync(AppDbContext context, Guid id) =>
        context.Roles.SingleAsync(role => role.Id == id, Cancel);

    private static AuditWriter Writer(AppDbContext context) =>
        new(context, new FakeTimeProvider(Noon), AuditRules.App, new HttpContextAccessor());

    private async Task<(Guid Id, byte[] Version, byte[] GrantVersion)> AddRoleAsync(string name, bool granted = true)
    {
        await using var context = database.Open();
        var role = new Role { Name = name };
        context.Add(role);
        var grant = new RolePermission { RoleId = role.Id, Permission = Permissions.ManageNews };
        if (granted)
        {
            context.Add(grant);
        }

        Writer(context).RecordJob("role", "test role added");
        await context.SaveChangesAsync(Cancel);
        return (role.Id, role.Version, grant.Version);
    }

    // The name of the role, or null, and the number of its permissions.
    private async Task<(string?, int)> StoredAsync(Guid id)
    {
        await using var context = database.Open();
        return (
            await context.Roles.Where(role => role.Id == id).Select(role => role.Name).SingleOrDefaultAsync(Cancel),
            await context.RolePermissions.CountAsync(grant => grant.RoleId == id, Cancel));
    }
}
