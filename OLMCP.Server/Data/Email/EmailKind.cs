namespace OLMCP.Server.Data.Email;

// Kept as text, so an older release can leave a newer kind alone.
internal static class EmailKind
{
    public const string SignInCode = "sign-in-code";
    public const string Reset = "new-password";
    public const string Invitation = "invitation";
    public const string ConfirmAddress = "confirm-address";
    public const string AddressChanged = "address-changed";
    public const string PaymentDetailsChanged = "payment-details-changed";

    public static IReadOnlyList<string> All { get; } =
        [SignInCode, Reset, Invitation, ConfirmAddress, AddressChanged, PaymentDetailsChanged];
}
