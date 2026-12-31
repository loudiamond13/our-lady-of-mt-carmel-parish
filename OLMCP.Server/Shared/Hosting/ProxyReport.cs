namespace OLMCP.Server.Shared.Hosting;

// One line on the first request, to learn what reaches the app on the host. Plan 06-02 removes this class.
internal static partial class ProxyReport
{
    // The X-Original names are what the framework calls a forwarded header once it has used it.
    private static readonly string[] Headers =
    [
        "Forwarded", "X-Forwarded-For", "X-Forwarded-Proto", "X-Forwarded-Host",
        "X-Original-For", "X-Original-Proto", "X-Original-Host",
    ];

    // It stands before the redirect and the lock, so it sees the request as it arrived.
    public static void UseProxyReport(this WebApplication app)
    {
        var logger = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(ProxyReport));
        // Taken before any request. A line written here gets no request's path and numbers added to it.
        var outside = ExecutionContext.Capture()!;
        var seen = 0;
        app.Use((context, next) =>
        {
            if (Interlocked.Exchange(ref seen, 1) == 0)
            {
                var request = context.Request;
                var forwarded = Array.Exists(Headers, request.Headers.ContainsKey) ? "yes" : "no";
                var https = request.IsHttps ? "yes" : "no";
                ExecutionContext.Run(outside, _ => LogFirstRequest(logger, forwarded, https), null);
            }

            return next(context);
        });
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "First request: forwarded header {Forwarded}, HTTPS {Https}")]
    private static partial void LogFirstRequest(ILogger logger, string forwarded, string https);
}
