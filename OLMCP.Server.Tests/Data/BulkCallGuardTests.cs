using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// Bulk calls skip the change tracker, so the audit check never sees them. No database is there: a call
// that is let through fails at the connection, and a refused one never gets that far.
public sealed class BulkCallGuardTests
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("update of roles")]
    [InlineData("delete of roles with a filter")]
    [InlineData("delete of roles without async")]
    [InlineData("delete of roles reached through another table")]
    [InlineData("update of roles through a wrapping select")]
    [InlineData("delete of grants")]
    [InlineData("update of audit entries")]
    [InlineData("delete of audit entries")]
    [InlineData("delete of audit entries without async")]
    [InlineData("update of audit entries through a wrapping select")]
    public async Task ABulkCallOnAuditedDataIsRefusedEveryTime(string call)
    {
        await using var context = Open();

        // Twice, because a query that was compiled once is kept.
        await Assert.ThrowsAsync<AuditRefusedException>(() => RunAsync(context, call));
        await Assert.ThrowsAsync<AuditRefusedException>(() => RunAsync(context, call));
    }

    [Theory]
    [InlineData("update of waiting emails")]
    [InlineData("delete of waiting emails")]
    [InlineData("delete of waiting emails that looks at a role")]
    [InlineData("read of roles")]
    public async Task ACallThatIsAllowedGoesOnToTheDatabase(string call)
    {
        await using var context = Open();

        var error = await Assert.ThrowsAnyAsync<Exception>(() => RunAsync(context, call));

        Assert.IsNotType<AuditRefusedException>(error);
        Assert.Contains(WithInner(error), inner => inner is SqlException);
    }

    [Fact]
    public async Task TheContextOfARequestRefusesBulkCallsToo()
    {
        await using var app = AppFactory.WithoutDatabase();
        await using var request = app.Services.CreateAsyncScope();
        var context = request.ServiceProvider.GetRequiredService<AppDbContext>();

        await Assert.ThrowsAsync<AuditRefusedException>(() => context.Roles.ExecuteDeleteAsync(Cancel));
    }

    private static IEnumerable<Exception> WithInner(Exception? error)
    {
        for (; error is not null; error = error.InnerException)
        {
            yield return error;
        }
    }

    // A port where nothing listens.
    private static AppDbContext Open() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseSqlServer(new SqlConnectionStringBuilder { DataSource = "tcp:127.0.0.1,1", ConnectTimeout = 1 }
            .ConnectionString)
        .Options);

    private static async Task RunAsync(AppDbContext db, string call)
    {
        switch (call)
        {
            case "update of roles":
                await db.Roles.ExecuteUpdateAsync(set => set.SetProperty(role => role.Name, "other"), Cancel);
                break;
            case "delete of roles with a filter":
                await db.Roles.Where(role => role.Name == "other").ExecuteDeleteAsync(Cancel);
                break;
            case "delete of roles without async":
                db.Roles.ExecuteDelete();
                break;
            case "delete of roles reached through another table":
                await db.RolePermissions
                    .Join(db.Roles, grant => grant.RoleId, role => role.Id, (grant, role) => role)
                    .ExecuteDeleteAsync(Cancel);
                break;
            case "update of roles through a wrapping select":
                await db.Roles.Select(role => new { role })
                    .ExecuteUpdateAsync(set => set.SetProperty(row => row.role.Name, "other"), Cancel);
                break;
            case "delete of grants":
                await db.RolePermissions.ExecuteDeleteAsync(Cancel);
                break;
            case "update of audit entries":
                await db.AuditEntries.ExecuteUpdateAsync(
                    set => set.SetProperty(entry => entry.Action, "other"), Cancel);
                break;
            case "delete of audit entries":
                await db.AuditEntries.Where(entry => entry.Action == "other").ExecuteDeleteAsync(Cancel);
                break;
            case "delete of audit entries without async":
                db.AuditEntries.ExecuteDelete();
                break;
            case "update of audit entries through a wrapping select":
                await db.AuditEntries.Select(entry => new { entry })
                    .ExecuteUpdateAsync(set => set.SetProperty(row => row.entry.Action, "other"), Cancel);
                break;
            case "update of waiting emails":
                await db.WaitingEmails.ExecuteUpdateAsync(
                    set => set.SetProperty(email => email.Status, EmailStatus.NotNeeded), Cancel);
                break;
            case "delete of waiting emails":
                await db.WaitingEmails.Where(email => email.Status == EmailStatus.Sent).ExecuteDeleteAsync(Cancel);
                break;
            case "delete of waiting emails that looks at a role":
                await db.WaitingEmails.Where(email => db.Roles.Any(role => role.Id == email.Reference))
                    .ExecuteDeleteAsync(Cancel);
                break;
            default:
                await db.Roles.ToListAsync(Cancel);
                break;
        }
    }
}
