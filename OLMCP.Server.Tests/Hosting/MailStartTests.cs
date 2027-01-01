using System.Net;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Hosting;

// The start of the app with mail settings. No database, so that the start is all that counts.
public sealed class MailStartTests
{
    private const string Elsewhere = "planted-mail.example.test";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("Testing")]
    [InlineData("Development")]
    public async Task AMailServerOnAnotherMachineStopsTheStartBeforeTheLiveSite(string environment)
    {
        await using var app = App(environment, ("Mail:Host", Elsewhere));

        // Which error the test host reports depends on timing. The log does not.
        var error = Record.Exception(() => app.CreateClient());

        Assert.NotNull(error);
        var lines = app.LogFiles.Lines();
        var fatal = Assert.Single(lines.Select(Entry), entry => Text(entry, "@l") == "Fatal");
        Assert.Contains("Mail:Host", Text(fatal, "@x"), StringComparison.Ordinal);
        Assert.DoesNotContain(lines, line => line.Contains(Elsewhere, StringComparison.OrdinalIgnoreCase));
    }

    [Theory]
    [InlineData("Testing")]
    [InlineData("Development")]
    public async Task AMailServerOnTheSameMachineLetsTheAppStartBeforeTheLiveSite(string environment)
    {
        await using var app = App(
            environment,
            ("Mail:Host", "localhost"),
            ("Mail:Port", "1025"),
            ("Mail:Security", "none"),
            ("Mail:From", "no-reply@example.test"));

        await AssertAnswers(app);

        Assert.True(app.Services.GetService<MailSettings>()?.MaySend);
    }

    [Theory]
    [InlineData(Elsewhere, null)]
    [InlineData(Elsewhere, "yes")]
    [InlineData(null, "yes")]
    public async Task OnProductionNoMailSettingStopsTheStart(string? host, string? live)
    {
        await using var app = App("Production", ("Mail:Host", host), ("Mail:LiveSite", live));

        await AssertAnswers(app);

        // Nothing else is set, so emails wait.
        var settings = app.Services.GetService<MailSettings>();
        Assert.NotNull(settings);
        Assert.False(settings.MaySend);
    }

    private static AppFactory App(string environment, params (string Key, string? Value)[] settings) =>
        AppFactory.WithoutDatabase(
            environment,
            settings: settings.Where(set => set.Value is not null).ToDictionary(set => set.Key, set => set.Value!));

    private static async Task AssertAnswers(AppFactory app)
    {
        using var client = app.CreateClient();
        using var answer = await client.GetAsync("/api/v1/nothing", Cancel);
        Assert.Equal(HttpStatusCode.NotFound, answer.StatusCode);
    }

    private static JsonElement Entry(string line)
    {
        using var json = JsonDocument.Parse(line);
        return json.RootElement.Clone();
    }

    private static string Text(JsonElement entry, string field) =>
        entry.TryGetProperty(field, out var value) ? value.ToString() : "";
}
