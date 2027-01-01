using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Shared.Email;

// Who gets an email, and what it says. Not a record: its text form would show the address.
internal sealed class AddressedEmail(string address, WrittenEmail email)
{
    public string Address { get; } = address;

    public WrittenEmail Email { get; } = email;
}

// What a feature writes for one kind of email. Register it as an IEmailHandler.
internal interface IEmailHandler
{
    // One of EmailKind.
    string Kind { get; }

    // Asked anew for each try, so a code or a link is made at the moment of sending (D-409).
    // Null means that the email is no longer needed (D-414).
    Task<AddressedEmail?> WriteAsync(WaitingEmail row, CancellationToken cancel);
}
