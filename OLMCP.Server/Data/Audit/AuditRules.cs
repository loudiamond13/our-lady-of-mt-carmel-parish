using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Shared.Logging;

namespace OLMCP.Server.Data.Audit;

// What the change tracker says about one item.
internal sealed record AuditFinding(string Kind, Guid Id, IReadOnlyList<AuditChange> Changes)
{
    public string? Name { get; init; }

    public bool Removed { get; init; }
}

internal abstract record AuditRule(Type Type);

// A type with entries of its own.
internal sealed record ItemRule(
    Type Type,
    string Kind,
    Func<object, Guid> Id,
    Func<object, string> Name,
    IReadOnlyList<string> KeepValues,
    IReadOnlyList<string> NotAudited) : AuditRule(Type)
{
    public static ItemRule For<T>(
        string kind,
        Func<T, Guid> id,
        Func<T, string> name,
        IReadOnlyList<string>? keepValues = null,
        IReadOnlyList<string>? notAudited = null)
        where T : class =>
        new(typeof(T), kind, item => id((T)item), item => name((T)item), keepValues ?? [], notAudited ?? []);
}

// A type whose rows count as one field of their parent. The values of that field are kept.
internal sealed record ChildRule(
    Type Type,
    Type Parent,
    string ParentKey,
    string Field,
    string Value,
    IReadOnlyList<string> Order) : AuditRule(Type)
{
    public static ChildRule For<TChild, TParent>(
        string parentKey, string field, string value, IReadOnlyList<string> order)
        where TChild : class
        where TParent : class =>
        new(typeof(TChild), typeof(TParent), parentKey, field, value, order);
}

// For each type: what an entry may keep of a change to it.
internal sealed class AuditRules(params AuditRule[] rules)
{
    public const int TextLength = 200;

    // A later type is one more block here.
    public static AuditRules App { get; } = new(
        ItemRule.For<Role>(
            "role", role => role.Id, role => role.Name, keepValues: [nameof(Role.HasEveryPermission)]),
        ChildRule.For<RolePermission, Role>(
            nameof(RolePermission.RoleId), "Permissions", nameof(RolePermission.Permission), Permissions.All));

    // Every type of the model that has no rule stands here.
    public static IReadOnlyList<Type> NotAuditedTypes { get; } = [typeof(AuditEntry), typeof(WaitingEmail)];

    public IReadOnlyList<AuditRule> All => rules;

    // A name or value as an entry keeps it.
    public static string Kept(string text) => Cut(PrivateText.Clean(text));

    public bool Audits(Type type) => rules.Any(rule => rule.Type == type);

    public bool HasKind(string kind) => rules.OfType<ItemRule>().Any(rule => rule.Kind == kind);

    public Type TypeOf(string kind) => rules.OfType<ItemRule>().Single(rule => rule.Kind == kind).Type;

    // The item with its name, or null when nothing of it changed.
    public AuditFinding? Find(ChangeTracker tracker, object item)
    {
        var rule = rules.OfType<ItemRule>().SingleOrDefault(rule => rule.Type == item.GetType())
            ?? throw new ArgumentException($"No audit rule for {item.GetType().Name}.", nameof(item));
        var id = rule.Id(item);
        var found = Changed(tracker).SingleOrDefault(finding => finding.Kind == rule.Kind && finding.Id == id);
        // A removed item keeps the name that was saved.
        return found is null or { Removed: true } ? found : found with { Name = Kept(rule.Name(item)) };
    }

    // Every item with a change, with its name when the item is tracked. A child row counts as its parent.
    public IReadOnlyList<AuditFinding> Changed(ChangeTracker tracker)
    {
        tracker.DetectChanges();
        // The save deletes the rows of a removed item, also those read after its removal. Do it now, to see them (D-439).
        tracker.CascadeChanges();
        var items = new Dictionary<(string Kind, Guid Id), List<AuditChange>>();
        var rows = new Dictionary<(ChildRule Rule, Guid Parent), (List<string> Old, List<string> New)>();
        var names = new Dictionary<(string Kind, Guid Id), (string Name, bool Removed)>();

        foreach (var entry in tracker.Entries())
        {
            var rule = rules.FirstOrDefault(rule => rule.Type == entry.Metadata.ClrType);
            // Also of an item with no change of its own, because its rows can have one.
            if (rule is ItemRule named)
            {
                var removed = entry.State == EntityState.Deleted;
                var name = Kept(named.Name(removed ? AsSaved(entry) : entry.Entity));
                names[(named.Kind, named.Id(entry.Entity))] = (name, removed);
            }

            if (entry.State is not (EntityState.Added or EntityState.Modified or EntityState.Deleted))
            {
                continue;
            }

            switch (rule)
            {
                case ItemRule item:
                    var fields = FieldsOf(entry, item).ToList();
                    if (entry.State != EntityState.Modified || fields.Count > 0)
                    {
                        ChangesOf(items, item.Kind, item.Id(entry.Entity)).AddRange(fields);
                    }

                    break;
                case ChildRule child:
                    var key = (child, (Guid)entry.Property(child.ParentKey).CurrentValue!);
                    if (!rows.TryGetValue(key, out var values))
                    {
                        rows[key] = values = ([], []);
                    }

                    var value = entry.Property(child.Value);
                    if (entry.State != EntityState.Added)
                    {
                        values.Old.Add(Text(value.OriginalValue));
                    }

                    if (entry.State != EntityState.Deleted)
                    {
                        values.New.Add(Text(value.CurrentValue));
                    }

                    break;
            }
        }

        foreach (var ((child, parent), (old, added)) in rows)
        {
            // A row taken and given again is no change.
            var (gone, come) = (old.Except(added).ToList(), added.Except(old).ToList());
            if (gone.Count > 0 || come.Count > 0)
            {
                var kind = rules.OfType<ItemRule>().Single(rule => rule.Type == child.Parent).Kind;
                ChangesOf(items, kind, parent)
                    .Add(new(child.Field, Listed(gone, child.Order), Listed(come, child.Order)));
            }
        }

        return
        [
            .. items.Select(item => new AuditFinding(
                item.Key.Kind,
                item.Key.Id,
                [.. item.Value.OrderBy(change => change.Field, StringComparer.Ordinal)])
            {
                Name = names.GetValueOrDefault(item.Key).Name,
                Removed = names.GetValueOrDefault(item.Key).Removed,
            }),
        ];
    }

    // The item as the database has it: what was changed on it before its removal is never saved.
    private static object AsSaved(EntityEntry entry)
    {
        var values = entry.CurrentValues.Clone();
        foreach (var property in entry.Properties)
        {
            values[property.Metadata] = property.OriginalValue;
        }

        return values.ToObject();
    }

    private static List<AuditChange> ChangesOf(
        Dictionary<(string Kind, Guid Id), List<AuditChange>> items, string kind, Guid id)
    {
        if (!items.TryGetValue((kind, id), out var changes))
        {
            items[(kind, id)] = changes = [];
        }

        return changes;
    }

    // The fields of one item that an entry names, with values only where the rule lists the field.
    private static IEnumerable<AuditChange> FieldsOf(EntityEntry entry, ItemRule rule)
    {
        var fields = entry.Properties
            .Where(property => !property.Metadata.IsPrimaryKey() && !IsRowVersion(property.Metadata))
            .ToList();
        // After Update() with nothing that differs, all of it is written. Then every field counts as changed,
        // and no value is known.
        var blind = entry.State == EntityState.Modified
            && fields.All(property => property.IsModified && !Differs(property));

        foreach (var property in fields)
        {
            var field = property.Metadata;
            if (rule.NotAudited.Contains(field.Name))
            {
                continue;
            }

            var keeps = rule.KeepValues.Contains(field.Name);
            var old = keeps && IsFilled(property.OriginalValue) ? Kept(Text(property.OriginalValue)) : null;
            var now = keeps && IsFilled(property.CurrentValue) ? Kept(Text(property.CurrentValue)) : null;

            switch (entry.State)
            {
                case EntityState.Added when IsFilled(property.CurrentValue):
                    yield return new(field.Name, null, now);
                    break;
                case EntityState.Deleted when old is not null:
                    yield return new(field.Name, old, null);
                    break;
                case EntityState.Modified when Differs(property):
                    yield return new(field.Name, old, now);
                    break;
                case EntityState.Modified when blind:
                    yield return new(field.Name, null, null);
                    break;
            }
        }
    }

    private static bool Differs(PropertyEntry property) =>
        !property.Metadata.GetValueComparer().Equals(property.OriginalValue, property.CurrentValue);

    private static bool IsRowVersion(IProperty field) =>
        field.IsConcurrencyToken && field.ValueGenerated == ValueGenerated.OnAddOrUpdate;

    private static bool IsFilled(object? value) => value is not (null or "");

    private static string Text(object? value) => Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";

    private static string? Listed(List<string> values, IReadOnlyList<string> order) =>
        values.Count == 0
            ? null
            : Cut(string.Join(", ", values
                .OrderBy(value => order.TakeWhile(known => known != value).Count())
                .ThenBy(value => value, StringComparer.Ordinal)
                .Select(PrivateText.Clean)));

    // Never through the middle of a character that takes two.
    private static string Cut(string text) =>
        text.Length <= TextLength
            ? text
            : text[..(char.IsHighSurrogate(text[TextLength - 1]) ? TextLength - 1 : TextLength)];
}
