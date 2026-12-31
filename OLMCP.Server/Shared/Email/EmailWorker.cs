namespace OLMCP.Server.Shared.Email;

// Sends the waiting emails in the background of the app.
internal sealed class EmailWorker : BackgroundService
{
    protected override Task ExecuteAsync(CancellationToken stoppingToken) => Task.CompletedTask;
}
