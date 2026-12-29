namespace OLMCP.Server.Shared.Hosting;

// The folder that a deploy leaves alone (D-304). IIS refuses every request for it.
internal static class KeepFolder
{
    public const string Name = "keep";

    // Writes the marker when it is not there, and says whether it is there then. Nothing inside a code
    // repository, as on a developer's PC: nothing is written there.
    public static bool? Mark(string root)
    {
        var folder = Path.Combine(root, Name);
        var marker = Path.Combine(folder, "marker.txt");
        try
        {
            if (InRepository(root))
            {
                return null;
            }

            if (!File.Exists(marker))
            {
                Directory.CreateDirectory(folder);
                using var file = new FileStream(marker, FileMode.CreateNew);
                file.Write("Written by the app. Leave it here.\n"u8);
            }

            return true;
        }
        catch (Exception)
        {
            // Whatever stops the write must not stop the app. Another start can have written it just now.
            return File.Exists(marker);
        }
    }

    private static bool InRepository(string root)
    {
        for (var folder = new DirectoryInfo(root); folder is not null; folder = folder.Parent)
        {
            var git = Path.Combine(folder.FullName, ".git");
            if (Directory.Exists(git) || File.Exists(git))
            {
                return true;
            }
        }

        return false;
    }
}
