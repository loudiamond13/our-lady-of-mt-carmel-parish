using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.StaticAssets;
using Microsoft.Extensions.DependencyInjection;
using OLMCP.Server.Tests.Support;
using OLMCP.Server.Tests.Support.Planted;
using Xunit;

namespace OLMCP.Server.Tests.Security;

public sealed class EndpointPolicyTests
{
    // Everything that anyone may call, besides the static files. A new public route needs a line here, for each method.
    private static readonly string[] PublicRoutes =
        [
            "ANY /api/{**path}", "ANY /health",
            "GET {*path:file}", "GET {*path:nonfile}", "HEAD {*path:file}", "HEAD {*path:nonfile}",
        ];

    // The access rules that an endpoint may name (D-71). A new rule needs a line here.
    private static readonly string[] AccessRules = ["ApiDescription"];

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("Testing")]
    [InlineData("Development")]
    public void EveryEndpointOfTheAppDeclaresItsAccess(string environment)
    {
        using var app = AppFactory.WithoutDatabase(environment);

        Assert.Empty(Undeclared(Endpoints(app)));
    }

    // The lock stands before routing, so it adds no route.
    [Theory]
    [InlineData("Testing", "off")]
    [InlineData("Development", "off")]
    [InlineData("Testing", null)]
    [InlineData("Development", "on")]
    public void ThePublicRoutesAreExactlyTheListedOnes(string environment, string? previewLock)
    {
        using var app = AppFactory.WithoutDatabase(environment, previewLock: previewLock);

        Assert.Equal(PublicRoutes, Public(Endpoints(app)));
    }

    [Fact]
    public void InDevelopmentTheApiDescriptionIsCheckedToo()
    {
        using var app = AppFactory.WithoutDatabase("Development");

        Assert.Contains("/openapi/{documentName}.json", Endpoints(app).Endpoints.Select(Route));
    }

    // Sorted by route. With the planted rule allowed, the action that names it is not listed.
    [Fact]
    public void PlantedActionsWithoutADeclaredAccessAreReported()
    {
        using var app = AppFactory.WithoutDatabase(planted: true);

        Assert.Equal(
            [
                "GET api/v1/planted/bare", "GET api/v1/planted/open", "GET api/v1/planted/roles",
                "GET api/v1/planted/undeclared", "POST api/v1/planted/open",
            ],
            Undeclared(Endpoints(app), PlantedAccessController.Policy));
    }

    [Fact]
    public void AnOpenMethodBesideAPublicOneIsReported()
    {
        using var app = AppFactory.WithoutDatabase(planted: true);

        var undeclared = Undeclared(Endpoints(app), publicRoutes: [.. PublicRoutes, "GET api/v1/planted/open"]);

        Assert.DoesNotContain("GET api/v1/planted/open", undeclared);
        Assert.Contains("POST api/v1/planted/open", undeclared);
    }

    [Fact]
    public void AnActionWithARuleThatIsNotListedIsReported()
    {
        using var app = AppFactory.WithoutDatabase(planted: true);

        Assert.Contains("GET api/v1/planted/named", Undeclared(Endpoints(app)));
    }

    [Theory]
    [InlineData("undeclared")]
    [InlineData("bare")]
    [InlineData("roles")]
    public async Task AnUndeclaredActionIsRefusedWith401(string action)
    {
        await using var app = AppFactory.WithoutDatabase(planted: true);
        using var client = app.CreateClient();

        using var response = await client.GetAsync($"/api/v1/planted/{action}", Cancel);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ARouteBesideTheCatchAllKeepsItsOwnAnswer()
    {
        await using var app = AppFactory.WithoutDatabase(planted: true);
        using var client = app.CreateClient();

        using var real = await client.GetAsync("/api/v1/planted/named", Cancel);
        using var unknown = await client.GetAsync("/api/v1/planted/nothing", Cancel);

        Assert.Equal(HttpStatusCode.OK, real.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Equal("application/problem+json", unknown.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task RequestsAtTheSameTimeDoNotOpenARefusedAction()
    {
        await using var app = AppFactory.WithoutDatabase(planted: true);
        using var client = app.CreateClient();

        var responses = await Task.WhenAll(Enumerable.Range(0, 20)
            .Select(i => client.GetAsync(i % 2 == 0 ? "/api/v1/planted/named" : "/api/v1/planted/undeclared", Cancel)));

        for (var i = 0; i < responses.Length; i++)
        {
            using var response = responses[i];
            Assert.Equal(i % 2 == 0 ? HttpStatusCode.OK : HttpStatusCode.Unauthorized, response.StatusCode);
        }
    }

    [Fact]
    public void EveryControllerRouteStartsWithApiV1()
    {
        using var app = AppFactory.WithoutDatabase();

        Assert.Empty(OutsideApiV1(Endpoints(app)));
    }

    [Fact]
    public void APlantedControllerOutsideApiV1IsReported()
    {
        using var app = AppFactory.WithoutDatabase(planted: true);

        Assert.Equal(["GET api/v10/planted"], OutsideApiV1(Endpoints(app)));
    }

    // Calls that are neither public on purpose nor tied to a listed rule.
    internal static string[] Undeclared(EndpointDataSource source, string? alsoAllowed = null, string[]? publicRoutes = null) =>
        [.. Sorted(source.Endpoints.Where(endpoint => !IsStaticFile(endpoint)
            && !IsOpen(endpoint) && !NamesListedRules(endpoint, alsoAllowed)))
            .Union(Public(source).Except(publicRoutes ?? PublicRoutes)).Order(StringComparer.Ordinal)];

    // The routes that anyone may call, static files aside.
    internal static string[] Public(EndpointDataSource source) =>
        Sorted(source.Endpoints.Where(endpoint => !IsStaticFile(endpoint) && IsOpen(endpoint)));

    internal static string[] OutsideApiV1(EndpointDataSource source) => Sorted(source.Endpoints.Where(endpoint =>
        endpoint.Metadata.GetMetadata<ControllerActionDescriptor>() is not null
        && !Route(endpoint).StartsWith("api/v1/", StringComparison.Ordinal)));

    // Allowing everyone wins over any policy on the same endpoint.
    private static bool IsOpen(Endpoint endpoint) => endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null;

    // A bare Authorize, or one with roles only, names no rule.
    private static bool NamesListedRules(Endpoint endpoint, string? alsoAllowed)
    {
        var rules = endpoint.Metadata.GetOrderedMetadata<IAuthorizeData>()
            .Select(data => data.Policy).Where(rule => !string.IsNullOrWhiteSpace(rule)).ToList();
        return rules.Count > 0 && rules.TrueForAll(rule => AccessRules.Contains(rule) || rule == alsoAllowed);
    }

    private static bool IsStaticFile(Endpoint endpoint) => endpoint.Metadata.GetMetadata<StaticAssetDescriptor>() is not null;

    private static string[] Sorted(IEnumerable<Endpoint> endpoints) =>
        [.. endpoints.SelectMany(Calls).Distinct().Order(StringComparer.Ordinal)];

    private static EndpointDataSource Endpoints(AppFactory app) => app.Services.GetRequiredService<EndpointDataSource>();

    // One entry for each method, because access can differ between them. An endpoint without a method answers to any.
    private static IEnumerable<string> Calls(Endpoint endpoint)
    {
        var methods = endpoint.Metadata.GetMetadata<IHttpMethodMetadata>()?.HttpMethods ?? [];
        return (methods.Count > 0 ? methods : ["ANY"]).Select(method => $"{method} {Route(endpoint)}");
    }

    private static string Route(Endpoint endpoint) =>
        (endpoint as RouteEndpoint)?.RoutePattern.RawText ?? endpoint.DisplayName ?? "";
}
