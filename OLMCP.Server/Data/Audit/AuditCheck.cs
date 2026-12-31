using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace OLMCP.Server.Data.Audit;

// A change without an entry, or an entry that does not fit its change. The text names types and fields, never a value.
internal sealed class AuditRefusedException(string message) : InvalidOperationException(message);

// Every change to audited data needs a new entry in the same save (D-408), every new entry
// of an item needs a change in that save (D-440), a change gets one entry only (D-452),
// and the values that an entry keeps are the saved ones (D-455).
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

        // Two entries for one item, or a job entry beside another of its kind: it covers that change too.
        // Events have no kind.
        var twice = added.Where(entry => entry.ItemKind is not null)
            .GroupBy(entry => entry.ItemKind)
            .FirstOrDefault(kind => kind.DistinctBy(entry => entry.ItemId).Count() < kind.Count()
                || (kind.Count() > 1 && kind.Any(entry => entry.ItemId is null)));
        if (twice is not null)
        {
            throw new AuditRefusedException($"A change has two audit entries in this save. Kind: {twice.Key}.");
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

        RefuseOtherValues(added, changed);
    }

    // An entry of a job names no item and keeps no value, so there is nothing to compare for it.
    private static void RefuseOtherValues(List<AuditEntry> added, IReadOnlyList<AuditFinding> changed)
    {
        foreach (var entry in added.Where(entry => entry.ItemId is not null))
        {
            var saved = changed.Single(finding => finding.Kind == entry.ItemKind && finding.Id == entry.ItemId).Changes;
            // What only one of the two has, where a value is kept. For the other fields the name is enough.
            var wrong = saved.Except(entry.Changes)
                .Concat(entry.Changes.Except(saved))
                .Where(change => change.Old is not null || change.New is not null)
                .Select(change => change.Field)
                .Distinct()
                .Order(StringComparer.Ordinal)
                .ToList();
            if (wrong.Count > 0)
            {
                throw new AuditRefusedException(
                    "An audit entry does not keep the values that are saved. "
                        + $"Kind: {entry.ItemKind}. Fields: {string.Join(", ", wrong)}.");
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
