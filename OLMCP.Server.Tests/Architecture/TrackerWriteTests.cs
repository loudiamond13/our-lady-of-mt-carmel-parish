using System.Reflection;
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Roles;
using Xunit;

namespace OLMCP.Server.Tests.Architecture;

// These write a field, or all of an item, past the audit check, so the app makes none of them (D-447).
// AcceptAllChanges makes values that were never saved count as read from the database (D-459).
// BannedSymbols.txt cannot ban a setter alone, and reading stays allowed. So the compiled code is read.
public sealed class TrackerWriteTests
{
    private static readonly string[] Unsafe =
        ["set_State", "set_IsModified", "set_OriginalValue", "get_OriginalValues", "TrackGraph", "AcceptAllChanges"];

    private static readonly string[] Planted =
    [
        "ChangeTracker.AcceptAllChanges", "ChangeTracker.TrackGraph", "EntityEntry.get_OriginalValues", "EntityEntry.set_State",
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
        db.ChangeTracker.AcceptAllChanges();
    }

    // Every call of one of them in an assembly, as the type and the name.
    private static List<string> Writes(Assembly code)
    {
        using var file = new PEReader(File.OpenRead(code.Location));
        var metadata = file.GetMetadataReader();
        var found = new List<string>();
        foreach (var handle in metadata.MemberReferences)
        {
            var member = metadata.GetMemberReference(handle);
            var name = metadata.GetString(member.Name);
            if (Unsafe.Contains(name) && TypeOf(metadata, member.Parent) is { } type
                && metadata.GetString(type.Namespace) == typeof(EntityEntry).Namespace)
            {
                found.Add($"{metadata.GetString(type.Name)}.{name}");
            }
        }

        return found;
    }

    private static TypeReference? TypeOf(MetadataReader metadata, EntityHandle parent)
    {
        if (parent.Kind == HandleKind.TypeSpecification)
        {
            var spec = metadata.GetTypeSpecification((TypeSpecificationHandle)parent);
            var signature = metadata.GetBlobReader(spec.Signature);
            if (signature.ReadSignatureTypeCode() != SignatureTypeCode.GenericTypeInstance)
            {
                return null;
            }

            // Then whether it is a class, then the type itself.
            signature.ReadByte();
            parent = signature.ReadTypeHandle();
        }

        return parent.Kind == HandleKind.TypeReference
            ? metadata.GetTypeReference((TypeReferenceHandle)parent)
            : null;
    }
}
