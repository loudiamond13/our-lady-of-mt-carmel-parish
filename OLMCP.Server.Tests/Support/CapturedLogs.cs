using System.Collections.Concurrent;
using System.Globalization;
using Microsoft.Extensions.Logging;
using Serilog.Core;
using Serilog.Events;

namespace OLMCP.Server.Tests.Support;

public sealed record LogEntry(LogLevel Level, string Message, Exception? Error)
{
    // The names of everything the entry holds, also what its message does not show.
    public IReadOnlyList<string> Fields { get; init; } = [];
}

// Keeps the log entries of one test app in memory. The app takes the sink from its services.
public sealed class CapturedLogs : ILogEventSink
{
    private readonly ConcurrentQueue<LogEntry> entries = new();

    public IReadOnlyList<LogEntry> Entries => [.. entries];

    // Both sets of levels run in the same order.
    public void Emit(LogEvent logEvent) => entries.Enqueue(new(
        (LogLevel)(int)logEvent.Level, logEvent.RenderMessage(CultureInfo.InvariantCulture), logEvent.Exception)
    {
        Fields = [.. logEvent.Properties.Keys.Order(StringComparer.Ordinal)],
    });
}
