namespace OLMCP.Server.Data.Audit;

// The one way to add an audit entry. It saves nothing: the caller's save keeps the change and the entry together.
// No method takes a value of a field, so a private value cannot be passed in.
internal sealed class AuditWriter(AppDbContext db, TimeProvider clock, AuditRules rules, IHttpContextAccessor requests)
{
    // Call it after the change and before the save. It adds nothing when nothing of the item changed.
    public void Record(object item, string action, AuditActor actor)
    {
        if (rules.Find(db.ChangeTracker, item) is { } found)
        {
            Add(actor, action, found.Changes, found.Kind, found.Id, found.Name);
        }
    }

    // One short entry as System for all that a job changed of one kind (D-407).
    public void RecordJob(string kind, string action)
    {
        // Inside a request there can be a person behind the change.
        if (requests.HttpContext is not null)
        {
            throw new InvalidOperationException("A job entry cannot be written inside a web request.");
        }

        if (!rules.HasKind(kind))
        {
            throw new ArgumentException($"No audit rule for the kind {kind}.", nameof(kind));
        }

        var changed = rules.Changed(db.ChangeTracker).Where(finding => finding.Kind == kind).ToList();
        if (changed.Count > 0)
        {
            var fields = changed
                .SelectMany(finding => finding.Changes)
                .Select(change => change.Field)
                .Distinct()
                .Order(StringComparer.Ordinal);
            Add(AuditActor.System, action, [.. fields.Select(field => new AuditChange(field, null, null))], kind);
        }
    }

    // Something that happened without a change of data, such as a failed sign-in.
    public void RecordEvent(string action, AuditActor actor) => Add(actor, action, []);

    private void Add(
        AuditActor actor,
        string action,
        IReadOnlyList<AuditChange> changes,
        string? kind = null,
        Guid? id = null,
        string? name = null) =>
        db.AuditEntries.Add(new AuditEntry(clock.GetUtcNow(), actor, action, kind, id, name, changes));
}
