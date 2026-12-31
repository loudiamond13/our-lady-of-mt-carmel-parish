using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using OLMCP.Server.Shared.Email;
using Xunit;

namespace OLMCP.Server.Tests.Support;

// D-263: the "Coming soon" lock is off in every app under test, unless a test asks for something else.
public sealed class AppFactoryTests
{
    [Theory]
    [InlineData("Testing")]
    [InlineData("Production")]
    [InlineData("Development")]
    public async Task EveryAppUnderTestStartsWithTheLockOff(string environment)
    {
        await using var app = AppFactory.WithoutDatabase(environment);

        Assert.Equal("off", Lock(app));
    }

    [Fact]
    public async Task ATestCanGiveTheLockAnotherValue()
    {
        await using var app = AppFactory.WithoutDatabase(previewLock: "on");

        Assert.Equal("on", Lock(app));
    }

    [Fact]
    public async Task ATestCanLeaveTheLockSettingOut()
    {
        await using var app = AppFactory.WithoutDatabase("Production", previewLock: null);

        Assert.Null(Lock(app));
    }

    // MAIL-04: no app under test sends email, so none has the worker.
    [Theory]
    [InlineData("Testing")]
    [InlineData("Production")]
    [InlineData("Development")]
    public async Task NoAppUnderTestHasTheEmailWorker(string environment)
    {
        await using var app = AppFactory.WithoutDatabase(environment);
        await using var plain = Plain(environment);

        Assert.Empty(Workers(app));
        Assert.Empty(Workers(plain));
    }

    [Theory]
    [InlineData("Testing")]
    [InlineData("Production")]
    [InlineData("Development")]
    public async Task WithTheSwitchAnAppUnderTestHasOneEmailWorker(string environment)
    {
        await using var app = AppFactory.WithoutDatabase(environment, emailWorker: true);
        await using var plain = Plain(environment, emailWorker: true);

        Assert.Single(Workers(app));
        Assert.Single(Workers(plain));
    }

    // The owner's secrets name the development database.
    [Fact]
    public async Task NoAppUnderTestReadsTheOwnersSecrets()
    {
        // First, that the rule finds what a host in Development adds. The list is never built,
        // so no file is read.
        var added = new ConfigurationBuilder().AddUserSecrets<Program>(optional: true).Sources;
        Assert.Single(added.OfType<JsonConfigurationSource>(), TestApp.IsOwnersSecrets);
        await using var plain = Plain("Development");

        var configuration = (IConfigurationRoot)plain.Services.GetRequiredService<IConfiguration>();

        Assert.DoesNotContain(
            configuration.Providers.OfType<JsonConfigurationProvider>(),
            one => TestApp.IsOwnersSecrets((JsonConfigurationSource)one.Source));
    }

    // Started as some tests do it, with the class itself and no database.
    private static TestApp Plain(string environment, bool emailWorker = false) =>
        new(builder =>
        {
            builder.UseEnvironment(environment);
            builder.UseWebRoot(AppFactory.EmptyWebRoot());
            builder.UseSetting("ConnectionStrings:AppDb", "");
        })
        {
            RunEmailWorker = emailWorker,
        };

    private static IEnumerable<EmailWorker> Workers(WebApplicationFactory<Program> app) =>
        app.Services.GetServices<IHostedService>().OfType<EmailWorker>();

    private static string? Lock(AppFactory app) => app.Services.GetRequiredService<IConfiguration>()["Preview:Lock"];
}
