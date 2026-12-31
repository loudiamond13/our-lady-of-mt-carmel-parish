using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Data.Audit;

// ExecuteUpdate and ExecuteDelete skip the change tracker, so the audit check never sees them.
internal sealed class BulkCallGuard : IQueryExpressionInterceptor
{
    public static BulkCallGuard Instance { get; } = new();

    // Only these types may use a bulk call. A list of refused types would miss a query that wraps one.
    private static readonly Type[] Allowed = [typeof(WaitingEmail)];

    public Expression QueryCompilationStarting(Expression queryExpression, QueryExpressionEventData eventData)
    {
        if (queryExpression is MethodCallExpression
            {
                Method.Name: nameof(EntityFrameworkQueryableExtensions.ExecuteUpdate)
                    or nameof(EntityFrameworkQueryableExtensions.ExecuteDelete),
            } call
            && call.Method.GetGenericArguments()[0] is var type
            && !Allowed.Contains(type))
        {
            throw new AuditRefusedException($"A bulk call skips the audit log and is not allowed for {type.Name}.");
        }

        return queryExpression;
    }
}
