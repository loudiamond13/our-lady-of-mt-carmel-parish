using System.Globalization;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Shared.Preview;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Preview;

public sealed class PreviewPassTests
{
    // Made up for these tests. They open nothing.
    private const string Code = "AAAAA-BBBBB-CCCCC-SSSSS";
    private const string OtherCode = "EEEEE-FFFFF-GGGGG-HHHHH";

    private const string Allowed = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    private static readonly TimeSpan OneSecond = TimeSpan.FromSeconds(1);
    private static readonly TimeSpan ThirtyDays = TimeSpan.FromDays(30);

    private readonly FakeTimeProvider time = new(new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero));

    [Fact]
    public void APassIsValidUntilOneSecondBeforeThirtyDaysAndNotAtThirtyDays()
    {
        var preview = PassOf(Code);
        var pass = preview.Issue();
        Assert.True(preview.IsValid(pass));

        time.Advance(ThirtyDays - OneSecond);
        Assert.True(preview.IsValid(pass));

        time.Advance(OneSecond);
        Assert.False(preview.IsValid(pass));
    }

    [Fact]
    public void APassMadeBetweenTwoSecondsDoesNotOutliveThirtyDays()
    {
        time.Advance(TimeSpan.FromMilliseconds(900));
        var preview = PassOf(Code);
        var pass = preview.Issue();

        time.Advance(ThirtyDays);

        Assert.False(preview.IsValid(pass));
    }

    [Fact]
    public void AChangedEndTimeIsRefused()
    {
        var preview = PassOf(Code);
        var (until, mark) = Parts(preview.Issue());
        var later = (long.Parse(until, CultureInfo.InvariantCulture) + 1).ToString(CultureInfo.InvariantCulture);

        Assert.False(preview.IsValid($"{later}.{mark}"));
        Assert.False(preview.IsValid($"0{until}.{mark}"));
    }

    [Fact]
    public void AChangedSignatureIsRefused()
    {
        var preview = PassOf(Code);
        var (until, mark) = Parts(preview.Issue());
        var other = (mark[0] == 'A' ? 'B' : 'A') + mark[1..];

        Assert.False(preview.IsValid($"{until}.{other}"));
        Assert.False(preview.IsValid($"{until}.{mark[..^1]}"));
        Assert.False(preview.IsValid($"{until}.{mark}="));
    }

    [Fact]
    public void AMissingOrAnExtraPartIsRefused()
    {
        var preview = PassOf(Code);
        var pass = preview.Issue();
        var (until, mark) = Parts(pass);

        foreach (var damaged in new[] { until, mark, $"{until}.", $".{mark}", ".", $"{pass}.", $"{pass}.x", $"x.{pass}", $" {pass}" })
        {
            Assert.False(preview.IsValid(damaged));
        }
    }

    [Fact]
    public void NothingAnEmptyTextAndAVeryLongTextAreRefusedWithoutAnError()
    {
        var preview = PassOf(Code);
        var pass = preview.Issue();

        foreach (var text in new[]
        {
            null, "", " ", new string('1', 1_000_000), new string('.', 1_000_000),
            pass + new string('A', 1_000_000), "1.é", "é.1", "\ud800.\ud800", "99999999999999999999.x",
        })
        {
            Assert.False(preview.IsValid(text));
        }
    }

    [Fact]
    public void APassMadeWithOneCodeIsRefusedWithAnother()
    {
        var pass = PassOf(Code).Issue();

        Assert.False(PassOf(OtherCode).IsValid(pass));
    }

    [Fact]
    public void ANewInstanceWithTheSameCodeAcceptsTheOldPass()
    {
        var pass = PassOf(Code).Issue();
        time.Advance(TimeSpan.FromDays(1));

        Assert.True(PassOf(Code).IsValid(pass));
        Assert.True(PassOf(Plain(Code)).IsValid(pass));
    }

    [Fact]
    public void ATypedCodeWithSpacesDashesAndSmallLettersIsRight()
    {
        var preview = PassOf(Code);
        var small = Plain(Code).ToLowerInvariant();

        foreach (var typed in new[]
        {
            Code, Plain(Code), small, $" {small} ", string.Join(' ', small.ToCharArray()),
            string.Join('-', small.ToCharArray()), $"\t{Code}\r\n",
        })
        {
            Assert.True(preview.IsCode(typed));
        }
    }

    [Fact]
    public void ATypedCodeThatIsNotTheCodeIsWrong()
    {
        var preview = PassOf(Code);

        foreach (var typed in new[]
        {
            Code[..^1], Code + "S", OtherCode, "", " - ", Code + Code, new string('A', 100_000),
            // A letter outside ASCII whose capital is an S.
            Code.Replace('S', 'ſ'),
            Code.Replace('-', '_'),
        })
        {
            Assert.False(preview.IsCode(typed));
        }
    }

    [Fact]
    public void TheThirtyOneAllowedCharactersMakeACode()
    {
        Assert.Equal(31, Allowed.Length);
        foreach (var character in Allowed)
        {
            Assert.NotNull(PreviewPass.For(new string(character, 20), time));
        }
    }

    [Fact]
    public void NoOtherCharacterMakesACode()
    {
        var others = Enumerable.Range(0, 256).Select(number => (char)number)
            .Where(character => !Allowed.Contains(character) && !char.IsWhiteSpace(character) && character != '-');

        foreach (var other in others)
        {
            Assert.Null(PreviewPass.For(new string('A', 19) + other, time));
        }
    }

    [Fact]
    public void AnythingButTwentyAllowedCharactersIsNoCode()
    {
        foreach (var value in new[]
        {
            null, "", " ", "-", new string('A', 19), new string('A', 21), new string('A', 100_000),
            Plain(Code).ToLowerInvariant(), Code.Replace('-', '_'), Code.Replace('-', '–'),
        })
        {
            Assert.Null(PreviewPass.For(value, time));
        }
    }

    [Fact]
    public void ItsTextFormShowsNoCode()
    {
        var text = PassOf(Code).ToString()!;

        Assert.False(text.Contains(Code, StringComparison.OrdinalIgnoreCase), "The text form shows the code.");
        Assert.False(text.Contains(Plain(Code), StringComparison.OrdinalIgnoreCase), "The text form shows the code.");
    }

    private PreviewPass PassOf(string code)
    {
        var pass = PreviewPass.For(code, time);
        Assert.NotNull(pass);
        return pass;
    }

    private static string Plain(string code) => code.Replace("-", "", StringComparison.Ordinal);

    private static (string Until, string Mark) Parts(string pass)
    {
        var parts = pass.Split('.');
        Assert.Equal(2, parts.Length);
        return (parts[0], parts[1]);
    }
}
