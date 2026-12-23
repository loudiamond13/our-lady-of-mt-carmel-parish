using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

// Made-up controllers for EndpointPolicyTests. Only a test app that asks for them serves them.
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

    [HttpGet("roles"), Authorize(Roles = "Planted")]
    public IActionResult Roles() => Ok();

    // Open to everyone, and not on the public list of the test.
    [HttpGet("open"), AllowAnonymous]
    public IActionResult Open() => Ok();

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
