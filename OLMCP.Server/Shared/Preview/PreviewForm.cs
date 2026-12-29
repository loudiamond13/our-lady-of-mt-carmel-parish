using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Net.Http.Headers;

namespace OLMCP.Server.Shared.Preview;

// The code page and its form (D-244, D-280). What is typed is read from the body and written nowhere.
internal sealed class PreviewForm(PreviewPass? pass, TryCounter counter, string? site)
{
    // A code with its spaces and dashes is far below this.
    private const int BodyLimit = 1024;

    private const string FormType = "application/x-www-form-urlencoded";

    // Made once, so no answer can hold anything that was typed. The sentences are those of the UI contract.
    private readonly IResult page = Page(site, null, StatusCodes.Status200OK);
    private readonly IResult empty = Page(site, "Enter the code.", StatusCodes.Status400BadRequest);
    private readonly IResult wrong =
        Page(site, "That code is not right. Check it and try again.", StatusCodes.Status400BadRequest);
    private readonly IResult closed =
        Page(site, "Too many tries. Wait 15 minutes, then try again.", StatusCodes.Status429TooManyRequests);

    public static Task GoHome(HttpContext context)
    {
        context.Response.StatusCode = StatusCodes.Status303SeeOther;
        context.Response.Headers.Location = "/";
        return Task.CompletedTask;
    }

    public Task Show(HttpContext context) => page.ExecuteAsync(context);

    public async Task Send(HttpContext context)
    {
        var typed = await Read(context.Request);
        await Answer(context, typed);
    }

    private Task Answer(HttpContext context, string? typed)
    {
        // A form that is too large or broken is not compared, so it is no try.
        if (typed is null)
        {
            return wrong.ExecuteAsync(context);
        }

        // Spaces and dashes are no part of a code. With nothing else there is no guess to count.
        if (typed.All(character => char.IsWhiteSpace(character) || character == '-'))
        {
            return empty.ExecuteAsync(context);
        }

        var outcome = counter.Judge(() => pass?.IsCode(typed) == true);
        if (pass is null || outcome != TryOutcome.Right)
        {
            return (outcome == TryOutcome.Closed ? closed : wrong).ExecuteAsync(context);
        }

        context.Response.Cookies.Append(PreviewLock.Cookie, pass.Issue(), new CookieOptions
        {
            MaxAge = PreviewPass.Life,
            Path = "/",
            Secure = true,
            HttpOnly = true,
            SameSite = Microsoft.AspNetCore.Http.SameSiteMode.Lax,
            IsEssential = true,
        });
        return GoHome(context);
    }

    // The one code field of a small form, or nothing when the request holds anything else.
    private static async Task<string?> Read(HttpRequest request)
    {
        if (!MediaTypeHeaderValue.TryParse(request.ContentType, out var type)
            || !type.MediaType.Equals(FormType, StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        // Read by hand. One byte more than the limit shows a body that is too large.
        var body = new byte[BodyLimit + 1];
        var length = await request.Body.ReadAtLeastAsync(
            body, body.Length, throwOnEndOfStream: false, request.HttpContext.RequestAborted);
        if (length > BodyLimit)
        {
            return null;
        }

        var fields = QueryHelpers.ParseQuery(Encoding.UTF8.GetString(body, 0, length));
        return fields.TryGetValue("code", out var values) && values.Count == 1 ? values[0] : null;
    }

    private static IResult Page(string? site, string? mistake, int status) =>
        Results.Content(PreviewFiles.CodePage(site, mistake), "text/html; charset=utf-8", statusCode: status);
}
