using Microsoft.AspNetCore.HttpsPolicy;
using Microsoft.Extensions.Options;

namespace OLMCP.Server.Shared.Security;

internal static class SecurityHeaders
{
    // Only the site itself may supply anything, and no other site may frame a page.
    private const string ContentSecurityPolicy =
        "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; "
        + "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";

    // The framework's HSTS step sets its header at once, and an error answer clears the headers.
    // So it runs when the answer starts. Its own settings and rules stay.
    public static IApplicationBuilder UseHstsOnEveryAnswer(this IApplicationBuilder app)
    {
        var hsts = new HstsMiddleware(
            _ => Task.CompletedTask,
            app.ApplicationServices.GetRequiredService<IOptions<HstsOptions>>(),
            app.ApplicationServices.GetRequiredService<ILoggerFactory>());
        return app.Use((context, next) =>
        {
            context.Response.OnStarting(() => hsts.Invoke(context));
            return next(context);
        });
    }

    // Set when the answer starts, so refused, failed and redirected requests carry them too.
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) => app.Use((context, next) =>
    {
        context.Response.OnStarting(static state =>
        {
            var headers = ((HttpContext)state).Response.Headers;
            headers.ContentSecurityPolicy = ContentSecurityPolicy;
            headers.XContentTypeOptions = "nosniff";
            headers["Referrer-Policy"] = "no-referrer";
            return Task.CompletedTask;
        }, context);
        return next(context);
    });
}
