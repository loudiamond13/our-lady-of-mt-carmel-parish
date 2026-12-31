namespace OLMCP.Server.Shared.Email;

// A draft for the owner. Links come in as full addresses, and times as words such as "15 minutes".
internal static class EmailTexts
{
    private const string NewestOnly = "Only the newest email works.";

    public static WrittenEmail SignInCode(string? firstName, string code, string worksFor, string contact)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(worksFor);
        return EmailLayout.Write(new()
        {
            Heading = "Your sign-in code",
            FirstName = firstName,
            Text = $"Enter this code to finish signing in. It works for {worksFor}.",
            Code = code,
            Note = "Use the newest email. If you did not try to sign in, someone may know your password. "
                + "Set a new password and contact the parish.",
            Contact = contact,
        });
    }

    public static WrittenEmail NewPassword(string? firstName, string link, string worksFor, string contact)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(worksFor);
        return EmailLayout.Write(new()
        {
            Heading = "Set a new password",
            FirstName = firstName,
            Text = $"Choose a new password for your account on the parish website. The link works for {worksFor}.",
            ButtonLabel = "Choose a new password",
            Link = link,
            Note = NewestOnly,
            Contact = contact,
        });
    }

    public static WrittenEmail Invitation(
        string? firstName, string role, string link, string worksFor, string contact)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(role);
        ArgumentException.ThrowIfNullOrWhiteSpace(worksFor);
        return EmailLayout.Write(new()
        {
            Heading = "Your invitation to the parish website",
            FirstName = firstName,
            Text = $"You are invited to the parish website. Your role is {role}. The link works for {worksFor}.",
            ButtonLabel = "Set your password",
            Link = link,
            Note = NewestOnly,
            Contact = contact,
        });
    }

    public static WrittenEmail ConfirmAddress(string? firstName, string link, string worksFor, string contact)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(worksFor);
        return EmailLayout.Write(new()
        {
            Heading = "Confirm your new email address",
            FirstName = firstName,
            Text = $"Confirm that this is your new email address. The link works for {worksFor}.",
            ButtonLabel = "Confirm this address",
            Link = link,
            Note = NewestOnly,
            Contact = contact,
        });
    }

    // Goes to the old address, so it never names the new one.
    public static WrittenEmail AddressChanged(string? firstName, string link, string contact) =>
        EmailLayout.Write(new()
        {
            Heading = "Your email address was changed",
            FirstName = firstName,
            Text = "The email address of your account on the parish website was changed.",
            ButtonLabel = "Contact the parish",
            Link = link,
            Note = "If you did not make this change, contact the parish.",
            Contact = contact,
        });

    public static WrittenEmail PaymentDetailsChanged(string? firstName, string link, string contact) =>
        EmailLayout.Write(new()
        {
            Heading = "The payment details were changed",
            FirstName = firstName,
            Text = "The payment details on the Give page were changed.",
            ButtonLabel = "Look at the Give page",
            Link = link,
            Note = "Check that they are right.",
            Contact = contact,
        });
}
