using System.Diagnostics;
using OLMCP.Server.Shared.Logging;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Logging;

public sealed class PrivateTextTests
{
    private const string Removed = "[removed]";

    // Built here, so that no file holds a text that looks like a token.
    private static readonly string Token31 = new string('a', 30) + "1";
    private static readonly string Token32 = new string('a', 31) + "1";

    [Theory]
    [InlineData("maria@example.test")]
    [InlineData("maria.santos+news@mail.example.test")]
    [InlineData("niño@example.test")]
    // The same letter written as two characters.
    [InlineData("nin\u0303o@example.test")]
    [InlineData("maria%40example.test")]
    [InlineData("root@localhost")]
    [InlineData("d'maria@example.test")]
    // The other marks that a name may hold and that do not part a web address.
    [InlineData("maria!jose@example.test")]
    [InlineData("maria#jose@example.test")]
    [InlineData("maria$jose@example.test")]
    [InlineData("maria&jose@example.test")]
    [InlineData("maria*jose@example.test")]
    [InlineData("maria^jose@example.test")]
    [InlineData("maria{jose}@example.test")]
    [InlineData("maria|jose@example.test")]
    [InlineData("maria~jose@example.test")]
    [InlineData("maria`jose@example.test")]
    [InlineData("maria&@example.test")]
    public void AnAddressIsRemovedAloneAndInASentence(string address)
    {
        Assert.Equal(Removed, PrivateText.Clean(address));
        Assert.Equal($"Sent to {Removed} twice.", PrivateText.Clean($"Sent to {address} twice."));
        Assert.Equal($"Sent to {Removed}.", PrivateText.Clean($"Sent to {address}."));
        Assert.Equal(Removed, PrivateText.CleanAddresses(address));
    }

    [Theory]
    [InlineData("<maria@example.test>,", "<[removed]>,")]
    [InlineData("to=maria@example.test", "to=[removed]")]
    [InlineData("'maria@example.test' and \"maria@example.test\"", "'[removed]' and \"[removed]\"")]
    [InlineData("maria@example.test;jose@example.test", "[removed];[removed]")]
    // A mark before a name stays, and so does the one that parts a web address.
    [InlineData("`maria@example.test` {maria@example.test}", "`[removed]` {[removed]}")]
    [InlineData("a/maria@example.test?=maria@example.test", "a/[removed]?=[removed]")]
    public void TheMarksAroundAnAddressStay(string text, string cleaned) =>
        Assert.Equal(cleaned, PrivateText.Clean(text));

    [Theory]
    [InlineData("")]
    [InlineData("Order {@Order} saved")]
    [InlineData("@p0")]
    [InlineData("VALUES (@p0, @p1);")]
    [InlineData("WHERE [Id]=@p0; SELECT @@ROWCOUNT;")]
    [InlineData("{Method} {Path} answered {Status} in {ElapsedMs} ms")]
    [InlineData("What is this? Item #1.")]
    [InlineData("https://example.test/reset")]
    [InlineData("10.0.0 at 2026-12-31T00:00:00.0000000+08:00")]
    public void OrdinaryTextStaysAsItIs(string text) => Assert.Equal(text, PrivateText.Clean(text));

    [Theory]
    [InlineData("https://example.test/reset#abc", "https://example.test/reset[removed]")]
    [InlineData("https://example.test/reset?code=1", "https://example.test/reset[removed]")]
    [InlineData("HTTP://example.test/a?b=1#c", "HTTP://example.test/a[removed]")]
    [InlineData("Open https://example.test/reset#abc now", "Open https://example.test/reset[removed] now")]
    [InlineData("otpauth://totp/Parish?secret=abc", "otpauth://totp/Parish[removed]")]
    [InlineData("https://example.test/u/maria@example.test?x=1", "https://example.test/u/[removed][removed]")]
    public void ALinkKeepsOnlyWhatStandsBeforeItsPrivatePart(string text, string cleaned) =>
        Assert.Equal(cleaned, PrivateText.Clean(text));

    [Fact]
    public void ThirtyTwoLettersAndDigitsInARowAreAToken()
    {
        var mixed = string.Concat(Enumerable.Repeat("ab1-cd2_", 4));

        Assert.Equal(Removed, PrivateText.Clean(Token32));
        Assert.Equal(Removed, PrivateText.Clean(mixed));
        Assert.Equal($"Token {Removed}.", PrivateText.Clean($"Token {Token32}."));
        Assert.Equal($"https://example.test/i/{Removed}", PrivateText.Clean($"https://example.test/i/{Token32}"));
        // A row id written as text looks the same as a token.
        Assert.Equal(Removed, PrivateText.Clean(Guid.Parse("01234567-89ab-cdef-0123-456789abcdef").ToString()));
    }

    [Fact]
    public void AShorterRowOrOneOfOnlyLettersOrDigitsStays()
    {
        Assert.Equal(31, Token31.Length);
        Assert.Equal(32, Token32.Length);
        foreach (var text in new[] { Token31, new string('a', 32), new string('7', 40), $"{Token31}.{Token31}" })
        {
            Assert.Equal(text, PrivateText.Clean(text));
        }
    }

    [Fact]
    public void ATextOfExactlySixDigitsIsACode()
    {
        Assert.True(PrivateText.IsCode("123456"));
        Assert.True(PrivateText.IsCode("000000"));
        Assert.Equal(Removed, PrivateText.Clean("123456"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("12345")]
    [InlineData("1234567")]
    [InlineData("12345a")]
    [InlineData(" 123456")]
    [InlineData("123456\n")]
    [InlineData("Your code is 123456")]
    public void AnyOtherTextIsNotACode(string text)
    {
        Assert.False(PrivateText.IsCode(text));
        Assert.Equal(text, PrivateText.Clean(text));
    }

    [Theory]
    [InlineData("Password")]
    [InlineData("password")]
    [InlineData("NewPassword")]
    [InlineData("Code")]
    [InlineData("SignInCode")]
    [InlineData("token")]
    [InlineData("RefreshToken")]
    [InlineData("ClientSecret")]
    [InlineData("ResetLink")]
    [InlineData("EMAIL")]
    [InlineData("NewEmail")]
    // Only the three names themselves, and their plurals, are let through.
    [InlineData("SmtpStatusCode")]
    [InlineData("Passwords")]
    [InlineData("Codes")]
    [InlineData("RecoveryCodes")]
    [InlineData("Tokens")]
    [InlineData("ClientSecrets")]
    [InlineData("Links")]
    [InlineData("EMAILS")]
    [InlineData("SmtpStatusCodes")]
    public void SomeNamesAreAlwaysPrivate(string name) => Assert.True(PrivateText.IsPrivateName(name));

    [Theory]
    [InlineData("StatusCode")]
    [InlineData("statusCode")]
    [InlineData("ErrorCode")]
    [InlineData("ExitCode")]
    [InlineData("StatusCodes")]
    [InlineData("errorCodes")]
    [InlineData("ExitCodes")]
    [InlineData("Path")]
    [InlineData("EmailId")]
    [InlineData("CodeCount")]
    [InlineData("TokenKind")]
    [InlineData("")]
    public void OtherNamesAreNot(string name) => Assert.False(PrivateText.IsPrivateName(name));

    [Fact]
    public void ARequestPathLosesItsAddressesAndNothingElse()
    {
        Assert.Equal("/api/v1/users/[removed]/roles", PrivateText.CleanAddresses("/api/v1/users/maria@example.test/roles"));
        // Provisional until the owner answers B-148: a long token in a path stays.
        foreach (var path in new[] { "/api/v1/" + Token32, "/api/v1/123456", "/a?b=1" })
        {
            Assert.Equal(path, PrivateText.CleanAddresses(path));
        }
    }

    // A visitor chooses part of the text, so no shape of it may be slow. The limit is far above the usual time,
    // so that a busy PC does not fail it. A pattern that goes back over the text takes minutes.
    [Theory]
    [InlineData("a", "")]
    [InlineData("a1", "")]
    [InlineData("a.", "@")]
    [InlineData("a@", "")]
    [InlineData("a%40", "")]
    [InlineData("a&", "@")]
    [InlineData("a://", "")]
    [InlineData("a1 ", "")]
    public void AMillionCharactersAreCleanedWithoutANoticeableWait(string part, string end)
    {
        var text = string.Concat(Enumerable.Repeat(part, 1_000_000 / part.Length)) + end;
        var started = Stopwatch.GetTimestamp();

        var cleaned = PrivateText.Clean(text);

        var took = Stopwatch.GetElapsedTime(started);
        Assert.True(took < TimeSpan.FromSeconds(10), $"Cleaning took {took.TotalSeconds:0.0} seconds.");
        Assert.InRange(cleaned.Length, 1, text.Length * 4);
    }
}
