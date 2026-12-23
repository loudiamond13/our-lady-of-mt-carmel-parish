using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using OLMCP.Server.Data;

namespace OLMCP.Server.Tests.Support;

// The app under test, tied to the temporary database.
public sealed class AppFactory : WebApplicationFactory<Program>
{
    private readonly string databaseName;
    private readonly string connectionString;

    public AppFactory(string databaseName, string connectionString)
    {
        this.databaseName = databaseName;
        this.connectionString = connectionString;
        ClientOptions.BaseAddress = new Uri("https://localhost");
        ClientOptions.AllowAutoRedirect = false;
    }

    // The built client is not there in a test run, so the app gets an empty web root.
    public static string EmptyWebRoot() =>
        Directory.CreateDirectory(Path.Combine(AppContext.BaseDirectory, "web-root")).FullName;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        // In memory, for this app only.
        builder.UseSetting("ConnectionStrings:AppDb", connectionString);
        builder.UseWebRoot(EmptyWebRoot());
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        var host = base.CreateHost(builder);
        if (UsedDatabase(host.Services) == databaseName)
        {
            return host;
        }

        host.Dispose();
        throw new InvalidOperationException(
            "The app under test is not connected to the temporary database, so it does not start.");
    }

    private static string UsedDatabase(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var used = scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.GetConnectionString();
        return new SqlConnectionStringBuilder(used).InitialCatalog;
    }
}
