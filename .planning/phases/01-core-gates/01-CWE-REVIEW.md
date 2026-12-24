# Phase 1: security review against the 2026 CWE Top 25 (SEC-01)

*Created: 2026-12-23T19:42:00-06:00 · Updated: 2026-12-24T00:58:52-06:00*

Reviewed: the code at commit `3ba9986`. The list and its order are from the MITRE 2026 CWE Top 25 page. The order is not a ranking of ours.

## What the app is today

One page with a heading, `/health`, a 404 for unknown API paths, and the API description in Development only. There is no sign-in, no user, no role, no admin page, no form, no upload and no business data. Most rows below must be reviewed again when those arrive.

## How far the proof goes

- **Script and hook tests** (`node --test "tools/**/*.test.mjs"`): run for this review, 211 of 211 passed.
- **Server tests:** not run for this review. The code was read. Last full run 2026-12-23: 198 of 198 passed. Commit `8dcb886` came after that run. It added banned calls and marked three lines of test code as exceptions. It added no test.
- **End-to-end tests:** not run for this review. Last recorded run 2026-12-23 (Plan 11): 12 passed.
- **On GitHub:** nothing had run there when this review was written. Since then (Plan 14), all checks pass on pull request 1, and six trial pull requests failed as they should. See `01-GITHUB-PROOF.md`.
- **Later test runs (2026-12-24):** server 201 of 201, end to end 14 of 14, script tests 237 of 237. The 13 banned calls of `8dcb886` were each seen to fail a build.

## The 25 weaknesses

"Ran" means run for this review. All server and end-to-end tests named here were read, not run.

| ID | Weakness | Applies | Reason | Test or file |
|---|---|---|---|---|
| CWE-79 | Cross-site scripting | Yes | The page is static React text. No code writes raw HTML. A strict content security policy allows only the site's own files and nothing inline. Proven on the placeholder page only | `SecurityHeaderTests.EveryAnswerCarriesTheSecurityHeaders`, `SecurityHeaderTests.ThePolicyHasNothingInlineAndNoOutsideAddress`, `olmcp.client/e2e/home.spec.ts`, `Shared/Security/SecurityHeaders.cs` |
| CWE-78 | OS command injection | No in the app, yes in the tools | The app starts no program. The check scripts start `git` and `gh` with a list of arguments, not a command line. Pull request titles reach a script as an environment value | `commit-titles.test.mjs` "shell text in a title is compared and never run" (ran), `.github/workflows/hygiene.yml` |
| CWE-89 | SQL injection | Yes | The app has no SQL text and no query of its own yet. Calls that take SQL text fail the build. The only schema code is the generated migration | `BannedSymbols.txt`, proof of the failing build in `01-05-SUMMARY.md`, `Data/AppDbContext.cs` |
| CWE-306 | Missing authentication for a critical function | Yes | There is no critical function yet, and no sign-in. Proven today: anything that declares no access is refused with 401, and a test goes over every endpoint. Not proven: any sign-in, any admin page | `EndpointPolicyTests.EveryEndpointOfTheAppDeclaresItsAccess`, `EndpointPolicyTests.AnUndeclaredActionIsRefusedWith401`, `Program.cs` |
| CWE-284 | Improper access control | Yes | The default and fallback rules refuse. Public on purpose: `/health`, the page, static files and the 404 for unknown API paths. A new public route or a new rule name needs a visible test change (D-71). On GitHub, only the owner merges, and the settings are applied (Plan 14) | `EndpointPolicyTests.ThePublicRoutesAreExactlyTheListedOnes`, `EndpointPolicyTests.ARouteBesideTheCatchAllKeepsItsOwnAnswer`, `tools/repo-settings/ruleset.json` |
| CWE-94 | Code injection | No | Nothing builds or runs code from input. No `eval` and no generated code in the app, the client or the scripts | Search of `OLMCP.Server`, `olmcp.client/src` and `tools` |
| CWE-22 | Path traversal | No | No file name comes from a request. Static files come from the build's list. The log folder comes from settings | `Program.cs`, `Shared/Logging/LogSetup.cs` |
| CWE-502 | Deserialization of untrusted data | No | The app has no controller yet and reads no request body. JSON goes into typed records in tests only | `Program.cs`, `ErrorResponseTests.BrokenJsonGives400WithNoParserDetail` |
| CWE-416 | Use after free | No | C# and TypeScript manage memory. No project allows unsafe code. Native parts come from Microsoft packages and are updated with them | `Directory.Build.props`, project files |
| CWE-862 | Missing authorization | Yes | No data and no action exists to protect. Proven today: deny by default and the endpoint test. Not proven: roles, permissions, or who may see which record | `EndpointPolicyTests.PlantedActionsWithoutADeclaredAccessAreReported`, `EndpointPolicyTests.AnUndeclaredActionIsRefusedWith401` |
| CWE-20 | Improper input validation | Yes, little | The only input is the path, the method and the headers. A bad request keeps its own status and gives no detail. Real validation arrives with the first form | `ErrorResponseTests.ABadRequestKeepsItsOwnStatus`, `LogSafetyTests.ALongAddressIsCutToTwoHundredCharacters` |
| CWE-787 | Out-of-bounds write | No | Managed code only, as for CWE-416 | `Directory.Build.props`, project files |
| CWE-918 | Server-side request forgery | No | The app calls no address. The package gate asks two fixed registries, with package names from our own lock files | `Program.cs`, `tools/gates/package-age.mjs`, `package-age.test.mjs` "requests carry only the package name and version and a generic client name" (ran) |
| CWE-287 | Improper authentication | No | There is no sign-in. The stand-in scheme signs nobody in | `Shared/Security/NoSignInHandler.cs`, `EndpointPolicyTests.AnUndeclaredActionIsRefusedWith401` |
| CWE-434 | Upload of a dangerous file | No | There is no upload | `Program.cs` |
| CWE-122 | Heap-based buffer overflow | No | Managed code only, as for CWE-416 | `Directory.Build.props`, project files |
| CWE-288 | Bypass through another path | Yes, little | The fallback rule also covers paths nobody declared. The catch-all under `/api` only answers 404 | `HealthTests.APathThatNobodyDeclaredIsRefused`, `EndpointPolicyTests.RequestsAtTheSameTimeDoNotOpenARefusedAction` |
| CWE-269 | Improper privilege management | Yes, in CI only | The app has no users or roles. Workflows start with no permissions, and each job asks only to read | `workflow-rules.test.mjs` "a workflow without empty top permissions is refused" (ran), `tools/repo-settings/settings.json` |
| CWE-121 | Stack-based buffer overflow | No | Managed code only, as for CWE-416 | `Directory.Build.props`, project files |
| CWE-125 | Out-of-bounds read | No | Managed code only, as for CWE-416 | `Directory.Build.props`, project files |
| CWE-200 | Exposure of sensitive information | Yes | Health and error answers are fixed text. Logs leave out queries, headers, bodies and database error texts. The web server does not name itself. The API description is served in Development only. The repo becomes public, so scans and a private-details check run first | `HealthTests.TheAnswerRevealsNothingAboutTheServer`, `ErrorResponseTests.EveryServerErrorInProductionLooksTheSame`, `LogSafetyTests.NothingAVisitorSendsIsWritten`, `LogSafetyTests.AFailedConnectionIsLoggedWithoutItsNames`, `SecurityHeaderTests.TheWebServerDoesNotNameItself`, `tools/gates/private-details.mjs` |
| CWE-863 | Incorrect authorization | Yes | The only rules are "refuse" and one rule that allows the API description, which is mapped in Development only. The endpoint test accepts only listed rule names. Proven today: that and deny by default, nothing about roles | `EndpointPolicyTests.AnActionWithARuleThatIsNotListedIsReported`, `EndpointPolicyTests.EveryEndpointOfTheAppDeclaresItsAccess` |
| CWE-693 | Protection mechanism failure | Yes | Security headers are on every answer, plain HTTP is sent to HTTPS, and HSTS is one day (D-58). The checks fail when they cannot run. The commit hook can be skipped, which is accepted, and CI scans again. Branch protection and secret push protection start in Plan 14. Limits of the checks are under Findings | `SecurityHeaderTests.PlainHttpIsSentToHttps`, `SecurityHeaderTests.DevelopmentSendsNoHsts`, `workflow-rules.test.mjs` "a gate result job that can be skipped is refused" (ran), `pre-commit.test.mjs` (ran) |
| CWE-77 | Command injection | No in the app, yes in the tools | As for CWE-78 | `commit-titles.test.mjs` "shell text in a title is compared and never run" (ran) |
| CWE-98 | PHP remote file inclusion | No | The project has no PHP | The list of tracked files |

### About requirements already marked complete

`API-03`, `API-09` and `SEC-03` are marked complete, although no feature and no admin page exists yet. `SEC-03` is proven for the placeholder page only, not for admin pages. `API-03` and `API-09` are about folder shape and time, not access. The rows for CWE-306, 862 and 863 say what is proven today.

## High threats from the plans

| Threat | What it is | Proof |
|---|---|---|
| T-01-01 | A secret is committed | `pre-commit.test.mjs` "a staged fake secret is refused and masked" (ran) |
| T-01-02 | Names and paths the scanners miss | `pre-commit.test.mjs` "a staged private word is refused and masked" (ran) |
| T-01-03 | A changed scanner download | `tools/get-tools.sh` checks SHA-256. No automated test: a wrong hash was tried once by hand (`01-01-SUMMARY.md`) |
| T-01-SC (Plan 01) | A tool nobody approved | `tools/get-tools.sh` holds fixed versions and hashes, D-43 and D-59 |
| T-01-05 | `/health` reveals details | `HealthTests.TheAnswerRevealsNothingAboutTheServer` |
| T-01-06 | An endpoint with no declared rule | `EndpointPolicyTests.AnUndeclaredActionIsRefusedWith401` |
| T-01-08 | A second package source | `nuget.config` clears all sources. CI restores in locked mode. No automated test of the file itself |
| T-01-SC (Plan 02) | An unapproved NuGet package | `tools/gates/package-age.mjs` and `nuget-licenses.mjs`, run today with no failure, and `01-PACKAGE-RECORD.md` |
| T-01-09 | A freshly published bad version | `package-age.test.mjs` "a version one second younger than 15 days fails" (ran) |
| T-01-SC (Plan 03) | Unapproved .NET tools | `.config/dotnet-tools.json` with `rollForward` off, and the age gate |
| T-01-12 | Title text run as a command | `commit-titles.test.mjs` "shell text in a title is compared and never run" (ran) |
| T-01-13 | Workflow permissions | `workflow-rules.test.mjs` "a workflow without empty top permissions is refused" and "a pull_request_target trigger is refused in every form" (ran) |
| T-01-14 | A moved action tag | `workflow-rules.test.mjs` "D-53: a full commit that is not the approved one is refused" (ran) |
| T-01-15 | Raw SQL in the app | `BannedSymbols.txt`, failing build recorded in `01-05-SUMMARY.md`. Proof is the build, not a test |
| T-01-16 | A database drop outside the guard | `BannedSymbols.txt`, failing build recorded in `01-05-SUMMARY.md` |
| T-01-SC (Plan 05) | Unapproved NuGet packages | Both NuGet gates, run today with no failure |
| T-01-18 | Dropping another project's database | `TestDatabaseRefusalTests.ADropWithNoRecordIsRefused`, `ADatabaseCreatedAtAnotherTimeIsRefused`, `ARecordThatNamesAnotherDatabaseIsRefused` |
| T-01-19 | Tests run against the development database | `HealthTests.AnAppThatIsNotOnTheTemporaryDatabaseDoesNotStart`, `HealthTests.TheServersUserSecretsAreNotLoadedInTesting` |
| T-01-20 | The instance name leaks | `TestDatabaseRefusalTests.TheRecordFileHoldsNoServerName`, `PrintedSettingsShowNoValue`, `private-details.test.mjs` "a LocalDB address with a real instance name is found" (ran) |
| T-01-22 | An undeclared endpoint | `EndpointPolicyTests.EveryEndpointOfTheAppDeclaresItsAccess` |
| T-01-23 | Injected script | `SecurityHeaderTests.EveryAnswerCarriesTheSecurityHeaders` |
| T-01-24 | Plain HTTP traffic | `SecurityHeaderTests.PlainHttpIsSentToHttps` |
| T-01-27 | Error answers reveal details | `ErrorResponseTests.EveryServerErrorInProductionLooksTheSame` |
| T-01-28 | Log files reveal details | `LogSafetyTests.NothingAVisitorSendsIsWritten`, `SettingsThatAskForMoreStillWriteNoVisitorText` |
| T-01-30 | One save overwrites another | `SaveConflictTests.OfTwoSavesAtTheSameMomentExactlyOneSucceeds` |
| T-01-SC (Plan 15) | An unapproved logging package | Both NuGet gates, run today with no failure, D-46 |
| T-01-32 | npm install scripts | `olmcp.client/.npmrc` sets `ignore-scripts`. No automated test of the file itself |
| T-01-33 | A bad package in the lock file | `licenses.mjs` and `package-age.mjs` run before `npm ci` in `ci.yml`, run today with no failure |
| T-01-SC (Plan 09) | Unapproved npm packages | The same two gates, and `01-PACKAGE-RECORD.md` |
| T-01-37 | The development database hits other data | The owner runs the one command by hand (backlog B-20). No automated proof |
| T-01-SC (Plan 11) | A new package for the publish test | `PublishedAppTests.ThePublishedAppConnectsWithoutTheBannedLibrary`, both NuGet gates |
| T-01-41 | An outside pull request uses CI rights | `workflow-rules.test.mjs` permission tests (ran). Approval for outsiders is a GitHub setting, applied in Plan 14 |
| T-01-42 | A pull request title runs as a command | `commit-titles.test.mjs` "shell text in a title is compared and never run" (ran). `zizmor` runs first on GitHub |
| T-01-43 | A changed action, image or tool | `workflow-rules.test.mjs` "a container image without a sha256 digest is refused" (ran), full commit pins, SHA-256 in `get-tools.sh` |
| T-01-44 | A skipped job looks like a pass | `workflow-rules.test.mjs` "a job left out of needs is refused and named" (ran). Seen to fail on GitHub with a trial pull request |

## Deploy rules noted for later

- Put the real host names in `AllowedHosts` in production settings that stay out of git. The tracked value allows any host.
- Run the host with the environment set to `Production`. Development shows error details and the API description.
- The tests prove the missing `Server` header on the app's own web server. The host's web server adds its own headers, so check them on the first deploy.

## Findings

- Found and fixed before this review: the findings of D-71, D-80 and D-82.
- The owner accepted two limits of the safety checks (D-80).
- **No open finding from this review.** The one it had was fixed on 2026-12-23 (D-87). Later reviews left six private findings open (B-24).
