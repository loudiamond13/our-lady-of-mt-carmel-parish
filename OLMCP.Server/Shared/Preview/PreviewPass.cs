using System.Globalization;

namespace OLMCP.Server.Shared.Preview;

// Not built yet: the shape only, so the tests compile and fail.
internal sealed class PreviewPass
{
    private readonly TimeProvider clock;

    private PreviewPass(TimeProvider clock) => this.clock = clock;

    public static PreviewPass? For(string? code, TimeProvider clock) => code is null ? null : new(clock);

    public bool IsCode(string typed) => typed.Length == 0 && clock is null;

    public string Issue() => clock.GetUtcNow().ToString(CultureInfo.InvariantCulture);

    public bool IsValid(string? pass) => pass is null && clock is null;
}
