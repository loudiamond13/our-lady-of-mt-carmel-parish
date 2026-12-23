using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Shared.Health;
using OLMCP.Server.Shared.Security;

const string ApiDescriptionPolicy = "ApiDescription";

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

// With no connection string the app still starts, and /health reports the database as unavailable.
builder.Services.AddDbContext<AppDbContext>((services, options) =>
    options.UseSqlServer(services.GetRequiredService<IConfiguration>().GetConnectionString("AppDb")));
builder.Services.AddHealthChecks().AddCheck<DatabaseHealthCheck>("database");

builder.Services.AddAuthentication(NoSignInHandler.SchemeName)
    .AddScheme<AuthenticationSchemeOptions, NoSignInHandler>(NoSignInHandler.SchemeName, null);

// Whatever does not declare who may use it is refused.
var refuse = new AuthorizationPolicyBuilder().RequireAssertion(_ => false).Build();
builder.Services.AddAuthorizationBuilder()
    .SetDefaultPolicy(refuse)
    .SetFallbackPolicy(refuse)
    .AddPolicy(ApiDescriptionPolicy, policy => policy.RequireAssertion(_ => true));

var app = builder.Build();

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapStaticAssets().AllowAnonymous();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().RequireAuthorization(ApiDescriptionPolicy);
}

app.MapHealthChecks("/health", new() { ResponseWriter = HealthResponse.WriteAsync }).AllowAnonymous();
app.MapControllers();
app.Map("/api/{**path}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound)).AllowAnonymous();
app.MapFallbackToFile("/index.html").AllowAnonymous();

app.Run();
