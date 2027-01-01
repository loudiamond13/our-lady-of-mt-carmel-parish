using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace OLMCP.Server.Data.Audit;

// A change without an entry, or an entry that does not fit what is saved. The text names types and fields, never a value.
internal sealed class AuditRefusedException(string message) : InvalidOperationException(message);

// Every change to audited data needs a new entry in the same save (D-408), every new entry
// of an item needs a change in that save (D-440), a change gets one entry only (D-452),
// and an entry of an item fits what is saved exactly (D-455, D-457). Only what was read
// from the database, or added and saved by the same context, may be changed or removed (D-459).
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

        RefuseUnread(tracker, rules, changed);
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

        RefuseMisfits(added, changed);
    }

    // Also an item whose rows change: the entry takes its name from it.
    private static void RefuseUnread(ChangeTracker tracker, AuditRules rules, IReadOnlyList<AuditFinding> changed)
    {
        var read = ((AppDbContext)tracker.Context).Read;
        foreach (var entry in tracker.Entries())
        {
            var rule = rules.All.FirstOrDefault(rule => rule.Type == entry.Metadata.ClrType);
            var touched = rule is not null && entry.State switch
            {
                EntityState.Modified or EntityState.Deleted => true,
                EntityState.Unchanged => rule is ItemRule item
                    && changed.Any(finding => finding.Kind == item.Kind && finding.Id == item.Id(entry.Entity)),
                _ => false,
            };
            if (touched && !read.Holds(entry.Entity))
            {
                throw new AuditRefusedException(
                    "An item that was not read from the database cannot be changed or removed. "
                        + $"Type: {entry.Metadata.ClrType.Name}.");
            }
        }
    }

    // The name, the fields and the values of an entry of an item are those that are saved. A job entry names
    // no item, so it is not compared.
    private static void RefuseMisfits(List<AuditEntry> added, IReadOnlyList<AuditFinding> changed)
    {
        foreach (var entry in added.Where(entry => entry.ItemId is not null))
        {
            var saved = changed.Single(finding => finding.Kind == entry.ItemKind && finding.Id == entry.ItemId);
            var wrong = saved.Changes.Except(entry.Changes)
                .Concat(entry.Changes.Except(saved.Changes))
                .Select(change => change.Field)
                .Distinct()
                .Order(StringComparer.Ordinal)
                .ToList();
            if (wrong.Count > 0)
            {
                throw new AuditRefusedException(
                    "An audit entry does not fit what is saved. "
                        + $"Kind: {entry.ItemKind}. Fields: {string.Join(", ", wrong)}.");
            }

            // Only rows of the item change and it was not read, so its name is not known.
            if (saved.Name is null)
            {
                throw new AuditRefusedException(
                    $"The item of an audit entry must be read before the save. Kind: {entry.ItemKind}.");
            }

            if (saved.Name != entry.ItemName)
            {
                throw new AuditRefusedException(
                    $"An audit entry does not keep the name of its item. Kind: {entry.ItemKind}.");
            }
        }
    }

    // An entry of the item covers its change, and is compared afterwards. One entry of a job covers all changes
    // of a kind that it names (D-407, D-446), but never in a save with a person.
    private static bool Covers(AuditEntry entry, AuditFinding finding, bool byPerson) =>
        entry.ItemKind == finding.Kind
        && (entry.ItemId == finding.Id
            || (entry.ItemId is null && entry.ActorKind == AuditActorKind.System && !byPerson
                && finding.Changes.All(change => entry.Changes.Any(named => named.Field == change.Field))));
}
