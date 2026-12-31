using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Roles;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// D-108: every table has a row version, and no date is kept as text. Only the model is read: no database.
public sealed class ModelRuleTests
{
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

    private static IReadOnlyList<string> WithoutRowVersion(IModel model) => [];

    private static IReadOnlyList<string> DatesAsText(IModel model) => [];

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
