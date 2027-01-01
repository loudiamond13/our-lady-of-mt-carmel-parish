---
phase: 04-roles-data-audit-writer-and-email
plan: "10"
subsystem: database
tags: [ef-core, sql-server, audit, interceptor, privacy, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-01: Role, RolePermission, OwnDatabase. Plan 04-06: AuditEntry, AuditRules, AuditWriter. Plan 04-09: WaitingEmail, EmailQueue"
provides:
  - A save of audited data without its entry is refused, in every environment
  - ExecuteUpdate and ExecuteDelete are refused for every type but waiting emails
  - AuditWriter, registered in the app
  - Proof on a real database that a change and its entry are saved together or not at all
affects: [04-11, 04-12, 04-13, phase-05-sign-in, phase-06-users-and-roles, phase-07]

actuals:
  tokens: 10832
  tasks: 3
  commits: 7

commits: 7
plan_head_before: 6f4ea2341b476b9580f326d07088d43465944f2d
plan_head_after: b80ee3bb42cf7241704301e16e80fa145bc2318d

tech-stack:
  added: []
  patterns:
    - "Call AuditWriter.Record after the change and before the save, or the save is refused"
    - "A type gets a rule in AuditRules.App or a place in AuditRules.NotAuditedTypes"
    - "Bulk calls are allowed by type. The list is in BulkCallGuard"

key-files:
  created:
    - OLMCP.Server/Data/Audit/AuditCheck.cs
    - OLMCP.Server/Data/Audit/BulkCallGuard.cs
    - OLMCP.Server.Tests/Data/AuditCheckTests.cs
    - OLMCP.Server.Tests/Data/BulkCallGuardTests.cs
    - OLMCP.Server.Tests/Data/AuditTogetherTests.cs
  modified:
    - OLMCP.Server/Data/AppDbContext.cs
    - OLMCP.Server/Data/Audit/AuditRules.cs
    - OLMCP.Server/Program.cs
    - OLMCP.Server.Tests/Data/ModelRuleTests.cs
    - OLMCP.Server.Tests/Data/AuditEntryTests.cs
    - OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs
    - OLMCP.Server.Tests/Shared/Security/RolePermissionsTests.cs

key-decisions:
  - "A whole item written with nothing different (Update, or state set to Modified) needs an entry, with no old or new value"
  - "A single marked field with the same value needs no entry, because a normal edit does that to check the version"
  - "Provisional (B-149): the entry names every changed field"

patterns-established:
  - "Every type in the model is audited or listed as not audited, and a test reads the model to check it"

requirements-completed: [AUDIT-04]

coverage:
  - id: D1
    description: "A change of audited data without its entry is refused in all four forms of saving"
    requirement: AUDIT-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/AuditCheckTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Bulk changes and deletes of audited data are refused"
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Data/BulkCallGuardTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "When the entry or the change cannot be saved, neither is saved, and no email waits"
    requirement: AUDIT-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/AuditTogetherTests.cs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Every type of the model is audited or listed, and the check sees every field of the audited types"
    requirement: AUDIT-01
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Data/ModelRuleTests.cs#EveryTypeOfTheAppIsAuditedOrListedAsNotAudited"
        status: pass
      - kind: unit
        ref: "OLMCP.Server.Tests/Data/ModelRuleTests.cs#TheAuditCheckSeesEveryFieldOfTheAuditedTypes"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-31
status: complete
created: "2026-12-31T02:53:40-06:00"
updated: "2026-12-31T02:54:07-06:00"
---

# Phase 4 Plan 10: No entry, no save Summary

**A save that changes audited data without its audit entry is now refused, bulk calls can no longer skip that check, and two forced database failures show that a change and its entry stand or fall together.**

## Performance

- **Duration:** about 10 minutes from the first edit
- **Started:** 2026-12-31T02:42:57-06:00
- **Completed:** 2026-12-31T02:52:57-06:00
- **Tasks:** 3
- **Files changed:** 12

## Accomplishments

- `AuditCheck` runs in the two methods that every form of saving goes through. Its error names the type and the field names, never a value.
- An entry in the table cannot be changed or deleted by a save.
- `BulkCallGuard` allows `ExecuteUpdate` and `ExecuteDelete` for `WaitingEmail` only. It is added in `OnConfiguring`, so a context built from options alone has it too.
- `AuditWriter` is registered as scoped, with `AuditRules.App` and `AddHttpContextAccessor()`.
- No setting, environment or flag turns any of this off. No database trigger.

## What later plans build on

```csharp
// Every save of audited data:
change the item;
writer.Record(item, "action code", actor);   // or writer.RecordJob("kind", "action code")
await db.SaveChangesAsync(cancel);           // AuditRefusedException when an entry is missing
```

- Record after the last change. A field changed after it makes the save refused. A new value given to a field that the entry already names is not seen, so the entry can hold the older value.
- Read an item before you change it. Then old values are true.
- A new type in the model fails `ModelRuleTests` until it has a rule or a place in `NotAuditedTypes`.
- A new type that needs bulk calls is added to the list in `BulkCallGuard` (the two-year removal, OPS-04).

### For Phase 5 (sign-in)

- The sign-in library saves by itself. Those saves are refused for audited types until the rules list the fields that are not audited.
- Its update calls `Update`. When anything differs from what was read, only the differing fields count, so the list of not-audited fields works. This is shown with a planted rule (`AReadItemThatDiffersAndIsPassedToUpdateNamesOnlyWhatDiffers`), not with the library.

## What stops each other way to change audited data

| Way | What stops it |
|-----|---------------|
| `ExecuteUpdate`, `ExecuteDelete` | `BulkCallGuard`, at run time, for every type but waiting emails |
| `Update()` or state `Modified` on an item never read | The check asks for an entry that names every field |
| Raw SQL (`ExecuteSql`, `FromSql`, `SqlQuery`, `SqlCommand`, `CommandText`) | `BannedSymbols.txt`, at build time. This was there before this plan |
| Another DbContext over the same tables, or a bulk copy class | Nothing automatic. Code review. None exists |
| Direct access to the database | Nothing in the app (B-146, threat model) |

## Older tests: what was added

No test saves around the check, and none switches it off.

| Class | Added |
|-------|-------|
| `RolePermissionsTests` | A `System` entry in `AddRoleAsync` and `PutBackAsync`. In task 2, `RenameAsync` and `RemoveAsync` became saves with an entry, in place of bulk calls |
| `AuditEntryTests` | A job entry in `AddRoleAsync`, so that no entry of it holds the id of a role. No assertion touched |
| `EmailQueueTests` | An entry in `AddRoleAsync` and in both saves of `WhenSomeoneElseSavedFirstNoEmailWaits`. It already asked for `DbUpdateConcurrencyException` |

One assertion was rewritten. `RenameAsync` checked that the bulk update changed 1 row. It now checks that 1 row has that id and the new name. It reads the role with `SingleAsync` too.

## Task Commits

1. **Task 1: no entry, no save:** `f4c8edc` (test), `3b0caa0` (feat)
2. **Task 1, the gap from plan 04-06:** `8c6fcd7` (test), `3c2c0c2` (fix)
3. **Task 2: no way around it with a bulk call:** `de62145` (test), `a45f9bc` (feat)
4. **Task 3: together or not at all:** `b80ee3b` (test)

## Test-first record

| What | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| The check | total 41, failed 32: 30 saves were not refused, the app had no writer, two types were not listed | `RED_EVIDENCE_OK` |
| The never-read item | total 41, failed 6, against the check as the plan designed it | `RED_EVIDENCE_OK` |
| The normal edit (narrowing my fix) | total 41, failed 1, against my first fix | not recorded |
| The bulk guard | total 15, failed 11, passed 4 (the allowed calls) | `RED_EVIDENCE_OK` |

The records are in `.gsd/tdd-evidence/04-10/`, outside git. On the first run of the guard tests all 15 failed, because the test looked for the database error in the wrong place. The test was fixed before its commit.

**Task 3 passed at once**, as the plan expected, because one save is one transaction. To see it fail, the entry and the change were saved in two saves for one run. For the first test the check was also off for that run, or it refuses the change saved without its entry. Both files were then put back. Result: total 2, failed 2.

- `WhenTheChangeCannotBeSavedNoEntryIsSaved`: expected `["saved first"]`, actual `["saved first", "saved second"]`.
- `WhenTheEntryCannotBeSavedTheChangeIsNotSaved`: expected `"The entry fails"`, actual `"The entry fails, renamed"`.

The two failures in those tests are real database errors: a taken primary key (2627) and an old row version.

## Verification

| Command | Result |
|---------|--------|
| `server-tests.mjs` for `AuditCheckTests`, `RolePermissionsTests`, `AuditEntryTests`, `EmailQueueTests`, `ModelRuleTests`, minimum 40 | exit 0, total 84, passed 84 |
| `server-tests.mjs --filter-class "*BulkCallGuardTests" --minimum-expected-tests 8` | exit 0, total 15, passed 15 |
| `server-tests.mjs --filter-class "*AuditTogetherTests" --minimum-expected-tests 2` | exit 0, total 2, passed 2 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 996, passed 996, failed 0, skipped 0 |
| `coverage.mjs` on that run | exit 0, lines 2260 of 2282 (99.03%), branches 581 of 614 (94.62%) |
| `dotnet format --verify-no-changes --no-restore`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |

The busy check before the full run showed no listener on our ports and no test or build process. The whole output is in `TestResults/04-10-full.log`, outside git. The older tests of migrations, the host report and the health check are part of that run.

## Decisions Made

- **B-149 is not settled.** The entry must name every changed field, in one condition in `AuditCheck.Covers`.
- **B-153 is new and yours:** two unusual ways to save that the check does not fully see.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `Update()` on an item never read saved with no entry**
- **Found during:** Task 1 (noted by plan 04-06)
- **Issue:** the old values are then copies of the new ones, so no field showed a change, although EF writes all of them.
- **Fix:** when a whole item is written and nothing differs, every field counts as changed, with no old or new value. This also covers an item that was read and passed to `Update` unchanged.
- **First try too wide:** it also counted a single marked field. That would ask for an entry after an edit that changed nothing. The 04-06 test `AFieldSetToTheValueItHadGivesNothing` caught it and was left as it was. One case of my own new test was removed with the narrowing.
- **Committed in:** `8c6fcd7` (test), `3c2c0c2` (fix)

**2. [Rule 3 - Blocking] The role tests used the bulk calls**
- **Found during:** Task 2
- **Issue:** `RolePermissionsTests` renames roles with `ExecuteUpdate` and removes grants with `ExecuteDelete`. The guard refuses both. The plan did not list this.
- **Fix:** both became saves with their entry.
- **Committed in:** `a45f9bc`

**3. [Rule 2 - Missing critical] Fields that the check cannot see**
- **Found during:** Task 1
- **Issue:** a later type with a nested part (a complex property), or a child row with more columns, could change with no entry.
- **Fix:** two more tests in `ModelRuleTests` report such a field. `AuditRules` gained `All` and `TypeOf`.
- **Committed in:** `f4c8edc`, `3b0caa0`

**Total deviations:** 3 auto-fixed (1 bug, 1 missing check, 1 test that the plan missed).
**Impact on plan:** all truths are met. No package was added or changed.

## Issues Encountered

- The fault of B-150 did not show. The text "log file has been disposed" is not in the output of the full run.

## Not covered

- **B-153.** An unread object that is attached, with single fields then marked, saves with no entry. An object changed again after `Update` needs an entry that names only the differing fields. Both were run once with a temporary test. No app code calls `Attach` or `Update`.
- The check compares field names, not values.
- **AUDIT-01 stays open.** Sign-ins, lockouts, role changes and content changes are recorded in later phases.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plans 04-11 to 04-13 change only waiting emails, which need no entry and may use bulk calls.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The five new source and test files are there, and all seven task commits are on this branch.
