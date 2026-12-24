---
phase: 02-extra-gates
plan: "02"
subsystem: testing
tags: [xunit, serilog, banned-api-analyzer, time-zone, flaky-test]
created: "2026-12-24T14:25:00-06:00"
updated: "2026-12-24T14:25:00-06:00"

requires:
  - phase: 01-core-gates
    provides: ParishClock, the banned call list, CapturedLogs and the start test
provides:
  - A start test that reads the reason from the log, so timing cannot fail it
  - A ban on TimeProvider.LocalTimeZone
affects: [ci, server tests, any code that reads dates]

actuals:
  tokens: 650
  tasks: 2
  commits: 2
commits: 2
plan_head_before: e1b4de4cdd0e4dd9ab2fa56f8ef82200b41153c7
plan_head_after: f2244498a07b1d1411f38487bc9db5f0aa6225bf

tech-stack:
  added: []
  patterns:
    - "A test of a failed start reads the one critical log entry, not the error of the test host"

key-files:
  created: []
  modified:
    - OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs
    - BannedSymbols.txt

key-decisions:
  - "D-115: the cause was in the test, so no app code changed"

patterns-established:
  - "Failed start tests: accept any error from CreateClient, then check the logged one"

requirements-completed: [CI-02]

coverage:
  - id: D1
    description: "The start test without the parish time zone gives the same result whichever error the test host reports"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs#TheAppDoesNotStartWithoutTheParishTimeZone"
        status: pass
    human_judgment: false
  - id: D2
    description: "Code that reads TimeProvider.LocalTimeZone does not build"
    requirement: CI-02
    verification:
      - kind: other
        ref: "dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj -c Release --no-incremental, with and without a probe line"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 02: Steady start test and server time zone ban Summary

**The test for a missing parish time zone now reads the true reason from the log, and reading the server's own time zone stops the build.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-24T14:14:45-06:00
- **Completed:** 2026-12-24T14:24:17-06:00
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- D-115 is closed. The fault was reproduced, and the new test passes in the same conditions.
- The time zone part of D-108 is closed. `TimeProvider.LocalTimeZone` is on the banned list.

## Task Commits

1. **Task 1: The start test reads the reason from the log (D-115)** - `d0f6234` (test)
2. **Task 2: Ban the server's own time zone (D-108)** - `f224449` (build)

## Evidence

### D-115

| Check | Result |
|---|---|
| Old test, 20 runs while the script tests ran beside them | 20 passed, 0 failed. The fault did not show by chance |
| Old test, with a temporary pause in the test host | Failed: expected `InvalidOperationException`, got `ObjectDisposedException` |
| New test, with the same pause | 23 of 23 passed |
| New test, one letter of the expected message changed | Failed: `Assert.Equal() Failure: Strings differ` at position 82 |
| New test, without the pause, 20 runs while the script tests ran beside them | 20 passed, 0 failed |
| `dotnet test` on the class (first check of the plan) | 23 total, 23 succeeded, 0 failed, 0 skipped |

The script tests were still running when the 20th run ended, both times. `d0f6234` names one file and nothing under `OLMCP.Server/`.

The pause was in `OLMCP.Server.Tests/Support/TestApp.cs`, between building and starting the host. It was removed before the commit and was never staged.

### D-108

- Before the ban, a probe line that reads `TimeProvider.System.LocalTimeZone` built with 0 warnings and 0 errors.
- With the ban, the same probe stopped the build:
  `OLMCP.Server/Shared/Time/ParishClock.cs(18,41): error RS0030: The symbol 'TimeProvider.LocalTimeZone' is banned in this project: It is the server's zone. Use ParishClock.`
- Without the probe: `Build succeeded. 0 Warning(s), 0 Error(s)`. `ParishClock.cs` is unchanged.
- The tests still call `FakeTimeProvider.SetLocalTimeZone`, which is another member.
- Script tests after the change: 317 tests, 317 passed, 0 failed, 0 skipped.

## Files Created/Modified

- `OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs` - the last test checks the one critical log entry
- `BannedSymbols.txt` - one new banned call

## Decisions Made

None - followed plan as specified.

## Deviations from Plan

One addition to the checks, and no change to the work. The 20 runs did not show the fault, so they could not prove the fix by themselves. A temporary pause in the test host made the fault happen, before and after the change.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- CI-02 stays open in `REQUIREMENTS.md`. Later plans of this phase share it.
- Nothing from this plan is waiting for the owner.

## Self-Check: PASSED

The two changed files and the summary exist. Commits `d0f6234` and `f224449` are on the branch. No code change is left uncommitted, and the temporary pause is gone.
