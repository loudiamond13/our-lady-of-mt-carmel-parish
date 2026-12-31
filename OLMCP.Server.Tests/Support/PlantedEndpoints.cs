using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;

// Made-up controllers for the tests. Only a test app that asks for them serves them.
namespace OLMCP.Server.Tests.Support.Planted;

[ApiController, Route("api/v1/planted")]
public sealed class PlantedAccessController : ControllerBase
{
    public const string Policy = "Planted";

    // Declares nothing.
    [HttpGet("undeclared")]
    public IActionResult Undeclared() => Ok();

    // Asks for sign-in but names no policy.
    [HttpGet("bare"), Authorize]
    public IActionResult Bare() => Ok();

#pragma warning disable RS0030 // Planted, so that a test shows it is refused.
    [HttpGet("roles"), Authorize(Roles = "Planted")]
#pragma warning restore RS0030
    public IActionResult Roles() => Ok();

    // Open to everyone, and not on the public list of the test.
    [HttpGet("open"), AllowAnonymous]
    public IActionResult Open() => Ok();

    // The same route with another method.
    [HttpPost("open"), AllowAnonymous]
    public IActionResult OpenPost() => Ok();

    [HttpGet("named"), Authorize(Policy)]
    public IActionResult Named() => Ok();
}

// Declares its access, but sits outside /api/v1/.
[ApiController, Route("api/v10/planted")]
public sealed class PlantedOutsideController : ControllerBase
{
    [HttpGet, Authorize(PlantedAccessController.Policy)]
    public IActionResult Get() => Ok();
}

public sealed record PlantedInput(string Text, int Count);

// Actions that fail, for ErrorResponseTests.
[ApiController, Route("api/v1/planted-errors"), Authorize(PlantedAccessController.Policy)]
public sealed class PlantedErrorController : ControllerBase
{
    // A made-up server name, as a real failure might carry one.
    public const string PlantedText = "Cannot reach planted-db-server";

    [HttpGet("throws")]
    public IActionResult Throws() => throw new InvalidOperationException($"{PlantedText} for {Request.Path}");

    // Answers 500 itself, with no exception.
    [HttpGet("answers")]
    public IActionResult Answers() => Problem(detail: PlantedText, statusCode: StatusCodes.Status500InternalServerError);

    [HttpGet("too-large")]
    public IActionResult TooLarge() =>
        throw new BadHttpRequestException($"{PlantedText} for {Request.Path}", StatusCodes.Status413PayloadTooLarge);

    [HttpPost("read")]
    public IActionResult Read(PlantedInput input) => Ok(input);

    // Fails when the test app points at a made-up server.
    [HttpGet("database")]
    public async Task<IActionResult> Database([FromServices] AppDbContext database, CancellationToken cancel)
    {
        await database.Database.OpenConnectionAsync(cancel);
        return Ok();
    }

    // Both routes match a number, so the request fails before any action runs.
    [HttpGet("twice/{number:int}")]
    public IActionResult First(int number) => Ok(number);

    [HttpGet("twice/{number:long}")]
    public IActionResult Second(long number) => Ok(number);
}
