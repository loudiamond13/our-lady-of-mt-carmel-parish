---
phase: 04-roles-data-audit-writer-and-email
plan: "09"
subsystem: database
tags: [email, ef-core, sql-server, migration, privacy, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-01: OwnDatabase and the migration way. Plan 04-06: the clock pattern. Plan 04-07: the mail settings, which this plan does not call"
provides:
  - Table WaitingEmails, made by the migration AddWaitingEmails
  - EmailKind and EmailStatus, the names that later phases use
  - EmailQueue, the one way to ask for an email
affects: [04-10, 04-11, 04-12, 04-13, phase-05-sign-in, phase-06-users-and-roles, phase-07]

actuals:
  tokens: 8448
  tasks: 2
  commits: 4

commits: 4
plan_head_before: 2c7e410156dc7a485f88cbceedf94cd3333d463a
plan_head_after: 5cd8f583e94ee95fcedcb486b615f32deb199933

tech-stack:
  added: []
  patterns:
    - "The queue only adds to the context. The caller's save stores the email with its change"
    - "A test lists the columns of the table by hand, so a new column is seen"

key-files:
  created:
    - OLMCP.Server/Data/Email/WaitingEmail.cs
    - OLMCP.Server/Data/Email/EmailKind.cs
    - OLMCP.Server/Data/Email/EmailStatus.cs
    - OLMCP.Server/Data/Migrations/20261231083242_AddWaitingEmails.cs
    - OLMCP.Server/Shared/Email/EmailQueue.cs
    - OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs
  modified:
    - OLMCP.Server/Data/AppDbContext.cs
    - OLMCP.Server/Program.cs

key-decisions:
  - "Add refuses the kind address-changed, because that notice has nowhere to go without the old address"
  - "The constant for the kind new-password is EmailKind.Reset. The stored text is as planned"
  - "An old address longer than 254 characters is refused before the database sees it"

patterns-established:
  - "Only EmailQueue sets WaitingEmail.OldAddress: the property has a private setter and the queue sets it through the entry"

requirements-completed: []

coverage:
  - id: D1
    description: "The table of waiting emails has no column for a code, a token or a link"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs#TheTableHoldsExactlyTheseColumns"
        status: pass
    human_judgment: false
  - id: D2
    description: "An email waits only when the change it belongs to is saved"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs#WhenSomeoneElseSavedFirstNoEmailWaits"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs#AnEmailWaitsOnlyAfterTheCallerHasSaved"
        status: pass
    human_judgment: false
  - id: D3
    description: "Only the notice to an old address can hold an address, and only its own method sets it"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs#TheQueueTakesNoTextButTheKindAndTheOldAddress"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs#TheNoticeToAnOldAddressKeepsThatAddress"
        status: pass
    human_judgment: false
  - id: D4
    description: "The migration only adds one table and its index"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/MigrationTests.cs"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-31
status: complete
created: "2026-12-31T02:37:30-06:00"
updated: "2026-12-31T02:37:30-06:00"
---

# Phase 4 Plan 09: Table of waiting emails and the queue Summary

**A feature can now ask for an email in the same save as its change: one new table with no place for a code or a link, and one small queue that never talks to a mail server.**

## Performance

- **Duration:** about 6 minutes from the first edit
- **Started:** 2026-12-31T02:31:32-06:00
- **Completed:** 2026-12-31T02:37:30-06:00
- **Tasks:** 2
- **Files changed:** 10

## Accomplishments

- The migration `AddWaitingEmails` adds one table and one index. The script holds 4 migrations. `Up` has no drop, rename, change of a table or trigger.
- No property of a row is made for a code, a token or a link (D-409). A test lists the columns by hand.
- `EmailQueue` holds only the context and the clock. It sends nothing and waits for nothing.
- Nothing calls the queue yet, and nothing sends.

## What later plans build on

All `internal`.

```csharp
// OLMCP.Server/Shared/Email. Registered as scoped in Program.cs.
internal sealed class EmailQueue(AppDbContext db, TimeProvider clock)
{
    public void Add(string kind, Guid? accountId, Guid? reference);
    public void AddToOldAddress(Guid accountId, Guid? reference, string address);
}

// OLMCP.Server/Data/Email
internal static class EmailKind
{
    public const string SignInCode = "sign-in-code";
    public const string Reset = "new-password";
    public const string Invitation = "invitation";
    public const string ConfirmAddress = "confirm-address";
    public const string AddressChanged = "address-changed";
    public const string PaymentDetailsChanged = "payment-details-changed";
    public static IReadOnlyList<string> All { get; }
}

internal enum EmailStatus { Waiting, Sent, Failed, NotNeeded }  // stored: waiting, sent, failed, notneeded

internal sealed class WaitingEmail
{
    public const int AddressLength = 254;
    public Guid Id { get; set; }
    public required string Kind { get; init; }
    public Guid? AccountId { get; init; }
    public Guid? Reference { get; init; }
    public string? OldAddress { get; private set; }
    public EmailStatus Status { get; set; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset NextTryAt { get; set; }
    public int Tries { get; set; }
    public DateTimeOffset? LastTryAt { get; set; }
    public DateTimeOffset? FinishedAt { get; set; }
    public Guid? ClaimId { get; set; }
    public DateTimeOffset? ClaimedUntil { get; set; }
    public byte[] Version { get; set; } = [];
}
```

The set is `internal DbSet<WaitingEmail> WaitingEmails` on `AppDbContext`. The index is on `Status` and `NextTryAt`.

`Add` throws `ArgumentException` for a kind that is not one of the six, and for `AddressChanged`. `AddToOldAddress` throws for an empty address or one over 254 characters. Neither method saves or returns the row.

### For plan 04-10

- `WaitingEmail` is the type that is not audited and that bulk calls may change.
- `EmailQueueTests` saves roles in two places that will need an audit entry: the helper `AddRoleAsync`, and the two saves in `WhenSomeoneElseSavedFirstNoEmailWaits`. That test already asks for `DbUpdateConcurrencyException`.

### For plan 04-11

- The reset kind is `EmailKind.Reset`.
- A test that runs over all six kinds must use `AddToOldAddress` for `AddressChanged`.
- A row of a kind that this release does not know is made directly: `new WaitingEmail { Kind = "...", CreatedAt = ..., NextTryAt = ... }`.
- `OldAddress` has a private setter. `ExecuteUpdate` can still empty it, because it only reads the property in its lambda. I did not run such an update.

### For plan 04-13

- `EmailQueue` has no event or signal yet. Both its methods add through `db.Add`.

### For the threat model

- A database backup made while the notice to an old address waits can still hold that address (T-04-31).

## Task Commits

1. **Task 1: the table of waiting emails**: `5205d4d` (test), `6753376` (feat)
2. **Task 2: ask for an email in the save of the change**: `6d4b700` (test), `5cd8f58` (feat)

## Test-first record

| Task | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| 1 | total 5, failed 5. No table: the list of columns was empty | `RED_EVIDENCE_OK` |
| 2 | total 17, failed 11, passed 6. The stand-in queue added nothing | `RED_EVIDENCE_OK` |

In each, the named test ran and failed on its own assertion. The records are in `.gsd/tdd-evidence/04-09/`, outside git.

- In task 1, two of the five failed on an EF error (the type was not in the model) and not on an assertion. The named test was not one of them.
- In task 2, the six that passed are the five tests of task 1 and the guard on the method signatures.

## Verification

| Command | Result |
|---------|--------|
| `server-tests.mjs` for `EmailQueueTests`, `MigrationTests`, `ModelRuleTests`, minimum 9 (after task 1) | exit 0, total 11, passed 11 |
| The same after task 2 | exit 0, total 23, passed 23 |
| `dotnet tool restore` and `migration-script.mjs full TestResults/migrations.sql` | exit 0, "the database script holds 4 migrations" |
| `server-tests.mjs --filter-class "*EmailQueueTests" --minimum-expected-tests 9` | exit 0, total 17, passed 17 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 934, passed 934, failed 0, skipped 0 |
| `coverage.mjs` on that run | exit 0, lines 2196 of 2219 (98.96%), branches 549 of 582 (94.32%) |
| `dotnet format --verify-no-changes --no-restore`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |

The busy check before the full run showed no listener on our ports and no test or build process. The whole output is in `TestResults/04-09-full.log`, outside git. The migration ran on temporary databases only.

## Decisions Made

- **The open questions are not settled.** B-147 (which email waits near the hourly limit) and B-143 (how long a code works) are not touched. The row has no field for either.
- **The account and the reference are optional in `Add`**, as the plan assumes for Phase 5.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] `Add` refuses the address-changed kind**
- **Found during:** Task 2
- **Issue:** a row of that kind without the old address could never reach the old address (ACCT-07).
- **Fix:** `Add` throws and names `AddToOldAddress`.
- **Committed in:** `5cd8f58` (test in `6d4b700`)

**2. [Rule 2 - Missing critical] A too long old address is refused**
- **Found during:** Task 2
- **Issue:** the database would refuse it at the save, and its error can quote the value.
- **Fix:** the method checks the length first. Its error names the length only.
- **Committed in:** `5cd8f58` (test in `6d4b700`)

**3. [Rule 3 - Blocking] The constant for new-password has another name**
- **Found during:** Task 1
- **Issue:** the secret scan stopped the commit. A constant named `NewPassword` with a text in quotes looks like a password to it. The text is only the name of a kind.
- **Fix:** the constant is `EmailKind.Reset`. The stored text is still `new-password`. The scan was not changed or skipped.
- **Committed in:** `6753376`

**Total deviations:** 3 auto-fixed (2 missing checks, 1 blocked commit).
**Impact on plan:** all within the plan's files. No package was added or changed.

## Issues Encountered

- The fault of B-150 did not show. The text "log file has been disposed" is not in the output of the full run.

## Not covered

- Nothing sends, claims, retries or removes a row yet. Plans 04-11 to 04-13 do that.
- That the queue never opens a connection is shown once, with no database present. The rest is read from the code.
- MAIL-03 stays open: plans 04-11 to 04-13 share it.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 04-10 can build the audit check and the bulk guard.
- Plan 04-11 can claim and send these rows.
- Nothing new was added to the backlog.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The six new source and test files are there, and all four task commits are on this branch.
