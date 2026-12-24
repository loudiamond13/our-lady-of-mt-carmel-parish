using Microsoft.AspNetCore.Mvc;
using Xunit;
using static ArchUnitNET.Fluent.ArchRuleDefinition;
using ArchLoader = ArchUnitNET.Loader.ArchLoader;
using CompiledCode = ArchUnitNET.Domain.Architecture;

namespace OLMCP.Server.Tests.Architecture;

public sealed class SliceRuleTests
{
    private const string Server = "OLMCP.Server";
    private const string Features = $"{Server}.Features";
    private const string Tests = $"{Server}.Tests";
    private const string Planted = $"{Tests}.Architecture.PlantedSlices";
    private static readonly string[] TestKinds = ["Unit", "Integration"];

    // Read once. The rules only look at compiled code.
    private static readonly CompiledCode Code = new ArchLoader()
        .LoadAssemblies(typeof(Program).Assembly, typeof(SliceRuleTests).Assembly)
        .Build();

    [Fact]
    public void APlantedSliceThatUsesAnotherIsCaught()
    {
        Assert.Equal(
            ["Post uses Post.Publish", "Post.Review uses Post.Publish", "Posts uses Post"],
            Crossings(Planted));
    }

    [Fact]
    public void NoServerFeatureUsesAnother() => Assert.Empty(Crossings(Features));

    [Fact]
    public void APlantedTypeInNoSliceIsReported() =>
        Assert.Equal(["PlantedController"], InNoSlice(Planted, typeof(SliceRuleTests)));

    [Fact]
    public void EveryServerFeatureTypeSitsInAnAreaFolder() => Assert.Empty(InNoSlice(Features, typeof(Program)));

    [Fact]
    public void APlantedUseOfAFeatureFromOutsideIsCaught() =>
        Assert.False(StaysOutOf($"{Planted}.Post", $"{Planted}.Posts"));

    [Fact]
    public void DataAndSharedDoNotUseFeatures() =>
        Assert.True(StaysOutOf(Features, $"{Server}.Data", $"{Server}.Shared"));

    [Fact]
    public void APlantedControllerOutsideFeaturesIsReported() =>
        Assert.Equal(
            [$"{Planted}.PlantedController"],
            ControllersOutside(Features, typeof(SliceRuleTests).Assembly.GetTypes().Where(type => type.Namespace == Planted)));

    [Fact]
    public void EveryServerControllerLivesUnderFeatures()
    {
        var types = typeof(Program).Assembly.GetTypes();
        if (!types.Any(IsController))
        {
            TestContext.Current.TestOutputHelper?.WriteLine("The server has no controller yet.");
        }

        Assert.Empty(ControllersOutside(Features, types));
    }

    [Fact]
    public void APlantedFeatureWithoutATestFolderIsReported()
    {
        string[] features = [$"{Features}.Post", $"{Features}.Posts.List", $"{Features}.News"];
        string[] tests = [$"{Tests}.Unit.Posts.List", $"{Tests}.Integration.News.Publish"];

        Assert.Equal([$"{Features}.Post"], WithoutTestFolder(features, tests));
    }

    [Fact]
    public void EveryServerFeatureHasATestFolder() =>
        Assert.Empty(WithoutTestFolder(Namespaces(typeof(Program)), Namespaces(typeof(SliceRuleTests))));

    private static IEnumerable<string?> Namespaces(Type inAssembly) =>
        inAssembly.Assembly.GetTypes().Select(type => type.Namespace);

    // Each folder below the given namespace is a slice of its own, at any depth.
    // A slice may use the folders it sits in. Every other use of a slice is listed.
    private static string[] Crossings(string featuresNamespace)
    {
        var prefix = $"{featuresNamespace}.";

        return [.. Code.Types.SelectMany(type => type.Dependencies)
            .Select(use => (From: use.Origin.Namespace?.FullName ?? "", To: use.Target.Namespace?.FullName ?? ""))
            .Where(use => use.From.StartsWith(prefix, StringComparison.Ordinal)
                && use.To.StartsWith(prefix, StringComparison.Ordinal))
            .Select(use => (From: use.From[prefix.Length..], To: use.To[prefix.Length..]))
            .Where(use => !IsAtOrBelow(use.From, use.To))
            .Select(use => $"{use.From} uses {use.To}")
            .Distinct()
            .Order(StringComparer.Ordinal)];
    }

    // Types directly in the features folder belong to no area, so no other rule here would see them.
    private static string[] InNoSlice(string featuresNamespace, Type inAssembly) =>
        [.. inAssembly.Assembly.GetTypes()
            .Where(type => type.Namespace == featuresNamespace && !type.IsNested)
            .Select(type => type.Name)
            .Order(StringComparer.Ordinal)];

    private static bool StaysOutOf(string featuresNamespace, params string[] namespaces) =>
        namespaces.All(name => Types().That().ResideInNamespaceOrBelow(name)
            .Should().NotDependOnAny(Types().That().ResideInNamespaceOrBelow(featuresNamespace))
            .HasNoViolations(Code));

    // What MVC itself would take for a controller.
    private static bool IsController(Type type) =>
        !type.IsAbstract &&
        (typeof(ControllerBase).IsAssignableFrom(type) ||
         type.IsDefined(typeof(ControllerAttribute), inherit: true) ||
         type.Name.EndsWith("Controller", StringComparison.Ordinal));

    private static string[] ControllersOutside(string featuresNamespace, IEnumerable<Type> types) =>
        [.. types.Where(type => IsController(type) && !IsAtOrBelow(type.Namespace, featuresNamespace))
            .Select(type => type.FullName!)
            .Order(StringComparer.Ordinal)];

    // Tests sit in Unit or Integration, then in folders that mirror the features.
    private static string[] WithoutTestFolder(IEnumerable<string?> server, IEnumerable<string?> tests)
    {
        var testNamespaces = tests.ToArray();

        bool HasTests(string feature) => TestKinds.Any(kind =>
            testNamespaces.Any(test => IsAtOrBelow(test, $"{Tests}.{kind}{feature[Features.Length..]}")));

        return [.. server.OfType<string>()
            .Where(name => IsAtOrBelow(name, Features) && !HasTests(name))
            .Distinct()
            .Order(StringComparer.Ordinal)];
    }

    // A name that only starts the same, such as Posts beside Post, does not count.
    private static bool IsAtOrBelow(string? name, string root) =>
        name == root || name?.StartsWith($"{root}.", StringComparison.Ordinal) == true;
}
