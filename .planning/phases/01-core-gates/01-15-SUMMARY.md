---
phase: 01-core-gates
plan: "15"
subsystem: api
tags: [serilog, logging, compact-json, log-rotation, redaction, sec-08, aspnetcore, tdd]
created: "2026-12-23T11:01:00-06:00"
updated: "2026-12-23T19:29:08-06:00"

requires:
  - phase: 01-core-gates
    provides: "Server errors with a reference, logged beside the full error (01-08)"
provides:
  - "Daily log files, 10 MB each and 14 kept, one JSON entry to a line"
  - "One line for each request: method, path, status and time"
  - "A guard in front of every log sink that drops visitor text and database error text"
  - "A shared base class that gives every test app its own log folder"
affects: [01-11 (end-to-end run), 01-12 (CI), 01-14 (host), every later feature that logs]

actuals:
  tokens: 9064
  tasks: 2
  commits: 5
plan_head_before: 1d1fc0bd46faa2730a6e4a48b993461ffd26a87a
plan_head_after: fc49750d900ca4697211c2dcd028afe71f66f0b8

tech-stack:
  added: ["Serilog.AspNetCore 10.0.0 (D-46), which brings in 8 Serilog packages"]
  patterns:
    - "Settings files choose log levels only. Sinks, format and limits are set in code"
    - "Every log entry passes SafeSink before any sink"
    - "Test apps derive from TestApp, so none writes to the project's log folder"

key-files:
  created:
    - OLMCP.Server/Shared/Logging/LogSetup.cs
    - OLMCP.Server/Shared/Logging/SafeSink.cs
    - OLMCP.Server/appsettings.json
    - OLMCP.Server/appsettings.Development.json
    - OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs
    - OLMCP.Server.Tests/Support/TestApp.cs
  modified:
    - OLMCP.Server/OLMCP.Server.csproj
    - OLMCP.Server/Program.cs
    - OLMCP.Server/packages.lock.json
    - OLMCP.Server.Tests/packages.lock.json
    - OLMCP.Server.Tests/Support/AppFactory.cs
    - OLMCP.Server.Tests/Support/CapturedLogs.cs
    - OLMCP.Server.Tests/Support/PlantedEndpoints.cs
    - OLMCP.Server.Tests/Health/HealthTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs

key-decisions:
  - "Log files are one JSON entry to a line, so a line break in a value cannot start a new entry."
  - "When a database error is anywhere in an error tree, no message of that tree is written. Types, error numbers and stacks stay."
  - "Entries below Information, and the framework's own Information lines, are dropped in code, whatever the settings say."
  - "A failed start is written to the log before the app stops."

requirements-completed: [SEC-08]

coverage:
  - id: D1
    description: "One log file a day, 10 MB each and 14 kept, and an unwritable folder does not stop the app"
    requirement: "SEC-08"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs (16 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "No query text, header, body, visitor address or database name reaches a log file"
    requirement: "SEC-08"
    verification:
      - kind: integration
        ref: "LogSafetyTests.cs, read back from the written files"
        status: pass
      - kind: manual_procedural
        ref: "Published build run on this PC with a made-up database server, then its log file read"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 15: Safe log files Summary

**The app now writes small daily log files with one safe line for each request. A reference leads to the full error, and database names and visitor text are left out.**

## Performance

- **Duration:** about 25 min
- **Started:** 2026-12-23T16:36:00Z
- **Completed:** 2026-12-23T17:01:00Z
- **Tasks:** 2 of 2
- **Files:** 15

## Task Commits

1. **Package:** `209ea72` (chore)
2. **Task 1: daily files:** `e7691dc` (test), `0512116` (feat)
3. **Task 2: nothing private:** `e11064f` (test), `fc49750` (feat)

## Packages

Approved by name: `Serilog.AspNetCore` 10.0.0 (D-46). It brought in these. All nine are Apache-2.0.

| Package | Version |
|---|---|
| Serilog.AspNetCore | 10.0.0 |
| Serilog | 4.3.0 |
| Serilog.Extensions.Hosting | 10.0.0 |
| Serilog.Extensions.Logging | 10.0.0 |
| Serilog.Formatting.Compact | 3.0.0 |
| Serilog.Settings.Configuration | 10.0.0 |
| Serilog.Sinks.Console | 6.1.1 |
| Serilog.Sinks.Debug | 3.0.0 |
| Serilog.Sinks.File | 7.0.0 |

- Both license gates pass. `dotnet list package` reports no vulnerable and no deprecated package.
- **The age gate was still red when it ran, for the known reason.** 42 packages of version 10.0.16 were failing before the restore, and the same 42 after it. No new name appeared. SUP-07 is not marked.

## Evidence

Run on 2026-12-23 at `fc49750`.

| Check | Result |
|---|---|
| Verify: `LogSafetyTests`, at least 8 | exit 0, 16 passed, 0 failed, 0 skipped |
| Verify: `ErrorResponseTests`, at least 6 | exit 0, 20 passed, 0 failed, 0 skipped |
| Release build, no incremental | 0 Warning(s), 0 Error(s) |
| Two full Release runs at the same time | 192 and 192 passed, 0 skipped |
| Locked restore | exit 0 |
| `node tools/gates/licenses.mjs` and `nuget-licenses.mjs` | exit 0, 0 failed |
| `node tools/gates/private-details.mjs --history` | exit 0 |
| `node --test "tools/**/*.test.mjs"` | 191 passed, 0 failed |
| `git grep "EnableSensitiveDataLogging" -- OLMCP.Server/` | nothing |
| Temporary log folders and project `logs` folder after the runs | none |
| Commit hook on every commit | no leaks found |

### Planted faults

Each rule of the guard was switched off in turn and then restored. None was committed. Each time one test failed: the level floor, the framework line filter, the connection names, and the check for a printed database error.

## What is written

- One file a day, `olmcp-yyyyMMdd.log`, in `Logs:Folder` (default `logs` under the content root). A file that reaches 10 MB is followed by another. 14 files are kept.
- A request line, shortened, with made-up values:

```json
{"@t":"2026-12-23T16:59:20.55Z","@mt":"{Method} {Path} answered {Status} in {ElapsedMs} ms","Method":"GET","Path":"/api/v1/planted-errors/throws","Status":500,"ElapsedMs":179.9,"SourceContext":"OLMCP.Server.Shared.Logging.LogSetup","RequestPath":"/api/v1/planted-errors/throws"}
```

- An error entry, shortened:

```json
{"@t":"2026-12-23T16:59:20.46Z","@mt":"Server error. Reference {ReferenceId}.","@l":"Error","@x":"System.InvalidOperationException: Cannot reach planted-db-server for /api/v1/planted-errors/throws\r\n   at ...","ReferenceId":"UY48ZPC5TZ","SourceContext":"OLMCP.Server.Shared.Errors.ErrorResponses"}
```

- A database error is written as `Microsoft.Data.SqlClient.SqlException: Number 53` and its stack.

## How the tests read the log

- **The written files.** Every test app has its own temporary folder, removed with the app. `LogSafetyTests` reads the files.
- **A test-only sink.** The server adds any log sink found in its services. It registers none. `CapturedLogs` is now such a sink, so the tests of Plan 08 work as before. It stands behind the guard, so it gets what the file gets.

## Health check lines

Measured on a test run: a healthy `/health` call writes about 1 KB (EF Core's command line and the request line). At one call a minute that is about 1.4 MB a day, so 14 files still cover 14 days. Above about 7 calls a minute, files would fill before the day ends and cover less than 14 days. This was before D-76, which leaves out EF Core's line. It was not measured again.

## Deviations from Plan

### Auto-fixed

**1. [Rule 2] A failed start left nothing in the log**
- **Issue:** The time zone check at start threw before anything was written.
- **Fix:** `Program.cs` writes it at Critical, closes the file and passes the error on unchanged. A test covers it.
- **Commit:** `fc49750`

**2. [Rule 3] Two test apps would have written to the project's log folder**
- **Issue:** `HealthTests` and `ParishClockTests` start the app without `AppFactory`.
- **Fix:** A shared base class, `TestApp`, gives every test app its own folder.
- **Commit:** `e7691dc`

**3. [Rule 1] Removing a test's log folder failed once**
- **Issue:** The test host closes the app from two threads, so the file could still be open for a moment.
- **Fix:** The delete is tried again for up to five seconds.
- **Commit:** `e11064f`

### Smaller differences from the plan text

- The guard is its own file, `SafeSink.cs`. `LogSetup` wires it in front of every sink.
- The package has its own commit.
- The settings files choose levels only. Other Serilog settings in them, such as extra sinks, are not read.
- Both settings files are in git for the first time. They hold no server, database, host or user name. `AllowedHosts` is unchanged.
- The test namespace is `OLMCP.Server.Tests.Logging`, without `Shared` (CA1716).

**Total deviations:** 3 auto-fixed. No flaky test was seen.

## TDD Gate Compliance

Each `feat` commit follows its `test` commit.

| Tests | Before the code | After |
|---|---|---|
| Task 1 | 6 of 7 new tests failed, and 4 of 20 error tests (the sink was not read yet) | 7 and 20 pass |
| Task 2 | 8 of 16 failed | 16 pass |

Two tests passed before their code, by design of the step before: the unwritable folder (nothing wrote yet) and the last entry after a stop (the sink of Task 1 does not buffer).

## Notes for later plans

### Plan 11

- Outside Development the app writes nothing to the console (D-75). Wait for the address to answer, not for console text.
- A run of the real app writes `logs` under its content root. In the project that folder is ignored by git.

### Plan 14

- The host must let the app write its log folder. If it cannot, the app runs on and puts a note on its error output (D-77).

### Every feature that logs or throws

- Do not put what somebody typed, or a server, database or user name, into an error message or a log value. Only database errors lose their text.
- A new kind of address that holds personal data in its path needs a look at the request line (flagged assumption of this plan).

## After the plan

The owner answered the open questions on 2026-12-23.

- D-74: at most 200 characters of a request's address and method are logged.
- D-75: the log also goes to the console, in Development only.
- D-76: only failed database commands are logged.
- D-77: a log folder that cannot be written gives a note on the error output. The same note is not repeated for every entry.

Four tests failed first, then one more for the repeated note. After the code, two full runs at the same time passed 194 each, 0 skipped. Commits `8316b30`, `0d50f63` and `bdf4363`.

The age gate passes since 2026-12-23: 298 packages, 0 failed, 1 exception (D-56).

## Known Stubs

None.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*

## Self-Check: PASSED

The 6 new files exist, and the 5 commits are ancestors of HEAD.
