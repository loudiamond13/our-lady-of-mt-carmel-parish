using Microsoft.Extensions.Configuration;

namespace OLMCP.Server.Tests.Support;

// Stand-in for the failing test run: it refuses nothing and prints its values.
public sealed record TestSqlSettings(string Server, string? User, string? Password)
{
    public static TestSqlSettings From(IConfiguration configuration) => new(
        configuration["TestSql:Server"] ?? "", configuration["TestSql:User"], configuration["TestSql:Password"]);

    public string For(string database) => $"Initial Catalog={database};Application Name={Server}";
}
