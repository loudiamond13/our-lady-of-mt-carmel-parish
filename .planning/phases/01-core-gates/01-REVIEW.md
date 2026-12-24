---
phase: 01-core-gates
created: 2026-12-24T00:36:00-06:00
updated: 2026-12-24T00:36:00-06:00
reviewed: 2026-12-24T00:36:00-06:00
depth: standard
files_reviewed: 99
files_reviewed_list:
  - .config/dotnet-tools.json
  - .gitattributes
  - .github/CODEOWNERS
  - .github/pull_request_template.md
  - .github/workflows/ci.yml
  - .github/workflows/hygiene.yml
  - .gitignore
  - BannedSymbols.txt
  - Directory.Build.props
  - Directory.Packages.props
  - OLMCP.Server.Tests/Architecture/PlantedSlices.cs
  - OLMCP.Server.Tests/Architecture/SliceRuleTests.cs
  - OLMCP.Server.Tests/Data/MigrationTests.cs
  - OLMCP.Server.Tests/Data/TestDatabaseTests.cs
  - OLMCP.Server.Tests/Health/HealthTests.cs
  - OLMCP.Server.Tests/OLMCP.Server.Tests.csproj
  - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
  - OLMCP.Server.Tests/Shared/Errors/ErrorResponseTests.cs
  - OLMCP.Server.Tests/Shared/Errors/SaveConflictTests.cs
  - OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs
  - OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs
  - OLMCP.Server.Tests/Shared/Security/SecurityHeaderTests.cs
  - OLMCP.Server.Tests/Support/AppFactory.cs
  - OLMCP.Server.Tests/Support/CapturedLogs.cs
  - OLMCP.Server.Tests/Support/DatabaseFixture.cs
  - OLMCP.Server.Tests/Support/DatabaseRecord.cs
  - OLMCP.Server.Tests/Support/PlantedEndpoints.cs
  - OLMCP.Server.Tests/Support/SampleNotes.cs
  - OLMCP.Server.Tests/Support/TestApp.cs
  - OLMCP.Server.Tests/Support/TestDatabase.cs
  - OLMCP.Server.Tests/Support/TestSqlSettings.cs
  - OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs
  - OLMCP.Server.Tests/Unit/Support/TestDatabaseRefusalTests.cs
  - OLMCP.Server.Tests/testconfig.json
  - OLMCP.Server/Data/AppDbContext.cs
  - OLMCP.Server/Data/Migrations/20261223152925_InitialCreate.Designer.cs
  - OLMCP.Server/Data/Migrations/20261223152925_InitialCreate.cs
  - OLMCP.Server/Data/Migrations/AppDbContextModelSnapshot.cs
  - OLMCP.Server/OLMCP.Server.csproj
  - OLMCP.Server/Program.cs
  - OLMCP.Server/Properties/launchSettings.json
  - OLMCP.Server/Shared/Errors/ErrorMessages.cs
  - OLMCP.Server/Shared/Errors/ErrorResponses.cs
  - OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs
  - OLMCP.Server/Shared/Health/HealthResponse.cs
  - OLMCP.Server/Shared/Logging/LogSetup.cs
  - OLMCP.Server/Shared/Logging/SafeSink.cs
  - OLMCP.Server/Shared/Security/NoSignInHandler.cs
  - OLMCP.Server/Shared/Security/SecurityHeaders.cs
  - OLMCP.Server/Shared/Time/ParishClock.cs
  - OLMCP.Server/appsettings.Development.json
  - OLMCP.Server/appsettings.json
  - OLMCP.slnx
  - global.json
  - nuget.config
  - olmcp.client/.gitignore
  - olmcp.client/.npmrc
  - olmcp.client/.oxlintrc.json
  - olmcp.client/e2e/home.spec.ts
  - olmcp.client/index.html
  - olmcp.client/olmcp.client.esproj
  - olmcp.client/package.json
  - olmcp.client/playwright.config.ts
  - olmcp.client/public/favicon.svg
  - olmcp.client/src/App.test.tsx
  - olmcp.client/src/App.tsx
  - olmcp.client/src/index.css
  - olmcp.client/src/main.test.tsx
  - olmcp.client/src/main.tsx
  - olmcp.client/tsconfig.json
  - olmcp.client/vite.config.ts
  - tools/gates/client-layout.mjs
  - tools/gates/client-layout.test.mjs
  - tools/gates/commit-titles.mjs
  - tools/gates/commit-titles.test.mjs
  - tools/gates/coverage.mjs
  - tools/gates/coverage.test.mjs
  - tools/gates/dependency-review.test.mjs
  - tools/gates/hidden-files.mjs
  - tools/gates/hidden-files.test.mjs
  - tools/gates/licenses.mjs
  - tools/gates/licenses.test.mjs
  - tools/gates/nuget-licenses.mjs
  - tools/gates/nuget-licenses.test.mjs
  - tools/gates/package-age.mjs
  - tools/gates/package-age.test.mjs
  - tools/gates/package-exceptions.json
  - tools/gates/private-details.mjs
  - tools/gates/private-details.test.mjs
  - tools/gates/workflow-rules.mjs
  - tools/gates/workflow-rules.test.mjs
  - tools/get-tools.sh
  - tools/hooks/commit-msg
  - tools/hooks/pre-commit
  - tools/hooks/pre-commit.test.mjs
  - tools/repo-settings/repo-settings.mjs
  - tools/repo-settings/repo-settings.test.mjs
  - tools/repo-settings/ruleset.json
  - tools/repo-settings/settings.json
findings:
  critical: 0
  warning: 2
  info: 6
  total: 8
  necessity: 0
status: issues_found
---

# Phase 01: Code Review Report

*Created: 2026-12-24T00:36:00-06:00 · Updated: 2026-12-24T00:36:00-06:00*

**Depth:** standard
**Files Reviewed:** 99
**Status:** issues_found

## Summary

The server code, the test database guard, the gates, the hooks, the workflows and the client were read. Nothing critical was found. The first migration is empty, so it holds nothing destructive. No path was found by which the test support drops a database that the tests did not create.

The counts above cover only the findings listed in this file. 5 new private findings are reported to the owner. 1 earlier private finding stays open.

No builds or server tests were run, because other reviewers were working at the same time.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: The layout check accepts `.spec` tests that Vitest never runs

**File:** `tools/gates/client-layout.mjs:49`, `olmcp.client/vite.config.ts:53`

**Issue:** The layout check treats `name.spec.ts` and `name.spec.tsx` under `src` as a valid test beside its file. Vitest only includes `src/**/*.test.{ts,tsx}`. A test written as `src/utils/money.spec.ts` passes the layout check and is never run, so CI stays green while the code it checks is wrong.

**Fix:** This needs the owner's choice. Write the failing test first.
- **A (recommended):** the layout check refuses `.spec.ts` and `.spec.tsx` under `src`. One name for unit tests, and `.spec` stays for the browser tests.
- **B:** Vitest also runs `.spec` files under `src`.

### WR-02: The test database clean-up can leave a database in place without naming it

**File:** `OLMCP.Server.Tests/Support/TestDatabase.cs:176-188`

**Issue:** `CleanUpFinishedRunsAsync` catches `InvalidOperationException` first and adds its message to the list. A server failure often arrives as an `InvalidOperationException` that wraps the `DbException`. The tests in `TestDatabaseRefusalTests.cs` (`AServerErrorIsPassedOnWithoutItsWords`, wrapped case) already allow for that shape. Such a wrapper's message does not name the database, so the skip message cannot tell the owner which one is left (D-69). The `catch (DbException)` below never sees it.

**Fix:** Look through the whole chain first. Add a fake server that throws a wrapped failure, and assert that the line holds the database name.

```csharp
catch (Exception error) when (HasServerError(error))
{
    left.Add($"{name} was not dropped: a call to the server failed.");
}
catch (InvalidOperationException refusal)
{
    left.Add(refusal.Message);
}

private static bool HasServerError(Exception? error) =>
    error is not null && (error is DbException || HasServerError(error.InnerException));
```

## Info

### IN-01: The "Bad request" log entry is never written anywhere

**File:** `OLMCP.Server/Shared/Errors/ErrorResponses.cs:50,71`, `OLMCP.Server/Shared/Logging/SafeSink.cs:25`

**Issue:** `LogBadRequest` writes at Debug level. `SafeSink` drops every entry below Information, and no setting changes that. The call and its method are dead. A refused request leaves only its request line.

**Fix:** Remove `LogBadRequest` and the `if (error is not null)` block. If the owner wants the cause kept, log only the status and the exception type at Information.

### IN-02: A failed health check does not log why

**File:** `OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs:18-26`

**Issue:** The exception is thrown away, and a `false` from `CanConnectAsync` carries no reason. The log can say that the database check failed, but not the error number or type. This is the first thing needed when the host's database is down. Whether EF Core writes its own entry at Error level on this path was not confirmed by a run.

**Fix:** Log the exception type, and the SQL error number when there is one, without any message text. Changing what is logged is the owner's choice.

### IN-03: A missing file answers 401 instead of 404

**File:** `OLMCP.Server/Program.cs:57,105`, `OLMCP.Server.Tests/Shared/Security/SecurityHeaderTests.cs:30`

**Issue:** The page fallback skips paths that look like files, so the refusing fallback rule answers them. `/favicon.ico`, `/robots.txt` or an old script file after a deploy give 401. A page address with a dot in its last part does the same. The test fixes this as expected behaviour, and the Plan 07 summary records it.

**Fix:** Question for the owner.
- **A (recommended):** a missing file answers 404. Nothing is opened, and browsers and crawlers understand it.
- **B:** keep 401.

### IN-04: A wrong method on an API route will answer 404 instead of 405

**File:** `OLMCP.Server/Program.cs:104`

**Issue:** The `/api/{**path}` catch-all accepts every method. Once controllers exist, a `DELETE` on a route that only has `GET` should match the catch-all and answer 404. This rests on how routing works and was not confirmed by a run.

**Fix:** Decide in the first feature phase. If 405 is wanted, add a planted test first.

### IN-05: On Linux, a running test run can look finished

**File:** `OLMCP.Server.Tests/Support/DatabaseRecord.cs:72`

**Issue:** The check compares process start times for exact equality. On Linux, .NET works the start time out from the boot time in each process, so two processes can read slightly different values for one process. A second test run could then drop the database of a run that is still going. The database is still one the tests made. Windows is not affected, and CI runs one test run at a time. This rests on runtime behaviour and was not confirmed by a run.

**Fix:** Allow a difference of about one second when the two times are compared, with a test through `startTimeOf`.

### IN-06: Some commit hook tests pass for any failure

**File:** `tools/hooks/pre-commit.test.mjs:134-143,243-255`

**Issue:** "a setting in the environment cannot swap the scan rules" and the broken check tests only assert that the commit failed. They would still pass if the hook stopped for an unrelated reason, such as a scanner that cannot start.

**Fix:** Also assert the expected output, for example `leaks found` in the first and the "stopped" line in the others.

---

_Reviewed: 2026-12-24T00:36:00-06:00_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
