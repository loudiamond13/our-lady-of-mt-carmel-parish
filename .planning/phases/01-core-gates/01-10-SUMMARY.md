---
phase: 01-core-gates
plan: "10"
subsystem: infra
tags: [favicon, visual-studio, esproj, slnx, spaproxy]

requires:
  - phase: 01-core-gates
    provides: "Client build into the server's web folder (01-09); license gate with the client project rule (01-03); test project (01-06)"
provides:
  - "The parish browser tab icon, approved by the owner (D-62)"
  - "A client project file for Visual Studio that neither installs nor builds"
  - "A solution file with the server, the tests and the client"
  - "Launch profiles that keep the proxy that starts the client"
affects: [01-11 (end-to-end run), 01-12 (CI), 01-15 (settings and logging)]

actuals:
  tokens: 998
  tasks: 3
  commits: 1
plan_head_before: c8bc01d13bbe54005204aad0caa39cae671370fd
plan_head_after: f1d0fad2855d1f8a72d7fddcf4edacfec8c13707

tech-stack:
  added:
    - "Microsoft.VisualStudio.JavaScript.Sdk 1.0.6165494, for Visual Studio only (D-60)"
  patterns:
    - "Visual Studio never installs or builds the client; npm does, from the lock file"

key-files:
  created:
    - olmcp.client/olmcp.client.esproj
    - OLMCP.slnx
    - OLMCP.Server/Properties/launchSettings.json
  modified:
    - olmcp.client/public/favicon.svg
    - .planning/PROJECT.md
    - .planning/BACKLOG.md

key-decisions:
  - "The new browser tab icon is approved (D-62)."

requirements-completed: [WEB-01, API-02]

coverage:
  - id: D1
    description: "The browser tab icon is a gold cross above a mountain in a navy circle, with no code or outside link, committed after the owner's yes"
    verification:
      - kind: manual_procedural
        ref: "Owner approval, ruling D-62; commit 4ec7a4e before cf38757"
        status: pass
    human_judgment: false
  - id: D2
    description: "The server and test projects build by path, and the license gate passes with the client project in git"
    requirement: "API-02"
    verification:
      - kind: other
        ref: "node tools/gates/licenses.mjs (exit 0); dotnet build OLMCP.Server.Tests -c Release --no-incremental (0 warnings, 0 errors)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The server serves the built client"
    requirement: "WEB-01"
    verification:
      - kind: manual_procedural
        ref: "Published app loaded once in headless Chromium: heading shown, 0 console errors, 0 policy reports (one-time script, not in the repo)"
        status: pass
    human_judgment: false
  - id: D4
    description: "F5 in Visual Studio starts the server and the client"
    verification: []
    human_judgment: true
    rationale: "Visual Studio cannot be driven from the command line (D-44). Waiting for the owner, backlog B-20."
  - id: D5
    description: "The development database is created by the owner and /health says it is ok"
    verification: []
    human_judgment: true
    rationale: "Only the owner picks the database name (D-50). Waiting for the owner, backlog B-20."

duration: 10min
completed: 2026-12-23
status: complete
created: "2026-12-23T10:33:00-06:00"
updated: "2026-12-23T10:33:00-06:00"
---

# Phase 1 Plan 10: Tab icon, client project file and solution Summary

**The parish tab icon is in git, and the solution now lists the server, the tests and a client project that neither installs nor builds. F5 has not been tried.**

## Waiting for the owner

Both checks are for the end of the phase. Neither was done. They are in the backlog as B-20.

1. **F5 in Visual Studio.** Open `OLMCP.slnx`, set `OLMCP.Server` as the startup project and press F5. The server and the client should both start, with the heading, the new icon and no console error. F5 has never been tried with the security headers of Plan 01-07 or the explicit routing of Plan 01-08.
2. **The development database.** Check that the connection string names a new database, then run `dotnet ef database update --project OLMCP.Server` once. It should end with Done, and `/health` should say the database is ok.

No development database was created or changed.

## Performance

- **Duration:** about 10 min for the last part. The first part was not measured.
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3, apart from the two checks above
- **Files:** 6

`actuals.tokens` counts the changed lines of the four commits below.

## Task Commits

1. **Task 2 (parked question):** `002fed5` (docs)
2. **Task 3, the owner's ruling D-62:** `4ec7a4e` (docs)
3. **Task 3, the icon:** `cf38757` (feat)
4. **Task 3, client project, solution and launch profiles:** `f1d0fad` (chore)

`commits` in the frontmatter is 1, because the count starts at `c8bc01d`. The first three commits are older than that and belong to this plan too. Task 1 has no commit of its own, because the icon could not be committed before the owner's yes.

## Accomplishments

- **Client project file:** the SDK stays at 1.0.6165494 and the start command stays. Install and build are both off. The output folder is `OLMCP.Server\wwwroot`, the same as the client build. The two test settings are gone.
- **Solution:** the test project is listed. The server and client entries stay.
- **Launch profiles:** not changed. Both keep the proxy setting and hold only localhost addresses.

## Verification

```
$ node tools/gates/licenses.mjs
checked 182 npm packages: 0 failed, 14 excepted
exception: olmcp.client/olmcp.client.esproj: Microsoft.VisualStudio.JavaScript.Sdk 1.0.6165494 (D-60)   (exit 0)
$ dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj -c Release --no-incremental
0 Warning(s), 0 Error(s)
$ dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj -c Release
total 176, failed 0, succeeded 176, skipped 0
$ npm run typecheck, lint, format:check     exit 0 each
$ npm run test                              Test Files 2 passed, Tests 4 passed
$ npm run build                             built, no warning
$ node tools/gates/client-layout.mjs        exit 0
$ node --test "tools/**/*.test.mjs"         tests 191, pass 191, fail 0, skipped 0
$ node tools/gates/private-details.mjs --history   exit 0
```

Plan checks and acceptance criteria:

- The second automated check (test project in the solution, SDK version unchanged) exits 0.
- The icon has its own commit, `cf38757`, after the ruling commit `4ec7a4e`.
- The client project file has `ShouldRunNpmInstall` set to `false`.
- `git grep -n "esproj" -- OLMCP.Server OLMCP.Server.Tests .github` prints nothing.

### The built client

The server tests use an empty web folder of their own, so they never load the built client. It was checked separately. The server was published to a temporary folder, run on port 7116 with a database address that refuses connections, and loaded in headless Chromium. Then it was stopped.

- The page, the script and the style sheet answered 200, the last two compressed.
- The level 1 heading and the title read Our Lady of Mt. Carmel.
- `/favicon.svg` is the new icon. `/admin/anything` gave the page, `/api/v1/none` gave 404 and `/health` gave 503, as expected with no database.
- No console error or warning, no failed request and no security policy report.

The first try counted two failed requests. They came from the check script asking before the server was listening. With the script waiting first, there were none.

The fresh build is left in `OLMCP.Server/wwwroot`, which git ignores.

## Decisions Made

- D-62: the new tab icon is approved.

No other decision was made.

## Deviations from Plan

None in the plan's files.

Added beyond the plan:

- The browser check of the built client, described above.
- Backlog entry B-20 for the two checks by hand. Two out-of-date notes in the backlog were updated.

There is no failing test for the last commit. It is configuration with no behavior of its own.

## Issues Encountered

None.

## Known Stubs

None.

## Not checked

- The client SDK is not on this PC yet, so Visual Studio downloads it on first use (D-60). What Visual Studio's Clean does with the web folder was not checked. That folder is only build output.
- The age check was not run. It is known to fail until 2026-12-23T17:57:48Z. SUP-07 is not marked.
- SUP-05 is not marked: it asks for a license gate in CI, and there is no CI workflow yet.

## User Setup Required

None beyond the two checks above.

## Next Phase Readiness

- **Plan 11:** only an end-to-end run loads the built client. Build the client first, then the server. The check above used a published app. The plain build output outside Development was not tried. Wait for the server before opening the page. Headless Chromium did not ask for the icon by itself.
- **Plan 12:** workflows must name a `.csproj`, never the solution or the client project. The license gate fails them otherwise.
- **Plan 15:** `appsettings.json` and `appsettings.Development.json` in `OLMCP.Server` are still untracked. By default a publish copies the Development file too.

## Self-Check: PASSED

The 6 files exist and are in git, and the 4 commits are ancestors of HEAD.
