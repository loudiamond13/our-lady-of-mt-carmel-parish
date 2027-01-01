using System.Collections.Concurrent;
using System.Net;
using System.Net.Security;
using System.Net.Sockets;
using System.Security.Authentication;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using Xunit;

namespace OLMCP.Server.Tests.Support;

public enum FakeTls
{
    None,
    OnConnect,
    StartTls,
}

// A mail server on this machine for what the test inbox cannot do: refuse, break off, stay silent or
// show a certificate that nobody vouches for. It takes one connection and passes nothing on.
internal sealed class FakeMailServer : IAsyncDisposable
{
    public const string Host = "127.0.0.1";

    // What it says when it refuses a receiver, followed by the address.
    public const string RefusalWords = "planted words of the server";

    private static readonly TimeSpan Limit = TimeSpan.FromSeconds(30);

    private readonly TcpListener listener = new(IPAddress.Loopback, 0);
    private readonly CancellationTokenSource stop = new();
    private readonly ConcurrentQueue<string> commands = new();
    private readonly TaskCompletionSource connected = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private readonly TaskCompletionSource goodbye = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private readonly TaskCompletionSource handshake = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private readonly TaskCompletionSource closed = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private Task? serving;
    private X509Certificate2? certificate;

    // It takes the connection and never says a word.
    public bool Silent { get; init; }

    public FakeTls Tls { get; init; }

    // It never answers the greeting of TLS.
    public bool SilentHandshake { get; init; }

    public bool RefuseReceiver { get; init; }

    // It takes the email and then breaks the connection.
    public bool AcceptThenClose { get; init; }

    // It takes the email and never answers the goodbye.
    public bool SilentGoodbye { get; init; }

    public bool OfferSignIn { get; init; }

    public int Port => ((IPEndPoint)listener.LocalEndpoint).Port;

    // Of the certificate it has shown.
    public string? CertificateHash => certificate?.GetCertHashString();

    // The command lines it got, without the lines of an email.
    public IReadOnlyList<string> Commands => [.. commands];

    public Task Connected => connected.Task.WaitAsync(Limit, Cancel);

    public Task Goodbye => goodbye.Task.WaitAsync(Limit, Cancel);

    // Ends when the sender has begun a greeting of TLS that gets no answer.
    public Task Handshake => handshake.Task.WaitAsync(Limit, Cancel);

    // Ends when the connection is gone.
    public Task Closed => closed.Task.WaitAsync(Limit, Cancel);

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public FakeMailServer Start()
    {
        listener.Start();
        serving = ServeAsync();
        return this;
    }

    public async ValueTask DisposeAsync()
    {
        await stop.CancelAsync();
        listener.Stop();
        try
        {
            await (serving ?? Task.CompletedTask);
        }
        catch (Exception error) when (error is OperationCanceledException or SocketException or ObjectDisposedException)
        {
            // It was still waiting.
        }

        certificate?.Dispose();
        stop.Dispose();
    }

    private async Task ServeAsync()
    {
        using var client = await listener.AcceptTcpClientAsync(stop.Token);
        connected.SetResult();
        Stream stream = client.GetStream();
        try
        {
            var unanswered = SilentHandshake && Tls == FakeTls.OnConnect;
            if (Tls == FakeTls.OnConnect && !unanswered)
            {
                stream = await SecureAsync(stream);
            }

            if (!Silent && !unanswered)
            {
                stream = await TalkAsync(stream);
            }

            await DrainAsync(stream);
        }
        catch (Exception error) when (error is IOException or AuthenticationException)
        {
            // The sender broke off.
        }
        finally
        {
            await stream.DisposeAsync();
            closed.TrySetResult();
        }
    }

    // Returns when nothing more is to be said, with the stream as it is then.
    private async Task<Stream> TalkAsync(Stream stream)
    {
        await SayAsync(stream, "220 fake.example.test");
        while (await ReadLineAsync(stream) is { } line)
        {
            commands.Enqueue(line);
            switch (line.Split(' ', 2)[0].ToUpperInvariant())
            {
                case "EHLO":
                    var offers = OfferSignIn ? "\r\n250-AUTH PLAIN" : "";
                    var tls = Tls == FakeTls.StartTls ? "\r\n250-STARTTLS" : "";
                    await SayAsync(stream, $"250-fake.example.test{offers}{tls}\r\n250 SIZE 1000000");
                    break;
                case "STARTTLS":
                    await SayAsync(stream, "220 go ahead");
                    if (SilentHandshake)
                    {
                        return stream;
                    }

                    stream = await SecureAsync(stream);
                    break;
                case "AUTH":
                    await SayAsync(stream, "235 ok");
                    break;
                case "RCPT" when RefuseReceiver:
                    await SayAsync(stream, $"550 {RefusalWords}: {line[line.IndexOf('<', StringComparison.Ordinal)..]}");
                    break;
                case "DATA":
                    await SayAsync(stream, "354 go ahead");
                    while (await ReadLineAsync(stream) is { } part && part != ".")
                    {
                    }

                    await SayAsync(stream, "250 taken");
                    if (AcceptThenClose)
                    {
                        stream.Close();
                        return stream;
                    }

                    break;
                case "QUIT":
                    goodbye.TrySetResult();
                    if (!SilentGoodbye)
                    {
                        await SayAsync(stream, "221 bye");
                    }

                    return stream;
                default:
                    await SayAsync(stream, "250 ok");
                    break;
            }
        }

        return stream;
    }

    private async Task<Stream> SecureAsync(Stream stream)
    {
        certificate = SelfSigned();
        var secure = new SslStream(stream);
        await secure.AuthenticateAsServerAsync(new SslServerAuthenticationOptions { ServerCertificate = certificate }, stop.Token);
        return secure;
    }

    // Made anew for one test, so no key is stored in the repository.
    private static X509Certificate2 SelfSigned()
    {
        using var key = RSA.Create(2048);
        var request = new CertificateRequest("CN=127.0.0.1", key, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        // The address as an alternative name, so that trust is all that is wrong with it on every system.
        var names = new SubjectAlternativeNameBuilder();
        names.AddIpAddress(IPAddress.Loopback);
        request.CertificateExtensions.Add(names.Build());
        var now = TimeProvider.System.GetUtcNow();
        using var made = request.CreateSelfSigned(now.AddDays(-1), now.AddDays(1));
        return X509CertificateLoader.LoadPkcs12(made.Export(X509ContentType.Pfx), null);
    }

    private async Task SayAsync(Stream stream, string text)
    {
        await stream.WriteAsync(Encoding.ASCII.GetBytes($"{text}\r\n"), stop.Token);
        await stream.FlushAsync(stop.Token);
    }

    // One byte at a time, so that nothing of a TLS greeting is read ahead. Null: the connection ended.
    private async Task<string?> ReadLineAsync(Stream stream)
    {
        var line = new StringBuilder();
        var one = new byte[1];
        while (await stream.ReadAsync(one, stop.Token) == 1)
        {
            if (one[0] == '\n')
            {
                return line.ToString().TrimEnd('\r');
            }

            line.Append((char)one[0]);
        }

        return null;
    }

    private async Task DrainAsync(Stream stream)
    {
        var rest = new byte[256];
        while (stream.CanRead && await stream.ReadAsync(rest, stop.Token) > 0)
        {
            if (SilentHandshake)
            {
                handshake.TrySetResult();
            }
        }
    }
}
