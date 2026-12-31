---
phase: 03-design-system-shells-and-early-deploy
plan: "13"
subsystem: auth
tags: [preview-lock, hmac, hkdf, rate-limit, xunit]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 06: the setting name Preview:Lock, off in every present run"
provides:
  - "PreviewPass: makes and checks the pass of a browser, and checks a typed code"
  - "PreviewSettings: whether the lock is on, and the pass of the code"
  - "TryCounter: 20 wrong tries for everyone together, then a wait of up to 15 minutes"
affects: [03-23, 03-25]
estimate:
  tokens: 35000
actuals:
  tokens: 5702
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 32cd9078037b018610bf4d7e166ca833d4c47516
plan_head_after: 300d2c083c28556cf1aac8245252235a3a3b877e
tech-stack:
  added: []
  patterns:
    - "A PreviewPass comes only from PreviewPass.For, which gives nothing for a value that is not a code"
    - "The counter is asked through TryCounter.Judge, which compares the code only while open"
key-files:
  created:
    - OLMCP.Server/Shared/Preview/PreviewPass.cs
    - OLMCP.Server/Shared/Preview/PreviewSettings.cs
    - OLMCP.Server/Shared/Preview/TryCounter.cs
    - OLMCP.Server.Tests/Unit/Shared/Preview/PreviewPassTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Preview/PreviewSettingsTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Preview/TryCounterTests.cs
  modified: []
key-decisions:
  - "No new ruling was needed"
  - "Only the exact word off switches the lock off. Off and OFF keep it on (the stricter reading, not ruled)"
  - "A code with small letters in the host setting counts as no code. A typed code may have small letters (not ruled)"
  - "The 15 minutes are measured with a timestamp, so setting the server's clock does not change the wait"
requirements-completed: []
coverage:
  - id: D1
    description: "A pass is signed with a key made from the code, ends after 30 days, survives a restart and ends with a new code"
    requirement: DEP-12
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Preview/PreviewPassTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The lock is on unless the setting is off, or nothing is set in Development. Without a valid code there is no pass"
    requirement: DEP-12
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Preview/PreviewSettingsTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "After 20 wrong tries every try is refused until 15 minutes after the first wrong one, also with 100 tries at once"
    requirement: DEP-12
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Preview/TryCounterTests.cs"
        status: pass
    human_judgment: false
  - id: D4
    description: "The code, a typed code and a pass are written to no log, answer, address or error"
    requirement: DEP-12
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Preview/PreviewPassTests.cs#ItsTextFormShowsNoCode"
        status: pass
    human_judgment: true
    rationale: "The test covers only the text form. That the classes write nothing anywhere was checked by reading them. Plans 23 and 25 connect them to requests and search the logs"
duration: 11min
completed: 2026-12-27
status: complete
created: "2026-12-27T23:04:30-06:00"
updated: "2026-12-27T23:04:30-06:00"
---

# Phase 3 Plan 13: The rules of the preview lock Summary

**Three small server classes for the "Coming soon" lock: a 30-day pass signed with a key from the code, the on or off setting that stays on when in doubt, and one limit of 20 wrong tries for everyone**

Nothing uses these classes yet. No address of the site is locked by this plan.

## Performance

- **Duration:** about 11 min
- **Started:** 2026-12-27T22:53:00-06:00
- **Completed:** 2026-12-27T23:04:30-06:00
- **Tasks:** 2
- **Files changed:** 6, all new

## Accomplishments

- A pass is an end time and a signature. No key is stored: it is made from the code, so a restart keeps browsers open and a new code closes them all.
- Only a code of 20 of the 31 allowed characters can make a pass. With the lock on and no such code, nobody gets in.
- The counter compares the code only while it is open, one try at a time.
- No package was added, and nothing was added to `Program.cs`.

## Task Commits

1. **Task 1, failing tests** - `e250eb4` (test)
2. **Task 1, the pass and the settings** - `92418fd` (feat)
3. **Task 2, failing tests** - `c7a0e2f` (test)
4. **Task 2, the counter** - `300d2c0` (feat)

## For Plans 23 and 25

- `PreviewSettings.Read(configuration, environment, clock)` reads `Preview:Lock` and `Preview:Code`. Read it once at start.
- `PreviewSettings.Pass` is null when there is no valid code. Then every request and every try must be refused.
- Register one `TryCounter` for the whole app. `Judge(() => pass.IsCode(typed))` answers `Right`, `Wrong` or `Closed`.
- An empty code must not reach `Judge`, as Plan 25 does not count it.
- `Judge` holds a lock while it compares, so the form must keep its small size limit.
- The 20th wrong try still answers `Wrong`. The next one answers `Closed`, as the plan reads D-308.

## TDD record

The test commits hold each class with its shape only, so that the tests compile and fail on their assertions.

- **Task 1 RED** (`e250eb4`): 63 ran, 51 failed, 12 passed. The evidence check gave `RED_EVIDENCE_OK` for `APassIsValidUntilOneSecondBeforeThirtyDaysAndNotAtThirtyDays`. It ran and failed on `Assert.True`, because the shape refused a new pass.
- **Task 1 GREEN** (`92418fd`): 63 passed.
- **Task 2 RED** (`c7a0e2f`): 10 ran, 9 failed, 1 passed (old wrong tries are forgotten, true with no limit at all). The evidence check gave `RED_EVIDENCE_OK` for the test with 100 tries: expected 20, got 100.
- **Task 2 GREEN** (`300d2c0`): 10 passed.

No refactor commit.

## Checks and results

| Check | Result |
|---|---|
| Task 1 verify (`PreviewPassTests`, `PreviewSettingsTests`) | 63 passed, 0 skipped |
| Task 2 verify (`TryCounterTests`) | 10 passed, 0 skipped |
| Release build of the server tests, `--no-incremental` | 0 warnings, 0 errors |
| `dotnet format --verify-no-changes`, server and test project | clean |
| The test with 100 tries, 50 runs in a row | 50 passed, 0 failed |
| The same test with a planted race (compare outside the lock) | failed: 100 codes compared, not 20 |
| Whole server test run, after the busy check | 305 passed, 0 failed, 0 skipped |
| Coverage of that run | all: 99.12% of lines, 88.55% of branches. The three new classes: 100% and 100% |

The 50 runs started the built Release test program once for each run, with its `-method` option. A first try used `--filter-method`, which that program does not know, so no test ran in it.

Not run: the script tests, the client checks, the browser tests (no script or client file changed) and CI (nothing was pushed).

## Decisions Made

No new ruling. Two points that the rulings and the plan leave open are built the stricter way and listed under "Open for the owner".

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] One of the new tests could not prove what it said**
- **Found during:** Task 2
- **Issue:** The test for a set server clock used the fake clock's `AdjustTime`, which also moves the timestamps. It failed against correct code.
- **Fix:** The test has a small clock of its own, where the date and the running time move apart.
- **Files modified:** `OLMCP.Server.Tests/Unit/Shared/Preview/TryCounterTests.cs`
- **Committed in:** `300d2c0`, with the code. The test therefore changed after its failing commit.

**Total deviations:** 1 auto-fixed (bug).
**Impact on plan:** None on scope.

## Open for the owner

Both are built the stricter way today. Changing either is a few lines.

1. **The switch value with capitals.** The lock goes off only for `off`. With `Off` or `OFF` in the host's control panel it stays on.
   - A. Keep it so (recommended: it follows the plan's words, and a mistake keeps the site closed).
   - B. Accept `off` in any letter case.
2. **The code in small letters in the control panel.** Typed codes may have small letters (D-287). The stored code must be in capitals, as the 31 allowed characters are. Otherwise it counts as no code and nobody gets in.
   - A. Keep it so (recommended: it follows the plan's words, and Plan 23 writes a log line for a code that does not count).
   - B. Accept small letters in the stored code too.

## Note on the 15 minutes

The wait starts at the first wrong try, as the plan says. So up to 38 wrong tries can fall close together: 18 just before one 15 minutes end and 20 just after. The code is far too long to guess (D-308), so nothing was changed.

## Issues Encountered

None.

## Known Stubs

None. The classes are not connected yet, which is the work of Plans 23 and 25.

## Next Phase Readiness

- DEP-12 stays open until the lock and the code page are built and proven (Plans 23 and 25) and checked on the host.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-27*

## Self-Check: PASSED

The six new files and the four commits were found.
