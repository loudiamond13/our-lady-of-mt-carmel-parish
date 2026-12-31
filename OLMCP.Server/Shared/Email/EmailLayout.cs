namespace OLMCP.Server.Shared.Email;

// The parts of one email. It has a code, or a button with a link.
internal sealed record EmailContent
{
    public required string Heading { get; init; }

    public string? FirstName { get; init; }

    public required string Text { get; init; }

    public string? Code { get; init; }

    public string? ButtonLabel { get; init; }

    public string? Link { get; init; }

    public required string Note { get; init; }

    public required string Contact { get; init; }
}

internal static class EmailLayout
{
    public static WrittenEmail Write(EmailContent content) => new("", "", "");
}
