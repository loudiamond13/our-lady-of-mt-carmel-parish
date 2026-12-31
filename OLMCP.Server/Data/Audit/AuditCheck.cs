using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace OLMCP.Server.Data.Audit;

// A change to audited data that would have no entry. The text names types and fields, never a value.
internal sealed class AuditRefusedException(string message) : InvalidOperationException(message);

internal static class AuditCheck
{
    public static void RefuseUnrecorded(ChangeTracker tracker, AuditRules rules)
    {
    }
}
