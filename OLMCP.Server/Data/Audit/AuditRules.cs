using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace OLMCP.Server.Data.Audit;

// What the change tracker says about one item.
internal sealed record AuditFinding(string Kind, Guid Id, IReadOnlyList<AuditChange> Changes)
{
    public string? Name { get; init; }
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

// A type whose rows count as one field of their parent.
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

    public static AuditRules App { get; } = new();

    public AuditFinding? Find(ChangeTracker tracker, object item) => Changed(tracker) is [var first, ..] ? first : null;

    public IReadOnlyList<AuditFinding> Changed(ChangeTracker tracker) => new AuditFinding[rules.Length];
}
