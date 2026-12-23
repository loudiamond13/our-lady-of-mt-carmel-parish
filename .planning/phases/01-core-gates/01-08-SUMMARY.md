---
phase: 01-core-gates
plan: "08"
subsystem: api
tags: [problem-details, error-handling, reference-id, rowversion, concurrency, hsts, aspnetcore, tdd]
created: "2026-12-23T10:21:00-06:00"
updated: "2026-12-23T10:25:19-06:00"

requires:
  - phase: 01-core-gates
    provides: "Security headers, HSTS and planted controllers (01-07); guarded temporary databases and AppFactory (01-06)"
provides:
  - "A server error answer with the approved text and a random reference, logged beside the full error"
  - "409 with the approved text when a save lost to someone else's, in every environment"
  - "A test-only sample note with a row version, on its own temporary database"
affects: [01-10 (first run in Visual Studio), 01-11 (end-to-end run), 01-15 (log files), every later feature that edits an item]

actuals:
  tokens: 10977
  tasks: 2
  commits: 6
plan_head_before: b92565135e56fdd4670210511809d1b779d2da6d
plan_head_after: 11a52abfb2472a8adfc121c30528c69c66375240

tech-stack:
  added: []
  patterns:
    - "Problem answers come from the framework's problem details, which adds the reference and removes the trace field"
    - "An editable item: set the row version the client sent as the original value, and mark a property modified"
    - "AppFactory.Logs holds what the app under test logged"

key-files:
  created:
    - OLMCP.Server/Shared/Errors/ErrorMessages.cs
    - OLMCP.Server/Shared/Errors/ErrorResponses.cs
    - OLMCP.Server.Tests/Shared/Errors/ErrorResponseTests.cs
    - OLMCP.Server.Tests/Shared/Errors/SaveConflictTests.cs
    - OLMCP.Server.Tests/Support/CapturedLogs.cs
    - OLMCP.Server.Tests/Support/SampleNotes.cs
  modified:
    - OLMCP.Server/Program.cs
    - OLMCP.Server/Shared/Security/SecurityHeaders.cs
    - OLMCP.Server.Tests/Support/AppFactory.cs
    - OLMCP.Server.Tests/Support/PlantedEndpoints.cs
    - OLMCP.Server.Tests/Support/TestDatabase.cs
    - OLMCP.Server.Tests/Unit/Support/TestDatabaseRefusalTests.cs

key-decisions:
  - "Every problem answer carries a referenceId, as the plan says. Only server errors put it in the text and log it as an error."
  - "HSTS is set when the answer starts, so an error answer keeps it. The value of D-58 is unchanged."
  - "Routing is named after the error handler, so a routing failure also gets a reference."
  - "Titles of error answers are the framework's standard ones. The owner has not ruled on them."
  - "The guard adds tables from the EF model to a database it can prove it made. No new rule exception."

requirements-completed: [API-05, API-08]

coverage:
  - id: D1
    description: "A server error shows only the approved text and a reference, and the log has the reference beside the full error"
    requirement: "API-05"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Errors/ErrorResponseTests.cs (20 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The second save of the same item gets 409 and the approved text, and the first save stays"
    requirement: "API-08"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Errors/SaveConflictTests.cs (12 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Tables are added only to a test database with the same proof a drop needs"
    verification:
      - kind: unit
        ref: "TestDatabaseRefusalTests.cs#TablesAreNotAddedToADatabaseWithoutProof (7 cases)"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 08: Safe error answers and refused second saves Summary

**A production error now shows the approved text and a reference that is in the log, and a save that lost to someone else's gets 409 with the approved text instead of overwriting it.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-23T16:11:07Z
- **Completed:** 2026-12-23T16:21:00Z
- **Tasks:** 2 of 2
- **Files:** 12

## Task Commits

1. **Task 1: server errors:** `737d16b` (test), `536e56f` (feat)
2. **Task 2: save conflict:** `1aae168`, `b9ebf9f` (test: the guard), `fa76697` (test), `11a52ab` (feat)

## Evidence

Run on 2026-12-23 at `11a52ab`.

| Check | Result |
|---|---|
| Verify 1: `ErrorResponseTests`, at least 6 | exit 0, 20 passed, 0 failed, 0 skipped |
| Verify 2: `SaveConflictTests`, at least 5 | exit 0, 12 passed, 0 failed, 0 skipped |
| Verify 3: no sample in the server project | exit 0 |
| Verify 4: full server test project, at least 40 | exit 0, 175 passed, 0 failed, 0 skipped |
| Release build, no incremental | 0 Warning(s), 0 Error(s) |
| Two full Release runs at the same time | 175 and 175 passed, 0 skipped |
| Locked restore | exit 0 |
| `node --test "tools/**/*.test.mjs"` | 191 passed, 0 failed |
| `node tools/gates/private-details.mjs --history` | exit 0 |
| Commit hook on every commit | no leaks found |
| Test databases and record files left, by count | 0 and 0 |

`MigrationTests` passed in the full runs, and no commit touches `OLMCP.Server/Data/Migrations`. No flaky test was seen. No package was added.

### Planted faults

Each was a short edit of the sample that was run and then undone. None was committed.

| Line removed | What failed |
|---|---|
| Mark the text as modified | the old save with unchanged text got 200 |
| Set the client's version as the original value | 6 of 12 conflict tests |

## TDD Gate Compliance

Each `feat` commit follows its `test` commit. The classifier returned `RED_EVIDENCE_OK` for all three.

| Tests | Before the code | Target that failed | After |
|---|---|---|---|
| Error answers (empty texts, no handler) | 19 of 20 failed | a 500 answered by a controller kept its own detail | 20 pass |
| Guard (a stand-in that checks nothing) | 7 of 7 new cases failed | a database with no record was accepted | pass |
| Save conflict (tables there, no filter) | 7 of 12 failed | the second save answered 500 | 12 pass |

The 5 cases that passed before the filter are the 400 answers, which the sample's own input rules give.

## Deviations from Plan

### Auto-fixed

**1. [Rule 1] An error answer lost HSTS**
- **Found during:** Task 1, by the header test on a 500
- **Issue:** The framework's HSTS step sets the header at once. The error handler clears all headers.
- **Fix:** The same framework step now runs when the answer starts, in `SecurityHeaders.cs`. The value is unchanged.
- **Commit:** `536e56f`

**2. [Rule 2] A routing failure got no reference**
- **Found during:** Task 1, by a planted route that matches two actions
- **Issue:** Routing ran before the error handler.
- **Fix:** `app.UseRouting()` is now called after it.
- **Commit:** `536e56f`

**3. [Rule 1] An old save with unchanged text passed**
- **Found during:** Task 2, in the design of the sample
- **Issue:** With nothing changed, EF sends no update, so the version is not checked.
- **Fix:** The sample marks the text as modified. A test covers it.
- **Commit:** `fa76697`

### Smaller differences from the plan text

- Test namespaces are `OLMCP.Server.Tests.Errors`, without `Shared` (CA1716).
- The sample database belongs to a class fixture in `SampleNotes.cs`, so `DatabaseFixture` is unchanged.
- The guard's new method uses EF's table creator, which needs no rule exception. The checks of a drop moved into one method that both use. None was changed.
- `TestDatabaseRefusalTests.cs` got 7 cases, and `SecurityHeaders.cs` got the HSTS step. Neither was on the plan's file list.
- The sample also refuses a version that is not 8 bytes with 400.
- Parser messages are turned off for request bodies in every environment.

**Total deviations:** 3 auto-fixed.

## What the answers hold

- A server error: `type`, the framework's title, `status`, the approved text in `detail`, and `referenceId` (10 letters and digits without look-alikes).
- A save conflict: the same fields, with the title `Conflict`.
- A bad request: the framework's standard words, with a `referenceId` and no parser detail.
- In Development an exception still shows the framework's own error page. A save conflict shows the approved text there too.

## Notes for later plans

### Plan 10

- A first run in Visual Studio has not been tried with the explicit routing step. In Development there is no HSTS and errors show the framework's page.

### Plan 11

- Run over HTTPS. Outside Development, an exception gives the approved text and a reference.

### Plan 15

- The log entry is `Server error. Reference {ReferenceId}.` at Error level, with the exception. Its category is the `ErrorResponses` type.
- `AppFactory.Logs` is a logger provider. Serilog replaces the providers, so the tests need another way in.
- `TheReferenceIsInTheLogBesideTheFullError` expects exactly one Error entry for one failed request. A request line for a 500 at Error level would break it.
- The full exception goes to the log as it is. Connection details are not removed yet.
- A bad request is logged at Debug with its exception, which can hold what the client sent. Keep Debug out of the files.

### Every feature that edits an item

- Set the client's version as the original value of the row version, and mark a property as modified. The server's filter does the rest.

## Known Stubs

None.

## Open for the owner

- **Titles of error answers (backlog B-18).** A visitor's browser receives the framework's standard titles, such as "An error occurred while processing your request." and "Conflict". The owner has not approved them.
- **Reference on other answers (backlog B-19).** A 400, 404 or 409 also carries a `referenceId`, but none is logged as an error, and a 404 or 409 is not logged at all.
- Backlog B-3 (API description) is unchanged.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*

## Self-Check: PASSED

The 6 new files exist, and the 6 commits are ancestors of HEAD.
