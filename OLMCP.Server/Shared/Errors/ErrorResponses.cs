using System.Security.Cryptography;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace OLMCP.Server.Shared.Errors;

// Only a server error gets a reference (D-73). It shows the approved text and nothing else.
internal static partial class ErrorResponses
{
    private const string ReferenceField = "referenceId";

    // Letters and digits without the ones that look alike.
    private const string ReferenceCharacters = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

    private const int ReferenceLength = 10;

    public static IServiceCollection AddErrorResponses(this IServiceCollection services)
    {
        services.AddProblemDetails(options => options.CustomizeProblemDetails = Customize);
        services.AddExceptionHandler<ExceptionAnswer>();
        // A bad request keeps its own status.
        services.Configure<ExceptionHandlerOptions>(options => options.StatusCodeSelector = error =>
            error is BadHttpRequestException bad ? bad.StatusCode : StatusCodes.Status500InternalServerError);
        // The parser's messages name positions and types, so they are not sent.
        services.Configure<JsonOptions>(options => options.AllowInputFormatterExceptionMessages = false);
        return services;
    }

    private static void Customize(ProblemDetailsContext context)
    {
        // Development's own error page keeps what the framework shows.
        if (context.Exception is null || !context.HttpContext.RequestServices.GetRequiredService<IHostEnvironment>().IsDevelopment())
        {
            Describe(context.HttpContext, context.ProblemDetails, context.Exception);
        }
    }

    // A second run on the same answer keeps the first reference.
    private static void Describe(HttpContext context, ProblemDetails problem, Exception? error)
    {
        problem.Extensions.Remove("traceId");
        var logger = context.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(ErrorResponses));
        if (problem.Status is not >= StatusCodes.Status500InternalServerError)
        {
            if (error is not null)
            {
                LogBadRequest(logger, error);
            }

            return;
        }

        if (problem.Extensions.ContainsKey(ReferenceField))
        {
            return;
        }

        var reference = RandomNumberGenerator.GetString(ReferenceCharacters, ReferenceLength);
        problem.Extensions[ReferenceField] = reference;
        problem.Detail = ErrorMessages.ServerError(reference);
        LogServerError(logger, reference, error);
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Server error. Reference {ReferenceId}.")]
    private static partial void LogServerError(ILogger logger, string referenceId, Exception? error);

    [LoggerMessage(Level = LogLevel.Debug, Message = "Bad request.")]
    private static partial void LogBadRequest(ILogger logger, Exception error);

    // Answers an exception outside Development, whatever the request accepts.
    private sealed class ExceptionAnswer : IExceptionHandler
    {
        public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
        {
            var problem = new ProblemDetails { Status = httpContext.Response.StatusCode };
            Describe(httpContext, problem, exception);
            await Results.Problem(problem).ExecuteAsync(httpContext);
            return true;
        }
    }
}

// Someone else saved first. A filter, and not the error handler, so that Development answers the same.
internal sealed class SaveConflictFilter(ProblemDetailsFactory problems) : IExceptionFilter
{
    public void OnException(ExceptionContext context)
    {
        if (context.Exception is not DbUpdateConcurrencyException)
        {
            return;
        }

        var problem = problems.CreateProblemDetails(
            context.HttpContext, StatusCodes.Status409Conflict, detail: ErrorMessages.SaveConflict);
        context.Result = new ObjectResult(problem) { StatusCode = problem.Status };
        context.ExceptionHandled = true;
    }
}
