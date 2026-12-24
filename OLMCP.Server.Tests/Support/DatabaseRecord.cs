using System.ComponentModel;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace OLMCP.Server.Tests.Support;

// Proof that the tests made a database: one file for each, outside the repo.
public sealed record DatabaseRecord(
    string Name, int ProcessId, DateTime ProcessStartedAt, string ServerHash, DateTime? CreatedAt)
{
    private const int ChangeAttempts = 250;

    // A folder of its own, because OLMCP also holds other files of the owner's.
    public static string DefaultFolder()
    {
        var local = Environment.GetFolderPath(
            Environment.SpecialFolder.LocalApplicationData, Environment.SpecialFolderOption.DoNotVerify);

        return local.Length > 0
            ? Path.Combine(local, "OLMCP", "test-databases")
            : throw new InvalidOperationException("There is no local application data folder for the records.");
    }

    public static string Hash(string server) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(server)));

    public static DatabaseRecord ForThisProcess(string name, string server)
    {
        using var process = Process.GetCurrentProcess();
        return new(name, process.Id, process.StartTime.ToUniversalTime(), Hash(server), CreatedAt: null);
    }

    public static IEnumerable<string> Names(string folder) => Directory.Exists(folder)
        ? Directory.GetFiles(folder, "*.json").Select(file => Path.GetFileNameWithoutExtension(file))
        : [];

    public static DatabaseRecord? Find(string folder, string name)
    {
        string text;
        try
        {
            text = File.ReadAllText(FileFor(folder, name));
        }
        // Another run can remove a record at any moment.
        catch (Exception error) when (error is FileNotFoundException or DirectoryNotFoundException)
        {
            return null;
        }

        return JsonSerializer.Deserialize<DatabaseRecord>(text) ?? throw new JsonException();
    }

    public static void Delete(string folder, string name) =>
        WhenNoOneReads(() => File.Delete(FileFor(folder, name)));

    // Written beside the record and moved over it, so a crash leaves no half record.
    public void Save(string folder)
    {
        Directory.CreateDirectory(folder);
        var file = FileFor(folder, Name);
        File.WriteAllText($"{file}.new", JsonSerializer.Serialize(this));
        WhenNoOneReads(() => File.Move($"{file}.new", file, overwrite: true));
    }

    // Ids are used again, so the start time must match too. Linux can give it slightly differently each time.
    // In doubt, the process counts as running.
    public bool ProcessIsRunning(Func<int, DateTime>? startTimeOf = null)
    {
        try
        {
            return ((startTimeOf ?? StartTimeOf)(ProcessId) - ProcessStartedAt).Duration() <= TimeSpan.FromSeconds(1);
        }
        catch (ArgumentException)
        {
            return false;
        }
        catch (Exception error) when (error is InvalidOperationException or Win32Exception)
        {
            return true;
        }
    }

    // Another run can be reading the record just now, which blocks a change for a moment.
    private static void WhenNoOneReads(Action change)
    {
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                change();
                return;
            }
            catch (Exception error) when (attempt < ChangeAttempts && error is IOException or UnauthorizedAccessException)
            {
                Thread.Sleep(20);
            }
        }
    }

    private static DateTime StartTimeOf(int id)
    {
        using var process = Process.GetProcessById(id);
        return process.StartTime.ToUniversalTime();
    }

    private static string FileFor(string folder, string name) => Path.Combine(folder, $"{name}.json");
}
