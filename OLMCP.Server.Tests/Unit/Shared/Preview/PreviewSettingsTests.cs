using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting.Internal;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Shared.Preview;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Preview;

public sealed class PreviewSettingsTests
{
    // Made up for these tests. It opens nothing.
    private const string Code = "AAAAA-BBBBB-CCCCC-DDDDD";

    private static readonly string[] Environments = ["Development", "Production", "Testing"];

    private readonly FakeTimeProvider time = new(new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero));

    public static MatrixTheoryData<string, string?> ValuesThatKeepItOn => new(
        Environments,
        ["false", "0", " ", "of", "offf", "off ", " off", "Off", "OFF", "no", "on", "true"]);

    [Theory]
    [InlineData("Development")]
    [InlineData("Production")]
    [InlineData("Testing")]
    public void TheValueOffSwitchesTheLockOff(string environment) =>
        Assert.False(Read(environment, "off").Locked);

    [Theory]
    [MemberData(nameof(ValuesThatKeepItOn))]
    public void AnyOtherValueLeavesTheLockOn(string environment, string? value) =>
        Assert.True(Read(environment, value).Locked);

    [Theory]
    [InlineData("Development", null, false)]
    [InlineData("Development", "", false)]
    [InlineData("Production", null, true)]
    [InlineData("Production", "", true)]
    [InlineData("Testing", null, true)]
    [InlineData("Testing", "", true)]
    public void WithNothingSetTheLockIsOffInDevelopmentOnly(string environment, string? value, bool locked) =>
        Assert.Equal(locked, Read(environment, value).Locked);

    [Fact]
    public void AValidCodeGivesAPass()
    {
        var pass = Read("Production", null, Code).Pass;

        Assert.NotNull(pass);
        Assert.True(pass.IsCode(Code));
    }

    [Fact]
    public void SpacesAndDashesInTheSettingDoNotChangeTheCode()
    {
        var pass = Read("Production", null, Code).Pass;
        var written = Read("Production", null, " " + Code.Replace('-', ' ') + " ").Pass;

        Assert.NotNull(pass);
        Assert.NotNull(written);
        Assert.True(written.IsValid(pass.Issue()));
    }

    [Fact]
    public void WithoutAValidCodeTheLockStaysOnAndNothingCanMakeAPass()
    {
        foreach (var code in new[] { null, "", " ", "off", Code[..^1], Code + "D" })
        {
            var settings = Read("Production", null, code);

            Assert.True(settings.Locked);
            Assert.Null(settings.Pass);
        }
    }

    [Fact]
    public void ItsTextFormShowsNoCode()
    {
        var text = Read("Production", null, Code).ToString()!;
        var plain = Code.Replace("-", "", StringComparison.Ordinal);

        Assert.False(text.Contains(Code, StringComparison.OrdinalIgnoreCase), "The text form shows the code.");
        Assert.False(text.Contains(plain, StringComparison.OrdinalIgnoreCase), "The text form shows the code.");
    }

    // The setting names of Plan 06. A null value is left out, as on a fresh host.
    private PreviewSettings Read(string environment, string? lockValue, string? code = null)
    {
        var values = new Dictionary<string, string?>();
        if (lockValue is not null)
        {
            values["Preview:Lock"] = lockValue;
        }

        if (code is not null)
        {
            values["Preview:Code"] = code;
        }

        return PreviewSettings.Read(
            new ConfigurationBuilder().AddInMemoryCollection(values).Build(),
            new HostingEnvironment { EnvironmentName = environment },
            time);
    }
}
