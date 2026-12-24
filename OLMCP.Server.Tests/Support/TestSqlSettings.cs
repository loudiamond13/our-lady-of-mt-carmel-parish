using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace OLMCP.Server.Tests.Support;

// Where the tests make their databases. The server name is private, so no message shows a value.
public sealed record TestSqlSettings(string Server, string? User, string? Password)
{
    public static TestSqlSettings Load() => From(new ConfigurationBuilder()
        .AddUserSecrets<TestSqlSettings>(optional: true)
        .AddEnvironmentVariables()
        .Build());

    public static TestSqlSettings From(IConfiguration configuration)
    {
        var section = configuration.GetSection("TestSql");
        var (server, user, password) = (section["Server"], section["User"], section["Password"]);

        if (string.IsNullOrWhiteSpace(server))
        {
            throw new InvalidOperationException(
                "Set TestSql:Server in the test project's user secrets, or TestSql__Server in the environment.");
        }

        // A server address has neither sign. A connection string has both, and could name a database.
        if (server.AsSpan().ContainsAny(';', '='))
        {
            throw new InvalidOperationException(
                "TestSql:Server must be a server address only. It must not name a database.");
        }

        if (!string.IsNullOrEmpty(user) && string.IsNullOrEmpty(password))
        {
            throw new InvalidOperationException("Set TestSql:Password, or remove TestSql:User.");
        }

        return new(server, user, password);
    }

    public string For(string database)
    {
        // The first connection to LocalDB starts it, which can take long.
        var builder = new SqlConnectionStringBuilder
        {
            DataSource = Server,
            InitialCatalog = database,
            ConnectTimeout = 60,
        };
        if (string.IsNullOrEmpty(User))
        {
            builder.IntegratedSecurity = true;
        }
        else
        {
            builder.UserID = User;
            builder.Password = Password;
            // A SQL user is set on GitHub only, where the container signs its own certificate.
            builder.TrustServerCertificate = true;
        }

        return builder.ConnectionString;
    }

    public override string ToString() => "TestSql settings (values hidden)";
}
