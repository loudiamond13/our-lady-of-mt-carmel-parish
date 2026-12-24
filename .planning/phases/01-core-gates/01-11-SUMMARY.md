---
phase: 01-core-gates
plan: "11"
subsystem: testing
tags: [playwright, axe, csp, publish, win-x64, d-38, coverlet, coverage]
created: "2026-12-23T17:53:00-06:00"
updated: "2026-12-23T19:29:08-06:00"

requires:
  - phase: 01-core-gates
    provides: "Built client served by the server with a strict policy (01-07, 01-10)"
  - phase: 01-core-gates
    provides: "Temporary test databases and the coverage gate script (01-06, 01-04)"
provides:
  - "End-to-end smoke test of the published app at 1280 px and 390 px"
  - "Proof on this PC that the published app connects without the banned library (D-38)"
  - "Server coverage settings that leave out code written by a tool (D-78). The gate passes"
affects: [01-12 (CI), 01-13 (package records), 01-14 (first push and host)]

actuals:
  tokens: 6110
  tasks: 3
  commits: 5
plan_head_before: a8987bdf542dd31c428aa1d67d57bbfcc7613cf3
plan_head_after: 73aacb47993e0f03583c7e12d15db1000082fef2

tech-stack:
  added: []
  patterns:
    - "Anything that runs the app outside Development runs the published output, not the build output"
    - "A test that publishes uses its own artifacts folder and a locked restore"

key-files:
  created:
    - olmcp.client/playwright.config.ts
    - olmcp.client/e2e/home.spec.ts
    - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
    - OLMCP.Server.Tests/testconfig.json
  modified:
    - OLMCP.Server/OLMCP.Server.csproj
    - OLMCP.Server/packages.lock.json
    - OLMCP.Server.Tests/packages.lock.json
    - OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs
    - olmcp.client/.gitignore

key-decisions:
  - "The end-to-end run publishes the app first, because plain build output serves no client files outside Development."
  - "Server coverage leaves out code marked as written by a tool (D-78)."

requirements-completed: [TEST-04, TEST-05, SEC-03]

coverage:
  - id: D1
    description: "The built page works at desktop and phone size under the strict policy, with no axe finding and a silent console"
    requirement: "TEST-04"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/home.spec.ts (12 passed, 6 desktop and 6 phone)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The published app has no file of the banned library, starts and says its database is ok"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Publishing/PublishedAppTests.cs (1 passed, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Server coverage under 90% of lines or 85% of branches fails, and the real code passes"
    requirement: "TEST-06"
    verification:
      - kind: other
        ref: "dotnet test --coverlet, then node tools/gates/coverage.mjs (99.08% and 88.39%)"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 11: Built app, published app and server coverage Summary

**The published app passes a browser test at two sizes and connects to its database without the banned library. Server coverage passes with 99.08% of lines and 88.39% of branches.**

## Server coverage

The first run counted everything, as the plan says, and the gate failed. The plan stopped there for the owner, who chose the second row on 2026-12-23 (D-78).

| What is counted | Lines (limit 90%) | Branches (limit 85%) | Gate |
|---|---|---|---|
| Everything | 354 of 737, 48.03% | 103 of 326, 31.59% | fails |
| **Without code marked as written by a tool. This is what is committed** | 326 of 329, 99.08% | 99 of 112, 88.39% | passes |
| Without only the OpenAPI package's file | 347 of 353, 98.3% | 103 of 120, 85.83% | passes |

- Almost all of the gap was `OpenApiXmlCommentSupport.generated.cs`, which `Microsoft.AspNetCore.OpenApi` writes at build time: 7 of 384 lines and 0 of 206 branches.
- The setting is `excludeByAttribute` with `GeneratedCodeAttribute` in `testconfig.json`. Commit `441f6b0`.
- Migrations count in every row. Only the two lines of `Down` are not run.
- TEST-06 stays open until the check has run in CI (01-14).

## Performance

- **Duration:** about 25 min
- **Started:** 2026-12-23T23:29:55Z
- **Completed:** 2026-12-23T23:53:00Z
- **Tasks:** 3
- **Files:** 10

## Task Commits

1. **Task 1, built page:** `edf61f5` (test)
2. **Task 2, published app:** `9b1df53` (test), `7342f44` (fix)
3. **Task 3, coverage:** `748aa91` (test), `73aacb4` (chore), `441f6b0` (chore, after D-78)

## Red runs

**Task 1, `style-src` set to `'none'` for one run, then restored.** 10 of 12 failed. The two that passed only ask an API address.

```
console error: Loading the stylesheet '.../assets/index-B82fAgRO.css' violates the following Content Security Policy directive: "style-src 'none'". ... The action has been blocked.
failed request: https://127.0.0.1:7218/assets/index-B82fAgRO.css
blocked by the policy: style-src-elem https://127.0.0.1:7218/assets/index-B82fAgRO.css
```

**Task 2, before the project change.**

```
Assert.Empty() Failure: Collection was not empty
Collection: ["Microsoft.Identity.Client.NativeInterop.dll", "msalruntime.dll"]
```

**Task 3, only the health tests.** 14 passed, then the gate failed: lines 257 of 737 (34.87%), branches 58 of 326 (17.79%). With all 198 tests it fails too (first row above).

**The three added tests.** Each was run against deliberately broken code, and each failed. The code was restored.

## Evidence

Run on 2026-12-23 at `73aacb4`, before D-78. The Task 3 row was run again with the setting of `441f6b0`.

| Check | Result |
|---|---|
| Client build, server Release build, `e2e` | exit 0, 12 passed |
| `typecheck`, `lint`, `format:check` | exit 0 |
| `test:coverage` | exit 0, 4 passed, 100% lines and branches, nothing loaded from `e2e/` |
| `PublishedAppTests` alone | exit 0, 1 passed, 0 skipped |
| `package-age.mjs` | exit 0, 298 packages, 0 failed, 1 exception (D-56) |
| `nuget-licenses.mjs`, `licenses.mjs` | exit 0, 0 failed |
| Task 3 command | tests 198 passed, gate exit 0 |
| `ExcludeFromCodeCoverage` in `*.cs`, `exclude` key in `testconfig.json` | none |
| Locked restore | exit 0 |
| Release build, no incremental | 0 Warning(s), 0 Error(s) |
| Two full Release runs at the same time | 198 and 198 passed, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | 191 passed, 0 failed |
| `private-details.mjs --history` | exit 0 |
| After the runs | our ports free, no app process, no temporary or log folder, no test database or record |

One flaky test was seen in a later check: the commit hook test with a fake secret. About 1 in 400 random hex values held a word that the scanner skips. The test now makes values that it always catches (`6532af2`). The hook is unchanged.

## Deviations from Plan

### Auto-fixed

**1. [Rule 3] Plain build output serves no client files outside Development**
- **Issue:** The build lists a compressed copy of each client file, but those copies stay under `obj/` and are only found in Development. A browser got an empty answer with no type.
- **Fix:** The end-to-end run publishes to a new temporary folder and starts that. The app is unchanged. The folder, with the logs, is removed after the run.
- **Commit:** `edf61f5`

**2. [Rule 3] The format check read the Playwright result files**
- **Issue:** Prettier reads only the client's own `.gitignore`.
- **Fix:** `test-results` and `playwright-report` were added to it. Git already ignored both.
- **Commit:** `edf61f5`

**3. [Rule 2] Three behaviors had no test**
- **Issue:** A database message inside a list, map or object of a log entry, a time zone name that does not exist, and the status of a refused request in Development.
- **Fix:** One test each.
- **Commit:** `748aa91`

### Smaller differences from the plan text

- `OLMCP.Server.Tests.csproj` is unchanged. The test platform copies `testconfig.json` to the output by itself, as `OLMCP.Server.Tests.testconfig.json`.
- `PublishedAppTests` uses the run's temporary database from the existing fixture, not one of its own. The fixture removes it after the run.
- It also asks for the page and its script, with compression, as a browser does.
- The end-to-end checks also cover 320 px and the tab icon.

## Left on this PC

Windows writes a key file when the published app loads the test's throwaway certificate, and the file stays because the test stops the app by force. 10 files from today's runs are under the user's AppData key folder. Nothing was deleted. The owner keeps the test as it is (D-79).

## Threat Flags

None. No new endpoint, sign-in path or stored data.

## Known Stubs

None.

## Notes for later plans

### Plan 12 (CI)

- The coverage step passes with the setting of D-78.
- Build the client before the server, before `e2e` and before `PublishedAppTests`.
- On Linux `PublishedAppTests` is skipped. A step that fails on any skipped test must leave it out there by its trait (`Category=Published`). The Windows job (D-55) must fail when it is skipped.
- `e2e` needs a development certificate on the runner (`dotnet dev-certs https`, without trust) and Playwright's Chromium. Not tried on Linux.
- A self-contained publish downloads the .NET 10.0.16 runtime packs for `win-x64`. They are not in the lock files, so the license and age gates do not check them.
- The coverage results folder must hold one report, so each run needs a new or emptied folder.

### Plan 13 (package records)

- `Microsoft.Identity.Client.NativeInterop` 0.20.6 is now a direct reference of the server with all assets left out (D-38). Same version and hash as before.

### Plan 14 and Phase 3 (host)

- Deploy the output of `dotnet publish`, made after the client build. The plain build output shows no page outside Development.

## Issues Encountered

A command of the executor waited for keyboard input once. It was stopped by its process id after about two minutes. It changed nothing.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*

## Self-Check: PASSED

The 4 new files and the 5 commits exist. The coverage gate result is as stated above.
