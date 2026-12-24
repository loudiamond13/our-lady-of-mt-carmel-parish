using System.Globalization;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

public sealed class MigrationTests(DatabaseFixture database)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    // The database of the run starts empty, and the migrations are applied to it.
    [Fact]
    public async Task TheFirstMigrationIsAppliedToAnEmptyDatabase()
    {
        await using var context = await ContextAsync();

        var known = context.Database.GetMigrations().ToList();
        var applied = await context.Database.GetAppliedMigrationsAsync(Cancel);

        Assert.Contains(known, name => name.EndsWith("_InitialCreate", StringComparison.Ordinal));
        Assert.Equal(known, applied);
    }

    [Fact]
    public async Task TheModelHasNoChangeWithoutAMigration()
    {
        await using var context = await ContextAsync();

        Assert.False(context.Database.HasPendingModelChanges());
    }

    [Fact]
    public async Task TheServerIsSqlServer2025()
    {
        await using var connection = new SqlConnection((await database.DatabaseAsync()).ConnectionString);
        await connection.OpenAsync(Cancel);

        var major = int.Parse(connection.ServerVersion.Split('.')[0], CultureInfo.InvariantCulture);

        Assert.Equal(17, major);
    }

    private async Task<AppDbContext> ContextAsync() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseSqlServer((await database.DatabaseAsync()).ConnectionString)
        .Options);
}
