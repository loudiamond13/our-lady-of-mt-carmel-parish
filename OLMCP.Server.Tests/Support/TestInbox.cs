using System.Net;
using System.Net.Sockets;
using Xunit;

namespace OLMCP.Server.Tests.Support;

public sealed record InboxAddress(string Name, string Address);

public sealed record InboxSummary(string Id, string Subject);

public sealed record InboxEmail(
    string MessageId, InboxAddress From, IReadOnlyList<InboxAddress> To, string Subject, string Text, string Html);

// The test inbox (D-416). It starts nothing yet.
public sealed class TestInbox : IAsyncLifetime
{
    public int Port { get; private set; }

    internal int WebPort { get; private set; }

    internal int ProcessId { get; private set; }

    internal string Folder { get; private set; } = "";

    internal Func<int> PickPort { get; init; } = FreePort;

    public Task<IReadOnlyList<InboxSummary>> MessagesAsync() =>
        Task.FromResult<IReadOnlyList<InboxSummary>>(Port < 0 ? [new("", "")] : []);

    public Task<InboxEmail> MessageAsync(string id) =>
        Task.FromResult(new InboxEmail(id, new("", ""), [], "", "", Port < 0 ? id : ""));

    public Task ClearAsync() => Port < 0 ? Task.FromException(new InvalidOperationException()) : Task.CompletedTask;

    public ValueTask InitializeAsync()
    {
        Port = PickPort();
        WebPort = PickPort();
        return ValueTask.CompletedTask;
    }

    public ValueTask DisposeAsync()
    {
        ProcessId = 0;
        Folder = "";
        return ValueTask.CompletedTask;
    }

    internal static int FreePort()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        return ((IPEndPoint)listener.LocalEndpoint).Port;
    }
}
