using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using Xunit;

namespace OLMCP.Server.Tests.Support;

// A temporary database for one test class, made by the migrations. Use it with IClassFixture<OwnDatabase>.
public sealed class OwnDatabase(DatabaseFixture database) : IAsyncLifetime
{
    private TemporaryDatabase? main;

    public string Name { get; private set; } = "";

    public string ConnectionString { get; private set; } = "";

    public AppDbContext Open() =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(ConnectionString).Options);

    public async ValueTask InitializeAsync()
    {
        var cancel = TestContext.Current.CancellationToken;
        main = await database.DatabaseAsync();
        await DatabaseFixture.WithoutServerWords(async () =>
        {
            Name = await main.Guard.CreateAsync(cancel);
            ConnectionString = await main.Guard.MigrateAsync(Name, cancel);
        });
    }

    public async ValueTask DisposeAsync()
    {
        if (main is not null && Name.Length > 0)
        {
            await DatabaseFixture.WithoutServerWords(() => main.Guard.DropAsync(Name, CancellationToken.None));
        }
    }
}
