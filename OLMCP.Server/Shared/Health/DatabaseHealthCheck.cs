using System.Data.Common;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Logging.Abstractions;
using OLMCP.Server.Data;

namespace OLMCP.Server.Shared.Health;

internal sealed class DatabaseHealthCheck(DbContextOptions<AppDbContext> options) : IHealthCheck
{
    private static readonly TimeSpan Limit = TimeSpan.FromSeconds(3);

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        try
        {
            // A silent database can hold a call long after it is cancelled, so the wait ends by itself.
            return await Task.Run(AskAsync, cancellationToken).WaitAsync(Limit, cancellationToken);
        }
        catch (TimeoutException error)
        {
            return Failed(error);
        }
    }

    // It can outlive the request and the app's log, so it has its own context, which logs nothing.
    private async Task<HealthCheckResult> AskAsync()
    {
        using var timeout = new CancellationTokenSource(Limit);
        try
        {
            using var stop = new CancellationTokenSource();
            var silent = new DbContextOptionsBuilder<AppDbContext>(options)
                .UseLoggerFactory(NullLoggerFactory.Instance)
                .AddInterceptors(new StopAfterFailure(stop));
            await using var context = new AppDbContext(silent.Options);
            var database = context.Database;
            database.SetCommandTimeout(Limit);

            // Opened first, because CanConnectAsync hides why it failed.
            await database.GetDbConnection().OpenAsync(timeout.Token);
            // An open connection can be an old one, so the database is also asked.
            // Only the command timeout may end the question. Cancelling it would keep the connection.
            // EF Core would ask again for up to a minute, so the stop comes once the question has failed.
            return await database.CanConnectAsync(stop.Token)
                ? HealthCheckResult.Healthy()
                : HealthCheckResult.Unhealthy("The connection opened, but the database did not answer.");
        }
        catch (Exception error)
        {
            return Failed(error);
        }
    }

    // For the log only. The error text can name the server, so it goes no further.
    private static HealthCheckResult Failed(Exception error) => HealthCheckResult.Unhealthy(
        error is SqlException sql ? $"SqlException, number {sql.Number}" : error.GetType().Name);

    private sealed class StopAfterFailure(CancellationTokenSource stop) : DbCommandInterceptor
    {
        public override Task CommandFailedAsync(
            DbCommand command, CommandErrorEventData eventData, CancellationToken cancellationToken = default) =>
            stop.CancelAsync();
    }
}
