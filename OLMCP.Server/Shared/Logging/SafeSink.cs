using System.Collections.ObjectModel;
using System.Data.Common;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using Serilog.Core;
using Serilog.Events;
using Serilog.Parsing;

namespace OLMCP.Server.Shared.Logging;

// Every entry passes here before any sink, so no setting gets past these rules.
internal sealed class SafeSink(ILogEventSink next) : ILogEventSink, IDisposable
{
    // A visitor chooses the length of these, and long ones would fill the files.
    private const int LongestRequestText = 200;

    // The mail library, by name, so that its package is not needed here.
    private static readonly string[] MailNamespaces = ["MailKit", "MimeKit"];
    private static readonly string[] MailCodes = ["StatusCode", "ErrorCode"];

    // The type name of one of its errors, as a printed error shows it.
    private static readonly Regex PrintedMailError =
        new(@"(MailKit|MimeKit)\.[A-Za-z0-9_.]*Exception", RegexOptions.NonBacktracking | RegexOptions.CultureInvariant);

    public void Emit(LogEvent logEvent)
    {
        var source = logEvent.Properties.TryGetValue(Constants.SourceContextPropertyName, out var value)
            && value is ScalarValue { Value: string name } ? name : "";

        // Debug entries can hold what a client sent. The framework's request lines hold the query text,
        // and its start lines the app's folder and addresses. Of those, only the environment is kept.
        if (logEvent.Level < LogEventLevel.Information
            || (logEvent.Level < LogEventLevel.Warning && source.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal))
            || (logEvent.Level < LogEventLevel.Warning && source == "Microsoft.Hosting.Lifetime"
                && !logEvent.Properties.ContainsKey("EnvName")))
        {
            return;
        }

        next.Emit(Clean(logEvent, source));
    }

    public void Dispose() => (next as IDisposable)?.Dispose();

    // A database error's text can name the server, the database or a user, or quote what somebody typed.
    // A mail error's text can hold an address or the server's answer.
    private static LogEvent Clean(LogEvent entry, string source)
    {
        List<string> texts = entry.Exception is { } error ? [.. DatabaseTexts(error, false)] : [];
        var framework = source.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal);

        return new LogEvent(
            entry.Timestamp,
            entry.Level,
            texts.Count > 0 ? new CleanedError(Describe(entry.Exception!)) : Scrubbed(entry.Exception),
            Scrubbed(entry.MessageTemplate, texts),
            entry.Properties.Select(field => new LogEventProperty(
                field.Key,
                // EF Core names the connection in two values of its own.
                (framework && field.Key is "server" or "database") || Holds(field.Key, field.Value, texts)
                    ? new ScalarValue(PrivateText.Removed)
                    : Cleaned(field.Key, field.Value))),
            entry.TraceId ?? default,
            entry.SpanId ?? default);
    }

    private static LogEventPropertyValue Cleaned(string name, LogEventPropertyValue value) => name switch
    {
        // ASP.NET Core's id of the action that ran. It is long enough to read as a token.
        "ActionId" when value is ScalarValue { Value: string id } && Guid.TryParseExact(id, "D", out _) => value,
        // Provisional (B-148): a request path loses its addresses only, so a long token in it stays.
        "Path" or "RequestPath" when value is ScalarValue { Value: string path } =>
            Shortened(name, new ScalarValue(PrivateText.CleanAddresses(path))),
        _ => Shortened(name, Scrubbed(name, value)),
    };

    private static LogEventPropertyValue Shortened(string name, LogEventPropertyValue value) =>
        name is "Method" or "Path" or "RequestPath"
        && value is ScalarValue { Value: string { Length: > LongestRequestText } text }
            ? new ScalarValue(text[..LongestRequestText])
            : value;

    // An ordinary error stays whole. One that holds something private is written as its cleaned text.
    private static Exception? Scrubbed(Exception? error)
    {
        if (error is null)
        {
            return null;
        }

        var printed = error.ToString();
        var cleaned = PrivateText.Clean(printed);
        return cleaned == printed ? error : new CleanedError(cleaned);
    }

    private static MessageTemplate Scrubbed(MessageTemplate template, List<string> texts)
    {
        var cleaned = Holds(template.Text, texts) ? PrivateText.Removed : PrivateText.Clean(template.Text);
        return cleaned == template.Text ? template : new MessageTemplate([new TextToken(cleaned)]);
    }

    // A private name wins over whatever it holds.
    private static LogEventPropertyValue Scrubbed(string name, LogEventPropertyValue value) =>
        PrivateText.IsPrivateName(name) ? new ScalarValue(PrivateText.Removed) : Scrubbed(value);

    // The rules for a text, at every depth. Numbers, times and ids of their own types stay.
    private static LogEventPropertyValue Scrubbed(LogEventPropertyValue value)
    {
        switch (value)
        {
            case ScalarValue { Value: string or Uri } scalar:
                var text = scalar.Value.ToString()!;
                var cleaned = PrivateText.Clean(text);
                return cleaned == text ? value : new ScalarValue(cleaned);
            case SequenceValue sequence:
                var elements = sequence.Elements.Select(Scrubbed).ToList();
                return Same(elements, sequence.Elements) ? value : new SequenceValue(elements);
            case StructureValue structure:
                var fields = structure.Properties.Select(Field).ToList();
                return Same(fields, structure.Properties) ? value : new StructureValue(fields, structure.TypeTag);
            case DictionaryValue dictionary:
                return Scrubbed(dictionary);
            default:
                return value;
        }
    }

    private static bool Same(IEnumerable<object> built, IEnumerable<object> given) =>
        built.SequenceEqual(given, ReferenceEqualityComparer.Instance);

    private static LogEventProperty Field(LogEventProperty field)
    {
        var value = Scrubbed(field.Name, field.Value);
        return ReferenceEquals(value, field.Value) ? field : new LogEventProperty(field.Name, value);
    }

    private static DictionaryValue Scrubbed(DictionaryValue map)
    {
        var pairs = new Dictionary<ScalarValue, LogEventPropertyValue>();
        var changed = false;
        foreach (var (key, value) in map.Elements)
        {
            var safe = (ScalarValue)Scrubbed((LogEventPropertyValue)key);
            // Two keys can clean to the same text, and a map refuses the second.
            for (var number = 2; pairs.ContainsKey(safe); number++)
            {
                safe = new ScalarValue($"{PrivateText.Removed} {number.ToString(CultureInfo.InvariantCulture)}");
            }

            var held = Scrubbed(key.Value as string ?? "", value);
            changed |= !ReferenceEquals(safe, key) || !ReferenceEquals(held, value);
            pairs.Add(safe, held);
        }

        return changed ? new DictionaryValue(pairs) : map;
    }

    private static ReadOnlyCollection<Exception> Causes(Exception error) =>
        error is AggregateException many ? many.InnerExceptions
        : error.InnerException is { } inner ? new([inner])
        : ReadOnlyCollection<Exception>.Empty;

    // What the database and mail errors in this tree say, and what their own causes say.
    private static IEnumerable<string> DatabaseTexts(Exception error, bool below)
    {
        var hidden = below || error is DbException || FromMailLibrary(error);
        var own = hidden && error.Message.Length > 0 ? [error.Message] : Array.Empty<string>();
        return own.Concat(Causes(error).SelectMany(cause => DatabaseTexts(cause, hidden)));
    }

    private static bool FromMailLibrary(Exception error) =>
        error.GetType().Namespace is { } space
        && MailNamespaces.Any(mail => space == mail || space.StartsWith(mail + ".", StringComparison.Ordinal));

    // A printed error carries its type name, also when the error itself is not at hand.
    private static bool Holds(string value, List<string> texts) =>
        value.Contains(typeof(SqlException).FullName!, StringComparison.Ordinal)
        || PrintedMailError.IsMatch(value)
        || HoldsText(value, texts);

    private static bool HoldsText(string value, List<string> texts) =>
        texts.Exists(text => value.Contains(text, StringComparison.Ordinal));

    // A visitor chooses a request path, so a type name in it says nothing: only the texts of this entry's
    // error are looked for there. A request path starts with a slash, and a printed error never does.
    private static bool Holds(string name, LogEventPropertyValue value, List<string> texts) =>
        name is "Path" or "RequestPath" && value is ScalarValue { Value: string path } && path.StartsWith('/')
            ? HoldsText(path, texts)
            : Holds(value, texts);

    private static bool Holds(LogEventPropertyValue value, List<string> texts) => value switch
    {
        ScalarValue scalar => scalar.Value?.ToString() is { } text && Holds(text, texts),
        SequenceValue sequence => sequence.Elements.Any(element => Holds(element, texts)),
        StructureValue structure => structure.Properties.Any(field => Holds(field.Value, texts)),
        DictionaryValue dictionary => dictionary.Elements.Any(
            pair => Holds(pair.Key, texts) || Holds(pair.Value, texts)),
        _ => Holds(value.ToString(), texts),
    };

    // The type, the error numbers and the stack of each error in the tree. No message of any of them.
    private static string Describe(Exception error)
    {
        var text = new StringBuilder(error.GetType().FullName);
        if (error is SqlException sql)
        {
            text.Append(": Number ").AppendJoin(", ", sql.Errors.Cast<SqlError>().Select(one => one.Number));
        }
        else if (FromMailLibrary(error) && MailNumbers(error) is { Length: > 0 } numbers)
        {
            text.Append(": ").Append(numbers);
        }

        text.AppendLine().Append(error.StackTrace);
        foreach (var cause in Causes(error))
        {
            text.AppendLine().Append(" ---> ").Append(Describe(cause));
        }

        return text.ToString();
    }

    // The status and error codes of a mail error, as numbers. They say what went wrong and name nobody.
    private static string MailNumbers(Exception error) => string.Join(", ", MailCodes
        .Select(name => (Name: name, Value: error.GetType().GetProperty(name)?.GetValue(error)))
        .Where(code => code.Value is Enum or int)
        .Select(code => $"{code.Name} {Convert.ToInt32(code.Value, CultureInfo.InvariantCulture).ToString(CultureInfo.InvariantCulture)}"));

    // Stands in for the real error, which no sink sees.
    private sealed class CleanedError(string text) : Exception(PrivateText.Removed)
    {
        public override string ToString() => text;
    }
}
