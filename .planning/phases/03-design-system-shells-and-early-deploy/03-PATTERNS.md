---
phase: 03-design-system-shells-and-early-deploy
created: 2026-12-27T16:40:17-06:00
updated: 2026-12-27T16:40:17-06:00
---

# Phase 3: Design system, shells and early deploy - Pattern Map

**Mapped:** 2026-12-27
**Files analyzed:** 54 rows (some rows stand for a small group)
**Analogs found:** 45 of 54 rows (26 exact, 8 role-match, 11 partial), 9 without one

How to read this file:

- Paths start at the repo root. All named analogs are tracked in git.
- New file names below are proposals from the research. The folders are fixed by a gate, the names are not.
- Rulings D-299 to D-310 win over the research text.
- "Partial" means: copy the style and the shape, not the logic.
- Section "Existing checks that will react" is the most important one for planning. Those checks go red when Phase 3 files appear.

## File Classification

### Server

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `OLMCP.Server/Program.cs` (modify) | config | request-response | itself | exact |
| `OLMCP.Server/Shared/Preview/PreviewLock.cs` | middleware | request-response | `OLMCP.Server/Shared/Security/SecurityHeaders.cs` | role-match |
| `OLMCP.Server/Shared/Preview/PreviewPass.cs` | utility | transform | `OLMCP.Server/Shared/Time/ParishClock.cs` | partial |
| `OLMCP.Server/Shared/Preview/TryCounter.cs` | service | event-driven | `OLMCP.Server/Shared/Time/ParishClock.cs` | partial |
| `OLMCP.Server/Shared/Preview/` pages, style, script, fonts, picture | static content | file-I/O | none | none |
| `OLMCP.Server/Shared/Pages/PageList.cs` | config | transform | `OLMCP.Server/Shared/Errors/ErrorMessages.cs` | role-match |
| `OLMCP.Server/Shared/Pages/PageHead.cs` | utility | transform | none | none |
| `OLMCP.Server/Shared/Pages/PageAnswer.cs` | route | request-response | `OLMCP.Server/Shared/Health/HealthResponse.cs`, `Program.cs:104-112` | role-match |
| First deploy measuring lines (memory, start, stop, private folder) | service | event-driven | `OLMCP.Server/Shared/Logging/LogSetup.cs` | partial |
| `OLMCP.Server/OLMCP.Server.csproj` (modify: memory mode, D-299) | config | none | itself | exact |
| `OLMCP.Server/web.config` | config | none | none | none |
| `OLMCP.Server.Tests/Shared/Preview/PreviewLockTests.cs` | test | request-response | `OLMCP.Server.Tests/Shared/Security/SecurityHeaderTests.cs` | exact |
| `OLMCP.Server.Tests/Unit/Shared/Preview/PreviewPassTests.cs`, `TryCounterTests.cs` | test | transform | `OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs` | exact |
| `OLMCP.Server.Tests/Shared/Pages/PageAnswerTests.cs`, `PageHeadTests.cs`, `PageListTests.cs` | test | request-response | `SecurityHeaderTests.cs` | exact |
| `OLMCP.Server.Tests/Support/PageFolder.cs` (moved out) | test helper | file-I/O | private class in `SecurityHeaderTests.cs:138-150` | exact |
| `EndpointPolicyTests.cs`, `SecurityHeaderTests.cs`, `LogSafetyTests.cs`, `PublishedAppTests.cs` (check or modify) | test | request-response | themselves | exact |

### Client

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `olmcp.client/package.json`, `package-lock.json` (modify) | config | none | itself | exact |
| `olmcp.client/index.html` (modify: head marker, start message) | config | none | itself | exact |
| `olmcp.client/src/index.css` (modify: tokens) | config | none | itself, one line today | none |
| `olmcp.client/src/main.tsx`, `App.tsx` (modify) | provider | request-response | themselves | exact |
| `olmcp.client/src/ui/*.tsx` (button, icon button, panel, skeleton) | component | none | `olmcp.client/src/App.tsx` | partial |
| `olmcp.client/src/components/*.tsx` (logo mark, ridgeline, skip link, page heading, message page, announcer) | component | none | `src/App.tsx` | partial |
| `olmcp.client/src/hooks/*.ts` (arrival, menu, screen range) | hook | event-driven | none | none |
| `olmcp.client/src/core/api/client.ts`, `errors.ts` | service | request-response | none | none |
| `olmcp.client/src/core/routes/*` (router, prefetch link, page loaders, page list) | route | request-response | none | none |
| `olmcp.client/src/layouts/PublicLayout.tsx`, `AdminLayout.tsx`, skeletons | component | event-driven | none | none |
| `olmcp.client/src/modules/public/pages/*` | component | request-response | `src/App.tsx` | partial |
| `olmcp.client/src/modules/admin/pages/*` | component | request-response | `src/App.tsx` | partial |
| `olmcp.client/src/**/*.test.tsx` | test | none | `olmcp.client/src/App.test.tsx`, `main.test.tsx` | exact |
| `olmcp.client/public/` share picture | static content | file-I/O | `olmcp.client/public/favicon.svg` | partial |
| `olmcp.client/.oxlintrc.json` (modify: fetch, icons, admin imports) | config | none | itself | exact |
| `olmcp.client/vite.config.ts` (modify: `optimizeDeps` for new packages) | config | none | itself | exact |

### Browser tests

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `olmcp.client/e2e/` shared watcher and page list | test helper | event-driven | `olmcp.client/e2e/home.spec.ts:4-41` | exact |
| `pages`, `widths`, `targets`, `axe`, `keyboard`, `loading`, `fonts`, `design`, `admin-shell`, `lock` `.spec.ts` | test | request-response | `home.spec.ts` | exact |
| `olmcp.client/e2e/home.spec.ts`, `health.spec.ts` (modify) | test | request-response | themselves | exact |
| `olmcp.client/playwright.config.ts` (modify: lock off, second server) | config | none | itself | exact |

### Tools and workflows

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `tools/gates/size-budgets.mjs` and test (modify) | utility | batch | itself | exact |
| `tools/gates/theme-tokens.test.mjs` | test | file-I/O | `tools/gates/project-settings.test.mjs` | role-match |
| `tools/gates/package-content.mjs` and test (modify) | utility | file-I/O | itself | exact |
| `tools/gates/package-exceptions.json` (modify) | config | none | itself | exact |
| `tools/gates/workflow-content.test.mjs` (modify) | test | file-I/O | itself | exact |
| `tools/with-app.mjs` and test (modify) | utility | request-response | itself | exact |
| Check that no "not ready" page is left (D-248) | utility | file-I/O | `tools/gates/client-layout.mjs` | role-match |
| `tools/deploy/find-package.mjs` and test | service | request-response | `tools/merge/merge-pull-request.mjs` | exact |
| `tools/deploy/deploy.mjs` and test | service | batch | `tools/with-app.mjs` | role-match |
| `tools/deploy/` Web Deploy runner and test | service | file-I/O | `tools/repo-settings/repo-settings.mjs:65-90`, `tools/ask-window/ask-window.mjs:63-111` | role-match |
| `tools/deploy/` health wait and test | utility | request-response | `tools/with-app.mjs:99-121` | exact |
| `tools/deploy/keep-rules` test (Windows only) | test | file-I/O | `PublishedAppTests.cs` as the Windows-only idea | partial |
| `tools/deploy/` keep list (`logs`, `keep`) | config | none | `tools/gates/package-exceptions.json` | partial |
| `tools/deploy/app_offline.htm` | static content | none | none | none |
| Local command that makes a preview code | utility | transform | `tools/ask-window/ask-window.mjs:69` for random bytes | partial |
| `tools/repo-settings/settings.json`, `.mjs`, test (modify, D-303) | config | CRUD | itself | exact |
| `.github/workflows/deploy.yml` | config | event-driven | `.github/workflows/weekly.yml`, `ci.yml` job `published-app` | role-match |
| `.github/workflows/ci.yml` (modify: Windows keep-rules step) | config | batch | itself, job `published-app` | exact |

## Existing checks that will react

Plan the change of each check in the same plan as the file that upsets it. Test first: change the expectation, see it fail, then change the code.

| Check | What happens | What to do |
|---|---|---|
| `tools/gates/client-layout.mjs:65-67, 82-89` | **A second stylesheet anywhere in `olmcp.client` fails**, also in `public/`. The message is "src/index.css is the only stylesheet" | The style file of "Coming soon" and the code page cannot sit in `olmcp.client`. Keep it with the server, for example as embedded files under `OLMCP.Server/Shared/Preview/`. `OLMCP.Server/wwwroot` is not an option: it is ignored by git and emptied by each client build |
| `tools/gates/client-layout.mjs:52-57` | Each `X.test.tsx` needs `X.ts` or `X.tsx` beside it | One test file per source file, in the same folder |
| `tools/gates/workflow-content.test.mjs:846` | Every workflow must be on its list, line by line | Add a full `deploy.yml` entry |
| `tools/gates/workflow-content.test.mjs:880` | **"no workflow uses a stored secret"** refuses the word `secrets` in every workflow | Allow it in `deploy.yml` only, by exact names and only in the `deploy` job. Keep the rule for all others |
| `tools/gates/workflow-rules.mjs:8-10` | Only a small part of YAML is read | Two-space indentation, one-line values and lists, `{}` and block text only |
| `olmcp.client/e2e/health.spec.ts:16-20` | Expects exactly three setting names in `config.webServer.env` | Add the lock setting. **With two servers in a list, Playwright sets `config.webServer` to `null`**, so this test must read them another way. This version also has `project.webServer`, a list on each project |
| `olmcp.client/e2e/home.spec.ts:71-76` | Expects 200 for an unknown address | Now 404 and the "page not found" words (PUB-13) |
| `olmcp.client/e2e/home.spec.ts:26-30` | Any answer of 400 or more fails the test | The 404 test names its one address. Do not loosen the shared rule |
| `LogSafetyTests.cs:244-262` | Runs as `Production` and expects 200 for `/some/page` | It needs the lock off, and a known address or status 404 |
| `LogSafetyTests.cs:500-501` | The helper `App(...)` runs as `Production` | Lock off by default there, or most of these tests meet "Coming soon" |
| `PublishedAppTests.cs:116-121, 140-144` | Runs as `Production` and looks for `<div id="root">` and a script | Set the lock off. It already looks for the real page, so it goes red if the lock stays on |
| `SecurityHeaderTests.cs:25-32, 51` | `/` gives 200, and no answer sets a cookie | True only with the lock off. Test the lock's cookie in its own class |
| `EndpointPolicyTests.cs:17-21` | Lists the exact public routes | Stays the same when the new fallback keeps the pattern `{*path:nonfile}` for GET and HEAD |
| `tools/with-app.mjs:118` | Accepts any 200 page with the parish name. "Coming soon" has both | Set the lock off in `env` (lines 172-178), and also look for something only the real page has. Its test page is `with-app.test.mjs:14` |
| `tools/gates/size-budgets.mjs:15, 156` | Fails when an admin chunk exists and no admin entry is named | Change it before the first file under `modules/admin` |
| `tools/gates/licenses.mjs:26`, `notices.mjs:210` | OFL-1.1 is refused | Two exceptions, see below |
| `tools/repo-settings/repo-settings.test.mjs:75-127` | Holds every planned call and name | Add the environment calls there first |
| Script tests on Linux in `ci.yml` | A skipped script test fails the job (D-84) | The keep-rules test needs Windows. The Linux job runs `tools/**/*.test.mjs`, so give this file a name outside that pattern and start it by name in the `published-app` job |
| `CA1716`, noted in `ParishClockTests.cs:11` | A **public** type in a namespace with the word `Shared` fails the build | The research shows `public sealed class PreviewPass`. Make it `internal`. Test namespaces leave out the word `Shared` |
| `BannedSymbols.txt` | `DateTime.Now`, `GetLocalNow` and others fail the build | Use `TimeProvider.GetUtcNow()` or `ParishClock` |
| `olmcp.client/vite.config.ts:65-68` | Coverage below 85 percent of lines or 80 percent of branches fails | Each new source file comes with tests |

## Pattern Assignments

### `OLMCP.Server/Program.cs` (config, request-response)

**Analog:** itself. The order is the pattern.

**Where the lock goes** (lines 82-95): after `UseHttpsRedirection`, before `UseRouting`.

```csharp
// Before the redirect, so the redirect carries the headers too.
app.UseSecurityHeaders();
if (!app.Environment.IsDevelopment())
{
    app.UseHstsOnEveryAnswer();
}

app.UseHttpsRedirection();
// Named here, so that routing runs inside the error handler.
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

app.MapStaticAssets().AllowAnonymous();
```

**What the page answer replaces** (line 105), and the shape to copy for it (lines 107-112):

```csharp
app.MapFallbackToFile("/index.html").AllowAnonymous();
// A path that looks like a file and matched nothing else.
app.MapMethods(
        "{*path:file}",
        [HttpMethods.Get, HttpMethods.Head],
        () => Results.Problem(statusCode: StatusCodes.Status404NotFound))
    .WithOrder(int.MaxValue)
    .AllowAnonymous();
```

**Registering a service that uses the clock** (lines 40-43). Every endpoint declares its access: `.AllowAnonymous()` or a named policy.

```csharp
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<TimeZoneFinder>(ParishClock.FindSystemZone);
builder.Services.AddSingleton(services => ParishClock.Create(
    services.GetRequiredService<TimeProvider>(), services.GetRequiredService<TimeZoneFinder>()));
```

---

### `OLMCP.Server/Shared/Preview/PreviewLock.cs` (middleware, request-response)

**Analog:** `OLMCP.Server/Shared/Security/SecurityHeaders.cs`

**Shape** (lines 4-6 and 28-40): an `internal static` class with one `Use...` extension, `app.Use`, and a comment that says why.

```csharp
namespace OLMCP.Server.Shared.Security;

internal static class SecurityHeaders

    // Set when the answer starts, so refused, failed and redirected requests carry them too.
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) => app.Use((context, next) =>
    {
        context.Response.OnStarting(static state =>
        {
            var headers = ((HttpContext)state).Response.Headers;
            headers.ContentSecurityPolicy = ContentSecurityPolicy;
```

- The security headers are set by the step before it. The lock adds only `X-Robots-Tag` and `Cache-Control`.
- The content policy already has `form-action 'self'`, so the code page needs no change to it.
- Read settings as `LogSetup.cs:89` does: `configuration["Logs:Folder"] is { Length: > 0 } chosen ? chosen : DefaultFolder`. An empty value counts as missing. For the lock, missing means on (fail closed).
- The switch, the code and the site address (D-301, D-309) are host settings. Do not put a value in `appsettings.json`: `package-content.mjs:100-103` compares that file with the tracked one, and the repo is public.
- The one log line for "on without a valid code" follows `LogSetup.cs:120-124`. It never holds the value.

---

### `PreviewPass.cs` and `TryCounter.cs` (utility and service)

**Analog:** `OLMCP.Server/Shared/Time/ParishClock.cs`

**Shape** (lines 6-13): `internal sealed`, primary constructor, time from `TimeProvider`.

```csharp
// The parish date and time, whatever zone the server is in.
internal sealed class ParishClock(TimeProvider time, TimeZoneInfo zone)
{
    private const string ZoneName = "Asia/Manila";

    public DateTimeOffset Now => TimeZoneInfo.ConvertTime(time.GetUtcNow(), zone);
```

- The logic of the pass is in the research, Pattern 1. It ran in a trial.
- The counter is shared by all requests, so it needs a lock. There is no such class in the repo yet. The research did not run it.
- D-281: 20 wrong tries in 15 minutes, for everyone together. D-308: a restart sets it to zero.

---

### `PageList.cs`, `PageHead.cs`, `PageAnswer.cs`

**Analogs:** `OLMCP.Server/Shared/Errors/ErrorMessages.cs`, `OLMCP.Server/Shared/Health/HealthResponse.cs`

**Approved words in one place, with the ruling** (`ErrorMessages.cs:3-7`):

```csharp
// The owner approved both texts word for word (D-51).
internal static class ErrorMessages
{
    public const string SaveConflict =
```

**Status and content type, then the text** (`HealthResponse.cs:10-16`):

```csharp
public static Task WriteAsync(HttpContext context, HealthReport report)
{
    var healthy = report.Status == HealthStatus.Healthy;
    context.Response.StatusCode = healthy ? StatusCodes.Status200OK : StatusCodes.Status503ServiceUnavailable;
    context.Response.ContentType = "application/json; charset=utf-8";
    return context.Response.WriteAsync(healthy ? Ok : Unavailable, context.RequestAborted);
}
```

- Addresses, titles and descriptions come from `03-UI-SPEC.md`, "Pages and titles" (D-292). The home description is the one in `olmcp.client/index.html:9` (D-145).
- The head builder has no analog. Use the research, Pattern 2, with `HtmlEncoder`.
- Most server tests have an empty web folder (`AppFactory.cs:65-67`). A missing `index.html` must not stop the app.

---

### First deploy measuring lines (service, event-driven)

**Analog:** `OLMCP.Server/Shared/Logging/LogSetup.cs`

**Log line pattern** (lines 80-81, 120-121): a `partial` class and a generated method.

```csharp
private static ILogger Logger(WebApplication app) =>
    app.Services.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(LogSetup));

[LoggerMessage(Level = LogLevel.Information, Message = "{Method} {Path} answered {Status} in {ElapsedMs} ms")]
private static partial void LogRequest(ILogger logger, string method, string path, int status, double elapsedMs);
```

- The lines hold numbers and yes or no. No address, server name or path.
- The repo has no timer and no hosted service yet. The hourly memory line is new ground.
- An error is named by its type only, as in `DatabaseHealthCheck.cs:65-67`.

---

### Server tests for the lock and the pages

**Analogs:** `SecurityHeaderTests.cs`, `ParishClockTests.cs`, `LogSafetyTests.cs`

**One test with a web folder and a made-up host** (`SecurityHeaderTests.cs:17-18, 34-52`):

```csharp
// HSTS skips localhost, so the tests use a made-up host.
private const string Site = "https://parish.example.test";

[Theory]
[MemberData(nameof(Answers))]
public async Task EveryAnswerCarriesTheSecurityHeaders(string path, HttpStatusCode status)
{
    using var page = new PageFolder();
    await using var app = AppFactory.WithoutDatabase(planted: true, webRoot: page.Path);
    using var client = app.CreateClient();

    using var response = await client.GetAsync(Site + path, Cancel);

    Assert.Equal(status, response.StatusCode);
```

**Settings for one app** (`LogSafetyTests.cs:500-501`). The lock tests pass their code and switch this way:

```csharp
private static AppFactory App(params (string Key, string Value)[] settings) =>
    AppFactory.WithoutDatabase("Production", planted: true, settings: settings.ToDictionary(set => set.Key, set => set.Value));
```

**Page folder to move into `Support/`** (`SecurityHeaderTests.cs:139-150`). Give it the head marker and, for the lock, a script and a picture:

```csharp
private sealed class PageFolder : IDisposable
{
    public PageFolder()
    {
        Path = Directory.CreateDirectory(System.IO.Path.Combine(AppContext.BaseDirectory, "page-" + Guid.NewGuid().ToString("N"))).FullName;
        File.WriteAllText(System.IO.Path.Combine(Path, "index.html"), $"<!doctype html><title>{PageText}</title>");
    }
```

A page folder like this is not in the static file list of the build. So the closed `.html` addresses of the research, Pattern 2, are proven only against the published app: in `PublishedAppTests.cs` or in a browser test.

**Time** (`ParishClockTests.cs:47-52`, and line 104 for a whole app). Use it for the 30 days and the 15 minutes:

```csharp
time.Advance(TimeSpan.FromMinutes(1));

await using var app = App(services => services.AddSingleton<TimeProvider>(time));
```

**Nothing typed reaches the log** (`LogSafetyTests.cs:192-196, 503, 522-523`). Use it for the preview code:

```csharp
private static string Planted() => "planted-" + Guid.NewGuid().ToString("N")[..12];

var written = Written(app.LogFiles);
foreach (var value in new[] { inQuery, inHeader, inBody, Address })
{
    Assert.DoesNotContain(value, written, StringComparison.Ordinal);
}
```

Class names end in `Tests`, methods are sentences, classes are `public sealed`, and `Cancel` is `TestContext.Current.CancellationToken`. Test codes are made up at run time, so no scanner finds a value.

---

### `olmcp.client/src/main.tsx` and `App.tsx` (provider)

**Analog:** themselves (`main.tsx:1-16`)

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import './index.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('The page has no element with id "root".');
}
```

- Import order: packages, an empty line, then own files. Single quotes, 120 columns (`package.json:50-53`).
- `main.test.tsx` checks this error and the level 1 heading. Keep both true with the router. The heading now comes after a lazy load.
- The alias `@/` exists (`tsconfig.json:15-17`, `vite.config.ts:35-37`), but no file uses it yet. Choose one style in the first client plan.
- Add new packages to `optimizeDeps.include` (`vite.config.ts:44-45`): "Bundled up front, or Vite reloads a test while it runs."

---

### Client components, layouts and pages

**Analog:** `olmcp.client/src/App.tsx`, partial. It is the only component.

```tsx
export default function App() {
  return (
    <main>
      <h1>Our Lady of Mt. Carmel Parish</h1>
    </main>
  );
}
```

- Function components with a default export. That also fits `lazy`, which needs `default`.
- Everything else comes from `03-UI-SPEC.md` ("Parts to build", "Public shell", "Admin shell") and the research, Patterns 3 to 5 and 8.
- No `style` attribute, no second stylesheet.

**Test pattern** (`App.test.tsx:1-23`):

```tsx
import axe from 'axe-core';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

test('axe finds nothing on the rendered page', async () => {
  const screen = await render(<App />);
  await expect.element(screen.getByRole('main')).toBeVisible();

  const { violations } = await axe.run(document.body);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});
```

Any console message fails the test, by `olmcp.client/test/setup.ts`. So a route without a `HydrateFallback` fails at once.

---

### `olmcp.client/.oxlintrc.json` (config)

**Analog:** itself (lines 14-23). Each rule has a short reason above it.

```jsonc
    // The stylesheet import has no name, by design.
    "import/no-unassigned-import": ["error", { "allow": ["**/*.css"] }]
```

Three new rules are needed: only `core/api` calls `fetch`, icons come from `lucide-react` only, and public code never imports `modules/admin`. There are no `overrides` yet. Check that the installed oxlint has the rule for each. If not, write a small gate like `client-layout.mjs`.

---

### `olmcp.client/e2e/*.spec.ts` (test, request-response)

**Analog:** `olmcp.client/e2e/home.spec.ts`

**Move this into the shared helper** (lines 21-41):

```ts
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', (message) => problems.push(`console ${message.type()}: ${message.text()}`));
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('requestfailed', (request) => problems.push(`failed request: ${request.url()}`));
  page.on('response', (response) => {
    if (response.status() >= 400) {
      problems.push(`answer ${response.status()}: ${response.url()}`);
    }
  });
```

**Widths as a loop** (lines 61-69). Add the check that no visible element ends beyond the edge:

```ts
for (const width of [320, 768]) {
  test(`the page fits a screen of ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('/');

    await expect(parishName(page)).toBeVisible();
    expect(await pageWidth(page)).toBeLessThanOrEqual(width);
  });
}
```

**axe** (lines 56-58): `new AxeBuilder({ page }).analyze()`, then compare the list of ids with `[]`.

The policy text is written out in full in `home.spec.ts:10-12` and in `SecurityHeaderTests.cs:13-15`. It does not change in this phase.

---

### `olmcp.client/playwright.config.ts` (config)

**Analog:** itself (lines 87-103)

```ts
    // A busy port is an error, so another program is never tested or touched.
    reuseExistingServer: false,
    env: {
      ASPNETCORE_ENVIRONMENT: 'Production',
      ASPNETCORE_URLS: origin,
      Logs__Folder: join(folder, 'logs'),
    },
```

- Lock off here, in `with-app.mjs` and in the published app test, before the lock exists (Wave 0).
- The server with the lock on needs its own port, its own log folder and a code made at run time. The JSON report holds `webServer.env`, so the code may not be in it. The config already solves this for the database at lines 53-55: it sets the value on this process, not in `env`.
- Publish once. Two publishes at the same time would write to the same build folders.
- Port 7218 is used by the browser tests and `with-app.mjs`, 7219 by Vitest.

---

### `tools/gates/size-budgets.mjs` (utility, batch)

**Analog:** itself

**To change to lists of start files** (lines 11-15, 139-150):

```js
// 1 KB is 1000 bytes (D-151).
const limits = { public: 150_000, admin: 250_000 };
const publicEntry = 'index.html';
// The manifest key of the admin portal's entry, when there is one.
export const adminEntry = null;
```

**To reuse as it is** (lines 28-39): `firstLoad` follows static imports and counts each file once. Call it for every start file and join the sets.

```js
export function firstLoad(manifest, entry) {
  // A set keeps one of each, and also visits what is added while it is walked.
  const keys = new Set([entry]);
  const files = new Set();
  for (const key of keys) {
```

**Test samples** (`size-budgets.test.mjs:14-15, 37-56`): `entry(...)`, `part(...)`, `sample(t, manifest, files, page)` and `judge(...)`. The planted admin import is one more manifest built with these.

---

### `tools/gates/package-content.mjs` and `package-exceptions.json`

**Analog:** themselves

- `needed` (lines 14-24): add `app/web.config`.
- `banned` (line 38): `/^(\.vite|\.git|logs)$/`. Add the folder `keep` (D-304) and `app_offline.htm`.
- `package-content.test.mjs` has a full sample package. Extend it first.

**Exception for each font** (shape from `package-exceptions.json:34-41`):

```json
  {
    "system": "npm",
    "name": "axe-core",
    "version": "4.14.1",
    "kind": "license",
    "reason": "Used by tests only.",
    "ruling": "D-05"
  },
```

---

### `tools/deploy/find-package.mjs` (service, request-response)

**Analog:** `tools/merge/merge-pull-request.mjs`, with `ghClient` from `tools/repo-settings/repo-settings.mjs`

**Reuse the GitHub call** (`merge-pull-request.mjs:17`):

```js
import { ghClient, originRepo, ownFile, readOrigin, sameFile } from '../repo-settings/repo-settings.mjs';
```

**Stop on any answer that is not fully understood** (lines 61-71, 114-127):

```js
// What is not fully understood stops everything, so it can never lead to a merge.
function known(fits, what) {
  if (!fits) throw new Error(`GitHub's answer has a shape that is not known: ${what}`);
}

const isCommit = (value) => isText(value) && /^[0-9a-f]{40}$/.test(value);

function fields(value, shape, where) {
  known(isObject(value), where);
  for (const [name, fits] of Object.entries(shape)) known(fits(value[name]), `${where}.${name}`);
}
```

**Trap:** `ghClient` reads the answer as text and holds at most 16 MB (`repo-settings.mjs:77-84`). The package is a binary file of about 56 MB. Use `ghClient` for the lists, and a separate call that writes the bytes to a file for the download (D-300).

**Test pattern** (`merge-pull-request.test.mjs:14-35`): the guard that ends the process when a test tries to start the real `gh`. Copy it, and add `msdeploy`. Names are made up: `example-owner/example-repo`, `'a'.repeat(40)`.

---

### `tools/deploy/deploy.mjs` and the Web Deploy runner (service, batch)

**Analogs:** `tools/with-app.mjs`, `tools/repo-settings/repo-settings.mjs`

**Replaceable parts, named steps, safe errors, clean up at the end** (`with-app.mjs:94-104, 139-140, 191-197`). The deploy needs the same: a failure names the step and never the address.

```js
const machine = {
  answers,
  certificate,
  startApp: (args, env, out = 'inherit') => start('dotnet', args, { env, stdio: ['ignore', out, out] }),
  readPage,
  runCommand,
  now: () => performance.now(),
  sleep,
  say: (line) => console.error(line),
  signals: process,
};

export async function run(args, replaced = {}) {
  const parts = { ...machine, ...replaced };

    } catch (error) {
      return refuse(`could not run ${step} (${error.code ?? error.name})`);
    } finally {
      await takeDown();
      if (out !== undefined) closeSync(out);
      if (temporary) rmSync(temporary, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
    }
```

**Starting a program with its output kept in memory, in a new folder that is always removed** (`repo-settings.mjs:65-90`):

```js
// One call through gh. `execute` is spawnSync, or a stand-in in the tests.
export function ghClient(execute) {
  return (method, path, body) => {
    // Windows looks for gh in the starting folder first, so that folder is a new one.
    const folder = mkdtempSync(join(tmpdir(), 'olmcp-gh-'));
    try {
```

Use the same for the `publishSettings` file. Give `execute` a `timeout` and a `maxBuffer`, and treat every code but 0 as a failure. Text from outside is quoted before it is printed (`repo-settings.mjs:98`), and here it is not printed at all.

**Health wait** (`with-app.mjs:99-121`): `now` and `sleep` are passed in, each question has its own limit, and only `error.code ?? error.name` is kept. The deploy compares the whole answer with the text in `HealthResponse.cs:7`. The limit is 2 minutes (D-306).

**Test pattern** (`with-app.test.mjs:17-63`): `fakes()` returns `{ seen, parts }`, notes each event in order, and moves its own clock in `sleep`. This is the right shape for "the order of steps, also when one fails".

---

### `tools/repo-settings/settings.json` (config, CRUD)

**Analog:** itself (lines 44-48)

```json
  {
    "name": "Only chosen actions, pinned to full commits",
    "method": "PUT",
    "path": "/actions/permissions",
    "body": { "enabled": true, "allowed_actions": "selected", "sha_pinning_required": true }
  },
```

- D-303 needs two calls: one that makes the `production` environment, and one that adds `main` as its only branch.
- The second is a list that is added to. `send` (`repo-settings.mjs:198-220`) sends every step again on each `--apply`, and only the rule step first looks whether it exists. Give the branch step the same look.
- `check` compares the answer with `expect` or `body` (lines 253-258). GitHub's answer for an environment may differ in shape from what is sent. Write the `expect` from a real answer.
- `--check` must work before the environment exists. The secrets are never read or written by the script.

---

### `.github/workflows/deploy.yml` (config, event-driven)

**Analogs:** `.github/workflows/weekly.yml:4-13`, `ci.yml` job `published-app`

**Head**:

```yaml
on:
  workflow_dispatch:
permissions: {}
concurrency:
  group: weekly
  cancel-in-progress: false
```

**Start of a Windows job** (from `published-app`). Copy the pinned lines exactly:

```yaml
    runs-on: windows-2025-vs2026
    timeout-minutes: 20
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: 24.24.0
```

- Only the actions in `workflow-rules.mjs:16-27` are approved. No download action (D-300).
- Inputs and secrets reach a script through `env`. No `${{ }}` inside `run`.
- Only the `deploy` job names the environment and the secrets.
- The tick box of D-302 is a `boolean` input. The research snippet does not show it, because the ruling came later.
- The settings limit actions to GitHub's own, with full commits. Nothing changes there.

---

### `tools/gates/theme-tokens.test.mjs` and other small checks

**Analog:** `tools/gates/project-settings.test.mjs:6-25`: read a tracked file, assert, and plant bad samples in a loop.

```js
const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

for (const [name, bad] of [
  ['a script', '<svg><script>1</script></svg>'],
  ['an event', '<svg onload="1"/>'],
]) {
  test(`an icon with ${name} is refused`, () => {
    assert.ok(iconProblem(bad));
  });
}
```

`iconProblem` (line 9) also fits new drawn SVG files. It refuses the word `style`, links and gradients by `url(`. A test that needs the built CSS must run after the client build in the `web` job. A plain `node --test` run has no build.

## Shared Patterns

### Shape of every tool script

**Source:** `tools/gates/client-layout.mjs:1-3, 91-103`
**Apply to:** all new files in `tools/gates` and `tools/deploy`

```js
// Checks where client files sit, that there is one stylesheet and that each test is beside its file.
// Usage: node tools/gates/client-layout.mjs [client folder]
// Exit codes: 0 clean, 1 findings, 2 the check could not run.

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv[2]);
```

- The work is in exported functions. `run(args, { log, report })` returns the exit code and never exits by itself.
- Node built-ins only, with the `node:` prefix. No package.
- `x.test.mjs` sits beside `x.mjs`, with `node:test` and `node:assert/strict`. Temporary folders are removed with `t.after`.

### Errors never show a private value

**Sources:** `size-budgets.mjs:104-111`, `DatabaseHealthCheck.cs:65-67`, `with-app.mjs:191-192`
**Apply to:** deploy scripts, the lock, the measuring lines

```js
// Never put the error of the file system in a message: it holds the full path.
```

```csharp
// For the log only. The error text can name the server, so it goes no further.
private static HealthCheckResult Failed(Exception error) => HealthCheckResult.Unhealthy(
    error is SqlException sql ? $"SqlException, number {sql.Number}" : error.GetType().Name);
```

### Access rule on the server

**Source:** `Program.cs:53-58`
**Apply to:** every new endpoint. What declares nothing is refused. The lock is a step before routing, so it is not an endpoint and is not on the public list.

### Prove that a check can fail

**Sources:** `EndpointPolicyTests.cs:57-68`, `workflow-content.test.mjs:886` and below, `SliceRuleTests.cs:22-28`
**Apply to:** the admin code check, the lock, the token check, the deploy workflow. Each rule has a planted bad sample. For `deploy.yml`, add rows such as "a push trigger", "cancel in progress" and "a build step" to the list of changed workflows.

### Comments

Short, one or two lines, saying why. A ruling is named when it decided something: `// D-58: one day, this host only, no preload list.` No em dash or en dash.

### Slices on the server

`Shared` may not use `Features` (`SliceRuleTests.cs:44-46`), and controllers live under `Features` only. Phase 3 needs no controller. The lock and the pages stay in `Shared`.

## No Analog Found

Use the research and the UI contract for these.

| File | Role | Data Flow | Reason and source |
|---|---|---|---|
| Two lock pages with style, script, fonts, picture | static content | file-I/O | No server page exists. Research Pattern 1, UI contract "Coming soon" and "Code page". See the stylesheet trap above |
| `PageHead.cs` | utility | transform | No HTML is built today. Research Pattern 2 |
| `OLMCP.Server/web.config` | config | none | The publish makes one, and none is tracked. Research Pitfall 8 |
| `src/index.css` tokens | config | none | One import line today. Research Pattern 8, UI contract "Color", "Typography", "Spacing Scale" |
| `src/hooks/*` | hook | event-driven | No hook exists. Research Pattern 4 |
| `src/core/api/*` | service | request-response | No `fetch` in the client. Research Pattern 6, D-310 for the sign-in stand-in |
| `src/core/routes/*` | route | request-response | No router. Research Patterns 4 and 5, D-307 for "Try again" |
| `src/layouts/*` | component | event-driven | No layout. UI contract "Public shell" and "Admin shell" |
| React Query settings | provider | request-response | Not installed yet. Research Pattern 4, table of settings |
| Start message in `index.html` | config | none | Research Pattern 3, not run yet |
| Share picture, arched picture, ridgeline | static content | none | Drawn for this project. Only `favicon.svg` exists |
| `app_offline.htm` | static content | none | UI contract "Offline page" |

## Suggested order for the planner

1. Lock setting off in all runs, shared browser helper, `PageFolder` in `Support/`, font exceptions, `size-budgets.mjs` with lists.
2. Packages, tokens, shared parts.
3. Router, layouts, pages.
4. Page list, heads and 404 on the server.
5. The lock with its two pages.
6. Deploy scripts, settings script, `deploy.yml` with its list entry.
7. The first real deploy, with the owner.

## Metadata

**Analog search scope:** `OLMCP.Server`, `OLMCP.Server.Tests`, `olmcp.client`, `tools`, `.github/workflows`
**Files read:** about 50, in full or in part
**Not checked:** no build, test or gate was run for this map. Statements about what a check will do come from reading its code. The behavior of `config.webServer` was read in the installed Playwright 1.66.0
**Pattern extraction date:** 2026-12-27
