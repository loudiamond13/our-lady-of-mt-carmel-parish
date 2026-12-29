using System.Collections.ObjectModel;
using System.Data.Common;
using System.Text;
using Microsoft.Data.SqlClient;
using Serilog.Core;
using Serilog.Events;
using Serilog.Parsing;

namespace OLMCP.Server.Shared.Logging;

// Every entry passes here before any sink, so no setting gets past these rules.
internal sealed class SafeSink(ILogEventSink next) : ILogEventSink, IDisposable
{
    private const string Removed = "[removed]";

    // A visitor chooses the length of these, and long ones would fill the files.
    private const int LongestRequestText = 200;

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
    private static LogEvent Clean(LogEvent entry, string source)
    {
        List<string> texts = entry.Exception is { } error ? [.. DatabaseTexts(error, false)] : [];
        var framework = source.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal);

        return new LogEvent(
            entry.Timestamp,
            entry.Level,
            texts.Count > 0 ? new CleanedError(Describe(entry.Exception!)) : entry.Exception,
            Holds(entry.MessageTemplate.Text, texts) ? new MessageTemplate([new TextToken(Removed)]) : entry.MessageTemplate,
            entry.Properties.Select(field => new LogEventProperty(
                field.Key,
                // EF Core names the connection in two values of its own.
                (framework && field.Key is "server" or "database") || Holds(field.Value, texts)
                    ? new ScalarValue(Removed)
                    : Shortened(field.Key, field.Value))),
            entry.TraceId ?? default,
            entry.SpanId ?? default);
    }

    private static LogEventPropertyValue Shortened(string name, LogEventPropertyValue value) =>
        name is "Method" or "Path" or "RequestPath"
        && value is ScalarValue { Value: string { Length: > LongestRequestText } text }
            ? new ScalarValue(text[..LongestRequestText])
            : value;

    private static ReadOnlyCollection<Exception> Causes(Exception error) =>
        error is AggregateException many ? many.InnerExceptions
        : error.InnerException is { } inner ? new([inner])
        : ReadOnlyCollection<Exception>.Empty;

    // What the database errors in this tree say, and what their own causes say.
    private static IEnumerable<string> DatabaseTexts(Exception error, bool below)
    {
        var database = below || error is DbException;
        var own = database && error.Message.Length > 0 ? [error.Message] : Array.Empty<string>();
        return own.Concat(Causes(error).SelectMany(cause => DatabaseTexts(cause, database)));
    }

    // A printed database error carries its type name, also when the error itself is not at hand.
    private static bool Holds(string value, List<string> texts) =>
        value.Contains(typeof(SqlException).FullName!, StringComparison.Ordinal)
        || texts.Exists(text => value.Contains(text, StringComparison.Ordinal));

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

        text.AppendLine().Append(error.StackTrace);
        foreach (var cause in Causes(error))
        {
            text.AppendLine().Append(" ---> ").Append(Describe(cause));
        }

        return text.ToString();
    }

    // Stands in for the real error, which no sink sees.
    private sealed class CleanedError(string text) : Exception(Removed)
    {
        public override string ToString() => text;
    }
}
