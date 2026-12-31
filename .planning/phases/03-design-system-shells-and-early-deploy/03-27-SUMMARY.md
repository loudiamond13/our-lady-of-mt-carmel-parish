---
phase: 03-design-system-shells-and-early-deploy
plan: "27"
created: "2026-12-29T07:19:28-06:00"
updated: "2026-12-29T07:19:28-06:00"
status: complete
subsystem: api
tags: [aspnet-core, hosted-service, logging, deploy, preview-code, privacy]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: PreviewPass and the lock (03-23, 03-25), SiteAddress (03-19), the keep list and web.config (03-09, 03-15)
provides:
  - Log lines for memory, start and stop, the three host settings, the database version, the marker and the first request
  - The marker file keep/marker.txt that a deploy must leave alone
  - One command that makes a preview code and shows it on the screen only
affects: [03-28, 03-32, 03-33]
actuals:
  tokens: 11540
  tasks: 2
  commits: 6
commits: 6
plan_head_before: f05bf6c73695f65a18b1a09a94f493cbcd248457
plan_head_after: 0dc03a728a9a266744bbda50721b28bf190d4ca0
tech-stack:
  added: []
  patterns:
    - "A line about the host holds numbers and yes or no only, and a test lists the fields of a line written during a request"
    - "A tool that shows a secret refuses in CI and when the output is not a screen"
key-files:
  created:
    - OLMCP.Server/Shared/Hosting/HostReport.cs
    - OLMCP.Server/Shared/Hosting/ProxyReport.cs
    - OLMCP.Server/Shared/Hosting/KeepFolder.cs
    - OLMCP.Server.Tests/Hosting/HostReportTests.cs
    - OLMCP.Server.Tests/Hosting/ProxyReportTests.cs
    - tools/preview-code/preview-code.mjs
    - tools/preview-code/preview-code.test.mjs
  modified:
    - OLMCP.Server/Program.cs
    - OLMCP.Server/Shared/Logging/SafeSink.cs
    - OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs
    - OLMCP.Server.Tests/Support/CapturedLogs.cs
    - README.md
    - .gitignore
key-decisions:
  - "The app writes no marker inside a code repository, so a run on a developer's PC leaves nothing behind (waits for the owner's word)"
  - "The framework's start lines that name the app's address and folder are no longer written (waits for the owner's word)"
  - "The first memory line comes one minute after the start, then one each hour"
  - "The first request line is written outside the request, so it gets no path or request numbers"
requirements-completed: []
coverage:
  - id: D1
    description: "The log answers memory, start and stop, the three settings, the database version and the marker in numbers and yes or no"
    requirement: DEP-11
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Hosting/HostReportTests.cs"
        status: pass
    human_judgment: true
    rationale: "Only the real host can answer. Plans 32 and 33 read the lines there."
  - id: D2
    description: "The first request gets one line that says whether a forwarded header arrived and whether the app saw HTTPS, with the lock on and off"
    requirement: DEP-11
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Hosting/ProxyReportTests.cs"
        status: pass
    human_judgment: true
    rationale: "Only the real host shows what reaches the app."
  - id: D3
    description: "The app writes keep/marker.txt, and the web cannot open it"
    requirement: DEP-09
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Hosting/HostReportTests.cs"
        status: pass
      - kind: manual_procedural
        ref: "Published app on this PC, lock on and off"
        status: pass
    human_judgment: true
    rationale: "IIS and a real Web Deploy were not used."
  - id: D4
    description: "One command makes a preview code, shows it on the screen only and refuses elsewhere"
    requirement: DEP-12
    verification:
      - kind: unit
        ref: "tools/preview-code/preview-code.test.mjs"
        status: pass
    human_judgment: true
    rationale: "The command was never run. The owner is the first to run it."
duration: 37min
completed: 2026-12-29
---

# Phase 3 Plan 27: Lines about the host, a marker, a new code Summary

**The log now answers our questions about the host in numbers and yes or no, the app leaves one marker file in `keep`, and one command makes a preview code that only the screen sees.**

## Performance

- **Duration:** about 37 min
- **Started:** 2026-12-29T06:43:19-06:00
- **Completed:** 2026-12-29T07:19:28-06:00
- **Tasks:** 2 of 2
- **Commits:** 6

## Accomplishments

- One hosted service writes the memory, start, stop, setting, version and marker lines. It never holds up the start.
- A small class of its own writes the first request line, so plan 33 can delete it whole.
- `keep/marker.txt` is written once and then left alone. A folder that cannot be written does not stop the app.
- `node tools/preview-code/preview-code.mjs` makes a 20 character code. `README.md` says where to type it.

## Example log lines

Taken from the published app on this PC, run with no preview code, no website address and a database that is not there. None holds a private value.

| Line | Lock off | Lock on |
|------|----------|---------|
| Website address | `Host setting for the website address arrived: no` | the same |
| Preview code | `Host setting for the preview code arrived: no. Valid form: no` | the same |
| Database connection | `Host setting for the database connection arrived: yes` | the same |
| Start | `The app started.` | the same |
| Marker | `Marker in the folder keep is there: yes` | the same |
| First request | `First request: forwarded header no, HTTPS yes` (over HTTPS) | `First request: forwarded header yes, HTTPS no` (over HTTP, with a made header) |
| Version | `Database version: no answer` | the same |
| Memory | `Memory: private 25 MB, working set 94 MB, managed 6 MB` | `Memory: private 25 MB, working set 92 MB, managed 3 MB` |
| Stop | `The app is stopping.` | the same |

- With the lock on, the older warning `Preview:Code is missing or wrong, so nobody gets past the Coming soon page.` stands before these lines. The two agree.
- From the test with a real temporary database: `Database version: 17.0.4025`.
- On a developer's PC the marker line reads `Marker in the folder keep: not written inside a code repository`.

## The marker from the web

Published app on this PC. The marker file was there on disk.

| Address asked | Lock off | Lock on |
|---------------|----------|---------|
| `/keep/marker.txt` | 404 | 200, the Coming soon page |
| `/KEEP/MARKER.TXT` | 404 | 200, the Coming soon page |
| `/keep%2Fmarker.txt` | 404 | 200, the Coming soon page |
| `/assets/..%2F..%2Fkeep%2Fmarker.txt` | 404 | 200, the Coming soon page |
| `/assets/../../keep/marker.txt` | 404 | 200, the Coming soon page |
| `/keep/` | 404, the site's "Page not found" page | 200, the Coming soon page |
| today's log file under `/logs/` | 404 | 200, the Coming soon page |

No answer held the marker's text. On the host, `web.config` also refuses `keep`. IIS was not tried.

## Running from Visual Studio or `dotnet run`

Both run the app with `OLMCP.Server` as its folder. That is inside the repository, so no marker is written. `.gitignore` also lists `/OLMCP.Server/keep/`. A test starts the app with that folder. I did not start Visual Studio or `dotnet run` by hand. The published and browser test runs use a new temporary folder, write the marker there and remove it with the folder. No `keep` folder was in the repository after all the runs, and the published output held none.

## Task Commits

1. **Task 1: the lines and the marker**
   - `1b692bb` (test)
   - `d0590de` (feat)
   - `e12a378` (test), `0dc03a7` (fix): the first request line held the request's path
2. **Task 2: the command for a preview code**
   - `6699a3d` (test)
   - `ee7e0c9` (feat)

## TDD Gate Compliance

- Task 1: 39 of 42 new tests failed before the code. The 3 that passed check things that already held: the keep list and `web.config`, and that nothing is written inside a repository.
- Task 2: 12 of 12 failed before the code.
- The fix: 10 of 14 `ProxyReportTests` failed, because the line held `RequestId` and `RequestPath`.
- No refactor commit.

## Checks run, on the final code

| Check | Result |
|-------|--------|
| `node tools/server-tests.mjs` for the two new classes | 42 passed, 0 failed, 0 skipped |
| Full server suite with `--fail-skips on`, published app tests included | 595 passed, 0 failed, 0 skipped |
| Coverage gate | lines 99.07% (limit 90), branches 91.17% (limit 85) |
| Server build from scratch | 0 warnings, 0 errors |
| `dotnet format --verify-no-changes`, both projects | clean |
| `node --test "tools/preview-code/preview-code.test.mjs"` | 12 passed |
| All script tests, with the skip gate | 1611 passed, 0 failed, 0 skipped |
| Browser suite, `npm run e2e` | 122 passed, report gate clean |
| Client typecheck, lint, format, tests | clean; 289 passed, 3 expected fail (they were there before) |
| Client build, theme, layout and lint rule checks | clean; lint rules 54 of 54 |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Privacy] The framework's start lines named the app's address and folder**
- **Found during:** Task 1
- **Issue:** `Now listening on` and `Content root path` went to the log file. On a host they can hold the domain and the account's folder.
- **Fix:** `SafeSink` drops the framework's start and stop lines below a warning. The environment line stays. The app writes its own start and stop lines.
- **Files modified:** `OLMCP.Server/Shared/Logging/SafeSink.cs`
- **Commit:** `d0590de`

**2. [Rule 1 - Bug] The first request line held the request's path**
- **Found during:** the run of the published app
- **Issue:** the server adds the path and request numbers to every line written during a request. The message did not show them, so the tests missed it.
- **Fix:** the line is written in the context taken at start. The test now lists its fields.
- **Files modified:** `ProxyReport.cs`, `ProxyReportTests.cs`, `CapturedLogs.cs`
- **Commits:** `e12a378`, `0dc03a7`

**3. [Rule 1 - Test] A log test counted entries while the new version line was still on its way**
- **Fix:** it waits for that line first. It checks the same things as before.
- **Files modified:** `LogSafetyTests.cs`
- **Commit:** `d0590de`

**4. [Rule 2] `.gitignore` lists the marker's folder in the server project**
- **Commit:** `d0590de`

---

**Total deviations:** 4 auto-fixed. No package added. No limit of a check loosened. The route list of `EndpointPolicyTests` is unchanged.

## Issues Encountered

- The commit hook refused a made-up connection string in a new test. The test now builds it in code, with a password made for the run.
- I ran `dotnet build-server shutdown` once. It stops the .NET build servers of the whole Windows user, not only mine. They start again on the next build. It should not have been run on a shared PC.
- My scratch script for the published run had a quoting mistake, so the first try did not start. On the second try I ended my two app copies by their ids. The later runs stopped them cleanly. Nothing of mine was left running.

## Open for the owner

1. **The marker on your PC.**
   - Write nothing inside a code repository (built, recommended): your source folder stays clean, and the host has no repository.
   - Skip it only in Development mode: a Production-like run on your PC would write into the project folder. Git would not pick it up.
   - Always write it.
2. **"Now listening on" is gone, also from the developer's console.**
   - Leave it so (built, recommended): one rule for every place, and no address in any log.
   - Show it again in the developer's console only.

## Known Stubs

None.

## Not checked

- The real host, IIS and a real Web Deploy.
- Visual Studio and `dotnet run`, started by hand.
- The preview code command. The plan says not to run it. So it is untried in a real terminal window. In a terminal that Node does not see as a screen, it refuses and says to use PowerShell.
- The GitHub jobs. Nothing was pushed.

## Worth knowing

- "Marker ... is there: yes" after a redeploy means the file survived. The log file itself shows that the app can write its folder. If the app cannot write it at all, there is no log file to read.
- The older request lines still hold the web path that a visitor asked for, and so do other lines written during a request. This plan did not change that.
- DEP-09, DEP-11 and DEP-12 stay open. Later plans share them.

## Next Phase Readiness

Plan 32 can deploy and read these lines on the host. Plan 33 removes `ProxyReport` and its call in `Program.cs`.

## Self-Check: PASSED

The seven new files are there, and the six commits are on the branch.
