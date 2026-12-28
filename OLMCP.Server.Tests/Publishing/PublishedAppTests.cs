using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json;
using System.Text.RegularExpressions;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Publishing;

// D-38 and D-48: published for Windows, the app runs and reaches its database without the library
// that may not be handed out. Only here the built client files are served, so their answers are
// checked here too. It publishes and starts a program, so a quick run can leave it out.
// The client must be built first. D-157: a publish leaves the development settings out, and the
// build keeps them for a local run.
[Trait("Category", "Published")]
public sealed partial class PublishedAppTests(DatabaseFixture databases)
{
    private static readonly TimeSpan PublishLimit = TimeSpan.FromMinutes(5);

    // The first connection to LocalDB starts it, which can take long.
    private static readonly TimeSpan StartLimit = TimeSpan.FromMinutes(3);

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ThePublishedAppConnectsWithoutTheBannedLibrary()
    {
        Assert.SkipUnless(OperatingSystem.IsWindows(), "The published app is a Windows program.");
        var folder = Directory.CreateTempSubdirectory("olmcp-published-").FullName;
        try
        {
            var app = Path.Combine(folder, "app");
            var build = Path.Combine(folder, "build");
            await PublishAsync(app, build);

            // So that an empty or half published folder cannot pass the next check.
            Assert.True(File.Exists(Path.Combine(app, "Microsoft.Data.SqlClient.dll")));
            Assert.True(File.Exists(Path.Combine(app, "coreclr.dll")));
            Assert.Empty(BannedFiles(app));

            Assert.True(File.Exists(Path.Combine(app, "appsettings.json")));
            Assert.False(File.Exists(Path.Combine(app, "appsettings.Development.json")));
            Assert.NotEmpty(Directory.GetFiles(
                Path.Combine(build, "bin"), "appsettings.Development.json", SearchOption.AllDirectories));

            var database = await databases.DatabaseAsync();
            await StartAndAskAsync(app, folder, database.ConnectionString);
        }
        finally
        {
            await DeleteAsync(folder);
        }
    }

    private static IEnumerable<string> BannedFiles(string app) =>
        Directory.GetFiles(app, "*", SearchOption.AllDirectories)
            .Where(file => Path.GetFileName(file).Contains("msalruntime", StringComparison.OrdinalIgnoreCase)
                || Path.GetFileName(file).Equals(
                    "Microsoft.Identity.Client.NativeInterop.dll", StringComparison.OrdinalIgnoreCase))
            .Select(file => Path.GetRelativePath(app, file))
            .Order(StringComparer.Ordinal);

    private static async Task PublishAsync(string output, string build)
    {
        var root = RepositoryRoot();
        var start = new ProcessStartInfo("dotnet")
        {
            WorkingDirectory = root,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        string[] arguments =
        [
            "publish", Path.Combine(root, "OLMCP.Server", "OLMCP.Server.csproj"),
            "--configuration", "Release", "--runtime", "win-x64", "--self-contained", "--output", output,
            // Built apart, so it never writes where the running tests or another run do.
            "--artifacts-path", build, "--disable-build-servers", "-p:RestoreLockedMode=true",
        ];
        foreach (var argument in arguments)
        {
            start.ArgumentList.Add(argument);
        }

        using var process = Process.Start(start)!;
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(Cancel);
        limit.CancelAfter(PublishLimit);
        try
        {
            var text = process.StandardOutput.ReadToEndAsync(limit.Token);
            var errors = process.StandardError.ReadToEndAsync(limit.Token);
            await process.WaitForExitAsync(limit.Token);
            Assert.True(process.ExitCode == 0, $"The publish failed.\n{await text}\n{await errors}");
        }
        finally
        {
            await StopAsync(process);
        }
    }

    private static async Task StartAndAskAsync(string app, string folder, string connection)
    {
        var logs = Path.Combine(folder, "logs");
        var certificate = Path.Combine(folder, "certificate.pfx");
        var password = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var thumbprint = WriteCertificate(certificate, password);
        var address = new Uri($"https://127.0.0.1:{FreePort()}");

        var start = new ProcessStartInfo(Path.Combine(app, "OLMCP.Server.exe"))
        {
            WorkingDirectory = app,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        // For this process only.
        start.Environment["ASPNETCORE_ENVIRONMENT"] = "Production";
        start.Environment["ASPNETCORE_URLS"] = address.ToString();
        start.Environment["ASPNETCORE_Kestrel__Certificates__Default__Path"] = certificate;
        start.Environment["ASPNETCORE_Kestrel__Certificates__Default__Password"] = password;
        start.Environment["ConnectionStrings__AppDb"] = connection;
        start.Environment["Logs__Folder"] = logs;
        // D-263: the checks see the site, not "Coming soon".
        start.Environment["Preview__Lock"] = "off";

        using var process = Process.Start(start)!;
        try
        {
            // Read, so that a full pipe cannot stop the app. Never shown: a crash text can name the server.
            process.BeginOutputReadLine();
            process.BeginErrorReadLine();
            using var handler = new HttpClientHandler
            {
                // Asks for compressed files, as a browser does.
                AutomaticDecompression = DecompressionMethods.All,
                // Only the certificate made above is accepted.
                ServerCertificateCustomValidationCallback = (_, served, _, _) => served?.Thumbprint == thumbprint,
            };
            using var client = new HttpClient(handler) { BaseAddress = address };

            Assert.Equal("""{"app":"ok","database":"ok"}""", await HealthAsync(client, process, logs));

            var page = await client.GetStringAsync("/", Cancel);
            Assert.Contains("<div id=\"root\">", page, StringComparison.Ordinal);
            using var script = await client.GetAsync(ScriptAddress().Match(page).Groups[1].Value, Cancel);
            Assert.Equal(HttpStatusCode.OK, script.StatusCode);
            Assert.Equal("text/javascript", script.Content.Headers.ContentType?.MediaType);

            // Leaves packed answers packed, so their encoding can be seen.
            using var plainHandler = new HttpClientHandler
            {
                ServerCertificateCustomValidationCallback = handler.ServerCertificateCustomValidationCallback,
            };
            using var plain = new HttpClient(plainHandler) { BaseAddress = address };
            await AskForEveryFileAsync(plain, app);
        }
        finally
        {
            await StopAsync(process);
        }
    }

    // Every file answers, also in packed form. The page file and its copies are the exception: the page
    // opens at its real addresses only, where the server has filled its head.
    private static async Task AskForEveryFileAsync(HttpClient client, string app)
    {
        var files = ServedFiles(app);
        var pages = files.Select(file => file.Path).Where(IsPageFile).Distinct().ToList();
        // So that a list without them cannot pass.
        Assert.Contains("index.html", pages);
        Assert.Contains("index.html.br", pages);
        Assert.Contains("index.html.gz", pages);
        Assert.Contains(pages, path => HashedPageFile().IsMatch(path));
        string[] kinds = [".js", ".css", ".woff2", "favicon.svg", "robots.txt", "share-card.png"];
        Assert.All(kinds, kind => Assert.Contains(files, file => file.Path.EndsWith(kind, StringComparison.Ordinal)));
        Assert.Contains(files, file => file.Encoding == "br");
        Assert.Contains(files, file => file.Encoding == "gzip");

        var wrong = new List<string>();
        foreach (var (path, encoding) in files.Concat(pages.Select(page => (page.ToUpperInvariant(), ""))))
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, "/" + path);
            if (encoding.Length > 0)
            {
                request.Headers.Add("Accept-Encoding", encoding);
            }

            using var answer = await client.SendAsync(request, Cancel);
            var expected = IsPageFile(path) ? HttpStatusCode.NotFound : HttpStatusCode.OK;
            var packed = string.Join(',', answer.Content.Headers.ContentEncoding);
            if (answer.StatusCode != expected || (expected == HttpStatusCode.OK && encoding.Length > 0 && packed != encoding))
            {
                wrong.Add($"/{path} {encoding}: {(int)answer.StatusCode} {packed}");
            }
        }

        Assert.Empty(wrong);
    }

    // The publish lists every address of a file, with the packing that the address is asked in. The
    // files in the web folder are added, so none is missed.
    private static List<(string Path, string Encoding)> ServedFiles(string app)
    {
        using var list = JsonDocument.Parse(
            File.ReadAllText(Path.Combine(app, "OLMCP.Server.staticwebassets.endpoints.json")));
        var listed = list.RootElement.GetProperty("Endpoints").EnumerateArray().Select(file => (
            Path: file.GetProperty("Route").GetString()!,
            Encoding: file.GetProperty("Selectors").EnumerateArray()
                .Where(selector => selector.GetProperty("Name").GetString() == "Content-Encoding")
                .Select(selector => selector.GetProperty("Value").GetString()!)
                .FirstOrDefault() ?? ""));
        var web = Path.Combine(app, "wwwroot");
        var onDisk = Directory.GetFiles(web, "*", SearchOption.AllDirectories)
            .Select(file => (Path: Path.GetRelativePath(web, file).Replace('\\', '/'), Encoding: ""));

        return [.. listed.Concat(onDisk).Distinct()];
    }

    private static bool IsPageFile(string path) => path.Contains(".html", StringComparison.OrdinalIgnoreCase);

    // The answer of /health once it says ok.
    private static async Task<string> HealthAsync(HttpClient client, Process process, string logs)
    {
        var started = Stopwatch.GetTimestamp();
        var last = "no answer";
        while (!process.HasExited && Stopwatch.GetElapsedTime(started) < StartLimit)
        {
            try
            {
                using var answer = await client.GetAsync("/health", Cancel);
                last = await answer.Content.ReadAsStringAsync(Cancel);
                if (answer.IsSuccessStatusCode)
                {
                    return last;
                }
            }
            catch (HttpRequestException)
            {
                // Not listening yet.
            }

            await Task.Delay(TimeSpan.FromMilliseconds(500), Cancel);
        }

        var state = process.HasExited ? $"ended with code {process.ExitCode}" : "still runs";
        Assert.Fail($"/health did not say ok: {last}. The app {state}. Its log:\n{Warnings(logs)}");
        return last;
    }

    // The app's own log holds no server names. Only lines above Information carry a level.
    private static string Warnings(string logs)
    {
        if (!Directory.Exists(logs))
        {
            return "(no log)";
        }

        return string.Join('\n', Directory.GetFiles(logs).SelectMany(file =>
        {
            using var stream = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream);
            return reader.ReadToEnd().Split('\n').Where(line => line.Contains("\"@l\":", StringComparison.Ordinal));
        }));
    }

    // Made in memory for this run and removed with the folder. No certificate on the PC is trusted or changed.
    private static string WriteCertificate(string path, string password)
    {
        using var key = RSA.Create(2048);
        var request = new CertificateRequest(
            "CN=127.0.0.1", key, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        var names = new SubjectAlternativeNameBuilder();
        names.AddIpAddress(IPAddress.Loopback);
        request.CertificateExtensions.Add(names.Build());

        var now = TimeProvider.System.GetUtcNow();
        using var certificate = request.CreateSelfSigned(now.AddMinutes(-5), now.AddHours(1));
        File.WriteAllBytes(path, certificate.Export(X509ContentType.Pfx, password));
        return certificate.Thumbprint;
    }

    private static int FreePort()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        return ((IPEndPoint)listener.LocalEndpoint).Port;
    }

    // Only the process that this test started, and what it started itself.
    private static async Task StopAsync(Process process)
    {
        if (!process.HasExited)
        {
            process.Kill(entireProcessTree: true);
        }

        await process.WaitForExitAsync(CancellationToken.None);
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
                await Task.Delay(TimeSpan.FromMilliseconds(100), CancellationToken.None);
            }
        }
    }

    private static string RepositoryRoot()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            if (File.Exists(Path.Combine(folder.FullName, "OLMCP.slnx")))
            {
                return folder.FullName;
            }
        }

        throw new InvalidOperationException("The repository was not found above the test program.");
    }

    [GeneratedRegex(@"^index\.[a-z0-9]+\.html$")]
    private static partial Regex HashedPageFile();

    [GeneratedRegex("src=\"(/assets/[^\"]+\\.js)\"")]
    private static partial Regex ScriptAddress();
}
