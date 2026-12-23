---
phase: 01-core-gates
plan: "11"
subsystem: testing
tags: [playwright, axe, csp, publish, win-x64, d-38, coverlet, coverage]
created: "2026-12-23T17:53:00-06:00"
updated: "2026-12-23T17:52:18-06:00"

requires:
  - phase: 01-core-gates
    provides: "Built client served by the server with a strict policy (01-07, 01-10)"
  - phase: 01-core-gates
    provides: "Temporary test databases and the coverage gate script (01-06, 01-04)"
provides:
  - "End-to-end smoke test of the published app at 1280 px and 390 px"
  - "Proof on this PC that the published app connects without the banned library (D-38)"
  - "Server coverage settings. The gate runs and fails until B-21 is answered"
affects: [01-12 (CI), 01-13 (package records), 01-14 (first push and host)]

actuals:
  tokens: 6110
  tasks: 3
  commits: 5
plan_head_before: 3582b0807860758280f10a9057ad2c69cc14cbaa
plan_head_after: 8f772c66059803c0a2a8dfc30b320a4431bdba2c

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
  - "Nothing is left out of the server coverage count. The owner has not ruled on code that a tool writes (B-21)."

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
        ref: "dotnet test --coverlet, then node tools/gates/coverage.mjs (48.03% and 31.59%)"
        status: fail
    human_judgment: true
    rationale: "The gate fails as intended, but the real code is under both limits until the owner says which code counts (B-21)"

duration: 25min
completed: 2026-12-23
status: halted
---

# Phase 1 Plan 11: Built app, published app and server coverage Summary

**The published app passes a browser test at two sizes and connects to its database without the banned library. The coverage gate works but fails, and needs the owner's answer (B-21).**

## Why this plan is halted

All three tasks ran. One must-have does not hold yet: the real server code does not pass the coverage gate.

| What is counted | Lines (limit 90%) | Branches (limit 85%) | Gate |
|---|---|---|---|
| Everything, as the plan says. **This is what is committed** | 354 of 737, 48.03% | 103 of 326, 31.59% | fails |
| Without code marked as written by a tool | 326 of 329, 99.08% | 99 of 112, 88.39% | passes |
| Without only the OpenAPI package's file | 347 of 353, 98.3% | 103 of 120, 85.83% | passes |

- Almost all of the gap is `OpenApiXmlCommentSupport.generated.cs`, which `Microsoft.AspNetCore.OpenApi` writes at build time: 7 of 384 lines and 0 of 206 branches.
- With no settings file, the coverage tool leaves such code out by itself. The settings file that the plan asks for switches that off.
- The two passing rows were measured with a change that was not committed. The settings file is back to what the plan says.
- Migrations count in every row. Only the two lines of `Down` are not run.

**To close the plan:** record the owner's answer as a ruling, change `testconfig.json` to match, run the Task 3 command, and set this summary to `complete`.

## Performance

- **Duration:** about 25 min
- **Started:** 2026-12-23T23:29:55Z
- **Completed:** 2026-12-23T23:53:00Z
- **Tasks:** 3 run, 1 with an open gate
- **Files:** 10

## Task Commits

1. **Task 1, built page:** `90651d3` (test)
2. **Task 2, published app:** `d308a57` (test), `23e1e59` (fix)
3. **Task 3, coverage:** `5cb7d88` (test), `8f772c6` (chore)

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

Run on 2026-12-23 at `8f772c6`.

| Check | Result |
|---|---|
| Client build, server Release build, `e2e` | exit 0, 12 passed |
| `typecheck`, `lint`, `format:check` | exit 0 |
| `test:coverage` | exit 0, 4 passed, 100% lines and branches, nothing loaded from `e2e/` |
| `PublishedAppTests` alone | exit 0, 1 passed, 0 skipped |
| `package-age.mjs` | exit 0, 298 packages, 0 failed, 1 exception (D-56) |
| `nuget-licenses.mjs`, `licenses.mjs` | exit 0, 0 failed |
| Task 3 command | tests 198 passed, **gate exit 1** |
| `ExcludeFromCodeCoverage` in `*.cs`, `exclude` key in `testconfig.json` | none |
| Locked restore | exit 0 |
| Release build, no incremental | 0 Warning(s), 0 Error(s) |
| Two full Release runs at the same time | 198 and 198 passed, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | 191 passed, 0 failed |
| `private-details.mjs --history` | exit 0 |
| After the runs | our ports free, no app process, no temporary or log folder, no test database or record |

No flaky test was seen.

## Deviations from Plan

### Auto-fixed

**1. [Rule 3] Plain build output serves no client files outside Development**
- **Issue:** The build lists a compressed copy of each client file, but those copies stay under `obj/` and are only found in Development. A browser got an empty answer with no type.
- **Fix:** The end-to-end run publishes to a new temporary folder and starts that. The app is unchanged. The folder, with the logs, is removed after the run.
- **Commit:** `90651d3`

**2. [Rule 3] The format check read the Playwright result files**
- **Issue:** Prettier reads only the client's own `.gitignore`.
- **Fix:** `test-results` and `playwright-report` were added to it. Git already ignored both.
- **Commit:** `90651d3`

**3. [Rule 2] Three behaviors had no test**
- **Issue:** A database message inside a list, map or object of a log entry, a time zone name that does not exist, and the status of a refused request in Development.
- **Fix:** One test each.
- **Commit:** `5cb7d88`

### Smaller differences from the plan text

- `OLMCP.Server.Tests.csproj` is unchanged. The test platform copies `testconfig.json` to the output by itself, as `OLMCP.Server.Tests.testconfig.json`.
- `PublishedAppTests` uses the run's temporary database from the existing fixture, not one of its own. The fixture removes it after the run.
- It also asks for the page and its script, with compression, as a browser does.
- The end-to-end checks also cover 320 px and the tab icon.

## Left on this PC

Windows writes a key file when the published app loads the test's throwaway certificate, and the file stays because the test stops the app by force. 10 files from today's runs are under the user's AppData key folder. Nothing was deleted (B-22).

## Threat Flags

None. No new endpoint, sign-in path or stored data.

## Known Stubs

None.

## Notes for later plans

### Plan 12 (CI)

- The coverage step stays red until B-21 is answered.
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
*Completed: 2026-12-23 (halted on the coverage gate)*

## Self-Check: PASSED

The 4 new files and the 5 commits exist. The coverage gate result is as stated above.
