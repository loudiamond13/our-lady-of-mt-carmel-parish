using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using OLMCP.Server.Data;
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
