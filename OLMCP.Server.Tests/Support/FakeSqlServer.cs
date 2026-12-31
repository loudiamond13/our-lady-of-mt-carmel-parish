using System.Buffers.Binary;
using System.Net;
using System.Net.Sockets;
using System.Text;
using Microsoft.Data.SqlClient;

namespace OLMCP.Server.Tests.Support;

// Speaks just enough of SQL Server's language to accept a sign-in and answer a question.
// Set to silent, it keeps its connections open and answers no more questions.
public sealed class FakeSqlServer : IAsyncDisposable
{
    private const byte Question = 1;
    private const byte Cancellation = 6;
    private const byte SignIn = 16;
    private const byte Greeting = 18;

    public const string ErrorText = "made-up-error-text";
    public const string ErrorServer = "made-up-server";

    // The version, and "no encryption".
    private static readonly byte[] GreetingAnswer =
        [0, 0, 11, 0, 6, 1, 0, 17, 0, 1, 255, 17, 0, 0, 0, 0, 0, 2];

    private static readonly byte[] Done = [0xFD, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    // A "done" marked as failed.
    private static readonly byte[] Failed = [0xFD, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    // A "done" marked as the answer to a cancel.
    private static readonly byte[] Cancelled = [0xFD, 0x20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    private readonly TcpListener listener = new(IPAddress.Loopback, 0);
    private readonly CancellationTokenSource stop = new();
    private readonly Task work;
    private int questions;
    private int signIns;
    private int open;
    private int waiting;

    public FakeSqlServer()
    {
        listener.Start();
        work = AcceptAsync();
    }

    public bool Silent { get; set; }

    // When set, each question is answered with this SQL error number.
    public int? QuestionError { get; set; }

    // When set, each sign-in is refused with this SQL error number.
    public int? SignInError { get; set; }

    public int SignIns => Volatile.Read(ref signIns);

    // Even when silent, it answers the next cancel. False once it has.
    public bool AnswersNextCancel { get; set; }

    public int Questions => Volatile.Read(ref questions);

    public int OpenConnections => Volatile.Read(ref open);

    // Open connections with a question that got no answer.
    public int WaitingConnections => Volatile.Read(ref waiting);

    public string ConnectionString => new SqlConnectionStringBuilder
    {
        DataSource = $"127.0.0.1,{((IPEndPoint)listener.LocalEndpoint).Port}",
        InitialCatalog = "no-such-test-database",
        UserID = "nobody",
        Password = Guid.NewGuid().ToString(),
        Encrypt = SqlConnectionEncryptOption.Optional,
        ConnectTimeout = 30,
    }.ConnectionString;

    public async ValueTask DisposeAsync()
    {
        await stop.CancelAsync();
        listener.Stop();
        await work;
        stop.Dispose();
    }

    private async Task AcceptAsync()
    {
        var connections = new List<Task>();
        try
        {
            while (true)
            {
                connections.Add(TalkAsync(await listener.AcceptTcpClientAsync(stop.Token)));
            }
        }
        catch (Exception error) when (error is OperationCanceledException or SocketException)
        {
            await Task.WhenAll(connections);
        }
    }

    private async Task TalkAsync(TcpClient client)
    {
        using (client)
        {
            Interlocked.Increment(ref open);
            var unanswered = false;
            try
            {
                var stream = client.GetStream();
                while (true)
                {
                    var kind = await ReadMessageAsync(stream);
                    if (kind == Question)
                    {
                        Interlocked.Increment(ref questions);
                    }
                    else if (kind == SignIn)
                    {
                        Interlocked.Increment(ref signIns);
                    }

                    var answer = kind switch
                    {
                        Greeting => GreetingAnswer,
                        SignIn when SignInError is { } number => Refusal(number),
                        SignIn => [.. SignInAccepted(), .. Done],
                        Cancellation when AnswersNextCancel => Cancelled,
                        Question when QuestionError is { } number && !Silent => Refusal(number),
                        _ => Silent ? null : Done,
                    };
                    if (kind == Question && answer is null && !unanswered)
                    {
                        unanswered = true;
                        Interlocked.Increment(ref waiting);
                    }

                    if (kind == Cancellation)
                    {
                        AnswersNextCancel = false;
                    }

                    if (answer is not null)
                    {
                        await stream.WriteAsync(Packet(answer), stop.Token);
                    }
                }
            }
            catch (Exception error) when (error is OperationCanceledException or IOException)
            {
                // The app hung up, or the test is over.
            }
            finally
            {
                Interlocked.Decrement(ref open);
                if (unanswered)
                {
                    Interlocked.Decrement(ref waiting);
                }
            }
        }
    }

    // A message is one or more packets. The second byte marks the last one.
    private async Task<byte> ReadMessageAsync(NetworkStream stream)
    {
        var header = new byte[8];
        do
        {
            await stream.ReadExactlyAsync(header, stop.Token);
            var length = BinaryPrimitives.ReadUInt16BigEndian(header.AsSpan(2));
            await stream.ReadExactlyAsync(new byte[length - header.Length], stop.Token);
        }
        while ((header[1] & 1) == 0);
        return header[0];
    }

    private static byte[] SignInAccepted()
    {
        const string name = "Fake";
        byte[] content = [1, 0x74, 0, 0, 4, (byte)name.Length, .. Encoding.Unicode.GetBytes(name), 17, 0, 0, 0];
        return [0xAD, (byte)content.Length, 0, .. content];
    }

    // An error message, then the "done". Numbers have the low byte first.
    private static byte[] Refusal(int number)
    {
        var errorNumber = new byte[4];
        BinaryPrimitives.WriteInt32LittleEndian(errorNumber, number);
        byte[] content =
        [
            .. errorNumber, 1, 16, // state and class
            (byte)ErrorText.Length, 0, .. Encoding.Unicode.GetBytes(ErrorText),
            (byte)ErrorServer.Length, .. Encoding.Unicode.GetBytes(ErrorServer),
            0, // no procedure
            1, 0, 0, 0, // line
        ];
        return [0xAA, (byte)content.Length, 0, .. content, .. Failed];
    }

    private static byte[] Packet(byte[] content) => [4, 1, 0, (byte)(content.Length + 8), 0, 0, 1, 0, .. content];
}
