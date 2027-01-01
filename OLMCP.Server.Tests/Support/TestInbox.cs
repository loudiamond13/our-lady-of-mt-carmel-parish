using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Win32.SafeHandles;
using Xunit;

namespace OLMCP.Server.Tests.Support;

public sealed record InboxAddress(string Name, string Address);

public sealed record InboxSummary(string Id, string Subject);

public sealed record InboxEmail(
    string MessageId, InboxAddress From, IReadOnlyList<InboxAddress> To, string Subject, string Text, string Html);

// A fake mail server of its own (D-416), for one test class: IClassFixture<TestInbox>. It passes no
// email on, and each start is empty (D-419). Send to Host and Port, with no TLS and no sign-in.
public sealed class TestInbox : IAsyncLifetime
{
    public const string Host = "127.0.0.1";

    private const int Attempts = 3;

    private static readonly TimeSpan StartLimit = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan AnswerLimit = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan AskEvery = TimeSpan.FromMilliseconds(100);

    private readonly StringBuilder output = new();
    private Process? program;
    private HttpClient? web;

    public int Port { get; private set; }

    internal int WebPort { get; private set; }

    internal int ProcessId => program?.Id ?? 0;

    // The largest email it was started with, in bytes. No other start is likely to have the same.
    internal long SizeLimit { get; private set; }

    internal string Folder { get; private set; } = "";

    internal Func<int> PickPort { get; init; } = FreePort;

    // The program to start, and variables to start it with beside those of this process.
    internal string ProgramPath { get; init; } = RepositoryFiles.PathOf(
        "tools", "bin", OperatingSystem.IsWindows() ? "mailpit.exe" : "mailpit");

    internal IReadOnlyDictionary<string, string> Variables { get; init; } = new Dictionary<string, string>();

    // True when Windows ends the program together with the test run, also one ended by force.
    internal bool EndsWithTheTestRun => OperatingSystem.IsWindows() && program is not null && RunJob.Holds(program);

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    private HttpClient Web => web ?? throw new InvalidOperationException("The test inbox is not started.");

    public async Task<IReadOnlyList<InboxSummary>> MessagesAsync() =>
        (await Web.GetFromJsonAsync<Listing>("api/v1/messages?limit=500", Cancel))!.Messages;

    public async Task<InboxEmail> MessageAsync(string id) =>
        (await Web.GetFromJsonAsync<InboxEmail>($"api/v1/message/{Uri.EscapeDataString(id)}", Cancel))!;

    // The email as the inbox got it, with every header.
    public Task<string> RawAsync(string id) => Web.GetStringAsync($"api/v1/message/{Uri.EscapeDataString(id)}/raw", Cancel);

    public async Task ClearAsync()
    {
        using var answer = await Web.DeleteAsync("api/v1/messages", Cancel);
        answer.EnsureSuccessStatusCode();
    }

    public async ValueTask InitializeAsync()
    {
        if (!File.Exists(ProgramPath))
        {
            throw new InvalidOperationException(
                "The test inbox program is missing. Install it with: bash tools/get-tools.sh mailpit");
        }

        Folder = Directory.CreateTempSubdirectory("olmcp-inbox-").FullName;
        try
        {
            for (var attempt = 1; !await TryStartAsync(); attempt++)
            {
                await StopAsync();
                if (attempt == Attempts)
                {
                    throw new InvalidOperationException($"The test inbox found a port taken {Attempts} times.");
                }
            }
        }
        catch
        {
            await DisposeAsync();
            throw;
        }
    }

    public async ValueTask DisposeAsync()
    {
        await StopAsync();
        if (Directory.Exists(Folder))
        {
            await DeleteAsync(Folder);
        }
    }

    internal static int FreePort()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        return ((IPEndPoint)listener.LocalEndpoint).Port;
    }

    // True when both ports belong to the program started here. False when a port is taken.
    private async Task<bool> TryStartAsync()
    {
        Port = PickPort();
        WebPort = PickPort();
        // The program repeats both, so another program on these ports cannot pass for it.
        var label = Guid.NewGuid().ToString("N");
        var megabytes = RandomNumberGenerator.GetInt32(100, 100_000);
        SizeLimit = megabytes * 1024L * 1024L;
        var started = Launch(label, megabytes);
        web = new HttpClient(new SocketsHttpHandler { UseProxy = false })
        {
            BaseAddress = new Uri($"http://{Host}:{WebPort}/"),
            Timeout = AnswerLimit,
        };

        var since = Stopwatch.GetTimestamp();
        while (!started.HasExited && Stopwatch.GetElapsedTime(since) < StartLimit)
        {
            if (await IsOwnAsync(label) is { } own)
            {
                return own;
            }

            // D-385: a short wait. The program tells nothing when it listens, so it is asked again.
            await Task.WhenAny(started.WaitForExitAsync(Cancel), Task.Delay(AskEvery, Cancel));
        }

        if (!started.HasExited)
        {
            throw new InvalidOperationException(
                $"The test inbox did not answer within {StartLimit.TotalSeconds} seconds.\n{Output()}");
        }

        // Also waits until the last of its output is read.
        await started.WaitForExitAsync(Cancel);
        return Output().Contains("bind:", StringComparison.Ordinal)
            ? false
            : throw new InvalidOperationException(
                $"The test inbox ended with exit code {started.ExitCode} before it answered.\n{Output()}");
    }

    private Process Launch(string label, int megabytes)
    {
        var start = new ProcessStartInfo(ProgramPath)
        {
            WorkingDirectory = Folder,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        string[] arguments =
        [
            "--smtp", $"{Host}:{Port}", "--listen", $"{Host}:{WebPort}",
            "--disable-version-check", "--smtp-disable-rdns", "--block-remote-css-and-fonts", "--quiet",
            "--label", label, "--max-message-size", megabytes.ToString(CultureInfo.InvariantCulture),
        ];
        foreach (var argument in arguments)
        {
            start.ArgumentList.Add(argument);
        }

        foreach (var (name, value) in Variables)
        {
            start.Environment[name] = value;
        }

        // For this process only. A setting for Mailpit from the machine could pass email on.
        foreach (var name in start.Environment.Keys.Where(IsMailpitSetting).ToList())
        {
            start.Environment.Remove(name);
        }

        // Without a database file named, it keeps the email in the temporary folder.
        start.Environment["TEMP"] = Folder;
        start.Environment["TMP"] = Folder;
        start.Environment["TMPDIR"] = Folder;

        var process = new Process { StartInfo = start };
        process.OutputDataReceived += Keep;
        process.ErrorDataReceived += Keep;
        process.Start();
        program = process;
        if (OperatingSystem.IsWindows())
        {
            RunJob.Add(process);
        }

        // Read, so that a full pipe cannot stop it.
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        return process;
    }

    private static bool IsMailpitSetting(string name) => name.StartsWith("MP_", StringComparison.OrdinalIgnoreCase);

    private void Keep(object sender, DataReceivedEventArgs line)
    {
        if (line.Data is not null)
        {
            lock (output)
            {
                output.AppendLine(line.Data);
            }
        }
    }

    private string Output()
    {
        lock (output)
        {
            return output.ToString();
        }
    }

    // Null: no answer yet. False: a program that was not started here answers on one of the ports.
    private async Task<bool?> IsOwnAsync(string label)
    {
        try
        {
            using var ready = await Web.GetAsync("readyz", Cancel);
            if (!ready.IsSuccessStatusCode)
            {
                return null;
            }

            var settings = await Web.GetFromJsonAsync<WebSettings>("api/v1/webui", Cancel);
            return settings?.Label == label ? await AnnouncesAsync(Port, SizeLimit) : false;
        }
        catch (Exception error) when (
            error is HttpRequestException or IOException or SocketException or JsonException
            || (error is OperationCanceledException && !Cancel.IsCancellationRequested))
        {
            return null;
        }
    }

    // A mail port says how large an email may be. No email is sent to find out.
    internal static async Task<bool> AnnouncesAsync(int port, long sizeLimit)
    {
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(Cancel);
        limit.CancelAfter(AnswerLimit);
        using var mail = new TcpClient();
        await mail.ConnectAsync(IPAddress.Loopback, port, limit.Token);
        var stream = mail.GetStream();
        using var reader = new StreamReader(stream, Encoding.ASCII);
        // The first line holds the name of the machine, so it is never shown.
        await reader.ReadLineAsync(limit.Token);
        await stream.WriteAsync("EHLO localhost\r\n"u8.ToArray(), limit.Token);
        var own = false;
        string? line;
        do
        {
            line = await reader.ReadLineAsync(limit.Token) ?? throw new IOException("The mail port closed.");
            own |= line.EndsWith($"SIZE {sizeLimit.ToString(CultureInfo.InvariantCulture)}", StringComparison.Ordinal);
        }
        while (line.StartsWith("250-", StringComparison.Ordinal));

        await stream.WriteAsync("QUIT\r\n"u8.ToArray(), limit.Token);
        return own;
    }

    // By its own handle, so no other program can be hit.
    private async Task StopAsync()
    {
        web?.Dispose();
        web = null;
        if (program is null)
        {
            return;
        }

        if (!program.HasExited)
        {
            program.Kill(entireProcessTree: true);
        }

        await program.WaitForExitAsync(CancellationToken.None);
        program.Dispose();
        program = null;
        lock (output)
        {
            output.Clear();
        }
    }

    // Windows can hold the files of an ended program for a moment.
    private static async Task DeleteAsync(string folder)
    {
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                Directory.Delete(folder, recursive: true);
                return;
            }
            catch (Exception error) when (attempt < 100 && error is IOException or UnauthorizedAccessException)
            {
                // D-385: nothing tells when the files are free again.
                await Task.Delay(AskEvery, CancellationToken.None);
            }
        }
    }

    // Windows ends every program of a job when its last handle closes. This handle is never closed here,
    // so that happens when the test process ends, however it ends.
    private static class RunJob
    {
        private const int ExtendedLimits = 9;
        private const int KillOnClose = 0x2000;

        private static readonly Lazy<SafeFileHandle> Job = new(Create);

        public static void Add(Process process)
        {
            if (AssignProcessToJobObject(Job.Value, process.SafeHandle))
            {
                return;
            }

            // A program that has already ended cannot be added, and needs no end.
            var error = Marshal.GetLastPInvokeError();
            if (!process.WaitForExit(AnswerLimit))
            {
                throw new Win32Exception(error);
            }
        }

        public static bool Holds(Process process) =>
            IsProcessInJob(process.SafeHandle, Job.Value, out var held) && held;

        private static SafeFileHandle Create()
        {
            var job = CreateJobObjectW(IntPtr.Zero, IntPtr.Zero);
            // The extended limits of Windows, all zero but the flags, which start at byte 16.
            var limits = new byte[IntPtr.Size == 8 ? 144 : 112];
            BitConverter.TryWriteBytes(limits.AsSpan(16), KillOnClose);
            return SetInformationJobObject(job, ExtendedLimits, limits, limits.Length)
                ? job
                : throw new Win32Exception(Marshal.GetLastPInvokeError());
        }

        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern SafeFileHandle CreateJobObjectW(IntPtr security, IntPtr name);

        [DllImport("kernel32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool SetInformationJobObject(SafeFileHandle job, int kind, byte[] limits, int length);

        [DllImport("kernel32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool AssignProcessToJobObject(SafeFileHandle job, SafeProcessHandle process);

        [DllImport("kernel32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool IsProcessInJob(
            SafeProcessHandle process, SafeFileHandle job, [MarshalAs(UnmanagedType.Bool)] out bool held);
    }

    private sealed record Listing(IReadOnlyList<InboxSummary> Messages);

    private sealed record WebSettings(string? Label);
}
