using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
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

    private static string? Lock(AppFactory app) => app.Services.GetRequiredService<IConfiguration>()["Preview:Lock"];
}
