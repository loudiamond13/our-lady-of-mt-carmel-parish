namespace OLMCP.Server.Shared.Email;

internal static class EmailTexts
{
    public static WrittenEmail SignInCode(string? firstName, string code, string worksFor, string contact) =>
        new("", "", "");

    public static WrittenEmail NewPassword(string? firstName, string link, string worksFor, string contact) =>
        new("", "", "");

    public static WrittenEmail Invitation(
        string? firstName, string role, string link, string worksFor, string contact) => new("", "", "");

    public static WrittenEmail ConfirmAddress(string? firstName, string link, string worksFor, string contact) =>
        new("", "", "");

    public static WrittenEmail AddressChanged(string? firstName, string link, string contact) => new("", "", "");

    public static WrittenEmail PaymentDetailsChanged(string? firstName, string link, string contact) =>
        new("", "", "");
}
