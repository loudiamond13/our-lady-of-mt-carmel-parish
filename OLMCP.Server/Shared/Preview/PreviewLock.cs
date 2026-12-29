namespace OLMCP.Server.Shared.Preview;

// The "Coming soon" lock (D-244). It answers first, so without a pass nothing else is reached.
internal static partial class PreviewLock
{
    public const string Cookie = "__Host-preview";

    public static void UsePreviewLock(this WebApplication app, string? site)
    {
        var settings = PreviewSettings.Read(
            app.Configuration, app.Environment, app.Services.GetRequiredService<TimeProvider>());
        if (!settings.Locked)
        {
            return;
        }

        if (settings.Pass is null)
        {
            LogNoCode(app.Logger);
        }

        var comingSoon = Results.Bytes(PreviewFiles.ComingSoon(site), "text/html; charset=utf-8");
        var card = PreviewFiles.ShareCard(app.Environment.WebRootFileProvider);

        // Every address that opens without a pass, compared letter by letter. Null lets the app answer.
        var open = new Dictionary<string, IResult?>(StringComparer.Ordinal)
        {
            ["/health"] = null,
            ["/robots.txt"] = null,
            ["/share-card.png"] = card is null ? null : Results.Bytes(card, "image/png"),
        };
        foreach (var (name, type) in PreviewFiles.OfThePage)
        {
            open.Add("/preview-files/" + name, Results.Bytes(PreviewFiles.Held(name), type));
        }

        // One counter for the whole app, so for every visitor together (D-281).
        var form = new PreviewForm(
            settings.Pass, new TryCounter(app.Services.GetRequiredService<TimeProvider>()), site);

        app.Use((context, next) =>
        {
            var request = context.Request;
            var reading = HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method);
            var path = request.Path.Value ?? "";
            // The code page, by its exact name, is the only address that takes a form.
            var codePage = string.Equals(path, "/preview", StringComparison.Ordinal)
                && (reading || HttpMethods.IsPost(request.Method));
            // The cookie comes first, so an open browser is never counted.
            var unlocked = settings.Pass?.IsValid(request.Cookies[Cookie]) == true;
            if (unlocked && !codePage)
            {
                return next(context);
            }

            var answer = comingSoon;
            // Else only reading opens anything.
            if (!codePage && reading && open.TryGetValue(path, out var own))
            {
                if (own is null)
                {
                    return next(context);
                }

                answer = own;
            }

            context.Response.Headers["X-Robots-Tag"] = "noindex";
            context.Response.Headers.CacheControl = "no-store";
            if (!codePage)
            {
                return answer.ExecuteAsync(context);
            }

            // An open browser has nothing to type.
            if (unlocked)
            {
                return PreviewForm.GoHome(context);
            }

            return reading ? form.Show(context) : form.Send(context);
        });
    }

    // It names the setting and never its value.
    [LoggerMessage(
        Level = LogLevel.Warning,
        Message = "Preview:Code is missing or wrong, so nobody gets past the Coming soon page.")]
    private static partial void LogNoCode(ILogger logger);
}
