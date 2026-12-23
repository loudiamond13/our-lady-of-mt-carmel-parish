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
            return await database.Database.CanConnectAsync(timeout.Token)
                ? HealthCheckResult.Healthy()
                : HealthCheckResult.Unhealthy();
        }
        catch (Exception)
        {
            // The error text can name the server, so it goes no further.
            return HealthCheckResult.Unhealthy();
        }
    }
}
