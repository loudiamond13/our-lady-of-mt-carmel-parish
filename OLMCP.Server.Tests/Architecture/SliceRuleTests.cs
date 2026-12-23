using Xunit;
using ArchLoader = ArchUnitNET.Loader.ArchLoader;
using CompiledCode = ArchUnitNET.Domain.Architecture;

namespace OLMCP.Server.Tests.Architecture;

public sealed class SliceRuleTests
{
    private const string Server = "OLMCP.Server";
    private const string Features = $"{Server}.Features";
    private const string Tests = $"{Server}.Tests";
    private const string Planted = $"{Tests}.Architecture.PlantedSlices";

    // Read once. The rules only look at compiled code.
    private static readonly CompiledCode Code = new ArchLoader()
        .LoadAssemblies(typeof(Program).Assembly, typeof(SliceRuleTests).Assembly)
        .Build();

    [Fact]
    public void APlantedSliceThatUsesAnotherIsCaught()
    {
        Assert.Equal(["Post", "Posts"], SliceNames(Planted));
        Assert.False(SlicesStayApart(Planted));
    }

    [Fact]
    public void NoServerFeatureUsesAnother() => Assert.True(SlicesStayApart(Features));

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

    // Stand-ins for the failing test run: none of these judges anything.
    private static string[] SliceNames(string featuresNamespace) => [];

    private static bool SlicesStayApart(string featuresNamespace) => true;

    private static bool StaysOutOf(string featuresNamespace, params string[] namespaces) => true;

    private static bool IsController(Type type) => false;

    private static string[] ControllersOutside(string featuresNamespace, IEnumerable<Type> types) => [];

    private static string[] WithoutTestFolder(IEnumerable<string?> server, IEnumerable<string?> tests) => [];
}
