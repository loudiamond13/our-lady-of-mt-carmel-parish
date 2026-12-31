using System.Text.Encodings.Web;
using OLMCP.Server.Shared.Pages;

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

// Writes both versions from the same parts, so they cannot drift apart. Every value in the HTML is encoded.
internal static class EmailLayout
{
    private const string Replies = "Nobody reads replies to this email.";
    private const string Font = "font-family:'Red Hat Text',Arial,sans-serif;";
    private const string Paragraph = "margin:0 0 16px;";

    public static WrittenEmail Write(EmailContent content)
    {
        var heading = Needed(content.Heading, nameof(content.Heading), "heading");
        var name = OneLine(content.FirstName);
        var code = OneLine(content.Code);
        var parts = new Parts(
            heading,
            name.Length == 0 ? "Hello," : $"Hello {name},",
            Needed(content.Text, nameof(content.Text), "text"),
            code,
            ButtonOf(content, code),
            Needed(content.Note, nameof(content.Note), "note"),
            Needed(content.Contact, nameof(content.Contact), "parish contact"));
        return new(heading, PlainText(parts), Html(parts));
    }

    private static Button? ButtonOf(EmailContent content, string code)
    {
        var label = OneLine(content.ButtonLabel);
        var link = content.Link ?? "";
        if (label.Length == 0 && link.Length == 0)
        {
            return code.Length > 0
                ? null
                : throw Refused("The email has no code or link.", nameof(content.Code));
        }

        if (code.Length > 0)
        {
            throw Refused("The email has both a code and a link.", nameof(content.Code));
        }

        if (link.Length == 0)
        {
            throw Refused("The email has no link.", nameof(content.Link));
        }

        // A space or line break would make the two versions point to different places.
        if (!link.StartsWith("https://", StringComparison.Ordinal)
            || link.Any(letter => char.IsWhiteSpace(letter) || char.IsControl(letter)))
        {
            throw Refused("The link is not one https:// address.", nameof(content.Link));
        }

        return label.Length > 0
            ? new(label, link)
            : throw Refused("The email has no words for its button.", nameof(content.ButtonLabel));
    }

    private static string PlainText(Parts parts) => Lines(
    [
        PageList.Parish,
        "",
        parts.Heading,
        "",
        parts.Greeting,
        "",
        parts.Text,
        "",
        .. parts.Button is { } button ? new[] { $"{button.Label}:", button.Link } : [parts.Code],
        "",
        parts.Note,
        "",
        Replies,
        parts.Contact,
    ]);

    // Tables and styles on each part, because many mail apps drop everything else.
    private static string Html(Parts parts) => Lines(
    [
        "<!DOCTYPE html>",
        """<html lang="en">""",
        "<head>",
        """<meta charset="utf-8">""",
        """<meta name="viewport" content="width=device-width, initial-scale=1">""",
        $"<title>{Encode(parts.Heading)}</title>",
        "</head>",
        """<body style="margin:0;padding:0;background-color:#F7F9FD;">""",
        """<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F9FD;">""",
        "<tr>",
        """<td align="center" style="padding:24px 12px;">""",
        // Classic Outlook reads the width, other apps read the style.
        """<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#FFFFFF;border:1px solid #DCE3F0;border-radius:18px;">""",
        "<tr>",
        $"""<td style="padding:32px 24px;text-align:left;{Font}font-size:16px;line-height:1.5;color:#3D4B69;">""",
        $"""<p style="margin:0 0 8px;font-weight:700;color:#0B1736;">{Encode(PageList.Parish)}</p>""",
        $"""<h1 style="margin:0 0 24px;font-size:24px;line-height:1.25;color:#0B1736;">{Encode(parts.Heading)}</h1>""",
        Sentence(parts.Greeting),
        Sentence(parts.Text),
        .. parts.Button is { } button ? ButtonAndLink(button) : [LargeCode(parts.Code)],
        Sentence(parts.Note),
        $"""<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #DCE3F0;font-size:14px;">{Encode(Replies)}<br>""",
        $"{Encode(parts.Contact)}</p>",
        "</td>",
        "</tr>",
        "</table>",
        "</td>",
        "</tr>",
        "</table>",
        "</body>",
        "</html>",
    ]);

    private static string Sentence(string text) => $"""<p style="{Paragraph}">{Encode(text)}</p>""";

    // The spacing is a style, so a copied code is the digits alone.
    private static string LargeCode(string code) =>
        $"""<p style="{Paragraph}font-size:32px;font-weight:700;letter-spacing:8px;color:#0B1736;">{Encode(code)}</p>""";

    // Classic Outlook ignores color and padding on a link, so the table cell has them.
    private static string[] ButtonAndLink(Button button) =>
    [
        """<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">""",
        "<tr>",
        """<td bgcolor="#2446E0" style="padding:14px 24px;background-color:#2446E0;border-radius:10px;">""",
        $"""<a href="{Encode(button.Link)}" style="{Font}font-weight:700;color:#FFFFFF;text-decoration:none;">{Encode(button.Label)}</a>""",
        "</td>",
        "</tr>",
        "</table>",
        $"""<p style="{Paragraph}font-size:14px;word-break:break-all;">{Encode(button.Link)}</p>""",
    ];

    private static string Needed(string? value, string part, string words)
    {
        var line = OneLine(value);
        return line.Length > 0 ? line : throw Refused($"The email has no {words}.", part);
    }

    // The error names the missing part of the email.
    private static ArgumentException Refused(string message, string part) => new(message, part);

    private static string OneLine(string? value) => (value ?? "").ReplaceLineEndings(" ").Trim();

    private static string Lines(IEnumerable<string> lines) => string.Join('\n', lines) + "\n";

    private static string Encode(string value) => HtmlEncoder.Default.Encode(value);

    private sealed record Parts(
        string Heading, string Greeting, string Text, string Code, Button? Button, string Note, string Contact);

    private sealed record Button(string Label, string Link);
}
