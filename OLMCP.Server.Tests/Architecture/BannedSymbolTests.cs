using System.Reflection;
using System.Security.Claims;
using System.Security.Principal;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Architecture;

// A line of BannedSymbols.txt that names nothing bans nothing, without a message. So the lines are
// built here from the libraries themselves and looked up in the file.
public sealed class BannedSymbolTests
{
    private const BindingFlags Declared =
        BindingFlags.Public | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly;

    private static readonly string[] Banned =
    [
        .. File.ReadAllLines(RepositoryFiles.PathOf("BannedSymbols.txt")).Select(line => line.Split(';')[0]),
    ];

    [Theory]
    [InlineData(typeof(DbContext))]
    [InlineData(typeof(DbSet<>))]
    public void EveryAttachAndUpdateIsBanned(Type type)
    {
        var calls = type.GetMethods(Declared)
            .Where(method => method.Name.StartsWith("Attach", StringComparison.Ordinal)
                || method.Name.StartsWith("Update", StringComparison.Ordinal))
            .Select(Id)
            .ToList();

        AssertBanned(calls);
    }

    // These write a field, or all of an item, past the audit check (D-447). Reading stays allowed,
    // so only the setters are banned.
    [Fact]
    public void EveryWayToMarkAFieldOrToSetItsOldValueIsBanned()
    {
        var setters = typeof(DbContext).Assembly.GetExportedTypes()
            .Where(type => type.Namespace == typeof(EntityEntry).Namespace)
            .SelectMany(type => type.GetProperties(Declared))
            .Where(property => property.Name is "State" or "IsModified" or "OriginalValue")
            .Where(property => property.SetMethod is { IsPublic: true })
            .Select(property => Id(property.SetMethod!));
        var graphs = typeof(ChangeTracker).GetMethods(Declared)
            .Where(method => method.Name == nameof(ChangeTracker.TrackGraph))
            .Select(Id);
        // All old values at once, by SetValues or by name.
        var all = $"P:{typeof(EntityEntry).FullName}.{nameof(EntityEntry.OriginalValues)}";

        AssertBanned([.. setters, .. graphs, all]);
        Assert.DoesNotContain(Banned, line => line.StartsWith("P:Microsoft.EntityFrameworkCore.ChangeTracking.", StringComparison.Ordinal)
            && line != all);
    }

    [Theory]
    [InlineData(typeof(ClaimsPrincipal), "IsInRole")]
    [InlineData(typeof(IPrincipal), "IsInRole")]
    [InlineData(typeof(AuthorizationPolicyBuilder), "RequireRole")]
    [InlineData(typeof(AuthorizeAttribute), "Roles")]
    [InlineData(typeof(IAuthorizeData), "Roles")]
    [InlineData(typeof(RolesAuthorizationRequirement), ".ctor")]
    public void EveryCheckOfARoleNameIsBanned(Type type, string name)
    {
        var calls = type.GetMember(name, Declared)
            .Select(member => member is MethodBase method ? Id(method) : $"P:{type.FullName}.{name}")
            .ToList();

        AssertBanned(calls);
    }

    private static void AssertBanned(List<string> calls)
    {
        Assert.NotEmpty(calls);
        Assert.Empty(calls.Except(Banned));
    }

    // The documentation id of a method, as the analyzer reads it.
    private static string Id(MethodBase method)
    {
        var name = method.IsConstructor ? "#ctor" : method.Name;
        var arity = method.IsGenericMethod ? $"``{method.GetGenericArguments().Length}" : "";
        var parameters = string.Join(',', method.GetParameters().Select(parameter => Name(parameter.ParameterType)));
        var list = parameters.Length > 0 ? $"({parameters})" : "";
        return $"M:{method.DeclaringType!.FullName}.{name}{arity}{list}";
    }

    private static string Name(Type type)
    {
        if (type.IsArray)
        {
            return $"{Name(type.GetElementType()!)}[]";
        }

        if (type.IsGenericParameter)
        {
            return $"{(type.DeclaringMethod is null ? "`" : "``")}{type.GenericParameterPosition}";
        }

        if (type.IsGenericType)
        {
            var open = type.GetGenericTypeDefinition().FullName!;
            var arguments = string.Join(',', type.GetGenericArguments().Select(Name));
            return $"{open[..open.IndexOf('`', StringComparison.Ordinal)]}{{{arguments}}}";
        }

        return type.FullName!;
    }
}
