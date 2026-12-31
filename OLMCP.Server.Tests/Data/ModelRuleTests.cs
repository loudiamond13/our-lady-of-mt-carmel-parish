using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Roles;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// D-108: every table has a row version, and no date is kept as text. Only the model is read: no database.
public sealed class ModelRuleTests
{
    private static readonly Type[] DateTypes =
        [typeof(DateTime), typeof(DateTimeOffset), typeof(DateOnly), typeof(TimeOnly), typeof(TimeSpan)];

    private static readonly string[] DateEndings = ["At", "On", "Until", "Date", "Time"];

    [Fact]
    public void APlantedTypeWithoutARowVersionIsReported()
    {
        using var planted = new PlantedContext();

        Assert.Equal([nameof(NoVersion), nameof(PlainBytes)], WithoutRowVersion(planted.Model));
    }

    [Fact]
    public void APlantedDateKeptAsTextIsReported()
    {
        using var planted = new PlantedContext();

        Assert.Equal(
            [
                "TextDates.ActiveUntil",
                "TextDates.BirthDate",
                "TextDates.CreatedAt",
                "TextDates.Moved",
                "TextDates.PostedOn",
                "TextDates.StartTime",
                "TextDates.Stored.Kept",
            ],
            DatesAsText(planted.Model));
    }

    [Fact]
    public void EveryTableOfTheAppHasARowVersionAndNoDateKeptAsText()
    {
        using var app = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer().Options);

        var types = app.Model.GetEntityTypes().Select(type => type.ClrType).ToList();

        // So that an empty model cannot pass.
        Assert.Contains(typeof(Role), types);
        Assert.Contains(typeof(RolePermission), types);
        Assert.Empty(WithoutRowVersion(app.Model));
        Assert.Empty(DatesAsText(app.Model));
    }

    // D-408: a type is audited, or stands on the short list of types that are not.
    [Fact]
    public void APlantedTypeThatIsNeitherAuditedNorListedIsReported()
    {
        using var planted = new PlantedContext();
        var rules = new AuditRules(ItemRule.For<NoVersion>("planted", _ => Guid.Empty, _ => ""));

        Assert.Equal([nameof(PlainBytes), nameof(TextDates)], NeitherAuditedNorListed(planted.Model, rules));
    }

    [Fact]
    public void EveryTypeOfTheAppIsAuditedOrListedAsNotAudited()
    {
        using var app = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer().Options);

        Assert.Empty(NeitherAuditedNorListed(app.Model, AuditRules.App));
        Assert.Equal(
            ["AuditEntry", "WaitingEmail"],
            AuditRules.NotAuditedTypes.Select(type => type.Name).Order(StringComparer.Ordinal));
    }

    // The check sees the columns of an item, and only the value column of a child row.
    [Fact]
    public void APlantedFieldThatTheAuditCheckCannotSeeIsReported()
    {
        using var planted = new PlantedContext();
        var rules = new AuditRules(
            ItemRule.For<TextDates>("planted", _ => Guid.Empty, _ => ""),
            ChildRule.For<PlainBytes, TextDates>(nameof(PlainBytes.Id), "Field", nameof(PlainBytes.Id), []));

        // PlainBytes.Version is no row version, so a change to it would go unseen.
        Assert.Equal(["PlainBytes.Version", "TextDates.Stored"], UnseenByTheCheck(planted.Model, rules));
    }

    [Fact]
    public void TheAuditCheckSeesEveryFieldOfTheAuditedTypes()
    {
        using var app = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer().Options);

        Assert.Empty(UnseenByTheCheck(app.Model, AuditRules.App));
    }

    private static IReadOnlyList<string> NeitherAuditedNorListed(IModel model, AuditRules rules) =>
    [
        .. model.GetEntityTypes()
            .Select(type => type.ClrType)
            .Where(type => rules.All.All(rule => rule.Type != type) && !AuditRules.NotAuditedTypes.Contains(type))
            .Select(type => type.Name)
            .Order(StringComparer.Ordinal),
    ];

    private static IReadOnlyList<string> UnseenByTheCheck(IModel model, AuditRules rules) =>
    [
        .. rules.All.SelectMany(rule =>
        {
            var type = model.FindEntityType(rule.Type);
            if (type is null)
            {
                return [];
            }

            var names = type.GetComplexProperties().Select(part => part.Name);
            if (rule is ChildRule child)
            {
                // A row version has no rule of its own to follow.
                names = names.Concat(type.GetProperties()
                    .Where(property => property.Name != child.ParentKey && property.Name != child.Value
                        && !(property.IsConcurrencyToken && property.ValueGenerated == ValueGenerated.OnAddOrUpdate))
                    .Select(property => property.Name));
            }

            return names.Select(name => $"{rule.Type.Name}.{name}");
        })
            .Order(StringComparer.Ordinal),
    ];

    // A row version is a token that the database sets anew on every save.
    private static IReadOnlyList<string> WithoutRowVersion(IModel model) =>
    [
        .. model.GetEntityTypes()
            .Where(type => !type.GetProperties().Any(property => property.ClrType == typeof(byte[])
                && property.IsConcurrencyToken
                && property.ValueGenerated == ValueGenerated.OnAddOrUpdate))
            .Select(type => type.ClrType.Name)
            .Order(StringComparer.Ordinal),
    ];

    // A date type in a text column, or a text property that is named like a date.
    private static IReadOnlyList<string> DatesAsText(IModel model) =>
    [
        .. model.GetEntityTypes()
            .SelectMany(type => type.GetFlattenedProperties())
            .Where(property => IsKeptAsText(property) && (IsDate(property.ClrType) || IsNamedAsADate(property)))
            .Select(NameOf)
            .Order(StringComparer.Ordinal),
    ];

    private static bool IsKeptAsText(IProperty property)
    {
        var column = property.GetColumnType();
        return column.Contains("char", StringComparison.OrdinalIgnoreCase)
            || column.Contains("text", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsDate(Type type) => DateTypes.Contains(Nullable.GetUnderlyingType(type) ?? type);

    private static bool IsNamedAsADate(IProperty property) => property.ClrType == typeof(string)
        && DateEndings.Any(ending => property.Name.EndsWith(ending, StringComparison.Ordinal));

    // The type, then the way to the property through any parts it sits in.
    private static string NameOf(IProperty property)
    {
        var names = new Stack<string>([property.Name]);
        var holder = property.DeclaringType;
        while (holder is IComplexType part)
        {
            names.Push(part.ComplexProperty.Name);
            holder = part.ComplexProperty.DeclaringType;
        }

        names.Push(holder.ClrType.Name);
        return string.Join('.', names);
    }

    private sealed class PlantedContext : DbContext
    {
        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) => optionsBuilder.UseSqlServer();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<NoVersion>();
            // A concurrency token that the database does not set is no row version.
            modelBuilder.Entity<PlainBytes>().Property(entry => entry.Version).IsConcurrencyToken();
            modelBuilder.Entity<TextDates>(dates =>
            {
                dates.Property(entry => entry.Version).IsRowVersion();
                dates.Property(entry => entry.Moved).HasConversion<string>();
                dates.ComplexProperty(entry => entry.Stored).Property(stored => stored.Kept).HasConversion<string>();
            });
        }
    }

    private sealed class NoVersion
    {
        public int Id { get; set; }
    }

    private sealed class PlainBytes
    {
        public int Id { get; set; }

        public byte[] Version { get; set; } = [];
    }

    private sealed class TextDates
    {
        public int Id { get; set; }

        public DateTimeOffset Moved { get; set; }

        public DateTimeOffset? Kept { get; set; }

        public string CreatedAt { get; set; } = "";

        public string? PostedOn { get; set; }

        public string ActiveUntil { get; set; } = "";

        public string BirthDate { get; set; } = "";

        public string StartTime { get; set; } = "";

        // Neither is a date: the endings are told from plain words by their capital letter.
        public string Description { get; set; } = "";

        public string Format { get; set; } = "";

        public DateOnly HeldOn { get; set; }

        public Span Stored { get; set; } = new();

        public byte[] Version { get; set; } = [];
    }

    private sealed class Span
    {
        public DateOnly Kept { get; set; }
    }
}
