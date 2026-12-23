using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace OLMCP.Server.Tests.Support;

// The app under test, tied to the temporary database.
public sealed class AppFactory : WebApplicationFactory<Program>
{
    public AppFactory(string databaseName, string connectionString)
    {
        ClientOptions.BaseAddress = new Uri("https://localhost");
        ClientOptions.AllowAutoRedirect = false;
    }

    // The built client is not there in a test run, so the app gets an empty web root.
    public static string EmptyWebRoot() =>
        Directory.CreateDirectory(Path.Combine(AppContext.BaseDirectory, "web-root")).FullName;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseWebRoot(EmptyWebRoot());
    }
}
