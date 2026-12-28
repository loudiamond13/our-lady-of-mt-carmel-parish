namespace OLMCP.Server.Shared.Preview;

// Not built yet: the shape only, so the tests compile and fail.
internal sealed class PreviewSettings
{
    private PreviewSettings(bool locked, PreviewPass? pass) => (Locked, Pass) = (locked, pass);

    public bool Locked { get; }

    public PreviewPass? Pass { get; }

    public static PreviewSettings Read(IConfiguration configuration, IHostEnvironment environment, TimeProvider clock) =>
        new(configuration is null && environment is null && clock is null, null);
}
