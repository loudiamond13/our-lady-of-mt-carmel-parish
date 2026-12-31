using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Shared.Errors;
using OLMCP.Server.Shared.Health;
using OLMCP.Server.Shared.Hosting;
using OLMCP.Server.Shared.Logging;
using OLMCP.Server.Shared.Pages;
using OLMCP.Server.Shared.Preview;
using OLMCP.Server.Shared.Security;
using OLMCP.Server.Shared.Time;

const string ApiDescriptionPolicy = "ApiDescription";

var builder = WebApplication.CreateBuilder(args);

// Build output would add a catch-all for files missing from the asset list. It declares no access.
builder.Configuration["DisableStaticAssetNotFoundRuntimeFallback"] = "true";

builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);

// D-58: one day, this host only, no preload list.
builder.Services.AddHsts(options =>
{
    options.MaxAge = TimeSpan.FromDays(1);
    options.IncludeSubDomains = false;
    options.Preload = false;
});

// The redirect does nothing without a known port. Development keeps the port of its launch profile.
if (!builder.Environment.IsDevelopment())
{
    builder.Services.AddHttpsRedirection(options => options.HttpsPort = 443);
}

builder.Services.AddLogFiles();
// What only the host can tell, as lines in the log (DEP-11).
builder.Services.AddHostedService<HostReport>();
builder.Services.AddErrorResponses();
// In every environment, so a lost save never shows as a server error.
builder.Services.AddControllers(options => options.Filters.Add<SaveConflictFilter>());
builder.Services.AddOpenApi();

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<TimeZoneFinder>(ParishClock.FindSystemZone);
builder.Services.AddSingleton(services => ParishClock.Create(
    services.GetRequiredService<TimeProvider>(), services.GetRequiredService<TimeZoneFinder>()));
builder.Services.AddSingleton(services => MailSettings.Read(
    services.GetRequiredService<IConfiguration>(), services.GetRequiredService<IHostEnvironment>()));
builder.Services.AddSingleton<EmailLink>();

// With no connection string the app still starts, and /health reports the database as unavailable.
builder.Services.AddDbContext<AppDbContext>((services, options) =>
    options.UseSqlServer(services.GetRequiredService<IConfiguration>().GetConnectionString("AppDb")));
builder.Services.AddHealthChecks().AddCheck<DatabaseHealthCheck>("database");
builder.Services.AddScoped<RolePermissions>();
builder.Services.AddScoped<EmailQueue>();
// The writer asks whether there is a web request, so no job entry is written inside one.
builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton(AuditRules.App);
builder.Services.AddScoped<AuditWriter>();

builder.Services.AddAuthentication(NoSignInHandler.SchemeName)
    .AddScheme<AuthenticationSchemeOptions, NoSignInHandler>(NoSignInHandler.SchemeName, null);

// Whatever does not declare who may use it is refused.
var refuse = new AuthorizationPolicyBuilder().RequireAssertion(_ => false).Build();
builder.Services.AddAuthorizationBuilder()
    .SetDefaultPolicy(refuse)
    .SetFallbackPolicy(refuse)
    .AddPolicy(ApiDescriptionPolicy, policy => policy.RequireAssertion(_ => true));

var app = builder.Build();

// Created now, so a missing time zone or a dangerous mail setting (D-417) stops the start.
try
{
    app.Services.GetRequiredService<ParishClock>();
    app.Services.GetRequiredService<MailSettings>();
}
catch (Exception error)
{
    app.LogFailedStart(error);
    throw;
}

// First of all, so the line holds the status and the time of the finished answer.
app.UseRequestLines();

// Early, so it answers whatever a later step throws. Development keeps the framework's own page.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler();
}

// Before the redirect and the lock, so it sees the first request as it arrived.
app.UseProxyReport();

// Before the redirect, so the redirect carries the headers too.
app.UseSecurityHeaders();
if (!app.Environment.IsDevelopment())
{
    app.UseHstsOnEveryAnswer();
}

app.UseHttpsRedirection();
var site = SiteAddress.Read(app.Configuration, app.Logger);
// Before routing, so no page, file or call is reached without a pass (D-244).
app.UsePreviewLock(site);
// Named here, so that routing runs inside the error handler.
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

var files = app.MapStaticAssets().AllowAnonymous();
// The built page file and its copies open at no address of their own, because the server fills the
// head of a page first. A route of our own does not win over a file, so their answer is replaced.
files.Add(endpoint =>
{
    if (endpoint is RouteEndpointBuilder { RoutePattern.RawText: { } route }
        && route.Contains(".html", StringComparison.OrdinalIgnoreCase))
    {
        endpoint.RequestDelegate = context =>
            Results.Problem(statusCode: StatusCodes.Status404NotFound).ExecuteAsync(context);
    }
});

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().RequireAuthorization(ApiDescriptionPolicy);
}

app.MapHealthChecks("/health", new() { ResponseWriter = HealthResponse.WriteAsync }).AllowAnonymous();
app.MapControllers();
app.Map("/api/{**path}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound)).AllowAnonymous();
// Every page address. The server writes the head of the page before any script runs.
var pages = PageAnswer.Read(app.Environment.WebRootFileProvider, site);
app.MapMethods("{*path:nonfile}", [HttpMethods.Get, HttpMethods.Head], pages.For)
    .WithOrder(int.MaxValue)
    .AllowAnonymous();
// A path that looks like a file and matched nothing else.
app.MapMethods(
        "{*path:file}",
        [HttpMethods.Get, HttpMethods.Head],
        () => Results.Problem(statusCode: StatusCodes.Status404NotFound))
    .WithOrder(int.MaxValue)
    .AllowAnonymous();

app.Run();
