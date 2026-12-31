using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace OLMCP.Server.Data.Audit;

// A change without an entry, or an entry without a change. The text names types and fields, never a value.
internal sealed class AuditRefusedException(string message) : InvalidOperationException(message);

// Every change to audited data needs a new entry in the same save (D-408), and every new entry
// of an item needs a change in that save (D-440).
internal static class AuditCheck
{
    public static void RefuseUnrecorded(ChangeTracker tracker, AuditRules rules)
    {
        var changed = rules.Changed(tracker);
        var entries = tracker.Entries<AuditEntry>().ToList();
        if (entries.Any(entry => entry.State is EntityState.Modified or EntityState.Deleted))
        {
            throw new AuditRefusedException("An audit entry cannot be changed or deleted.");
        }

        var added = entries.Where(entry => entry.State == EntityState.Added).Select(entry => entry.Entity).ToList();
        // A job entry names a kind and no item. An event names neither.
        var empty = added.Find(entry => entry.ItemKind is not null && !changed.Any(finding =>
            finding.Kind == entry.ItemKind && (entry.ItemId is null || finding.Id == entry.ItemId)));
        if (empty is not null)
        {
            throw new AuditRefusedException($"An audit entry has no change in this save. Kind: {empty.ItemKind}.");
        }

        var byPerson = added.Any(entry => entry.ActorKind == AuditActorKind.Person);
        foreach (var finding in changed)
        {
            if (!added.Any(entry => Covers(entry, finding, byPerson)))
            {
                var fields = string.Join(", ", finding.Changes.Select(change => change.Field));
                throw new AuditRefusedException(
                    $"A change of {rules.TypeOf(finding.Kind).Name} has no audit entry. Fields: {fields}.");
            }
        }
    }

    private static bool Covers(AuditEntry entry, AuditFinding finding, bool byPerson)
    {
        // One entry of a job covers all its changes of a kind (D-407), but never in a save with a person.
        var job = entry.ActorKind == AuditActorKind.System && entry.ItemId is null && !byPerson;
        return entry.ItemKind == finding.Kind
            && (job || entry.ItemId == finding.Id)
            // Provisional (B-149): the entry names every changed field.
            && finding.Changes.All(change => entry.Changes.Any(named => named.Field == change.Field));
    }
}
