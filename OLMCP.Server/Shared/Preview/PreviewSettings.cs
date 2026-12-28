namespace OLMCP.Server.Shared.Preview;

// Whether the "Coming soon" lock is on, and the pass of the code (D-244, D-313).
internal sealed class PreviewSettings
{
    private PreviewSettings(bool locked, PreviewPass? pass) => (Locked, Pass) = (locked, pass);

    public bool Locked { get; }

    // Nothing without a valid code. A lock that is on then opens for nobody.
    public PreviewPass? Pass { get; }

    public static PreviewSettings Read(IConfiguration configuration, IHostEnvironment environment, TimeProvider clock)
    {
        var value = configuration["Preview:Lock"];
        // Only the exact word opens. With nothing set, only Development is open.
        var open = value == "off" || (string.IsNullOrEmpty(value) && environment.IsDevelopment());
        return new(!open, PreviewPass.For(configuration["Preview:Code"], clock));
    }
}
