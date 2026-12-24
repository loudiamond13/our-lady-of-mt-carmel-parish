using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using OLMCP.Server.Data;

namespace OLMCP.Server.Shared.Health;

internal sealed class DatabaseHealthCheck(AppDbContext database) : IHealthCheck
{
    private static readonly TimeSpan Limit = TimeSpan.FromSeconds(3);

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(Limit);

        try
        {
            // Opened here, because CanConnectAsync hides why it failed.
            await database.Database.GetDbConnection().OpenAsync(timeout.Token);
            return HealthCheckResult.Healthy();
        }
        catch (Exception error)
        {
            // For the log only. The error text can name the server, so it goes no further.
            return HealthCheckResult.Unhealthy(
                error is SqlException sql ? $"SqlException, number {sql.Number}" : error.GetType().Name);
        }
    }
}
