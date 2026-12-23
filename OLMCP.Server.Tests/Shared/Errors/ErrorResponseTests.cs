using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using OLMCP.Server.Shared.Errors;
using OLMCP.Server.Tests.Support;
using OLMCP.Server.Tests.Support.Planted;
using Xunit;

namespace OLMCP.Server.Tests.Errors;

public sealed class ErrorResponseTests
{
    // HSTS skips localhost, so the tests use a made-up host.
    private const string Site = "https://parish.example.test";
    private const string Errors = Site + "/api/v1/planted-errors/";

    // Letters and digits without the ones that look alike.
    private const string Reference = "^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10}$";

    private static readonly string[] Fields = ["detail", "referenceId", "status", "title", "type"];

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    private static string ServerErrorText(string reference) =>
        "Something went wrong on our side. Please try again. If it keeps happening, "
        + $"contact the parish office and give this reference: {reference}.";

    [Fact]
    public void TheApprovedTextsAreWordForWord()
    {
        Assert.Equal(ServerErrorText("ABC"), ErrorMessages.ServerError("ABC"));
        Assert.Equal(
            "Someone else changed this while you were editing. Your changes were not saved. "
            + "Reload to see the latest version, then make your changes again.",
            ErrorMessages.SaveConflict);
    }

    [Theory]
    [InlineData("Testing")]
    [InlineData("Production")]
    public async Task AServerErrorShowsTheApprovedTextAndAReference(string environment)
    {
        await using var app = App(environment);
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + "throws", Cancel);

        await AssertServerError(response);
    }

    [Theory]
    [InlineData("throws")]
    [InlineData("answers")]
    [InlineData("twice/1")]
    public async Task EveryServerErrorInProductionLooksTheSame(string action)
    {
        await using var app = App("Production");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + action, Cancel);

        var reference = await AssertServerError(response);
        Assert.Single(app.Logs.Entries, entry => entry.Level >= LogLevel.Error && entry.Message.Contains(reference, StringComparison.Ordinal));
    }

    [Fact]
    public async Task ARequestThatAsksForPlainTextStillGetsTheReference()
    {
        await using var app = App("Production");
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, Errors + "throws");
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("text/plain"));

        using var response = await client.SendAsync(request, Cancel);

        await AssertServerError(response);
    }

    [Theory]
    [InlineData("throws")]
    [InlineData("answers")]
    [InlineData("twice/1")]
    [InlineData("too-large")]
    public async Task AnErrorAnswerCarriesTheSecurityHeaders(string action)
    {
        await using var app = App("Production");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + action, Cancel);

        Assert.True(response.StatusCode >= HttpStatusCode.BadRequest);
        Assert.Contains("default-src 'none'", Header(response, "Content-Security-Policy"), StringComparison.Ordinal);
        Assert.Equal("nosniff", Header(response, "X-Content-Type-Options"));
        Assert.Equal("no-referrer", Header(response, "Referrer-Policy"));
        Assert.Equal("max-age=86400", Header(response, "Strict-Transport-Security"));
        Assert.Null(Header(response, "Server"));
    }

    [Fact]
    public async Task TwoErrorsGiveTwoReferences()
    {
        await using var app = App("Production");
        using var client = app.CreateClient();

        using var first = await client.GetAsync(Errors + "throws", Cancel);
        using var second = await client.GetAsync(Errors + "throws", Cancel);

        Assert.NotEqual(await AssertServerError(first), await AssertServerError(second));
    }

    [Fact]
    public async Task TheReferenceIsInTheLogBesideTheFullError()
    {
        await using var app = App("Production");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + "throws", Cancel);
        var reference = await AssertServerError(response);

        // One entry for one error: the framework adds none of its own without the reference.
        var entry = Assert.Single(app.Logs.Entries, logged => logged.Level >= LogLevel.Error);
        Assert.Contains(reference, entry.Message, StringComparison.Ordinal);
        Assert.IsType<InvalidOperationException>(entry.Error);
        Assert.Contains(PlantedErrorController.PlantedText, entry.Error.ToString(), StringComparison.Ordinal);
        Assert.Contains(nameof(PlantedErrorController.Throws), entry.Error.StackTrace, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("Testing", "{\"text\": \"planted-value\", ")]
    [InlineData("Production", "{\"text\": \"planted-value\", ")]
    [InlineData("Production", "{\"text\": \"planted-value\", \"count\": \"planted-value\"}")]
    [InlineData("Production", "planted-value")]
    public async Task BrokenJsonGives400WithNoParserDetail(string environment, string body)
    {
        await using var app = App(environment);
        using var client = app.CreateClient();
        using var content = new StringContent(body, Encoding.UTF8, "application/json");

        using var response = await client.PostAsync(Errors + "read", content, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var answer = await response.Content.ReadAsStringAsync(Cancel);
        foreach (var detail in new[] { "LineNumber", "BytePosition", "JsonException", "System.", "invalid", "planted-value", "traceId", "referenceId" })
        {
            Assert.DoesNotContain(detail, answer, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task ABadRequestKeepsItsOwnStatus()
    {
        await using var app = App("Production");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + "too-large", Cancel);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync(Cancel);
        Assert.DoesNotContain("planted", body, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("Something went wrong", body, StringComparison.Ordinal);
        Assert.DoesNotContain("referenceId", body, StringComparison.Ordinal);
        Assert.DoesNotContain(app.Logs.Entries, entry => entry.Level >= LogLevel.Error);
    }

    [Fact]
    public async Task AnUnknownApiPathCarriesNoTraceAndNoReference()
    {
        await using var app = App("Production");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Site + "/api/v1/nothing", Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var fields = await ReadFields(response);
        Assert.DoesNotContain("traceId", fields.Keys);
        Assert.DoesNotContain("referenceId", fields.Keys);
    }

    // The framework's own error page stays in Development.
    [Fact]
    public async Task DevelopmentShowsTheErrorItself()
    {
        await using var app = App("Development");
        using var client = app.CreateClient();

        using var response = await client.GetAsync(Errors + "throws", Cancel);

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync(Cancel);
        Assert.Contains(PlantedErrorController.PlantedText, body, StringComparison.Ordinal);
        Assert.DoesNotContain("Something went wrong", body, StringComparison.Ordinal);
    }

    private static AppFactory App(string environment) => AppFactory.WithoutDatabase(environment, planted: true);

    // Checks the whole answer and returns its reference.
    private static async Task<string> AssertServerError(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var fields = await ReadFields(response);
        Assert.Equal(Fields, fields.Keys.Order(StringComparer.Ordinal));
        var reference = fields["referenceId"];
        Assert.Matches(Reference, reference);
        Assert.Equal(ServerErrorText(reference), fields["detail"]);
        var body = await response.Content.ReadAsStringAsync(Cancel);
        foreach (var inside in new[] { "planted", "Exception", "   at ", "OLMCP" })
        {
            Assert.DoesNotContain(inside, body, StringComparison.OrdinalIgnoreCase);
        }

        return reference;
    }

    // The top fields of a JSON answer, as text.
    private static async Task<Dictionary<string, string>> ReadFields(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(Cancel));
        return json.RootElement.EnumerateObject().ToDictionary(field => field.Name, field => field.Value.ToString());
    }

    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) ? string.Join(", ", values) : null;
}
