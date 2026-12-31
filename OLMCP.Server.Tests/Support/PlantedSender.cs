using System.Collections.Concurrent;
using OLMCP.Server.Shared.Email;

namespace OLMCP.Server.Tests.Support;

// Stands in for the mail server. It records each email, and can fail or hold.
internal sealed class PlantedSender : IEmailSender
{
    private readonly ConcurrentQueue<AddressedEmail> sends = new();

    // Every email that was handed over, also one whose send then failed.
    public IReadOnlyList<AddressedEmail> Sends => [.. sends];

    // What happens during a send. Null: the send works at once.
    public Func<CancellationToken, Task>? During { get; set; }

    public async Task SendAsync(string address, WrittenEmail email, Action accepted, CancellationToken cancel)
    {
        sends.Enqueue(new(address, email));
        if (During is { } during)
        {
            await during(cancel);
        }

        accepted();
    }
}
