using System.Runtime.CompilerServices;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace OLMCP.Server.Data.Audit;

// The audited items that one context read from the database, or added and saved. Only these may be changed
// or removed: a copy made by hand has values that were never saved (D-459).
internal sealed class ReadItems(AuditRules rules)
{
    // Weak, so this keeps no item alive.
    private readonly ConditionalWeakTable<object, object?> known = new();

    // Called at each start of tracking. An item that is tracked again by hand can have been changed meanwhile.
    public void OnTracked(object? sender, EntityTrackedEventArgs tracked)
    {
        var item = tracked.Entry.Entity;
        if (tracked.FromQuery)
        {
            Add(item);
        }
        else
        {
            known.Remove(item);
        }
    }

    public void Add(object item)
    {
        if (rules.Audits(item.GetType()))
        {
            known.AddOrUpdate(item, null);
        }
    }

    public bool Holds(object item) => known.TryGetValue(item, out _);
}
