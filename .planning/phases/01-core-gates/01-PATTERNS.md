# Phase 1: Core gates - Pattern Map

*Created: 2026-12-22T23:37:45-06:00 · Updated: 2026-12-22T23:42:18-06:00*

**Files mapped:** 65 rows (a row may cover a small group of files)
**With an analog:** 17 of 65. In 14 of them the starter file itself is converted. In 3, a starter file is a partial model.

## Read this first

- The only code is the Visual Studio starter. It is a template, not a house style. This phase sets the patterns.
- All starter files are **untracked**. Nothing outside git has a copy, so edit with care. No analog here is a tracked file. `olmcp.client/.vscode/launch.json` and `OLMCP.Server/OLMCP.Server.csproj.user` are ignored and must not be committed.
- "RESEARCH" means `01-RESEARCH.md`, "ARCH" means `.planning/research/ARCHITECTURE.md`, "STACK" means `.planning/research/STACK.md`. Line numbers are as of 2026-12-22.
- Nothing in RESEARCH has been compiled or run. Its samples are starting points.
- Rows marked **PROPOSAL** are not named in the rulings or RESEARCH. File names under `Shared/`, `Support/` and `tools/` are also suggestions.
- Notes marked **[ASSUMED]** were reasoned from the files, not run.

## Starter items to change or remove

### Remove the whole file

| File | Why |
|---|---|
| `OLMCP.Server/Controllers/WeatherForecastController.cs` | Sample. Line 6 is not under `/api/v1`, and line 19 uses `DateTime.Now`, which will be banned |
| `OLMCP.Server/WeatherForecast.cs` | Sample |
| `OLMCP.Server/OLMCP.Server.http` | Line 3 calls the weather sample. Nothing else is in it |
| `OLMCP.Server/CHANGELOG.md`, `olmcp.client/CHANGELOG.md`, `olmcp.client/README.md` | Template notes |
| `olmcp.client/eslint.config.js` | D-37: Oxlint |
| `olmcp.client/package-lock.json` | Holds `vite` 8.4.5 (line 3098), `@vitejs/plugin-react` 6.4.0 (line 1326), devtools 0.9.2 (lines 1224 to 1309) and ESLint. Make a new one. Never commit this one |
| `olmcp.client/src/App.css` | WEB-03 |
| `olmcp.client/src/assets/hero.png`, `react.svg`, `vite.svg` | Sample images. No source file uses them |
| `olmcp.client/public/icons.svg` | Sample image. No source file uses it |
| `olmcp.client/public/favicon.svg` | Template icon, not the parish's. `index.html` line 5 links to it, so change both together |
| `OLMCP.Server/bin/`, `OLMCP.Server/obj/`, `olmcp.client/obj/`, `olmcp.client/node_modules/` | Old build output. Delete before the first locked restore |

### Change inside a file that stays

| File and line | Now | Needed | Source |
|---|---|---|---|
| `OLMCP.Server/OLMCP.Server.csproj` 13 | `Version="10.0.16"` on the package | Version moves to `Directory.Packages.props` | SUP-03 |
| same, 14 to 16 | SpaProxy `10.*-*` | 10.0.16, set centrally | D-44, SUP-03 |
| same, 19 to 23 | `ProjectReference` to the `.esproj` | Remove | D-44 |
| same, 7 to 9 | `SpaRoot`, launch command, server URL | **Keep.** SpaProxy needs only these three | RESEARCH 633 |
| `OLMCP.Server/Program.cs` 11, 12 | `UseDefaultFiles`, `MapStaticAssets()` | Drop the first. Allow anonymous on the second | RESEARCH 577 |
| same, 17 | `MapOpenApi()` in Development | Needs a declared policy, or default deny refuses it. The test environment is `Testing`, so the endpoint test will not see this route unless it also covers Development | ROLE-08 |
| same, 20 to 22 | HTTPS redirect, then authorization. No HSTS, headers, error handler or authentication | Use the order in RESEARCH 592 | SEC-03, SEC-04, API-05 |
| same, 26 | `MapFallbackToFile("/index.html")` | Add `.AllowAnonymous()`, with an `/api` 404 before it | RESEARCH 580, 581 |
| `OLMCP.Server/appsettings.json` 8 | `"AllowedHosts": "*"` | Real hosts go in production settings outside git | RESEARCH 1009 |
| same, and `appsettings.Development.json`, 2 to 7 | `Logging` section | Serilog levels, if Serilog replaces the default logger | D-46 |
| `olmcp.client/package.json` 9 | `"lint": "eslint ."` | Oxlint. Also add `typecheck`, `test`, `e2e` and format scripts | D-37 |
| same, 13 to 28 | `^` ranges | Exact versions | D-42 |
| same, 17, 24 to 27 | `@eslint/js`, `eslint`, two plugins, `globals` | Remove | D-37 |
| same, 18 | `@types/react` `^19.3.4` | 19.3.3 | D-42 |
| same, 20 to 22 | Three devtools packages | Remove | D-44 |
| same, 28 | `vite` `^8.4.5` | 8.4.1 | D-42 |
| same | No override | `"overrides": { "graceful-fs": "4.2.11" }` | D-42, STACK 9 |
| `olmcp.client/olmcp.client.esproj` 4, 5 | Test root and `Vitest` | Keep or remove. CI does not use it | D-44 |
| same, 7 | `ShouldRunBuildScript` false | Keep. Add `ShouldRunNpmInstall` false | RESEARCH 633 |
| same, 9 | Output folder `dist` | Match the new output, `OLMCP.Server/wwwroot` | RESEARCH 631 |
| `olmcp.client/index.html` 5, 7, 11 | Template icon, title `olmcp.client`, `/src/main.jsx` | New icon choice, "Our Lady of Mt. Carmel", `/src/main.tsx` | D-21, WEB-01 |
| `olmcp.client/src/index.css` 1 to 111 | Template styles | Tailwind's entry line only | WEB-03 |
| `olmcp.client/src/App.jsx` 1 to 51 | Weather page | `App.tsx` with one heading and a `main` landmark | RESEARCH 627 |
| `olmcp.client/src/main.jsx` 4, 6 | `./App.jsx`, unchecked `getElementById` | `main.tsx`. Strict mode needs a null check | WEB-01 |
| `olmcp.client/vite.config.js` 15 to 35, 57, 58 | Certificate work at load time | Run it only for the dev server. See trap 1 | CI |
| same, 50 | Proxy for `^/weatherforecast` | `/api` and `/health` | CONTEXT |
| `.gitignore` | No rule for `OLMCP.Server/wwwroot/`, `playwright-report/`, `test-results/` or the log folder | Add them | RESEARCH 631 |
| `olmcp.client/.gitignore` 16, 17 | The only rule that hides `.vscode/` | Keep it, or move the rule to the root file | - |

## Traps found in the starter

1. **`vite.config.js` calls `dotnet dev-certs` whenever it loads.** That includes `vite build` and Vitest, not just the dev server. In CI, the `web` job has no pinned .NET SDK, and `global.json` with `rollForward: disable` would make `dotnet` fail. Put lines 10 to 35 in a function, and call it only when `command === 'serve'` and Vitest is not running. [ASSUMED]
2. **Line endings.** Git on this PC has `core.autocrlf` on, and there is no `.gitattributes`. Several starter files use CRLF. The shell hook can break with CRLF, and Prettier's default is LF, so its check can fail on the PC and pass in CI. Add `.gitattributes` with `* text=auto eol=lf` in the first plan (PROPOSAL).
3. **The web build moves outside the client folder.** Set `outDir` to `../OLMCP.Server/wwwroot`, and set `emptyOutDir: true`. Vite warns otherwise. [ASSUMED]
4. **Root build files also reach the `.esproj`.** `Directory.Build.props` and `Directory.Packages.props` apply to every project below them. Visual Studio may then write a lock file in `olmcp.client/`. Limit the lock setting to `.csproj` projects if so. [ASSUMED]
5. **Dev port.** Port 65319 is in `OLMCP.Server.csproj` line 9, `vite.config.js` line 55 and the ignored `launch.json`. If it is busy, Vite picks another and SpaProxy waits for the wrong one. Add `strictPort: true`. [ASSUMED]
6. **Missing icon.** If the icon goes and nothing replaces it, the browser may ask for `/favicon.ico` and log a 404. That would fail the empty console check. [ASSUMED]
7. **BOM.** `App.jsx` and `App.css` start with a hidden BOM character. Write new files without one.

## File Classification

Match: **convert** = the starter file is changed in place or renamed. **partial** = some lines are worth copying. **none** = use the source in the last column.

### Root

| # | File | Role | Data flow | Analog | Match | Source |
|---|---|---|---|---|---|---|
| 1 | `OLMCP.slnx` | config | build | itself | convert | D-44 |
| 2 | `.gitignore` | config | - | itself | convert | table above |
| 3 | `.gitattributes` (PROPOSAL) | config | - | - | none | trap 2 |
| 4 | `global.json` | config | build | - | none | RESEARCH 847 to 853 |
| 5 | `nuget.config` | config | build | - | none | RESEARCH 711 |
| 6 | `Directory.Build.props` | config | build | - | none | STACK 9, RESEARCH 704 to 712 |
| 7 | `Directory.Packages.props` | config | build | - | none | STACK 9, RESEARCH 706 |
| 8 | `BannedSymbols.txt` | config | build | - | none | RESEARCH 855 to 867 |
| 9 | `.config/dotnet-tools.json` (PROPOSAL: `dotnet-ef`, `nuget-license`) | config | build | - | none | D-39, D-56 |

### Server

| # | File | Role | Data flow | Analog | Match | Source |
|---|---|---|---|---|---|---|
| 10 | `OLMCP.Server/OLMCP.Server.csproj` | config | build | itself | convert | RESEARCH 633, 709, 741 |
| 11 | `OLMCP.Server/packages.lock.json` | config | generated | - | none | RESEARCH 707 |
| 12 | `OLMCP.Server/Program.cs` | config | request-response | itself | convert | RESEARCH 563 to 592 |
| 13 | `OLMCP.Server/appsettings.json` | config | - | itself | convert | D-46 |
| 14 | `OLMCP.Server/appsettings.Development.json` | config | - | itself | convert | D-46 |
| 15 | `OLMCP.Server/Properties/launchSettings.json` | config | - | itself | convert (likely no change) | D-44 |
| 16 | `Shared/Security/NoSignInHandler.cs` | middleware | request-response | - | none | RESEARCH 561 to 571 |
| 17 | `Shared/Security/SecurityHeaders.cs` | middleware | request-response | - | none | RESEARCH 588, ARCH 186 to 206 |
| 18 | `Shared/Health/DatabaseHealthCheck.cs`, `HealthResponse.cs` | service | request-response | - | none | RESEARCH 586 |
| 19 | `Shared/Errors/` (problem details, reference ID, 409) | middleware | request-response | - | none | RESEARCH 594 to 598 |
| 20 | `Shared/Time/ParishClock.cs` | utility | transform | - | none | ARCH 441 to 453, RESEARCH 603 |
| 21 | `Shared/Logging/` (Serilog set-up) | config | file-I/O | - | none | RESEARCH 601 |
| 22 | `Data/AppDbContext.cs` | model | CRUD | - | none | RESEARCH 600 |
| 23 | `Data/Migrations/` (one empty first migration) | migration | batch | - | none | RESEARCH 600 |

### Server tests

| # | File | Role | Data flow | Analog | Match | Source |
|---|---|---|---|---|---|---|
| 24 | `OLMCP.Server.Tests/OLMCP.Server.Tests.csproj` | config | build | `OLMCP.Server/OLMCP.Server.csproj` 3 to 6 | partial | D-40, D-41 |
| 25 | `OLMCP.Server.Tests/packages.lock.json` | config | generated | - | none | RESEARCH 707 |
| 26 | coverage settings file | config | - | - | none | RESEARCH 735 |
| 27 | `Support/TestSqlSettings.cs` | utility | transform | - | none | RESEARCH 363 to 399 |
| 28 | `Support/TestDatabase.cs`, `DatabaseRecord.cs`, assembly fixture | utility | CRUD, file-I/O | - | none | RESEARCH 334 to 425 |
| 29 | `Support/` app factory | test | request-response | - | none | RESEARCH 361, 599 |
| 30 | `Support/` sample entity, context and controller | test | CRUD | `WeatherForecastController.cs` 5 to 7 | partial | RESEARCH 599 |
| 31 | `Architecture/SliceRuleTests.cs` and two planted slices | test | transform | - | none | RESEARCH 611 to 619, ARCH 138 |
| 32 | `Unit/**/ParishClockTests.cs` | test | transform | - | none | RESEARCH 603 to 609 |
| 33 | `TestDatabaseTests` | test | CRUD | - | none | RESEARCH 425 |
| 34 | `EndpointPolicyTests` | test | request-response | - | none | RESEARCH 584 |
| 35 | `MigrationTests` | test | batch | - | none | RESEARCH 600 |
| 36 | `HealthTests` | test | request-response | - | none | RESEARCH 586 |
| 37 | `ErrorResponseTests` | test | request-response | - | none | RESEARCH 596, 597 |
| 38 | `SaveConflictTests` | test | CRUD | - | none | RESEARCH 598, 599 |
| 39 | `SecurityHeaderTests` | test | request-response | - | none | RESEARCH 588 to 592 |
| 40 | `LogSafetyTests` | test | file-I/O | - | none | RESEARCH 601 |
| 41 | `PublishedAppTests` | test | file-I/O | - | none | RESEARCH 737 to 759, D-55 |

### Client

| # | File | Role | Data flow | Analog | Match | Source |
|---|---|---|---|---|---|---|
| 42 | `olmcp.client/package.json` | config | build | itself | convert | D-42, STACK 9 |
| 43 | `olmcp.client/package-lock.json` | config | generated | - | none (delete the old one) | SUP-02 |
| 44 | `olmcp.client/.npmrc` | config | build | - | none | RESEARCH 718 |
| 45 | `olmcp.client/tsconfig*.json` | config | build | - | none | RESEARCH 623 |
| 46 | Oxlint and Prettier settings | config | - | - | none | RESEARCH 625 |
| 47 | `olmcp.client/vite.config.ts` | config | build | `vite.config.js` | convert | RESEARCH 588, 631 |
| 48 | Vitest settings (own file, or inside `vite.config.ts`) | config | build | `vite.config.js` 43 to 47 | partial | RESEARCH 626 |
| 49 | `olmcp.client/playwright.config.ts` | config | - | - | none | RESEARCH 628 |
| 50 | `olmcp.client/olmcp.client.esproj` | config | build | itself | convert | RESEARCH 633 |
| 51 | `olmcp.client/index.html` | component | - | itself | convert | table above |
| 52 | `olmcp.client/src/main.tsx` | component | - | `main.jsx` | convert | WEB-02 |
| 53 | `olmcp.client/src/App.tsx` | component | - | `App.jsx` | convert | RESEARCH 627 |
| 54 | `olmcp.client/src/index.css` | config | - | itself | convert | WEB-03 |
| 55 | `olmcp.client/src/App.test.tsx` and a small axe helper | test | - | - | none | RESEARCH 626, STACK 7 (`vitest-axe` row) |
| 56 | `olmcp.client/e2e/` smoke test | test | request-response | - | none | RESEARCH 628 |

### Gates, workflows and repo files

| # | File | Role | Data flow | Analog | Match | Source |
|---|---|---|---|---|---|---|
| 57 | `tools/gates/` license, age, coverage and commit scripts, with tests | utility | batch | - | none | RESEARCH 722 to 735 |
| 58 | `tools/gates/` folder, CSS and `needs` list checks, with tests | utility | batch | - | none | RESEARCH 123, 534, 966 |
| 59 | `tools/gates/` exceptions file, `nuget-license` settings | config | - | - | none | RESEARCH 731, 733 |
| 60 | `tools/hooks/pre-commit` | utility | event-driven | - | none | RESEARCH 555 |
| 61 | Planned ruleset and settings file | config | - | - | none | RESEARCH 652 to 676 |
| 62 | `.github/workflows/ci.yml` | config | event-driven | - | none | RESEARCH 435 to 477, 502 to 536 |
| 63 | `.github/workflows/hygiene.yml` | config | event-driven | - | none | RESEARCH 538 to 553 |
| 64 | `.github/CODEOWNERS` | config | - | - | none | RESEARCH 134 |
| 65 | `.github/pull_request_template.md` | config | - | - | none | `OLMCP-PRD.md` 490 to 500 |

## Pattern Assignments

Only files with something worth copying are here.

### `OLMCP.Server/OLMCP.Server.csproj`

**Keep** (lines 3 to 10). Lines 4 to 6 can move to `Directory.Build.props`, so the test project shares them. If they do, check the effect on the `.esproj` (trap 4).

```xml
<TargetFramework>net10.0</TargetFramework>
<Nullable>enable</Nullable>
<ImplicitUsings>enable</ImplicitUsings>
<SpaRoot>..\olmcp.client</SpaRoot>
<SpaProxyLaunchCommand>npm run dev</SpaProxyLaunchCommand>
<SpaProxyServerUrl>https://localhost:65319</SpaProxyServerUrl>
```

**Add:** `RuntimeIdentifiers` with `win-x64` (plural), and the direct reference with `ExcludeAssets="all"` for D-38 (RESEARCH 741 to 744).

### `OLMCP.Server/Program.cs`

**Keep the shape:** builder, services, build, pipeline, run. Keep it thin, because it counts toward coverage. Keep these lines:

```csharp
var builder = WebApplication.CreateBuilder(args);   // 1
builder.Services.AddControllers();                  // 5
builder.Services.AddOpenApi();                      // 7
var app = builder.Build();                          // 9
app.UseHttpsRedirection();                          // 20, moves up
app.MapControllers();                               // 24
app.Run();                                          // 28
```

**Replace** lines 11, 12, 22 and 26 with the pipeline in RESEARCH 573 to 592.

### `OLMCP.Server/Properties/launchSettings.json`

**Keep lines 11 and 21.** They start SpaProxy when F5 runs:

```json
"ASPNETCORE_HOSTINGSTARTUPASSEMBLIES": "Microsoft.AspNetCore.SpaProxy"
```

The ports are 7116 and 5019. The proxy target in `vite.config.js` line 38 falls back to 7116. Change them together.

### Sample controller in the test project

**From** `WeatherForecastController.cs` lines 5 to 7, take only the attribute and base class. Change the route and declare a policy:

```csharp
[ApiController]
[Route("[controller]")]                                  // becomes a fixed path under api/v1
public class WeatherForecastController : ControllerBase  // becomes sealed
```

The starter uses block namespaces. RESEARCH and ARCH samples fit file-scoped namespaces. Pick file-scoped for all new C#. For later slices, the controller and handler shape is in ARCH 635 to 643.

### `olmcp.client/vite.config.ts`

**Keep the alias** (lines 43 to 47). Vitest and `tsconfig` need the same `@` path:

```js
resolve: {
    alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
    }
},
```

**Keep the proxy target** (lines 37 and 38):

```js
const target = env.ASPNETCORE_HTTPS_PORT ? `https://localhost:${env.ASPNETCORE_HTTPS_PORT}` :
    env.ASPNETCORE_URLS ? env.ASPNETCORE_URLS.split(';')[0] : 'https://localhost:7116';
```

**Keep the certificate steps** (lines 10 to 35), for the dev server only (trap 1). They write to the user's own app data folder, found at run time. No path is written in the file.

**Keep** `secure: false` (line 52). It is for the local development certificate only.

**Add:** the Tailwind plugin, `build.assetsInlineLimit: 0`, `outDir`, `emptyOutDir` and `strictPort`.

### `olmcp.client/src/main.tsx`

**From** `main.jsx` lines 1 to 10. Keep `StrictMode`, `createRoot` and the one style import. Change the `App` import and add a null check for the root element.

### `OLMCP.slnx`

Keep both projects (lines 2 to 6). Add `OLMCP.Server.Tests`. CI builds the two `.csproj` files by path, never the solution. The `<Build />` line (3) means that building the solution also builds the `.esproj`.

## Shared Patterns

| Pattern | Apply to | Source |
|---|---|---|
| Default deny, with a named policy or a listed public route | Every endpoint, also in test samples | RESEARCH 557 to 584 |
| `ProblemDetails` with a reference ID, D-51 text word for word | All server errors | RESEARCH 594 to 598 |
| Time only through `ParishClock` or `TimeProvider` | All C# | RESEARCH 603 to 609 |
| Databases made and dropped only by `TestDatabase` | All server tests | RESEARCH 334 to 357 |
| Server address only from configuration. Stop if it is missing | Tests and app | RESEARCH 361 to 399 |
| Actions pinned by SHA, `permissions: {}` first, `persist-credentials: false`, a time limit | Both workflows | RESEARCH 224 to 229, 463 to 469, 510 |
| Pass PR text and SHAs through `env` | All workflow scripts | RESEARCH 544, 1020 |
| Node scripts with no packages, and tests run by `node --test` | `tools/gates/` | RESEARCH 722 |
| Each gate is seen to fail once | All gates | RESEARCH 611 to 619, 690 to 700 |

## Where the sources disagree

The newest ruling wins. Use the last column.

| Topic | Older text | Use |
|---|---|---|
| `nuget-license` | RESEARCH 84 and 278 say 4.0.19 | 4.0.20 (D-56) |
| Containers for tests | RESEARCH 33 repeats the old D-50 text | D-52: no Docker on the PC |
| Test layout | ARCH 123 to 134 links test files into `tests/` | One `OLMCP.Server.Tests` project (D-40) |
| Page fallback | ARCH 182 says remove `MapFallbackToFile` | Keep it for Phase 1 (RESEARCH 581). The page-head work in ARCH 170 to 184 comes later |
| Image sources in CSP | ARCH 192 allows an outside image host | `'self'` only for now (RESEARCH 588). Nothing uses that host yet |
| Time zone lookup | ARCH 453 proposes a Windows name as a second try. RESEARCH 605 says refuse to start | Both refuse if nothing is found. The planner picks, and records why |
| Definition of Done items that do not apply | RESEARCH open question 9 | PRD 500 already answers it: tick the item and add a short reason |

## For the owner

**Answered on 2026-12-22:** item 1 is approved as a named exception (D-60). For item 2, Phase 1 creates an icon and the owner approves it before it is committed (D-61).

1. **`Microsoft.VisualStudio.JavaScript.Sdk` 1.0.6165494** is named in `olmcp.client/olmcp.client.esproj` line 1. D-44 keeps that file, but this package is not in the approved tables. Its license, age and advisories were not checked. CI never uses it. Check it under SUP-04, then ask for a yes.
2. **Browser tab icon.** The starter icon is the template's. Phase 1 has no designed icon. Ask whether to ship none or a plain placeholder for now.
3. **`CODEOWNERS`** needs the owner's GitHub login in a public file. REPO-04 asks for it. Mention it in the check before the first push.

## No Analog Found

48 rows have match "none". The code does not exist yet, and no nearby file is close enough to copy. Use the source in each row. The largest areas with no model at all are the database guard, all tests, the pipeline parts under `Shared/`, the gate scripts and both workflows.

## Metadata

**Searched:** the whole repo except build output, `node_modules/` and other projects. In `design/`, only the folder contract was read.
**Starter files read:** all text files. The lock file was searched, not read in full.
**Private details in the starter:** a pattern search found no user paths, emails, connection strings, secrets or instance names. Images and the full lock file were not checked by eye.
**Not done:** no build, restore, install, test or database connection.
