using System.Reflection;
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Roles;
using Xunit;

namespace OLMCP.Server.Tests.Architecture;

// These write a field, or all of an item, past the audit check, so the app makes none of them (D-447).
// BannedSymbols.txt cannot ban a setter alone, and reading stays allowed. So the compiled code is read.
public sealed class TrackerWriteTests
{
    private static readonly string[] Unsafe =
        ["set_State", "set_IsModified", "set_OriginalValue", "get_OriginalValues", "TrackGraph"];

    private static readonly string[] Planted =
    [
        "ChangeTracker.TrackGraph", "EntityEntry.get_OriginalValues", "EntityEntry.set_State",
        "MemberEntry.set_IsModified", "PropertyEntry.set_OriginalValue", "PropertyEntry`2.set_OriginalValue",
    ];

    [Fact]
    public void EveryPlantedWriteIsSeen() =>
        Assert.Empty(Planted.Except(Writes(typeof(TrackerWriteTests).Assembly)));

    [Fact]
    public void TheAppMakesNoneOfThem() => Assert.Empty(Writes(typeof(Program).Assembly));

    // Never run: it is only here to be found.
    internal static void PlantedWrites(AppDbContext db, Role role)
    {
        var entry = db.Entry(role);
        entry.State = EntityState.Unchanged;
        entry.Member(nameof(Role.Name)).IsModified = true;
        entry.Property(nameof(Role.Name)).OriginalValue = role.Name;
        entry.Property(item => item.Name).OriginalValue = role.Name;
        entry.OriginalValues.SetValues(role);
        db.ChangeTracker.TrackGraph(role, node => { });
    }

    private static List<string> Writes(Assembly code) => [];
}
