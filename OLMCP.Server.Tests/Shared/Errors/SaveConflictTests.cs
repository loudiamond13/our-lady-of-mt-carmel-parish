using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using OLMCP.Server.Tests.Support;
using OLMCP.Server.Tests.Support.Planted;
using Xunit;

namespace OLMCP.Server.Tests.Errors;

public sealed class SaveConflictTests(SampleNotesDatabase sample) : IClassFixture<SampleNotesDatabase>
{
    private const string Notes = "/api/v1/sample-notes";

    private const string ConflictText =
        "Someone else changed this while you were editing. Your changes were not saved. "
        + "Reload to see the latest version, then make your changes again.";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("Production")]
    [InlineData("Development")]
    public async Task TheSecondSaveGets409AndTheFirstStays(string environment)
    {
        await using var app = App(environment);
        using var client = app.CreateClient();
        var loaded = await AddAsync(client, "start");

        using var first = await SaveAsync(client, loaded, "first person");
        using var second = await SaveAsync(client, loaded, "second person");

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        await AssertConflict(second);
        Assert.Equal("first person", (await LoadAsync(client, loaded.Id)).Text);
    }

    [Fact]
    public async Task AfterAReloadTheSecondPersonCanSaveAndSaveAgain()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var loaded = await AddAsync(client, "start");
        using var first = await SaveAsync(client, loaded, "first person");
        using var refused = await SaveAsync(client, loaded, "second person");
        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);

        using var again = await SaveAsync(client, await LoadAsync(client, loaded.Id), "second person");
        Assert.Equal(HttpStatusCode.OK, again.StatusCode);
        // The answer holds the new version, so the next save needs no reload.
        using var next = await SaveAsync(client, await ReadAsync(again), "second person, once more");

        Assert.Equal(HttpStatusCode.OK, next.StatusCode);
        Assert.Equal("second person, once more", (await LoadAsync(client, loaded.Id)).Text);
    }

    [Fact]
    public async Task OfTwoSavesAtTheSameMomentExactlyOneSucceeds()
    {
        await using var app = App("Production");
        using var client = app.CreateClient();

        for (var repeat = 0; repeat < 10; repeat++)
        {
            var loaded = await AddAsync(client, "start");

            var answers = await Task.WhenAll(
                SaveAsync(client, loaded, "one", together: true),
                SaveAsync(client, loaded, "two", together: true));
            using var one = answers[0];
            using var two = answers[1];

            Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], answers.Select(answer => answer.StatusCode).Order());
            var winner = one.StatusCode == HttpStatusCode.OK ? "one" : "two";
            Assert.Equal(winner, (await LoadAsync(client, loaded.Id)).Text);
        }
    }

    [Fact]
    public async Task TheSameOldSaveSentTwiceGets409BothTimes()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var loaded = await AddAsync(client, "start");
        using var first = await SaveAsync(client, loaded, "first person");

        using var once = await SaveAsync(client, loaded, "second person");
        using var twice = await SaveAsync(client, loaded, "second person");

        await AssertConflict(once);
        await AssertConflict(twice);
        Assert.Equal("first person", (await LoadAsync(client, loaded.Id)).Text);
    }

    // With nothing changed in the text, the version still has to be checked.
    [Fact]
    public async Task AnOldSaveWithTheStoredTextIsRefusedToo()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var loaded = await AddAsync(client, "start");
        using var first = await SaveAsync(client, loaded, "the same words");

        using var sentAgain = await SaveAsync(client, loaded, "the same words");

        await AssertConflict(sentAgain);
    }

    // The version is compared as bytes.
    [Fact]
    public async Task AVersionThatWasNeverGivenIsRefused()
    {
        await using var app = App();
        using var client = app.CreateClient();
        var loaded = await AddAsync(client, "start");

        using var response = await SaveAsync(client, loaded with { Version = new byte[8] }, "guessed");

        await AssertConflict(response);
        Assert.Equal("start", (await LoadAsync(client, loaded.Id)).Text);
    }

    [Theory]
    [InlineData("""{"text":"changed"}""")]
    [InlineData("""{"text":"changed","version":null}""")]
    [InlineData("""{"text":"changed","version":""}""")]
    [InlineData("""{"text":"changed","version":"not base64!"}""")]
    [InlineData("""{"text":"changed","version":"AAAA"}""")]
    public async Task ASaveWithoutAUsableVersionGets400(string body)
    {
        await using var app = App();
        using var client = app.CreateClient();
        var loaded = await AddAsync(client, "start");
        using var content = new StringContent(body, Encoding.UTF8, "application/json");

        using var response = await client.PutAsync($"{Notes}/{loaded.Id}", content, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("start", (await LoadAsync(client, loaded.Id)).Text);
    }

    private AppFactory App(string environment = "Testing") => new(sample.Main.Name, sample.Main.ConnectionString)
    {
        EnvironmentName = environment,
        WithPlantedEndpoints = true,
        SampleNotesConnection = sample.ConnectionString,
    };

    private static async Task<SampleNoteAnswer> AddAsync(HttpClient client, string text)
    {
        using var response = await client.PostAsJsonAsync(Notes, new SampleNoteText(text), Cancel);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await ReadAsync(response);
    }

    private static async Task<SampleNoteAnswer> LoadAsync(HttpClient client, int id) =>
        (await client.GetFromJsonAsync<SampleNoteAnswer>($"{Notes}/{id}", Cancel))!;

    private static Task<HttpResponseMessage> SaveAsync(
        HttpClient client, SampleNoteAnswer loaded, string text, bool together = false) =>
        client.PutAsJsonAsync($"{Notes}/{loaded.Id}?together={together}", new SampleNoteEdit(text, loaded.Version), Cancel);

    private static async Task<SampleNoteAnswer> ReadAsync(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<SampleNoteAnswer>(Cancel))!;

    // Checks the whole answer: the approved text, and no table, key or user.
    private static async Task AssertConflict(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var body = await response.Content.ReadAsStringAsync(Cancel);
        using var json = JsonDocument.Parse(body);
        Assert.Equal(
            ["detail", "referenceId", "status", "title", "type"],
            json.RootElement.EnumerateObject().Select(field => field.Name).Order(StringComparer.Ordinal));
        Assert.Equal(ConflictText, json.RootElement.GetProperty("detail").GetString());
        Assert.Equal("Conflict", json.RootElement.GetProperty("title").GetString());
        foreach (var inside in new[] { "SampleNote", "Notes", "OLMCP", "UPDATE", "Version\"", "Exception", "traceId" })
        {
            Assert.DoesNotContain(inside, body, StringComparison.Ordinal);
        }
    }
}
