using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// A save without its audit entry is refused (D-408). The tests share one database, so each uses its own roles.
public sealed class AuditCheckTests(OwnDatabase database) : IClassFixture<OwnDatabase>
{
    private static readonly DateTimeOffset Noon = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private static readonly AuditActor Maria =
        AuditActor.Person(new Guid("7d3f1c52-0a4b-4f0e-9a6d-2b1c8e5f3a90"), "Maria Santos");

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public enum Change
    {
        New,
        Changed,
        Deleted,
    }

    public enum Form
    {
        Save,
        SaveAccepting,
        SaveAsync,
        SaveAcceptingAsync,
    }

    public static TheoryData<Change, Form> EveryChangeInEveryForm()
    {
        var data = new TheoryData<Change, Form>();
        foreach (var change in Enum.GetValues<Change>())
        {
            foreach (var form in Enum.GetValues<Form>())
            {
                data.Add(change, form);
            }
        }

        return data;
    }

    [Theory]
    [MemberData(nameof(EveryChangeInEveryForm))]
    public async Task AChangeOfARoleIsRefusedWithoutAnEntryAndSavedWithOne(Change change, Form form)
    {
        var before = $"Before {change} {form}";
        var after = $"After {change} {form}";
        await using var context = database.Open();
        Role role;
        if (change == Change.New)
        {
            role = new Role { Name = after };
            context.Add(role);
        }
        else
        {
            var id = await AddRoleAsync(before);
            role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            if (change == Change.Changed)
            {
                role.Name = after;
            }
            else
            {
                context.Remove(role);
            }
        }

        await Assert.ThrowsAsync<AuditRefusedException>(() => SaveAsync(context, form));

        Assert.Equal(change == Change.New ? null : before, await NameOfAsync(role.Id));
        Assert.Empty(await EntriesOfAsync(role.Id));

        Writer(context).Record(role, "role changed", Maria);
        await SaveAsync(context, form);

        Assert.Equal(change == Change.Deleted ? null : after, await NameOfAsync(role.Id));
        Assert.Single(await EntriesOfAsync(role.Id));
    }

    [Fact]
    public async Task AChangedGrantNeedsAnEntryForItsRole()
    {
        var id = await AddRoleAsync("Grants of a role");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        var grant = new RolePermission { RoleId = id, Permission = Permissions.ManageNews };

        context.Add(grant);
        await AssertRefusedAsync(context);
        Assert.Equal(0, await GrantsOfAsync(id));
        Writer(context).Record(role, "permission given", Maria);
        await context.SaveChangesAsync(Cancel);
        Assert.Equal(1, await GrantsOfAsync(id));

        context.Remove(grant);
        await AssertRefusedAsync(context);
        Assert.Equal(1, await GrantsOfAsync(id));
        Writer(context).Record(role, "permission taken", Maria);
        await context.SaveChangesAsync(Cancel);
        Assert.Equal(0, await GrantsOfAsync(id));
    }

    [Fact]
    public async Task ADeleteOfARoleFailsUntilItsPermissionsAreReadAndThenRecordsThemAll()
    {
        var id = await AddRoleAsync("Deleted with permissions");
        await using (var context = database.Open())
        {
            var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });
            context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManagePages });
            Writer(context).Record(role, "permissions given", Maria);
            await context.SaveChangesAsync(Cancel);
        }

        await using (var unread = database.Open())
        {
            var role = await unread.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            unread.Remove(role);
            Writer(unread).Record(role, "deleted unread", Maria);

            var error = await Assert.ThrowsAsync<DbUpdateException>(() => unread.SaveChangesAsync(Cancel));

            // 547: a row still points to the role.
            Assert.Equal(547, Assert.IsType<SqlException>(error.InnerException).Number);
        }

        Assert.Equal("Deleted with permissions", await NameOfAsync(id));
        Assert.Equal(2, await GrantsOfAsync(id));
        Assert.Single(await EntriesOfAsync(id));

        await using (var read = database.Open())
        {
            var role = await read.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            await read.RolePermissions.Where(grant => grant.RoleId == id).LoadAsync(Cancel);
            read.Remove(role);
            Writer(read).Record(role, "deleted read", Maria);
            await read.SaveChangesAsync(Cancel);
        }

        Assert.Null(await NameOfAsync(id));
        Assert.Equal(0, await GrantsOfAsync(id));
        var deleted = Assert.Single(await EntriesOfAsync(id), entry => entry.Action == "deleted read");
        Assert.Contains(
            new AuditChange("Permissions", $"{Permissions.ManageNews}, {Permissions.ManagePages}", null),
            deleted.Changes);
    }

    // Removing the role takes the permissions with it, also those read afterwards, so the entry holds them.
    [Fact]
    public async Task PermissionsReadAfterARoleIsRemovedAreInItsEntry()
    {
        var id = await AddRoleWithPermissionsAsync("Removed, then read");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        context.Remove(role);
        await context.RolePermissions.Where(grant => grant.RoleId == id).LoadAsync(Cancel);
        Writer(context).Record(role, "removed then read", Maria);

        await context.SaveChangesAsync(Cancel);

        Assert.Equal(0, await GrantsOfAsync(id));
        var deleted = Assert.Single(await EntriesOfAsync(id), entry => entry.Action == "removed then read");
        Assert.Contains(
            new AuditChange("Permissions", $"{Permissions.ManageNews}, {Permissions.ManagePages}", null),
            deleted.Changes);
    }

    [Fact]
    public async Task AnEntryMadeBeforeThePermissionsOfARemovedRoleAreReadDoesNotCount()
    {
        var id = await AddRoleWithPermissionsAsync("Recorded, then read");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        context.Remove(role);
        Writer(context).Record(role, "recorded then read", Maria);
        await context.RolePermissions.Where(grant => grant.RoleId == id).LoadAsync(Cancel);

        await AssertRefusedAsync(context);
        Assert.Equal(2, await GrantsOfAsync(id));
    }

    [Fact]
    public async Task AnEntryForAnotherRoleDoesNotCount()
    {
        var first = await AddRoleAsync("First of two");
        var second = await AddRoleAsync("Second of two");
        await using var context = database.Open();
        var changed = await context.Roles.SingleAsync(entry => entry.Id == first, Cancel);
        var recorded = await context.Roles.SingleAsync(entry => entry.Id == second, Cancel);
        changed.Name = "First of two, renamed";
        recorded.Name = "Second of two, renamed";
        Writer(context).Record(recorded, "role renamed", Maria);

        await AssertRefusedAsync(context);

        Assert.Equal("Second of two", await NameOfAsync(second));
    }

    [Fact]
    public async Task AnEntryForAnotherKindDoesNotCount()
    {
        var id = await AddRoleAsync("A role and another kind");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "A role and another kind, renamed";
        context.Add(Entry(Maria, "event", id, "Name"));

        await AssertRefusedAsync(context);
    }

    [Fact]
    public async Task AnEntryOfAnEarlierSaveDoesNotCount()
    {
        var id = await AddRoleAsync("Changed twice");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Changed once";
        Writer(context).Record(role, "role renamed", Maria);
        await context.SaveChangesAsync(Cancel);
        role.Name = "Changed again";

        await AssertRefusedAsync(context);

        Assert.Equal("Changed once", await NameOfAsync(id));
    }

    [Fact]
    public async Task AnEntryThatMissesAChangedFieldDoesNotCount()
    {
        var id = await AddRoleAsync("A missed field");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "A missed field, renamed";
        Writer(context).Record(role, "role renamed", Maria);
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });

        await AssertRefusedAsync(context);

        // A second entry does not mend the first one (D-452).
        Writer(context).Record(role, "role changed", Maria);
        await AssertRefusedAsync(context);

        Drop(context, "role renamed");
        await context.SaveChangesAsync(Cancel);
    }

    [Fact]
    public async Task ItDoesNotMatterWhetherTheEntryOrTheChangeWasAddedFirst()
    {
        var id = await AddRoleAsync("Entry first");
        await using var context = database.Open();
        context.Add(Entry(Maria, "role", id, "Name", "Entry first, then renamed"));
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Entry first, then renamed";

        await context.SaveChangesAsync(Cancel);

        Assert.Equal("Entry first, then renamed", await NameOfAsync(id));
    }

    [Fact]
    public async Task OneJobEntryCoversEveryChangeOfItsKind()
    {
        var first = await AddRoleAsync("A job renames this");
        var second = await AddRoleAsync("A job grants to this");
        await using var context = database.Open();
        (await context.Roles.SingleAsync(entry => entry.Id == first, Cancel)).Name = "Renamed by a job";
        context.Add(new RolePermission { RoleId = second, Permission = Permissions.ManageNews });
        context.Add(new Role { Name = "Added by a job" });
        Writer(context).RecordJob("role", "job covered all");

        await context.SaveChangesAsync(Cancel);

        await using var read = database.Open();
        var entry = await read.AuditEntries.SingleAsync(row => row.Action == "job covered all", Cancel);
        Assert.Equal((AuditActorKind.System, "role", null), (entry.ActorKind, entry.ItemKind, entry.ItemId));
        Assert.Equal(["HasEveryPermission", "Name", "Permissions"], entry.Changes.Select(change => change.Field));
    }

    [Fact]
    public async Task AJobEntryThatMissesAChangedFieldDoesNotCount()
    {
        var id = await AddRoleAsync("A job misses a field");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "A job misses a field, renamed";
        Writer(context).RecordJob("role", "job missed a field");
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });

        await AssertRefusedAsync(context);
    }

    [Fact]
    public async Task AJobEntryBesideAnEntryOfAPersonDoesNotCount()
    {
        var first = await AddRoleAsync("Changed by a person");
        var second = await AddRoleAsync("Hidden behind a job");
        await using var context = database.Open();
        var byPerson = await context.Roles.SingleAsync(entry => entry.Id == first, Cancel);
        byPerson.Name = "Changed by a person, renamed";
        Writer(context).Record(byPerson, "role renamed", Maria);
        (await context.Roles.SingleAsync(entry => entry.Id == second, Cancel)).Name = "Hidden behind a job, renamed";
        Writer(context).RecordJob("role", "job beside a person");

        await AssertRefusedAsync(context);
    }

    [Theory]
    [InlineData("system", "event")]
    [InlineData("person", "role")]
    [InlineData("unknown", "role")]
    public async Task AnEntryWithoutAnItemThatIsNoJobEntryOfTheKindDoesNotCount(string actor, string kind)
    {
        var id = await AddRoleAsync($"No item, {actor} {kind}");
        await using var context = database.Open();
        (await context.Roles.SingleAsync(entry => entry.Id == id, Cancel)).Name = $"No item, {actor} {kind}, renamed";
        context.Add(Entry(Actor(actor), kind, null, "Name"));

        await AssertRefusedAsync(context);
    }

    [Theory]
    [InlineData("system")]
    [InlineData("person")]
    [InlineData("unknown")]
    public async Task AnEntryOfSomethingThatHappenedCoversNoChange(string actor)
    {
        var id = await AddRoleAsync($"An event of {actor}");
        await using var context = database.Open();
        (await context.Roles.SingleAsync(entry => entry.Id == id, Cancel)).Name = $"An event of {actor}, renamed";
        Writer(context).RecordEvent("something happened", Actor(actor));

        await AssertRefusedAsync(context);
    }

    [Fact]
    public async Task TheAppCanBuildItsAuditWriter()
    {
        await using var app = AppFactory.WithoutDatabase();
        await using var request = app.Services.CreateAsyncScope();
        await using var another = app.Services.CreateAsyncScope();

        var writer = request.ServiceProvider.GetService<AuditWriter>();

        Assert.NotNull(writer);
        Assert.NotSame(writer, another.ServiceProvider.GetService<AuditWriter>());
        // So the writer can ask whether there is a web request.
        Assert.NotNull(app.Services.GetService<IHttpContextAccessor>());
    }

    [Fact]
    public async Task ASaveWithoutAChangeOfAuditedDataNeedsNoEntry()
    {
        var id = await AddRoleAsync("Left as it was");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        Assert.Equal(0, await context.SaveChangesAsync(Cancel));
        role.Name = "Left as it was";
        Assert.Equal(0, await context.SaveChangesAsync(Cancel));

        context.Add(new WaitingEmail { Kind = EmailKind.Invitation, CreatedAt = Noon, NextTryAt = Noon });

        Assert.Equal(1, await context.SaveChangesAsync(Cancel));
    }

    [Fact]
    public async Task AFieldThatIsNotAuditedNeedsNoEntry()
    {
        var planted = new AuditRules(
            ItemRule.For<Role>("role", role => role.Id, role => role.Name, notAudited: [nameof(Role.Name)]));
        var id = await AddRoleAsync("A name nobody audits");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Another name nobody audits";

        AuditCheck.RefuseUnrecorded(context.ChangeTracker, planted);

        context.Entry(role).Property(entry => entry.HasEveryPermission).CurrentValue = true;
        Assert.Throws<AuditRefusedException>(() => AuditCheck.RefuseUnrecorded(context.ChangeTracker, planted));
    }

    [Theory]
    [InlineData("changed")]
    [InlineData("deleted")]
    [InlineData("updated")]
    public async Task AnEntryInTheTableCannotBeChangedOrDeleted(string way)
    {
        var action = $"kept as it is, {way}";
        await using (var context = database.Open())
        {
            Writer(context).RecordEvent(action, Maria);
            await context.SaveChangesAsync(Cancel);
        }

        await using var later = database.Open();
        var entry = await later.AuditEntries.SingleAsync(row => row.Action == action, Cancel);
        switch (way)
        {
            case "changed":
                later.Entry(entry).Property(row => row.Action).CurrentValue = "rewritten";
                break;
            case "deleted":
                later.Remove(entry);
                break;
            default:
                Update(later, entry);
                break;
        }

        await AssertRefusedAsync(later);

        await using var read = database.Open();
        Assert.Equal(1, await read.AuditEntries.CountAsync(row => row.Action == action, Cancel));
    }

    [Fact]
    public async Task TheRefusalNamesTheTypeAndTheFieldsAndNoValue()
    {
        var id = await AddRoleAsync("Planted old value");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Planted new value";
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });

        var error = await AssertRefusedAsync(context);

        Assert.Contains(nameof(Role), error.Message, StringComparison.Ordinal);
        Assert.Contains("Name, Permissions", error.Message, StringComparison.Ordinal);
        Assert.All(
            ["Planted", Permissions.ManageNews, id.ToString()],
            value => Assert.DoesNotContain(value, error.ToString(), StringComparison.OrdinalIgnoreCase));
        Assert.Equal("Planted old value", await NameOfAsync(id));
        Assert.Equal(0, await GrantsOfAsync(id));
    }

    // EF writes such an item, but its old values are a copy of the new ones, so no field shows a change.
    [Theory]
    [InlineData("update")]
    [InlineData("state")]
    [InlineData("update with an old row version")]
    public async Task AnItemThatWasNeverReadNeedsAnEntryThatNamesWhatIsWritten(string way)
    {
        var id = await AddRoleAsync($"Never read, {way}");
        var version = await VersionOfAsync(id);
        var after = $"Never read, {way}, renamed";
        await using var context = database.Open();
        var role = new Role { Id = id, Name = after, Version = version };
        switch (way)
        {
            case "update":
                Update(context, role);
                break;
            case "state":
                context.Entry(role).State = EntityState.Modified;
                break;
            default:
                role.Version = [];
                Update(context, role);
                context.Entry(role).Property(entry => entry.Version).OriginalValue = version;
                break;
        }

        await AssertRefusedAsync(context);
        Assert.Equal($"Never read, {way}", await NameOfAsync(id));

        Writer(context).Record(role, "role changed", Maria);
        await context.SaveChangesAsync(Cancel);

        Assert.Equal(after, await NameOfAsync(id));
        var entry = Assert.Single(await EntriesOfAsync(id));
        Assert.Equal([new("HasEveryPermission", null, null), new("Name", null, null)], entry.Changes);
    }

    [Fact]
    public async Task AnItemThatWasNeverReadGivesNoOldAndNoNewValue()
    {
        var planted = new AuditRules(
            ItemRule.For<Role>("role", role => role.Id, role => role.Name, keepValues: [nameof(Role.Name)]));
        var id = await AddRoleAsync("No values to keep");
        await using var context = database.Open();
        Update(context, new Role { Id = id, Name = "No values to keep, renamed" });

        var finding = Assert.Single(planted.Changed(context.ChangeTracker));

        Assert.Contains(new AuditChange(nameof(Role.Name), null, null), finding.Changes);
    }

    [Fact]
    public async Task AReadItemPassedToUpdateWithNothingDifferentStillNeedsAnEntry()
    {
        var id = await AddRoleAsync("Written again as it is");
        await using var context = database.Open();
        Update(context, await context.Roles.SingleAsync(entry => entry.Id == id, Cancel));

        await AssertRefusedAsync(context);
    }

    // The way an edit is saved, so that an old version is refused also when the text is the same.
    [Fact]
    public async Task AReadItemSavedWithOneFieldMarkedAndNothingDifferentNeedsNoEntry()
    {
        var id = await AddRoleAsync("Saved as it was");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        context.Entry(role).Property(entry => entry.Name).IsModified = true;

        Writer(context).Record(role, "role changed", Maria);

        Assert.Empty(context.ChangeTracker.Entries<AuditEntry>());
        Assert.Equal(1, await context.SaveChangesAsync(Cancel));
    }

    // A library may read an item, change one field and pass it to Update. Its old values are true.
    [Fact]
    public async Task AReadItemThatDiffersAndIsPassedToUpdateNamesOnlyWhatDiffers()
    {
        var planted = new AuditRules(
            ItemRule.For<Role>("role", role => role.Id, role => role.Name, notAudited: [nameof(Role.Name)]));
        var id = await AddRoleAsync("Read and updated");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Read and updated, renamed";
        Update(context, role);

        AuditCheck.RefuseUnrecorded(context.ChangeTracker, planted);
        Writer(context).Record(role, "role renamed", Maria);
        await context.SaveChangesAsync(Cancel);

        var entry = Assert.Single(await EntriesOfAsync(id));
        Assert.Equal([new(nameof(Role.Name), null, null)], entry.Changes);
    }

    // D-440: the log tells only what happened.
    [Fact]
    public async Task AnEntryLeftFromAFailedSaveIsRefusedWhenTheRetryChangesNothing()
    {
        var id = await AddRoleAsync("Renamed by two");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        await RenameAsync(id, "Renamed by two, done", "saved first");
        role.Name = "Renamed by two, done";
        Writer(context).Record(role, "saved second", Maria);
        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => context.SaveChangesAsync(Cancel));
        // The row holds the new name already, so nothing is left to change.
        await context.Entry(role).ReloadAsync(Cancel);

        var error = await AssertRefusedAsync(context);

        Assert.Equal("An audit entry has no change in this save. Kind: role.", error.Message);
        Assert.Equal(["saved first"], (await EntriesOfAsync(id)).Select(entry => entry.Action));
    }

    // D-452: the log tells each change once.
    [Fact]
    public async Task ARetryThatRecordsItsChangeAgainIsRefusedUntilTheFirstEntryIsDropped()
    {
        var id = await AddRoleAsync("Tried again");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        await RenameAsync(id, "Tried again, by another", "saved first");
        role.Name = "Tried again, renamed";
        Writer(context).Record(role, "first try", Maria);
        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => context.SaveChangesAsync(Cancel));
        await context.Entry(role).ReloadAsync(Cancel);
        role.Name = "Tried again, renamed";
        Writer(context).Record(role, "second try", Maria);

        await AssertRefusedAsync(context);
        Assert.Equal(["saved first"], (await EntriesOfAsync(id)).Select(entry => entry.Action));

        Drop(context, "first try");
        await context.SaveChangesAsync(Cancel);

        Assert.Equal("Tried again, renamed", await NameOfAsync(id));
        Assert.Equal(
            ["saved first", "second try"],
            (await EntriesOfAsync(id)).Select(entry => entry.Action).Order(StringComparer.Ordinal));
    }

    [Theory]
    [InlineData("person")]
    [InlineData("system")]
    [InlineData("unknown")]
    public async Task ASecondEntryForAnItemInOneSaveIsRefused(string actor)
    {
        var id = await AddRoleAsync($"Recorded twice by {actor}");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = $"Recorded twice by {actor}, renamed";
        Writer(context).Record(role, "recorded", Maria);
        context.Add(Entry(Actor(actor), "role", id, "Name"));

        var error = await AssertRefusedAsync(context);

        Assert.Equal("A change has two audit entries in this save. Kind: role.", error.Message);
        Assert.Equal($"Recorded twice by {actor}", await NameOfAsync(id));
        Assert.Empty(await EntriesOfAsync(id));
    }

    [Fact]
    public async Task ASecondJobEntryOfAKindInOneSaveIsRefused()
    {
        var id = await AddRoleAsync("A job records twice");
        await using var context = database.Open();
        (await context.Roles.SingleAsync(entry => entry.Id == id, Cancel)).Name = "A job records twice, renamed";
        Writer(context).RecordJob("role", "job recorded once");
        Writer(context).RecordJob("role", "job recorded twice");

        var error = await AssertRefusedAsync(context);

        Assert.Equal("A change has two audit entries in this save. Kind: role.", error.Message);
        Assert.Equal("A job records twice", await NameOfAsync(id));
    }

    // A job entry covers every change of its kind, so the change of that item would be told twice.
    [Theory]
    [InlineData("person")]
    [InlineData("system")]
    [InlineData("unknown")]
    public async Task AJobEntryBesideAnEntryOfOneItemOfItsKindIsRefused(string actor)
    {
        var id = await AddRoleAsync($"An item and a job, {actor}");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = $"An item and a job, {actor}, renamed";
        Writer(context).Record(role, "recorded for the item", Actor(actor));
        Writer(context).RecordJob("role", "recorded for the job");

        var error = await AssertRefusedAsync(context);

        Assert.Equal("A change has two audit entries in this save. Kind: role.", error.Message);
        Assert.Equal($"An item and a job, {actor}", await NameOfAsync(id));
        Assert.Empty(await EntriesOfAsync(id));
    }

    [Fact]
    public async Task TwoItemsWithOneEntryEachAreSaved()
    {
        var first = await AddRoleAsync("First with its own entry");
        var second = await AddRoleAsync("Second with its own entry");
        await using var context = database.Open();
        foreach (var id in new[] { first, second })
        {
            var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            role.Name += ", renamed";
            Writer(context).Record(role, "role renamed", Maria);
        }

        await context.SaveChangesAsync(Cancel);

        Assert.Single(await EntriesOfAsync(first));
        Assert.Single(await EntriesOfAsync(second));
    }

    [Fact]
    public async Task ASecondEntryForAChangeThatIsSavedAlreadyIsRefused()
    {
        var id = await AddRoleAsync("Recorded once");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Recorded once, renamed";
        Writer(context).Record(role, "role renamed", Maria);
        await context.SaveChangesAsync(Cancel);

        context.Add(Entry(Maria, "role", id, "Name"));

        await AssertRefusedAsync(context);
        Assert.Single(await EntriesOfAsync(id));
    }

    [Fact]
    public async Task AnEntryOfAnItemThatIsNotChangedIsRefusedBesideAChangeOfAnother()
    {
        var changed = await AddRoleAsync("The changed one");
        var untouched = await AddRoleAsync("The untouched one");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == changed, Cancel);
        role.Name = "The changed one, renamed";
        Writer(context).Record(role, "role renamed", Maria);
        context.Add(Entry(Maria, "role", untouched, "Name"));

        await AssertRefusedAsync(context);

        Assert.Equal("The changed one", await NameOfAsync(changed));
        Assert.Empty(await EntriesOfAsync(untouched));
    }

    [Theory]
    [InlineData("a field")]
    [InlineData("a new permission")]
    [InlineData("a taken permission")]
    public async Task AnEntryForAValueThatIsSetBackBeforeTheSaveIsRefused(string what)
    {
        var id = await AddRoleAsync($"Set back, {what}");
        var grant = new RolePermission { RoleId = id, Permission = Permissions.ManageNews };
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        if (what == "a taken permission")
        {
            context.Add(grant);
            Writer(context).Record(role, "permission given", Maria);
            await context.SaveChangesAsync(Cancel);
        }

        var before = (await EntriesOfAsync(id)).Count;
        switch (what)
        {
            case "a field":
                role.Name = "Set back, for a moment";
                Writer(context).Record(role, "role changed", Maria);
                role.Name = $"Set back, {what}";
                break;
            case "a new permission":
                context.Add(grant);
                Writer(context).Record(role, "role changed", Maria);
                context.Remove(grant);
                break;
            default:
                context.Remove(grant);
                Writer(context).Record(role, "role changed", Maria);
                context.Entry(grant).State = EntityState.Unchanged;
                break;
        }

        await AssertRefusedAsync(context);
        Assert.Equal(before, (await EntriesOfAsync(id)).Count);
    }

    // D-455: the values that an entry keeps are the ones that are saved.
    [Theory]
    [InlineData("one more permission", "Permissions")]
    [InlineData("one permission taken back", "Permissions")]
    [InlineData("every new permission taken back", "Permissions")]
    [InlineData("one more permission taken away", "Permissions")]
    [InlineData("another permission instead", "Permissions")]
    [InlineData("a kept value set back", "HasEveryPermission")]
    public async Task AnEntryWhoseValuesAreNotTheSavedOnesIsRefused(string what, string field)
    {
        var id = await AddRoleWithPermissionsAsync($"Later, {what}");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        var grants = await context.RolePermissions.Where(grant => grant.RoleId == id)
            .ToDictionaryAsync(grant => grant.Permission, Cancel);
        var users = new RolePermission { RoleId = id, Permission = Permissions.ViewUsers };
        var schedule = new RolePermission { RoleId = id, Permission = Permissions.ManageSchedule };
        role.Name = $"Later, {what}, renamed";
        switch (what)
        {
            case "one more permission":
                context.Add(users);
                Record();
                context.Add(schedule);
                break;
            case "one permission taken back":
                context.AddRange(users, schedule);
                Record();
                context.Remove(schedule);
                break;
            case "every new permission taken back":
                context.Add(users);
                Record();
                context.Remove(users);
                break;
            case "one more permission taken away":
                context.Remove(grants[Permissions.ManageNews]);
                Record();
                context.Remove(grants[Permissions.ManagePages]);
                break;
            case "another permission instead":
                context.Add(users);
                Record();
                context.Remove(users);
                context.Add(schedule);
                break;
            default:
                context.Entry(role).Property(entry => entry.HasEveryPermission).CurrentValue = true;
                Record();
                context.Entry(role).Property(entry => entry.HasEveryPermission).CurrentValue = false;
                break;
        }

        var error = await AssertRefusedAsync(context);

        Assert.Equal(
            $"An audit entry does not fit what is saved. Kind: role. Fields: {field}.", error.Message);
        Assert.Equal($"Later, {what}", await NameOfAsync(id));
        Assert.Equal(2, await GrantsOfAsync(id));

        void Record() => Writer(context).Record(role, "recorded too early", Maria);
    }

    [Fact]
    public async Task AKeptValueThatChangesAgainAfterItsEntryIsRefused()
    {
        var planted = new AuditRules(
            ItemRule.For<Role>("role", role => role.Id, role => role.Name, keepValues: [nameof(Role.Name)]));
        var id = await AddRoleAsync("Kept and changed again");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Kept and changed once";
        new AuditWriter(context, new FakeTimeProvider(Noon), planted, new HttpContextAccessor())
            .Record(role, "role renamed", Maria);
        AuditCheck.RefuseUnrecorded(context.ChangeTracker, planted);
        role.Name = "Kept and changed twice";

        var error = Assert.Throws<AuditRefusedException>(
            () => AuditCheck.RefuseUnrecorded(context.ChangeTracker, planted));

        Assert.Equal("An audit entry does not fit what is saved. Kind: role. Fields: Name.", error.Message);
    }

    [Fact]
    public async Task AnEntryMadeAfterTheLastChangeIsSavedWithTheSavedValues()
    {
        var id = await AddRoleWithPermissionsAsync("Recorded at the end");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        var users = new RolePermission { RoleId = id, Permission = Permissions.ViewUsers };
        var schedule = new RolePermission { RoleId = id, Permission = Permissions.ManageSchedule };
        context.AddRange(users, schedule);
        context.Remove(schedule);
        Writer(context).Record(role, "recorded at the end", Maria);

        await context.SaveChangesAsync(Cancel);

        var entry = Assert.Single(await EntriesOfAsync(id), row => row.Action == "recorded at the end");
        Assert.Equal([new("Permissions", null, Permissions.ViewUsers)], entry.Changes);
    }

    // D-457: an entry of an item fits what is saved exactly, also in a field whose value is not kept.
    [Fact]
    public async Task AnEntryThatNamesAFieldThatIsSetBackIsRefused()
    {
        var id = await AddRoleAsync("Renamed and back");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Renamed and back, renamed";
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });
        Writer(context).Record(role, "role changed", Maria);
        role.Name = "Renamed and back";

        var error = await AssertRefusedAsync(context);

        Assert.Equal("An audit entry does not fit what is saved. Kind: role. Fields: Name.", error.Message);
        Assert.Equal(0, await GrantsOfAsync(id));
    }

    [Theory]
    [InlineData("renamed again")]
    [InlineData("given a permission under another name")]
    public async Task AnEntryThatKeepsAnotherNameThanItsItemIsRefused(string what)
    {
        var id = await AddRoleAsync($"Name, {what}");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        switch (what)
        {
            case "renamed again":
                role.Name = $"Name, {what}, once";
                Writer(context).Record(role, "name kept", Maria);
                role.Name = $"Name, {what}, twice";
                break;
            default:
                // Only a row of the role changes, and the entry is made from another copy of it.
                context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });
                Writer(context).Record(new Role { Id = id, Name = "Another name" }, "name kept", Maria);
                break;
        }

        var error = await AssertRefusedAsync(context);

        Assert.Equal("An audit entry does not keep the name of its item. Kind: role.", error.Message);
        Assert.Equal($"Name, {what}", await NameOfAsync(id));
    }

    // With only its rows in the save and the item not read, there is no name to compare with.
    [Fact]
    public async Task AnEntryOfAnItemThatIsNotReadIsRefused()
    {
        var id = await AddRoleAsync("Not read");
        await using var context = database.Open();
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });
        Writer(context).Record(new Role { Id = id, Name = "Not read" }, "given unread", Maria);

        var error = await AssertRefusedAsync(context);

        Assert.Equal("The item of an audit entry must be read before the save. Kind: role.", error.Message);
        Assert.Equal(0, await GrantsOfAsync(id));
    }

    // A name that a removed item was given before its removal was never saved.
    [Theory]
    [InlineData("before")]
    [InlineData("after")]
    public async Task TheEntryOfARenamedAndRemovedItemKeepsWhatWasSaved(string renamed)
    {
        var id = await AddRoleAsync($"Removed, renamed {renamed}");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        if (renamed == "before")
        {
            role.Name = "A name never saved";
            context.Entry(role).Property(entry => entry.HasEveryPermission).CurrentValue = true;
        }

        context.Remove(role);
        if (renamed == "after")
        {
            role.Name = "A name never saved";
        }

        Writer(context).Record(role, "role removed", Maria);
        await context.SaveChangesAsync(Cancel);

        var entry = Assert.Single(await EntriesOfAsync(id));
        Assert.Equal($"Removed, renamed {renamed}", entry.ItemName);
        Assert.Equal([new("HasEveryPermission", "False", null)], entry.Changes);
    }

    [Fact]
    public async Task AJobEntryIsRefusedWhenNothingOfItsKindIsSaved()
    {
        var id = await AddRoleAsync("A job changes nothing after all");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "A job changes nothing after all, renamed";
        Writer(context).RecordJob("role", "job left behind");
        role.Name = "A job changes nothing after all";

        await AssertRefusedAsync(context);
    }

    [Fact]
    public async Task TwoEventsWithoutAnItemAreSavedTogether()
    {
        await using var context = database.Open();
        Writer(context).RecordEvent("happened twice", Maria);
        Writer(context).RecordEvent("happened twice", Maria);

        await context.SaveChangesAsync(Cancel);

        await using var read = database.Open();
        Assert.Equal(2, await read.AuditEntries.CountAsync(entry => entry.Action == "happened twice", Cancel));
    }

    [Fact]
    public async Task AnEventWithoutAnItemIsSavedWithNoChangeAndBesideOne()
    {
        var id = await AddRoleAsync("Beside an event");
        await using var context = database.Open();
        Writer(context).RecordEvent("event alone", Maria);
        await context.SaveChangesAsync(Cancel);
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Beside an event, renamed";
        Writer(context).Record(role, "role renamed", Maria);
        Writer(context).RecordEvent("event beside a change", Maria);

        await context.SaveChangesAsync(Cancel);

        await using var read = database.Open();
        Assert.Equal(
            2, await read.AuditEntries.CountAsync(entry => entry.Action.StartsWith("event "), Cancel));
    }

    private async Task RenameAsync(Guid id, string name, string action)
    {
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = name;
        Writer(context).Record(role, action, Maria);
        await context.SaveChangesAsync(Cancel);
    }

    // Takes back an entry that was never saved.
    private static void Drop(AppDbContext context, string action) =>
        context.ChangeTracker.Entries<AuditEntry>().Single(entry => entry.Entity.Action == action).State =
            EntityState.Detached;

    // As a library may call it. The app's own code cannot (D-447).
    private static void Update<T>(DbContext context, T item)
        where T : class
    {
#pragma warning disable RS0030 // The check has to hold also for this call.
        context.Update(item);
#pragma warning restore RS0030
    }

    private static AuditWriter Writer(AppDbContext context) =>
        new(context, new FakeTimeProvider(Noon), AuditRules.App, new HttpContextAccessor());

    // An entry made by hand, for the shapes that the writer does not make.
    private static AuditEntry Entry(AuditActor actor, string kind, Guid? id, string field, string? name = null) =>
        new(Noon, actor, "made by hand", kind, id, name, [new(field, null, null)]);

    private static AuditActor Actor(string kind) => kind switch
    {
        "person" => Maria,
        "system" => AuditActor.System,
        _ => AuditActor.Unknown,
    };

    private static async Task SaveAsync(AppDbContext context, Form form)
    {
        switch (form)
        {
            case Form.Save:
                context.SaveChanges();
                break;
            case Form.SaveAccepting:
                context.SaveChanges(true);
                break;
            case Form.SaveAsync:
                await context.SaveChangesAsync(Cancel);
                break;
            default:
                await context.SaveChangesAsync(true, Cancel);
                break;
        }
    }

    private static Task<AuditRefusedException> AssertRefusedAsync(AppDbContext context) =>
        Assert.ThrowsAsync<AuditRefusedException>(() => context.SaveChangesAsync(Cancel));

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

    private async Task<Guid> AddRoleWithPermissionsAsync(string name)
    {
        var id = await AddRoleAsync(name);
        await using var context = database.Open();
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManagePages });
        Writer(context).RecordJob("role", "test permissions given");
        await context.SaveChangesAsync(Cancel);
        return id;
    }

    private async Task<string?> NameOfAsync(Guid id)
    {
        await using var context = database.Open();
        return await context.Roles.Where(role => role.Id == id).Select(role => role.Name).SingleOrDefaultAsync(Cancel);
    }

    private async Task<byte[]> VersionOfAsync(Guid id)
    {
        await using var context = database.Open();
        return await context.Roles.Where(role => role.Id == id).Select(role => role.Version).SingleAsync(Cancel);
    }

    private async Task<int> GrantsOfAsync(Guid role)
    {
        await using var context = database.Open();
        return await context.RolePermissions.CountAsync(grant => grant.RoleId == role, Cancel);
    }

    private async Task<List<AuditEntry>> EntriesOfAsync(Guid item)
    {
        await using var context = database.Open();
        return await context.AuditEntries.Where(entry => entry.ItemId == item).ToListAsync(Cancel);
    }
}
