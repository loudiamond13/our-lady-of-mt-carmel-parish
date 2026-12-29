namespace OLMCP.Server.Tests.Support;

// Tracked files of the repository, for tests that compare them with each other.
public static class RepositoryFiles
{
    public static string PathOf(params string[] parts)
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            if (File.Exists(Path.Combine(folder.FullName, "OLMCP.slnx")))
            {
                return Path.Combine([folder.FullName, .. parts]);
            }
        }

        throw new InvalidOperationException("The repository was not found above the test program.");
    }

    public static string Read(params string[] parts) => File.ReadAllText(PathOf(parts));
}
