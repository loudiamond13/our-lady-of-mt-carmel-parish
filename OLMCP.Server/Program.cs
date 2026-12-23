using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Shared.Health;
using OLMCP.Server.Shared.Security;
using OLMCP.Server.Shared.Time;

const string ApiDescriptionPolicy = "ApiDescription";

var builder = WebApplication.CreateBuilder(args);

// Build output would add a catch-all for files missing from the asset list. It declares no access.
builder.Configuration["DisableStaticAssetNotFoundRuntimeFallback"] = "true";

builder.Services.AddControllers();
builder.Services.AddOpenApi();

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<TimeZoneFinder>(ParishClock.FindSystemZone);
builder.Services.AddSingleton(services => ParishClock.Create(
    services.GetRequiredService<TimeProvider>(), services.GetRequiredService<TimeZoneFinder>()));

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

// Created now, so a missing time zone stops the start and not a later request.
app.Services.GetRequiredService<ParishClock>();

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
