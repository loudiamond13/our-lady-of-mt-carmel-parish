using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace OLMCP.Server.Shared.Health;

internal static class HealthResponse
{
    private const string Ok = """{"app":"ok","database":"ok"}""";
    private const string Unavailable = """{"app":"ok","database":"unavailable"}""";

    public static Task WriteAsync(HttpContext context, HealthReport report)
    {
        var healthy = report.Status == HealthStatus.Healthy;
        context.Response.StatusCode = healthy ? StatusCodes.Status200OK : StatusCodes.Status503ServiceUnavailable;
        context.Response.ContentType = "application/json; charset=utf-8";
        return context.Response.WriteAsync(healthy ? Ok : Unavailable, context.RequestAborted);
    }
}
