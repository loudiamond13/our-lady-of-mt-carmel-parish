using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// AUDIT-04: a change and its entry are saved together or not at all. Both failures come from the database.
public sealed class AuditTogetherTests(OwnDatabase database) : IClassFixture<OwnDatabase>
{
    private static readonly AuditActor Maria =
        AuditActor.Person(new Guid("7d3f1c52-0a4b-4f0e-9a6d-2b1c8e5f3a90"), "Maria Santos");

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task WhenTheEntryCannotBeSavedTheChangeIsNotSaved()
    {
        var id = await AddRoleAsync("The entry fails");
        var before = await ReadRoleAsync(id);
        var taken = await AnEntryIdAsync();
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "The entry fails, renamed";
        new EmailQueue(context, TimeProvider.System).Add(EmailKind.Invitation, null, id);
        Writer(context).Record(role, "role renamed", Maria);
        // An id that the table holds already.
        context.ChangeTracker.Entries<AuditEntry>().Single().Property(entry => entry.Id).CurrentValue = taken;

        var error = await Assert.ThrowsAsync<DbUpdateException>(() => context.SaveChangesAsync(Cancel));

        // 2627: the primary key is taken.
        Assert.Equal(2627, Assert.IsType<SqlException>(error.InnerException).Number);
        var after = await ReadRoleAsync(id);
        Assert.Equal(before.Name, after.Name);
        Assert.Equal(before.Version, after.Version);
        Assert.Empty(await ActionsOfAsync(id));
        Assert.Equal(0, await EmailsOfAsync(id));
    }

    [Fact]
    public async Task WhenTheChangeCannotBeSavedNoEntryIsSaved()
    {
        var id = await AddRoleAsync("The change fails");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        await using (var other = database.Open())
        {
            var first = await other.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            first.Name = "Saved first";
            Writer(other).Record(first, "saved first", Maria);
            await other.SaveChangesAsync(Cancel);
        }

        // The row version that this context read is old now.
        role.Name = "Saved second";
        new EmailQueue(context, TimeProvider.System).Add(EmailKind.Invitation, null, id);
        Writer(context).Record(role, "saved second", Maria);

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => context.SaveChangesAsync(Cancel));

        Assert.Equal("Saved first", (await ReadRoleAsync(id)).Name);
        Assert.Equal(["saved first"], await ActionsOfAsync(id));
        Assert.Equal(0, await EmailsOfAsync(id));
    }

    private static AuditWriter Writer(AppDbContext context) =>
        new(context, TimeProvider.System, AuditRules.App, new HttpContextAccessor());

    // Added by a job, so no entry holds the id of the role.
    private async Task<Guid> AddRoleAsync(string name)
    {
        await using var context = database.Open();
        var role = new Role { Name = name };
        context.Add(role);
        Writer(context).RecordJob("role", "test role added");
        await context.SaveChangesAsync(Cancel);
        return role.Id;
    }

    private async Task<Role> ReadRoleAsync(Guid id)
    {
        await using var context = database.Open();
        return await context.Roles.SingleAsync(role => role.Id == id, Cancel);
    }

    private async Task<Guid> AnEntryIdAsync()
    {
        await using var context = database.Open();
        return await context.AuditEntries.Select(entry => entry.Id).FirstAsync(Cancel);
    }

    private async Task<List<string>> ActionsOfAsync(Guid item)
    {
        await using var context = database.Open();
        return await context.AuditEntries.Where(entry => entry.ItemId == item)
            .Select(entry => entry.Action)
            .ToListAsync(Cancel);
    }

    private async Task<int> EmailsOfAsync(Guid reference)
    {
        await using var context = database.Open();
        return await context.WaitingEmails.CountAsync(email => email.Reference == reference, Cancel);
    }
}
