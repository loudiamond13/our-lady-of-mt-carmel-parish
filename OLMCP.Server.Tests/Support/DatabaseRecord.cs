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
    private const int MoveAttempts = 250;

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
        var file = FileFor(folder, name);
        return File.Exists(file)
            ? JsonSerializer.Deserialize<DatabaseRecord>(File.ReadAllText(file)) ?? throw new JsonException()
            : null;
    }

    public static void Delete(string folder, string name) => File.Delete(FileFor(folder, name));

    // Written beside the record and moved over it, so a crash leaves no half record.
    public void Save(string folder)
    {
        Directory.CreateDirectory(folder);
        var file = FileFor(folder, Name);
        File.WriteAllText($"{file}.new", JsonSerializer.Serialize(this));

        for (var attempt = 1; ; attempt++)
        {
            try
            {
                File.Move($"{file}.new", file, overwrite: true);
                return;
            }
            // Another run can be reading the record just now.
            catch (Exception error) when (attempt < MoveAttempts && error is IOException or UnauthorizedAccessException)
            {
                Thread.Sleep(20);
            }
        }
    }

    // Ids are used again, so the start time must match too. In doubt, the process counts as running.
    public bool ProcessIsRunning(Func<int, DateTime>? startTimeOf = null)
    {
        try
        {
            return (startTimeOf ?? StartTimeOf)(ProcessId) == ProcessStartedAt;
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

    private static DateTime StartTimeOf(int id)
    {
        using var process = Process.GetProcessById(id);
        return process.StartTime.ToUniversalTime();
    }

    private static string FileFor(string folder, string name) => Path.Combine(folder, $"{name}.json");
}
