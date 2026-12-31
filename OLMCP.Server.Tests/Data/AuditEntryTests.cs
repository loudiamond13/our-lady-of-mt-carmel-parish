using System.Reflection;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// What the writer puts into the table. The tests share one database, so each uses its own roles and actions.
public sealed class AuditEntryTests(OwnDatabase database) : IClassFixture<OwnDatabase>
{
    private static readonly DateTimeOffset Noon = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private static readonly Guid Person = new("7d3f1c52-0a4b-4f0e-9a6d-2b1c8e5f3a90");

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task APersonsChangeIsKeptWithWhoWhatWhenAndWhichItem()
    {
        var id = await AddRoleAsync("Readers");
        var clock = new FakeTimeProvider(Noon);
        await using (var context = database.Open())
        {
            var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });
            clock.Advance(TimeSpan.FromMinutes(5));

            Writer(context, clock).Record(role, "role changed", AuditActor.Person(Person, "Maria Santos"));

            // The writer saves nothing: the caller's save keeps the change and the entry together.
            Assert.Empty(await EntriesOfAsync(id));
            await context.SaveChangesAsync(Cancel);
        }

        var entry = Assert.Single(await EntriesOfAsync(id));
        Assert.Equal(
            (AuditActorKind.Person, (Guid?)Person, "Maria Santos"),
            (entry.ActorKind, entry.ActorId, entry.ActorName));
        Assert.Equal("role changed", entry.Action);
        Assert.Equal(Noon.AddMinutes(5), entry.At);
        Assert.Equal(TimeSpan.Zero, entry.At.Offset);
        Assert.Equal(("role", (Guid?)id, "Readers"), (entry.ItemKind, entry.ItemId, entry.ItemName));
        Assert.Equal([new("Permissions", null, "news.manage")], entry.Changes);
    }

    [Fact]
    public async Task AnOlderEntryKeepsTheOldNameAfterARenameAndOutlivesTheItem()
    {
        var id = await AddRoleAsync("Singers");
        var clock = new FakeTimeProvider(Noon);
        await ChangeRoleAsync(id, clock, (context, _) =>
            context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManagePages }));
        clock.Advance(TimeSpan.FromMinutes(1));
        await ChangeRoleAsync(id, clock, (_, role) => role.Name = "Choir");
        clock.Advance(TimeSpan.FromMinutes(1));
        // A delete that has not read the permissions fails, so no entry can leave them out (D-439).
        await Assert.ThrowsAsync<DbUpdateException>(
            () => ChangeRoleAsync(id, clock, (context, role) => context.Remove(role)));
        await ChangeRoleAsync(id, clock, (context, role) =>
        {
            context.RolePermissions.Where(grant => grant.RoleId == id).Load();
            context.Remove(role);
        });

        var entries = await EntriesOfAsync(id);

        Assert.Equal(["Singers", "Choir", "Choir"], entries.Select(entry => entry.ItemName));
        Assert.Equal([new("Name", null, null)], entries[1].Changes);
        Assert.Equal(
            [new("HasEveryPermission", "False", null), new("Permissions", "pages.manage", null)], entries[2].Changes);
        Assert.All(entries, entry => Assert.Equal("Maria Santos", entry.ActorName));
    }

    [Fact]
    public async Task AJobThatChangesSeveralItemsWritesOneEntry()
    {
        var first = await AddRoleAsync("Ushers");
        var second = await AddRoleAsync("Lectors");
        await using (var context = database.Open())
        {
            var renamed = await context.Roles.SingleAsync(role => role.Id == first, Cancel);
            renamed.Name = "Greeters";
            context.Add(new RolePermission { RoleId = second, Permission = Permissions.ManageNews });
            var added = new Role { Name = "Servers" };
            context.Add(added);
            context.Add(new RolePermission { RoleId = added.Id, Permission = Permissions.ManagePages });

            Writer(context, new FakeTimeProvider(Noon)).RecordJob("role", "job tidied roles");
            await context.SaveChangesAsync(Cancel);
        }

        await using var read = database.Open();
        var entry = Assert.Single(await EntriesWithAsync("job tidied roles"));
        Assert.Equal((AuditActorKind.System, null, "System"), (entry.ActorKind, entry.ActorId, entry.ActorName));
        Assert.Equal(("role", null, null), (entry.ItemKind, entry.ItemId, entry.ItemName));
        Assert.Equal(
            [new("HasEveryPermission", null, null), new("Name", null, null), new("Permissions", null, null)],
            entry.Changes);
        Assert.Equal("system", Stored(read, entry, nameof(AuditEntry.ActorKind)));
    }

    [Fact]
    public async Task AJobThatChangedNothingOfTheKindWritesNoEntry()
    {
        var id = await AddRoleAsync("Cantors");
        var rules = new AuditRules(
            ItemRule.For<Role>("role", role => role.Id, role => role.Name),
            ItemRule.For<RolePermission>("grant", grant => grant.RoleId, grant => grant.Permission));
        await using var context = database.Open();
        var writer = Writer(context, new FakeTimeProvider(Noon), rules: rules);

        writer.RecordJob("role", "job found nothing");
        context.Add(new RolePermission { RoleId = id, Permission = Permissions.ManageNews });
        writer.RecordJob("role", "job found nothing");

        Assert.Empty(context.ChangeTracker.Entries<AuditEntry>());
        // A kind that no rule has is a slip in the code, not a job with nothing to do.
        Assert.Throws<ArgumentException>(() => writer.RecordJob("rolls", "job found nothing"));
    }

    [Fact]
    public async Task AJobEntryIsRefusedInsideAWebRequestAndAPersonsEntryIsNot()
    {
        var id = await AddRoleAsync("Sacristans");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Sacristy";
        var request = new HttpContextAccessor { HttpContext = new DefaultHttpContext() };
        var writer = Writer(context, new FakeTimeProvider(Noon), request);

        Assert.Throws<InvalidOperationException>(() => writer.RecordJob("role", "job in a request"));
        Assert.Empty(context.ChangeTracker.Entries<AuditEntry>());

        writer.Record(role, "role renamed", AuditActor.Person(Person, "Maria Santos"));

        Assert.Single(context.ChangeTracker.Entries<AuditEntry>());
        request.HttpContext = null;
    }

    [Fact]
    public async Task AFailedSignInIsKeptForAnUnknownActorWithNoNameAndNoItem()
    {
        await using (var context = database.Open())
        {
            Writer(context, new FakeTimeProvider(Noon)).RecordEvent("sign-in failed", AuditActor.Unknown);
            await context.SaveChangesAsync(Cancel);
        }

        await using var read = database.Open();
        var entry = Assert.Single(await EntriesWithAsync("sign-in failed"));
        Assert.Equal((AuditActorKind.Unknown, null, null), (entry.ActorKind, entry.ActorId, entry.ActorName));
        Assert.Equal((null, null, null), (entry.ItemKind, entry.ItemId, entry.ItemName));
        Assert.Empty(entry.Changes);
        Assert.Equal("unknown", Stored(read, entry, nameof(AuditEntry.ActorKind)));
    }

    [Fact]
    public async Task TwoEntriesOfOneInstantAreBothKeptWithTheirOwnIds()
    {
        var id = await AddRoleAsync("Acolytes");
        var clock = new FakeTimeProvider(Noon.AddMinutes(1));
        await ChangeRoleAsync(id, clock, (_, role) => role.Name = "Altar servers");
        await using (var context = database.Open())
        {
            var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            role.Name = "Acolytes and servers";
            var writer = Writer(context, new FakeTimeProvider(Noon));
            writer.Record(role, "role renamed", AuditActor.System);
            writer.Record(role, "role renamed", AuditActor.System);
            await context.SaveChangesAsync(Cancel);
        }

        var entries = await EntriesOfAsync(id);

        Assert.Equal([Noon, Noon, Noon.AddMinutes(1)], entries.Select(entry => entry.At));
        Assert.Equal(3, entries.Select(entry => entry.Id).Distinct().Count());
        Assert.Equal(entries.Select(entry => entry.Id), (await EntriesOfAsync(id)).Select(entry => entry.Id));
    }

    [Fact]
    public async Task AnItemWithoutAChangeGetsNoEntry()
    {
        var id = await AddRoleAsync("Catechists");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        role.Name = "Catechists";

        Writer(context, new FakeTimeProvider(Noon)).Record(role, "role changed", AuditActor.System);

        Assert.Empty(context.ChangeTracker.Entries<AuditEntry>());
        Assert.False(context.ChangeTracker.HasChanges());
    }

    [Fact]
    public async Task NoPlantedPrivateValueReachesAColumnOfTheTable()
    {
        // An address in the name of the person, of the item and in the action. Then a link, a code and a token.
        string[] addresses = ["maria.santos@example.test", "juan.cruz@example.test", "ana.reyes@example.test"];
        string[] others = ["https://example.test/reset?value=planted", "123456", new string('a', 31) + "1"];
        var actor = AuditActor.Person(Person, $"Juan Cruz {addresses[1]}");
        Assert.Equal("Juan Cruz [removed]", actor.Name);
        var ids = new List<Guid>();
        await using (var context = database.Open())
        {
            var writer = Writer(context, new FakeTimeProvider(Noon));
            foreach (var name in others.Prepend($"Helpers of {addresses[0]}"))
            {
                var role = new Role { Name = name };
                context.Add(role);
                writer.Record(role, $"added for {addresses[2]}", actor);
                ids.Add(role.Id);
            }

            await context.SaveChangesAsync(Cancel);
        }

        await using var read = database.Open();
        var entries = await read.AuditEntries.Where(entry => ids.Contains(entry.ItemId!.Value)).ToListAsync(Cancel);
        var texts = entries.SelectMany(entry => TextColumns(read).Select(column => Stored(read, entry, column)))
            .OfType<string>()
            .ToList();

        Assert.Equal(4, entries.Count);
        Assert.Contains("Helpers of [removed]", texts);
        Assert.Contains("added for [removed]", texts);
        Assert.All(
            addresses.Concat(others).Append("?value="),
            planted => Assert.DoesNotContain(texts, text => text.Contains(planted, StringComparison.Ordinal)));
    }

    [Fact]
    public async Task TheIpAddressStaysEmptyAndNothingLinksAnEntryToAnotherTable()
    {
        await using (var context = database.Open())
        {
            Writer(context, new FakeTimeProvider(Noon)).RecordEvent("locked out", AuditActor.Unknown);
            await context.SaveChangesAsync(Cancel);
        }

        await using var read = database.Open();
        var entries = await read.AuditEntries.ToListAsync(Cancel);
        var table = read.Model.FindEntityType(typeof(AuditEntry))!;

        Assert.NotEmpty(entries);
        Assert.All(entries, entry => Assert.Null(entry.IpAddress));
        Assert.Equal(45, table.FindProperty(nameof(AuditEntry.IpAddress))!.GetMaxLength());
        Assert.Empty(table.GetForeignKeys());
        Assert.Empty(table.GetReferencingForeignKeys());
        Assert.Empty(table.GetNavigations());
        Assert.Equal(
            [
                "Action", "ActorKind", "ActorName", "Changes", "IpAddress", "ItemKind", "ItemName",
            ],
            TextColumns(read).Order(StringComparer.Ordinal));
    }

    [Fact]
    public void OnlyTheAppMakesEntriesAndTheWriterTakesNoValueOfAField()
    {
        Assert.Empty(typeof(AuditEntry).GetConstructors());
        Assert.Equal(
            [
                "Record(Object item, String action, AuditActor actor)",
                "RecordEvent(String action, AuditActor actor)",
                "RecordJob(String kind, String action)",
            ],
            typeof(AuditWriter)
                .GetMethods(BindingFlags.Instance | BindingFlags.Static | BindingFlags.Public
                    | BindingFlags.NonPublic | BindingFlags.DeclaredOnly)
                .Where(method => !method.IsPrivate)
                .Select(method => $"{method.Name}({string.Join(", ", method.GetParameters()
                    .Select(parameter => $"{parameter.ParameterType.Name} {parameter.Name}"))})")
                .Order(StringComparer.Ordinal));
    }

    private static AuditWriter Writer(
        AppDbContext context, TimeProvider clock, IHttpContextAccessor? requests = null, AuditRules? rules = null) =>
        new(context, clock, rules ?? AuditRules.App, requests ?? new HttpContextAccessor());

    // The text columns of the table, so a later one is read too.
    private static IReadOnlyList<string> TextColumns(AppDbContext context) =>
    [
        .. context.Model.FindEntityType(typeof(AuditEntry))!.GetProperties()
            .Where(property => property.GetColumnType().Contains("char", StringComparison.OrdinalIgnoreCase))
            .Select(property => property.Name),
    ];

    // The text as the column holds it.
    private static string? Stored(AppDbContext context, AuditEntry entry, string column)
    {
        var property = context.Entry(entry).Property(column);
        var converter = property.Metadata.GetTypeMapping().Converter;
        return (string?)(converter is null ? property.CurrentValue : converter.ConvertToProvider(property.CurrentValue));
    }

    private async Task<Guid> AddRoleAsync(string name)
    {
        await using var context = database.Open();
        var role = new Role { Name = name };
        context.Add(role);
        // By a job, so that no entry of this holds the id of the role.
        Writer(context, new FakeTimeProvider(Noon)).RecordJob("role", "test role added");
        await context.SaveChangesAsync(Cancel);
        return role.Id;
    }

    // One change of one role by a person, saved with its entry.
    private async Task ChangeRoleAsync(Guid id, TimeProvider clock, Action<AppDbContext, Role> change)
    {
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        change(context, role);
        Writer(context, clock).Record(role, "role changed", AuditActor.Person(Person, "Maria Santos"));
        await context.SaveChangesAsync(Cancel);
    }

    private async Task<List<AuditEntry>> EntriesOfAsync(Guid item)
    {
        await using var context = database.Open();
        return await context.AuditEntries
            .Where(entry => entry.ItemId == item)
            .OrderBy(entry => entry.At)
            .ThenBy(entry => entry.Id)
            .ToListAsync(Cancel);
    }

    private async Task<List<AuditEntry>> EntriesWithAsync(string action)
    {
        await using var context = database.Open();
        return await context.AuditEntries.Where(entry => entry.Action == action).ToListAsync(Cancel);
    }
}
