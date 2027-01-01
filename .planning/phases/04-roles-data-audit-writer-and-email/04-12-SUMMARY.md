---
phase: 04-roles-data-audit-writer-and-email
plan: "12"
subsystem: infra
tags: [email, rate-limit, clean-up, ef-core, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-09: WaitingEmail. Plan 04-10: bulk calls allowed for waiting emails only. Plan 04-11: EmailSending, EmailRules and EmailTestHost"
provides:
  - EmailLimit, asked before each claim, so codes and resets go first near the hourly limit
  - The setting Mail:HourlyLimit, 50 without it
  - A pass that returns when a held email has room again
  - EmailCleanUp, which removes ended emails after 30 days
affects: [04-13, 04-15, phase-05-sign-in, phase-06-users-and-roles]

actuals:
  tokens: 7424
  tasks: 2
  commits: 4

commits: 4
plan_head_before: 96acd9d08bd10ed443d15a37e3b0f15977740c2b
plan_head_after: 4ab5093df7984205fd5becf01898145883bc5500

tech-stack:
  added: []
  patterns:
    - "The limit is the sum of Tries of the rows tried in the last hour. Nothing else is stored"

key-files:
  created:
    - OLMCP.Server/Shared/Email/EmailLimit.cs
    - OLMCP.Server/Shared/Email/EmailCleanUp.cs
    - OLMCP.Server.Tests/Shared/Email/EmailLimitTests.cs
    - OLMCP.Server.Tests/Shared/Email/EmailCleanUpTests.cs
  modified:
    - OLMCP.Server/Shared/Email/EmailSending.cs
    - OLMCP.Server/Shared/Email/EmailSetup.cs
    - OLMCP.Server.Tests/Support/EmailTestHost.cs

key-decisions:
  - "Provisional (B-147): 'Confirm your new email address' waits near the limit with the other emails"
  - "The clean-up asks for an end time and also for a status other than waiting"
  - "The pass returns only the time of the limit, not the next due time of a retry"

requirements-completed: []

coverage:
  - id: D1
    description: "With one email waiting, 39 lets an invitation go, 40 lets only codes and resets go, 50 lets nothing go"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailLimitTests.cs#AnEmailThatWaitsAloneGoesOnlyWhenTheHourHasRoomForItsKind"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every try of the last hour counts, and a send that is exactly one hour old does not"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailLimitTests.cs#EveryTryOfARowThatWasTriedInTheLastHourCounts"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailLimitTests.cs#ASendThatIsExactlyOneHourOldNoLongerCounts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The limit is a setting, and a wrong value gives 50 and one log line"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailLimitTests.cs#AWrongLimitGivesFiftyAndOneLineInTheLogWithoutTheValue"
        status: pass
    human_judgment: false
  - id: D4
    description: "Ended rows are removed after 30 days. Waiting rows and audit entries stay"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailCleanUpTests.cs"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-31
status: complete
created: "2026-12-31T03:20:30-06:00"
updated: "2026-12-31T03:20:22-06:00"
---

# Phase 4 Plan 12: Hourly limit and clean-up Summary

**Near the hourly limit only codes and resets go, at 50 nothing goes, and ended email rows are removed after 30 days.**

Nothing runs the pass or the clean-up yet. The worker of plan 04-13 will.

## Performance

- **Duration:** about 9 minutes
- **Started:** 2026-12-31T03:11:38-06:00
- **Completed:** 2026-12-31T03:20:30-06:00
- **Tasks:** 2
- **Files changed:** 7

## Accomplishments

- The limit is asked before each claim. A held email is not claimed, so it uses no try, and it goes by itself when there is room.
- The count is the sum of `Tries` of every row whose last try started less than an hour ago, however the row ended. It can be too high. It misses no try.
- The clean-up removes a row that ended 30 days ago or more. One tick less and it stays.
- It touches waiting-email rows only. A waiting row a year old stays, and so does an audit entry three years old.
- No package, no migration. The list of types for bulk calls is unchanged.

## What later plans build on

All `internal`, in `OLMCP.Server/Shared/Email`. `AddEmail` registers the two new types as singletons.

```csharp
internal sealed partial class EmailSending(
    IServiceScopeFactory scopes, MailSettings settings, EmailLink link, EmailLimit limit,
    TimeProvider clock, ILogger<EmailSending> logger)
{
    // The time is when there is room again. Null: the limit holds no email.
    public Task<DateTimeOffset?> RunOnceAsync(CancellationToken cancel);
}

internal enum EmailRoom { None, FirstOnly, All }

internal sealed partial class EmailLimit(IConfiguration configuration, ILogger<EmailLimit> logger)
{
    public Task<EmailRoom> RoomAsync(AppDbContext db, DateTimeOffset now, CancellationToken cancel);
    public Task<DateTimeOffset> RoomAgainAsync(
        AppDbContext db, bool goesFirst, DateTimeOffset now, CancellationToken cancel);
}

internal sealed partial class EmailCleanUp(
    IServiceScopeFactory scopes, TimeProvider clock, ILogger<EmailCleanUp> logger)
{
    public Task<int> RunAsync(CancellationToken cancel);  // the number of removed rows
}
```

Test support: `EmailTestHost.PassAsync()` and `RunOnceAsync(cancel)` now return `Task<DateTimeOffset?>`. `CleanUpAsync()` is new.

### For plan 04-13

- **The returned time is about the limit only.** It is not the next `NextTryAt` of a retry. Plan 04-13 speaks of "the next due time that the pass returned". With its cap of 1 minute a retry goes at most 1 minute late. To be exact, plan 04-13 has to add the next due time and list `EmailSending.cs` among its files.
- The time is at most one hour ahead.
- `EmailCleanUp` and `EmailSending` make their own scopes. `RunAsync` lets a database error and a stop come out.
- A wrong `Mail:HourlyLimit` writes its one line when `EmailSending` is first built.

### For plan 04-15

- `IEmailSender.SendAsync(string address, WrittenEmail email, CancellationToken cancel)` is unchanged.
- Every try counts against the limit, also one that the mail server refuses.

## Task Commits

1. **Task 1: codes first, never above the limit:** `560793c` (test), `34926e8` (feat)
2. **Task 2: remove rows after 30 days:** `808d17f` (test), `4ab5093` (feat)

## Test-first record

| Task | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| 1 | total 37, failed 32. The pass held nothing and returned no time | `RED_EVIDENCE_OK` |
| 2 | total 8, failed 6. The stand-in removed nothing | `RED_EVIDENCE_OK` |

In each, the named test failed on its own assertion. The 7 tests that passed at once guard behavior that was already there. The records are in `.gsd/tdd-evidence/04-12/`, outside git.

## Verification

| Command | Result |
|---------|--------|
| `server-tests.mjs --filter-class "*EmailLimitTests" --minimum-expected-tests 18` | exit 0, total 37, passed 37 |
| `server-tests.mjs --filter-class "*EmailCleanUpTests" --minimum-expected-tests 5` | exit 0, total 8, passed 8 |
| The four older email test classes | exit 0, total 62, passed 62 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 1086, passed 1086, failed 0, skipped 0 |
| `coverage.mjs` on that run | exit 0, lines 2515 of 2538 (99.09%), branches 637 of 672 (94.79%) |
| `dotnet format --verify-no-changes --no-restore`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |
| The two new test classes, five more times | 45 of 45 passed each time |

The busy check before the full run showed no listener on our ports and no test or build process. The whole output is in `TestResults/04-12-full.log`, outside git. No test waits.

## Decisions Made

- **B-147 is not settled.** It is one value: `GoesFirst` of `ConfirmAddress` in `EmailRules`. To change it, set it to true and change one line of `AnEmailThatWaitsAloneGoesOnlyWhenTheHourHasRoomForItsKind`.
- **Near is 8 of 10 of the limit,** rounded down, as the plan's assumption says. It is 40 of 50.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] The clean-up also asks for the status**
- **Found during:** Task 2
- **Issue:** the plan names one delete on the end time. A later "send again" that sets a row back to waiting, and keeps its end time, would then lose a waiting row.
- **Fix:** the delete also asks for a status other than waiting. A test covers it.
- **Committed in:** `4ab5093` (test in `808d17f`)

**2. [Rule 3 - Blocking] Test support changed, although the plan does not list it**
- `EmailTestHost` returns the time of the pass and can run the clean-up.
- **Committed in:** `560793c`, `808d17f`

**3. Two log tests narrowed**
- **Found during:** Task 2
- **Issue:** they read every log line, also the database's own command line. They failed with correct code.
- **Fix:** they read only the clean-up's line.
- **Committed in:** `4ab5093`

**Total deviations:** 3. **Impact on plan:** all truths are met.

## Known limits

- **Two copies of the app can each go one over the limit,** when both see the last free place at once. The plan accepts this. No test forces it.
- The hour is measured from the start of a try. A send can take up to 8 seconds.
- **The count can be too high,** so emails can be held earlier than needed. With a limit of 50, invitations and notices cannot push it above 44. With 20 or less they could fill the hour and hold codes (B-154). I worked this out from the rule. No test covers it.
- A row that has no try left is also held while the hour is full. It sends nothing, but it is marked as failed, and its old address erased, only when there is room. That is at most about an hour later.
- The real limit of the mail host is not known before Phase 6.

## Issues Encountered

- The fault of B-150 did not show. The text "log file has been disposed" is not in the output of the full run.

## Requirements

**MAIL-03 stays open and unticked.** Plan 04-13 shares it and is not done.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 04-13 can build on the signatures above.
- Plan 04-15 still waits for the answer to B-139.
- One new backlog item: B-154.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The four new source and test files are there, and all four task commits are on this branch.
