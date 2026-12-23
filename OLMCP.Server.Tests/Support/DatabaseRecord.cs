namespace OLMCP.Server.Tests.Support;

// Stand-in for the failing test run: nothing is written or read, and the name is not hashed.
public sealed record DatabaseRecord(
    string Name, int ProcessId, DateTime ProcessStartedAt, string ServerHash, DateTime? CreatedAt)
{
    public static string DefaultFolder() => "";

    public static string Hash(string server) => server;

    public static DatabaseRecord? Find(string folder, string name) => null;

    public void Save(string folder) => File.WriteAllText(Path.Combine(folder, $"{Name}.json"), "");
}
