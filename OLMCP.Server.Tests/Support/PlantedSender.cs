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

    // True: it says that the server has the email before it does what During says, as a slow goodbye would.
    public bool TakesItFirst { get; set; }

    public async Task SendAsync(string address, WrittenEmail email, Action accepted, CancellationToken cancel)
    {
        sends.Enqueue(new(address, email));
        if (TakesItFirst)
        {
            accepted();
        }

        if (During is { } during)
        {
            await during(cancel);
        }

        if (!TakesItFirst)
        {
            accepted();
        }
    }
}
