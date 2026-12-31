using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting.Internal;
using OLMCP.Server.Shared.Email;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Email;

public sealed class MailSettingsTests
{
    private const string Elsewhere = "mail.example.test";

    // Made at run time, so no file holds it.
    private static readonly string MadeUp = "planted-" + Guid.NewGuid().ToString("N")[..12];

    [Theory]
    [InlineData("Development", null)]
    [InlineData("Development", "yes")]
    [InlineData("Testing", null)]
    [InlineData("Testing", "yes")]
    [InlineData("Staging", "yes")]
    public void OutsideTheLiveSiteTheStartIsRefusedForAnotherMachine(string environment, string? live)
    {
        var values = Complete();
        values["Mail:LiveSite"] = live;

        var refusal = Assert.Throws<MailSettingsException>(() => Read(environment, values));

        Assert.Contains("Mail:Host", refusal.Message, StringComparison.Ordinal);
        AssertHoldsNoValue(refusal.ToString(), values);
    }

    [Theory]
    [InlineData("127.example.test")]
    [InlineData("localhost.example.test")]
    [InlineData("0.0.0.0")]
    [InlineData("127.1")]
    [InlineData("127.0.0.256")]
    [InlineData("127.0.0.01")]
    [InlineData("127.0.0.1.example.test")]
    [InlineData("127.0.0.1:25")]
    [InlineData("::")]
    [InlineData("192.0.2.1")]
    [InlineData("localhost.")]
    [InlineData(" localhost")]
    public void ALookAlikeOfTheSameMachineCountsAsAnotherMachine(string host) =>
        Assert.Throws<MailSettingsException>(() => Read("Development", Complete(host)));

    [Theory]
    [InlineData("Development", "localhost")]
    [InlineData("Development", "127.0.0.1")]
    [InlineData("Development", "127.10.20.30")]
    [InlineData("Development", "::1")]
    [InlineData("Development", "[::1]")]
    [InlineData("Testing", "localhost")]
    [InlineData("Testing", "127.0.0.1")]
    public void OutsideTheLiveSiteTheSameMachineMayBeSentToWithoutTls(string environment, string host)
    {
        var settings = Read(environment, SameMachine(host));

        Assert.True(settings.MaySend, settings.WhyNot);
        Assert.Null(settings.WhyNot);
        Assert.Equal(host, settings.Server.Host);
        Assert.Equal(1025, settings.Server.Port);
        Assert.Equal(MailSecurity.None, settings.Server.Security);
        Assert.Null(settings.Server.User);
        Assert.Null(settings.Server.Password);
        Assert.Equal("no-reply@example.test", settings.Server.From);
    }

    [Theory]
    [InlineData("Development", null, null)]
    [InlineData("Development", "", "yes")]
    [InlineData("Testing", null, "yes")]
    [InlineData("Testing", " ", null)]
    public void OutsideTheLiveSiteWithoutAServerTheAppStartsAndEmailsWait(string environment, string? host, string? live)
    {
        var values = Complete(host);
        values["Mail:LiveSite"] = live;

        var settings = Read(environment, values);

        AssertWaits(settings, "Mail:Host", values);
    }

    [Theory]
    [InlineData(null, Elsewhere)]
    [InlineData("", Elsewhere)]
    [InlineData("Yes", Elsewhere)]
    [InlineData("YES", Elsewhere)]
    [InlineData("true", Elsewhere)]
    [InlineData(" yes ", Elsewhere)]
    [InlineData("planted-live", Elsewhere)]
    [InlineData(null, "localhost")]
    [InlineData("true", "localhost")]
    [InlineData(null, null)]
    public void ARunThatIsNotMarkedAsTheLiveSiteSendsNothing(string? live, string? host)
    {
        var values = Complete(host);
        values["Mail:LiveSite"] = live;

        var settings = Read("Production", values);

        AssertWaits(settings, "Mail:LiveSite", values);
    }

    [Theory]
    [InlineData("starttls", "StartTls", "587")]
    [InlineData("tls", "Tls", "465")]
    [InlineData("starttls", "StartTls", "1")]
    [InlineData("starttls", "StartTls", "65535")]
    public void TheLiveSiteMaySendToAnotherMachineWithTls(string security, string mode, string port)
    {
        var values = Live();
        values["Mail:Security"] = security;
        values["Mail:Port"] = port;

        var settings = Read("Production", values);

        Assert.True(settings.MaySend, settings.WhyNot);
        Assert.Null(settings.WhyNot);
        Assert.Equal(Elsewhere, settings.Server.Host);
        Assert.Equal(int.Parse(port, System.Globalization.CultureInfo.InvariantCulture), settings.Server.Port);
        Assert.Equal(mode, settings.Server.Security.ToString());
        Assert.Equal("sender@example.test", settings.Server.User);
        Assert.Equal(MadeUp, settings.Server.Password);
        Assert.Equal("no-reply@example.test", settings.Server.From);
    }

    [Fact]
    public void AServerThatAsksForNoSignInNeedsNoUser()
    {
        var values = Live();
        values.Remove("Mail:User");
        values.Remove("Mail:Password");

        var settings = Read("Production", values);

        Assert.True(settings.MaySend, settings.WhyNot);
        Assert.Null(settings.Server.User);
    }

    [Fact]
    public void TheLiveSiteMaySendToTheSameMachineWithoutTls()
    {
        var values = SameMachine("localhost");
        values["Mail:LiveSite"] = "yes";

        var settings = Read("Production", values);

        Assert.True(settings.MaySend, settings.WhyNot);
        Assert.Equal(MailSecurity.None, settings.Server.Security);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("none")]
    [InlineData("None")]
    [InlineData("StartTls")]
    [InlineData("planted-security")]
    public void AnotherMachineIsNeverSentToWithoutTls(string? security)
    {
        var values = Live();
        values["Mail:Security"] = security;

        var settings = Read("Production", values);

        AssertWaits(settings, "Mail:Security", values);
    }

    [Theory]
    [InlineData("Mail:Host", null)]
    [InlineData("Mail:Host", "")]
    [InlineData("Mail:Host", "smtp://mail.example.test")]
    [InlineData("Mail:Host", "mail.example.test:587")]
    [InlineData("Mail:Host", "planted host")]
    [InlineData("Mail:Port", null)]
    [InlineData("Mail:Port", "")]
    [InlineData("Mail:Port", "0")]
    [InlineData("Mail:Port", "-1")]
    [InlineData("Mail:Port", "65536")]
    [InlineData("Mail:Port", " 587")]
    [InlineData("Mail:Port", "planted-port")]
    [InlineData("Mail:From", null)]
    [InlineData("Mail:From", "")]
    [InlineData("Mail:From", "planted-sender")]
    [InlineData("Mail:From", "planted@")]
    [InlineData("Mail:From", "Planted <no-reply@example.test>")]
    [InlineData("Mail:From", "one@example.test,two@example.test")]
    [InlineData("Mail:From", " no-reply@example.test")]
    [InlineData("Mail:From", "no-reply.@example.test")]
    [InlineData("Mail:User", null)]
    [InlineData("Mail:Password", null)]
    [InlineData("Mail:Password", "")]
    public void TheLiveSiteWaitsAndNamesTheSettingThatIsMissingOrWrong(string setting, string? value)
    {
        var values = Live();
        values[setting] = value;

        var settings = Read("Production", values);

        AssertWaits(settings, setting, values);
    }

    [Fact]
    public void ItsTextFormShowsNoValue()
    {
        var values = Live();
        values["Mail:Host"] = "planted-host.example.test";
        values["Mail:Port"] = "2525";
        values["Mail:From"] = "planted-from@example.test";

        var settings = Read("Production", values);

        Assert.True(settings.MaySend, settings.WhyNot);
        AssertHoldsNoValue(settings.ToString()!, values);
        AssertHoldsNoValue(settings.Server.ToString()!, values);
    }

    // A complete and correct set for another machine. A test changes what it is about.
    private static Dictionary<string, string?> Complete(string? host = Elsewhere) => new()
    {
        ["Mail:Host"] = host,
        ["Mail:Port"] = "587",
        ["Mail:Security"] = "starttls",
        ["Mail:User"] = "sender@example.test",
        ["Mail:Password"] = MadeUp,
        ["Mail:From"] = "no-reply@example.test",
    };

    private static Dictionary<string, string?> Live()
    {
        var values = Complete();
        values["Mail:LiveSite"] = "yes";
        return values;
    }

    // The test inbox: no TLS and no sign-in.
    private static Dictionary<string, string?> SameMachine(string host) => new()
    {
        ["Mail:Host"] = host,
        ["Mail:Port"] = "1025",
        ["Mail:Security"] = "none",
        ["Mail:From"] = "no-reply@example.test",
    };

    private static void AssertWaits(MailSettings settings, string named, Dictionary<string, string?> values)
    {
        Assert.False(settings.MaySend);
        Assert.Null(settings.Server);
        Assert.NotNull(settings.WhyNot);
        Assert.Contains(named, settings.WhyNot, StringComparison.Ordinal);
        AssertHoldsNoValue(settings.WhyNot, values);
    }

    // Very short values, such as a port of one digit or "yes", can stand in any sentence.
    private static void AssertHoldsNoValue(string said, Dictionary<string, string?> values) =>
        Assert.All(
            values.Where(pair => pair.Value?.Length > 3),
            pair => Assert.False(
                said.Contains(pair.Value!, StringComparison.OrdinalIgnoreCase),
                $"The text holds the value of {pair.Key}."));

    private static MailSettings Read(string environment, Dictionary<string, string?> values) =>
        MailSettings.Read(
            new ConfigurationBuilder().AddInMemoryCollection(values).Build(),
            new HostingEnvironment { EnvironmentName = environment });
}
