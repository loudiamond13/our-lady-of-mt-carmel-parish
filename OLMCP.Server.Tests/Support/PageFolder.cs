namespace OLMCP.Server.Tests.Support;

// A small web folder for one test, because the client is not built here.
public sealed class PageFolder : IDisposable
{
    // In the body, so it stays when the server writes its own head.
    public const string Text = "Stand-in page";

    public const string Title = "Stand-in title";

    public PageFolder()
    {
        Path = Directory.CreateDirectory(System.IO.Path.Combine(AppContext.BaseDirectory, "page-" + Guid.NewGuid().ToString("N"))).FullName;
        File.WriteAllText(
            System.IO.Path.Combine(Path, "index.html"),
            $"<!doctype html><head><!-- page-head --><title>{Title}</title><!-- /page-head --></head><body>{Text}</body>");
    }

    public string Path { get; }

    public void Dispose() => Directory.Delete(Path, recursive: true);
}
