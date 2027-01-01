using System.Text.RegularExpressions;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;

// No "Shared" in the namespace: a public type under that word fails the build (CA1716).
namespace OLMCP.Server.Tests.Unit.Email;

// The samples are what the owner reads. Every value in them is made up.
public sealed partial class EmailSampleTests
{
    private const string Parish = "Our Lady of Mt. Carmel Parish";
    private const string Name = "Maria";
    private const string Code = "000000";
    private const string Role = "Parish Admin";
    private const string Site = "https://example.test";

    private static readonly string[] Kinds =
    [
        "sign-in-code",
        "new-password",
        "invitation",
        "confirm-address",
        "address-changed",
        "payment-details-changed",
    ];

    private static readonly string[] Versions = ["txt", "html"];

    public static TheoryData<string> Emails => [.. Kinds];

    public static MatrixTheoryData<string, string> EmailVersions => new(Kinds, Versions);

    [Theory]
    [MemberData(nameof(EmailVersions))]
    public void TheEmailEqualsItsSample(string kind, string version)
    {
        var email = Write(kind);
        var written = version == "txt" ? email.Text : email.Html;
        var file = $"{kind}.{version}";
        var sample = RepositoryFiles.PathOf("OLMCP.Server.Tests", "Unit", "Shared", "Email", "Samples", file);
        var expected = File.Exists(sample) ? File.ReadAllText(sample).ReplaceLineEndings("\n") : null;

        // To make a sample again, copy the new output from here over it, after reading it.
        if (written != expected)
        {
            var folder = RepositoryFiles.PathOf("TestResults", "emails");
            Directory.CreateDirectory(folder);
            File.WriteAllText(Path.Combine(folder, file), written);
        }

        Assert.Equal(expected, written);
    }

    [Theory]
    [InlineData("sign-in-code", "Your sign-in code")]
    [InlineData("new-password", "Set a new password")]
    [InlineData("invitation", "Your invitation to the parish website")]
    [InlineData("confirm-address", "Confirm your new email address")]
    [InlineData("address-changed", "Your email address was changed")]
    [InlineData("payment-details-changed", "The payment details were changed")]
    public void TheSubjectIsFixedAndHoldsNoCodeLinkOrName(string kind, string subject) =>
        Assert.Equal(subject, Write(kind).Subject);

    [Theory]
    [InlineData("sign-in-code", null)]
    [InlineData("new-password", "Choose a new password")]
    [InlineData("invitation", "Set your password")]
    [InlineData("confirm-address", "Confirm this address")]
    [InlineData("address-changed", "Contact the parish")]
    [InlineData("payment-details-changed", "Look at the Give page")]
    public void TheEmailHasExactlyOneCodeOrOneButton(string kind, string? button)
    {
        var email = Write(kind);

        var buttons = Button().Matches(email.Html).Select(match => match.Groups[1].Value);
        Assert.Equal(button is null ? [] : [button], buttons);
        Assert.Equal(button is null ? 1 : 0, LargeCode().Count(email.Html));
        Assert.Single(email.Text.Split('\n'), line => line == Code || line.StartsWith(Site, StringComparison.Ordinal));
    }

    [Theory]
    [MemberData(nameof(Emails))]
    public void BothVersionsNameTheParishAndEndByAskingToContactItsOfficeAsNobodyReadsReplies(string kind)
    {
        var email = Write(kind);

        foreach (var version in new[] { email.Text, email.Html })
        {
            Assert.Contains(Parish, version, StringComparison.Ordinal);
            Assert.Contains("Nobody reads replies to this email.", version, StringComparison.Ordinal);
            Assert.DoesNotContain("office@", version, StringComparison.Ordinal);
            Assert.DoesNotContain('\u2013', version);
            Assert.DoesNotContain('\u2014', version);
        }

        // D-444: these two lines are the whole footer.
        Assert.EndsWith(
            "\n\nNobody reads replies to this email.\nPlease contact the parish office.\n", email.Text, StringComparison.Ordinal);
        Assert.Contains(
            "Nobody reads replies to this email.<br>\nPlease contact the parish office.</p>", email.Html, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("sign-in-code")]
    [InlineData("new-password")]
    [InlineData("invitation")]
    [InlineData("confirm-address")]
    public void TheTimeIsTheOneThatWasGivenAndTheNewestEmailCounts(string kind)
    {
        var text = Write(kind, worksFor: "7 minutes").Text;

        Assert.Contains("works for 7 minutes.", text, StringComparison.Ordinal);
        Assert.Contains("newest email", text, StringComparison.Ordinal);
    }

    // D-448: only these two, word for word.
    [Theory]
    [InlineData("sign-in-code", false)]
    [InlineData("new-password", true)]
    [InlineData("invitation", false)]
    [InlineData("confirm-address", true)]
    [InlineData("address-changed", false)]
    [InlineData("payment-details-changed", false)]
    public void TheEmailsAboutANewPasswordOrAddressSayThatTheyCanBeIgnored(string kind, bool says)
    {
        var email = Write(kind);

        foreach (var version in new[] { email.Text, email.Html })
        {
            Assert.Equal(
                says, version.Contains("If you did not ask for this, you can ignore this email.", StringComparison.Ordinal));
        }
    }

    [Fact]
    public void TheSignInEmailSaysWhatToDoIfYouDidNotTry() =>
        Assert.Contains("If you did not try to sign in", Write("sign-in-code").Text, StringComparison.Ordinal);

    [Fact]
    public void TheInvitationNamesTheRoleThatWasGiven() =>
        Assert.Contains(Role, Write("invitation").Text, StringComparison.Ordinal);

    [Theory]
    [MemberData(nameof(Emails))]
    public void WithoutAFirstNameTheEmailStartsWithHello(string kind) =>
        Assert.Contains("\nHello,\n", Write(kind, firstName: null).Text, StringComparison.Ordinal);

    [Theory]
    [InlineData("sign-in-code")]
    [InlineData("new-password")]
    [InlineData("invitation")]
    [InlineData("confirm-address")]
    public void AnEmailWithoutItsTimeIsRefused(string kind)
    {
        var error = Assert.Throws<ArgumentException>(() => Write(kind, worksFor: " "));

        Assert.Equal("worksFor", error.ParamName);
    }

    [Fact]
    public void AnInvitationWithoutARoleIsRefused()
    {
        var error = Assert.Throws<ArgumentException>(
            () => EmailTexts.Invitation(Name, " ", $"{Site}/invitation#sample-token", "72 hours"));

        Assert.Equal("role", error.ParamName);
    }

    [Fact]
    public void TheSampleFolderHoldsBothVersionsOfTheSixEmailsAndNothingElse()
    {
        var folder = RepositoryFiles.PathOf("OLMCP.Server.Tests", "Unit", "Shared", "Email", "Samples");
        var files = Directory.Exists(folder) ? Directory.GetFiles(folder).Select(Path.GetFileName) : [];

        Assert.Equal(
            Kinds.SelectMany(kind => Versions.Select(version => $"{kind}.{version}")).Order(StringComparer.Ordinal),
            files.Order(StringComparer.Ordinal));
    }

    // The times are those of the rules today. They are inputs, so a new rule changes no text.
    private static WrittenEmail Write(string kind, string? firstName = Name, string? worksFor = null) => kind switch
    {
        "sign-in-code" => EmailTexts.SignInCode(firstName, Code, worksFor ?? "15 minutes"),
        "new-password" => EmailTexts.NewPassword(firstName, $"{Site}/new-password#sample-token", worksFor ?? "30 minutes"),
        "invitation" => EmailTexts.Invitation(
            firstName, Role, $"{Site}/invitation#sample-token", worksFor ?? "72 hours"),
        "confirm-address" => EmailTexts.ConfirmAddress(
            firstName, $"{Site}/confirm-address#sample-token", worksFor ?? "24 hours"),
        "address-changed" => EmailTexts.AddressChanged(firstName, $"{Site}/contact"),
        "payment-details-changed" => EmailTexts.PaymentDetailsChanged(firstName, $"{Site}/give"),
        _ => throw new ArgumentOutOfRangeException(nameof(kind)),
    };

    [GeneratedRegex("<a [^>]*>([^<]*)</a>")]
    private static partial Regex Button();

    [GeneratedRegex("letter-spacing:8px")]
    private static partial Regex LargeCode();
}
