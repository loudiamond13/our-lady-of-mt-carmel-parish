using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Shared.Email;

namespace OLMCP.Server.Tests.Support.Planted;

// A made-up action that asks for an email, as a page of a later phase will.
[ApiController, Route("api/v1/planted-emails"), Authorize(PlantedAccessController.Policy)]
public sealed class PlantedEmailController : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Ask(CancellationToken cancel)
    {
        // Taken here, because a public action cannot name the app's internal types.
        var services = HttpContext.RequestServices;
        services.GetRequiredService<EmailQueue>().Add(EmailKind.SignInCode, Guid.NewGuid(), null);
        await services.GetRequiredService<AppDbContext>().SaveChangesAsync(cancel);
        return Ok();
    }
}
