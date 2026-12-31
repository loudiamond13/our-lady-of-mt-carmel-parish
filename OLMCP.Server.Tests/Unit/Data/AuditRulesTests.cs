using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Roles;
using Xunit;

namespace OLMCP.Server.Tests.Unit.Data;

// What may be written down about a change. Only the change tracker is read: no database.
public sealed class AuditRulesTests
{
    private const string Address = "maria.santos@example.test";
    private const string Before = "old words";
    private const string After = "new words";

    private static readonly AuditRules Planted = new(ItemRule.For<PlantedPerson>(
        "person",
        person => person.Id,
        person => person.Name,
        keepValues: [nameof(PlantedPerson.Status)],
        notAudited: [nameof(PlantedPerson.FailedTries)]));

    [Fact]
    public void ChangingFourFieldsNamesAllFourAndKeepsValuesForTheStatusOnly()
    {
        using var context = new PlantedContext();
        var person = Stored(context);

        person.Email = After;
        person.Password = After;
        person.Status = "published";
        person.Story = After;

        var found = Assert.IsType<AuditFinding>(Planted.Find(context.ChangeTracker, person));
        Assert.Equal(("person", person.Id, "Maria Santos"), (found.Kind, found.Id, found.Name));
        Assert.Equal(
            [Named("Email"), Named("Password"), new("Status", "draft", "published"), Named("Story")],
            found.Changes);
    }

    [Fact]
    public void NoPlantedPrivateValueIsInWhatIsFound()
    {
        // A password, a code, a link, a token and an address, all clearly made up.
        string[] planted =
        [
            "planted words only", "123456", "https://example.test/reset?value=planted",
            new string('a', 31) + "1", Address,
        ];
        using var context = new PlantedContext();
        var person = Stored(context);

        person.Password = planted[0];
        person.Story = string.Join(' ', planted);
        person.Email = planted[4];

        var found = Assert.IsType<AuditFinding>(Planted.Find(context.ChangeTracker, person));
        var written = JsonSerializer.Serialize(found);
        Assert.Contains("Password", written, StringComparison.Ordinal);
        Assert.All(planted, value => Assert.DoesNotContain(value, written, StringComparison.Ordinal));
    }

    [Fact]
    public void ANewItemNamesItsFilledFieldsAndKeepsItsStatus()
    {
        using var context = new PlantedContext();
        var person = new PlantedPerson
        {
            Name = "Maria Santos",
            Email = After,
            Password = After,
            Status = "draft",
            Story = "",
            FailedTries = 2,
            Version = [1],
        };

        context.Add(person);

        var found = Assert.IsType<AuditFinding>(Planted.Find(context.ChangeTracker, person));
        Assert.Equal(person.Id, found.Id);
        Assert.Equal(
            [Named("Email"), Named("Name"), Named("Password"), new("Status", null, "draft")],
            found.Changes);
    }

    [Fact]
    public void ADeletedItemNamesNoFieldsAndKeepsItsStatus()
    {
        using var context = new PlantedContext();
        var person = Stored(context);

        context.Remove(person);

        var found = Assert.IsType<AuditFinding>(Planted.Find(context.ChangeTracker, person));
        Assert.Equal("Maria Santos", found.Name);
        Assert.Equal([new("Status", "draft", null)], found.Changes);
    }

    [Fact]
    public void ADeletedRoleIsAChangeAlsoWithoutItsGrants()
    {
        using var context = App();
        var role = Stored(context, "Editors");

        context.Remove(role);

        var found = Assert.IsType<AuditFinding>(AuditRules.App.Find(context.ChangeTracker, role));
        Assert.Equal(("role", role.Id, "Editors"), (found.Kind, found.Id, found.Name));
        Assert.Equal([new("HasEveryPermission", "False", null)], found.Changes);
    }

    // D-404: permissions keep their old and new values, and this is the widest of them.
    [Fact]
    public void WhetherARoleHasEveryPermissionIsKeptAsItWasAndAsItIs()
    {
        using var context = App();
        var added = new Role { Name = "Helpers", HasEveryPermission = true };
        context.Add(added);
        var changed = Stored(context, "Editors");
        context.Entry(changed).Property(role => role.HasEveryPermission).CurrentValue = true;
        var removed = new Role { Id = Guid.NewGuid(), Name = "Owners", HasEveryPermission = true };
        Attach(context, removed);
        context.Remove(removed);

        Assert.Equal(
            [new("HasEveryPermission", null, "True"), Named("Name")],
            AuditRules.App.Find(context.ChangeTracker, added)?.Changes);
        Assert.Equal(
            [new("HasEveryPermission", "False", "True")], AuditRules.App.Find(context.ChangeTracker, changed)?.Changes);
        Assert.Equal(
            [new("HasEveryPermission", "True", null)], AuditRules.App.Find(context.ChangeTracker, removed)?.Changes);
    }

    [Fact]
    public void AFieldThatIsNotAuditedGivesNothing()
    {
        using var context = new PlantedContext();
        var person = Stored(context);

        person.FailedTries = 3;

        Assert.Null(Planted.Find(context.ChangeTracker, person));
        Assert.Empty(Planted.Changed(context.ChangeTracker));

        // Beside an audited field it still does not show.
        person.Email = After;

        var found = Assert.IsType<AuditFinding>(Planted.Find(context.ChangeTracker, person));
        Assert.Equal([Named("Email")], found.Changes);
    }

    [Fact]
    public void AFieldSetToTheValueItHadGivesNothing()
    {
        using var context = new PlantedContext();
        var person = Stored(context);

        person.Status = "draft";
        context.Entry(person).Property(entry => entry.Email).IsModified = true;

        Assert.Null(Planted.Find(context.ChangeTracker, person));
        Assert.Empty(Planted.Changed(context.ChangeTracker));
    }

    [Fact]
    public void TheRowVersionIsNeverNamed()
    {
        using var context = new PlantedContext();
        var person = Stored(context);

        person.Version = [9];

        Assert.Null(Planted.Find(context.ChangeTracker, person));
    }

    [Fact]
    public void ChangedPermissionsAreOneChangeOfTheRoleInTheOrderOfTheCodes()
    {
        using var context = App();
        var role = Stored(context, "Editors");
        // Given and taken against the order of the codes.
        context.Remove(Stored(context, role, Permissions.ViewUsers));
        context.Remove(Stored(context, role, Permissions.ManageSchedule));
        context.Add(Grant(role, Permissions.ManagePages));
        context.Add(Grant(role, Permissions.ManageNews));

        var found = Assert.Single(AuditRules.App.Changed(context.ChangeTracker));

        Assert.Equal(("role", role.Id), (found.Kind, found.Id));
        Assert.Equal(
            [new("Permissions", "schedule.manage, users.view", "news.manage, pages.manage")],
            found.Changes);
        Assert.Equal(found.Changes, AuditRules.App.Find(context.ChangeTracker, role)?.Changes);
    }

    [Fact]
    public void AChangedPermissionCountsAsItsRoleAlsoWhenTheRoleIsNotLoaded()
    {
        using var context = App();
        var role = new Role { Id = Guid.NewGuid(), Name = "Editors" };
        context.Add(Grant(role, Permissions.ManageNews));

        var found = Assert.IsType<AuditFinding>(AuditRules.App.Find(context.ChangeTracker, role));

        Assert.Equal(("role", role.Id, "Editors"), (found.Kind, found.Id, found.Name));
        Assert.Equal([new("Permissions", null, "news.manage")], found.Changes);
    }

    [Fact]
    public void APermissionTakenAndGivenAgainIsNoChange()
    {
        using var context = App();
        var role = Stored(context, "Editors");
        context.Remove(Stored(context, role, Permissions.ManageNews));
        context.Add(Grant(role, Permissions.ManageNews));

        Assert.Null(AuditRules.App.Find(context.ChangeTracker, role));
    }

    [Fact]
    public void ANewRoleWithAllTenPermissionsKeepsAllTen()
    {
        using var context = App();
        var role = new Role { Name = "Editors" };
        context.Add(role);
        context.AddRange(Permissions.All.Reverse().Select(code => Grant(role, code)));

        var found = Assert.IsType<AuditFinding>(AuditRules.App.Find(context.ChangeTracker, role));

        Assert.Equal(
            [
                new("HasEveryPermission", null, "False"),
                Named("Name"),
                new("Permissions", null, string.Join(", ", Permissions.All)),
            ],
            found.Changes);
    }

    [Fact]
    public void AKeptValueAndAnItemNameLoseAnAddress()
    {
        using var context = new PlantedContext();
        var person = Stored(context);

        person.Status = Address;
        person.Name = $"Help of {Address}";

        var found = Assert.IsType<AuditFinding>(Planted.Find(context.ChangeTracker, person));
        Assert.Equal("Help of [removed]", found.Name);
        Assert.Equal([Named("Name"), new("Status", "draft", "[removed]")], found.Changes);
    }

    [Fact]
    public void AKeptValueAndAnItemNameAreCutAtTwoHundredCharacters()
    {
        using var context = new PlantedContext();
        var person = Stored(context);
        var tooLong = new string('x', 500);

        person.Status = tooLong;
        person.Name = tooLong;

        var found = Assert.IsType<AuditFinding>(Planted.Find(context.ChangeTracker, person));
        Assert.Equal(tooLong[..200], found.Name);
        Assert.Equal(tooLong[..200], found.Changes.Single(change => change.Field == "Status").New);

        // A character that takes two is not cut in half.
        person.Name = tooLong[..199] + "\U0001F600";

        Assert.Equal(tooLong[..199], Planted.Find(context.ChangeTracker, person)?.Name);
    }

    [Fact]
    public void AnItemWithoutARuleOfItsOwnIsRefused()
    {
        using var context = App();
        var role = Stored(context, "Editors");

        Assert.Throws<ArgumentException>(() => AuditRules.App.Find(context.ChangeTracker, "no item"));
        Assert.Throws<ArgumentException>(
            () => AuditRules.App.Find(context.ChangeTracker, Grant(role, Permissions.ManageNews)));
    }

    private static AuditChange Named(string field) => new(field, null, null);

    // An item as if it had been read. The app's own code cannot do this (D-447).
    private static void Attach<T>(DbContext context, T item)
        where T : class
    {
#pragma warning disable RS0030 // Stands in for a read, so that the rules need no database.
        context.Attach(item);
#pragma warning restore RS0030
    }

    private static PlantedPerson Stored(PlantedContext context)
    {
        var person = new PlantedPerson
        {
            Id = Guid.NewGuid(),
            Name = "Maria Santos",
            Email = Before,
            Password = Before,
            Status = "draft",
            Story = Before,
        };
        Attach(context, person);
        return person;
    }

    private static Role Stored(AppDbContext context, string name)
    {
        var role = new Role { Id = Guid.NewGuid(), Name = name };
        Attach(context, role);
        return role;
    }

    private static RolePermission Stored(AppDbContext context, Role role, string code)
    {
        var grant = Grant(role, code);
        Attach(context, grant);
        return grant;
    }

    private static RolePermission Grant(Role role, string code) => new() { RoleId = role.Id, Permission = code };

    private static AppDbContext App() => new(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer().Options);

    private sealed class PlantedContext : DbContext
    {
        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) => optionsBuilder.UseSqlServer();

        protected override void OnModelCreating(ModelBuilder modelBuilder) =>
            modelBuilder.Entity<PlantedPerson>().Property(person => person.Version).IsRowVersion();
    }

    private sealed class PlantedPerson
    {
        public Guid Id { get; set; }

        public string Name { get; set; } = "";

        public string? Email { get; set; }

        public string? Password { get; set; }

        public string? Status { get; set; }

        public string? Story { get; set; }

        public int FailedTries { get; set; }

        public byte[] Version { get; set; } = [];
    }
}
