using System.Data;
using System.Data.Common;
using System.Reflection;
using System.Security.Claims;
using System.Security.Principal;
using System.Transactions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Infrastructure;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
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

    // D-463: after a rolled back transaction the context still holds values that were never saved,
    // and an audit entry would keep them.
    [Theory]
    [InlineData(typeof(DatabaseFacade))]
    [InlineData(typeof(RelationalDatabaseFacadeExtensions))]
    [InlineData(typeof(DbConnection))]
    [InlineData(typeof(IDbConnection))]
    [InlineData(typeof(SqlConnection))]
    public void EveryCallThatStartsOrJoinsATransactionIsBanned(Type type)
    {
        string[] starts = ["BeginTransaction", "UseTransaction", "EnlistTransaction"];
        var calls = type.GetMethods(Declared)
            .Where(method => starts.Any(start => method.Name.StartsWith(start, StringComparison.Ordinal)))
            .Select(Id)
            .ToList();

        AssertBanned(calls);
    }

    [Theory]
#pragma warning disable RS0030 // Named only to find their lines.
    [InlineData(typeof(TransactionScope))]
    [InlineData(typeof(CommittableTransaction))]
    [InlineData(typeof(IDbContextTransactionManager))]
    [InlineData(typeof(IRelationalTransactionManager))]
#pragma warning restore RS0030
    public void EveryTypeThatStartsATransactionIsBanned(Type type) => AssertBanned([$"T:{type.FullName}"]);

    // D-467: without the transaction of a save, a change could be saved and its audit entry not.
    [Fact]
    public void EverySwitchForTheTransactionOfASaveIsBanned()
    {
        var switches = typeof(DatabaseFacade).GetProperties(Declared)
            .Where(property => property.Name.StartsWith("AutoTransaction", StringComparison.Ordinal))
            .Select(property => $"P:{typeof(DatabaseFacade).FullName}.{property.Name}")
            .ToList();

        AssertBanned(switches);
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
