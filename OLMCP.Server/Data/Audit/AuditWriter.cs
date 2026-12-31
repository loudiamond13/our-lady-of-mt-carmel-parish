namespace OLMCP.Server.Data.Audit;

internal sealed class AuditWriter(AppDbContext db, TimeProvider clock, AuditRules rules, IHttpContextAccessor requests)
{
    public void Record(object item, string action, AuditActor actor) => _ = (db, clock, rules, requests);

    public void RecordJob(string kind, string action) => _ = (db, clock, rules, requests);

    public void RecordEvent(string action, AuditActor actor) => _ = (db, clock, rules, requests);
}
