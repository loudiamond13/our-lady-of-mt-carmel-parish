---
phase: 04-roles-data-audit-writer-and-email
plan: "06"
subsystem: database
tags: [ef-core, sql-server, migration, audit, privacy, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-01: Role, RolePermission, Permissions, OwnDatabase. Plan 04-03: PrivateText"
provides:
  - Table AuditEntries, made by the migration AddAuditEntries
  - AuditRules, what an entry may keep of a change to each type
  - AuditWriter, the one way to add an entry
  - AuditActor, who did it, with the name already cleaned
affects: [04-09, 04-10, phase-05-sign-in, phase-06-users-and-roles]

actuals:
  tokens: 13696
  tasks: 2
  commits: 4

commits: 4
plan_head_before: f569361dfe701f5cf3d3cb9a9b3f94cabbd3bee4
plan_head_after: d695ac200868c5d1722158ba286481c27dc218f7

tech-stack:
  added: []
  patterns:
    - "A type gets its audit rule as one block in AuditRules.App"
    - "Feature code passes the item and the action, never a value"
    - "The writer only adds to the context. The caller's save stores both"

key-files:
  created:
    - OLMCP.Server/Data/Audit/AuditEntry.cs
    - OLMCP.Server/Data/Audit/AuditChange.cs
    - OLMCP.Server/Data/Audit/AuditActor.cs
    - OLMCP.Server/Data/Audit/AuditRules.cs
    - OLMCP.Server/Data/Audit/AuditWriter.cs
    - OLMCP.Server/Data/Migrations/20261231075547_AddAuditEntries.cs
    - OLMCP.Server.Tests/Unit/Data/AuditRulesTests.cs
    - OLMCP.Server.Tests/Data/AuditEntryTests.cs
  modified:
    - OLMCP.Server/Data/AppDbContext.cs

key-decisions:
  - "An added or deleted item counts as changed, also when no field is left to name"
  - "The action code is cleaned like a name, because it is the one free text a caller passes"
  - "RecordJob refuses a kind that no rule has, so a typing slip cannot write nothing in silence"
  - "Provisional (B-149): every changed field the rules ask for is named"

patterns-established:
  - "Planted private values are looked for in every text column of the table"

requirements-completed: [AUDIT-03]

coverage:
  - id: D1
    description: "An entry says who, what, when and which item, with the names of that time"
    requirement: AUDIT-01
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/AuditEntryTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Values are kept only for listed fields, and planted private values reach no column"
    requirement: AUDIT-03
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Data/AuditRulesTests.cs"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/AuditEntryTests.cs#NoPlantedPrivateValueReachesAColumnOfTheTable"
        status: pass
    human_judgment: false
  - id: D3
    description: "A job writes one entry as System, and cannot do so inside a web request"
    requirement: AUDIT-01
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/AuditEntryTests.cs#AJobThatChangesSeveralItemsWritesOneEntry"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/AuditEntryTests.cs#AJobEntryIsRefusedInsideAWebRequestAndAPersonsEntryIsNot"
        status: pass
    human_judgment: false
  - id: D4
    description: "The migration only adds one table and its two indexes"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/MigrationTests.cs"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-31
status: complete
created: "2026-12-31T01:59:31-06:00"
updated: "2026-12-31T02:00:38-06:00"
---

# Phase 4 Plan 06: Audit table and writer Summary

**One audit table and one writer: the caller passes the item and the action, and the writer itself reads what changed, keeping values only for permissions and cleaning every name.**

## Performance

- **Duration:** about 8 minutes from the first edit
- **Started:** 2026-12-31T01:52:04-06:00
- **Completed:** 2026-12-31T01:59:31-06:00
- **Tasks:** 2
- **Files changed:** 11

## What later plans build on

All in `OLMCP.Server/Data/Audit`, all `internal sealed`.

```csharp
internal sealed class AuditWriter(AppDbContext db, TimeProvider clock, AuditRules rules, IHttpContextAccessor requests)
{
    public void Record(object item, string action, AuditActor actor);  // nothing changed: adds nothing
    public void RecordJob(string kind, string action);                 // one "System" entry; throws in a web request
    public void RecordEvent(string action, AuditActor actor);          // no item, no changes
}

internal enum AuditActorKind { Person, System, Unknown }

internal sealed class AuditActor
{
    public static AuditActor System { get; }
    public static AuditActor Unknown { get; }
    public static AuditActor Person(Guid id, string name);  // cleans the name
    public AuditActorKind Kind { get; }
    public Guid? Id { get; }
    public string? Name { get; }
}

internal sealed class AuditRules(params AuditRule[] rules)
{
    public const int TextLength = 200;
    public static AuditRules App { get; }
    public static string Kept(string text);                       // cleaned, then cut at 200
    public bool HasKind(string kind);
    public AuditFinding? Find(ChangeTracker tracker, object item); // null: nothing changed
    public IReadOnlyList<AuditFinding> Changed(ChangeTracker tracker);
}

internal sealed record AuditFinding(string Kind, Guid Id, IReadOnlyList<AuditChange> Changes)
{
    public string? Name { get; init; }  // set by Find only
}

internal sealed record AuditChange(string Field, string? Old, string? New);

ItemRule.For<T>(string kind, Func<T, Guid> id, Func<T, string> name,
    IReadOnlyList<string>? keepValues = null, IReadOnlyList<string>? notAudited = null);
ChildRule.For<TChild, TParent>(string parentKey, string field, string value, IReadOnlyList<string> order);
```

- `AuditEntry` has `Id`, `At`, `ActorKind`, `ActorId`, `ActorName`, `Action`, `ItemKind`, `ItemId`, `ItemName`, `Changes`, `IpAddress` and `Version`. Its set is `internal DbSet<AuditEntry> AuditEntries` on `AppDbContext`.
- `AuditRules.App` has `Role` (kind `role`) and `RolePermission` as its child, under the field name `Permissions`.
- Call `Record` after the change and before the save. A new item must already be added to the context.

### For plan 04-10

- `AuditWriter` takes `AuditRules`, so register `AuditRules.App` too, beside the writer and `AddHttpContextAccessor()`.
- `Changed` gives one finding for each kind and id, with the changed field names. Child rows are already counted as their parent. A new or deleted item has a finding even with no field to name, so it needs an entry.
- **A gap the check will not see by itself:** `Update()` on an object that was never loaded shows no changed field, because the old and new values are the same. I tried this with a throwaway test. Nothing in the app does it today.

### For Phase 6

- Load a role's permissions before you delete the role. Otherwise the database removes them itself, and the entry names no removed permission.

## Accomplishments

- The migration `AddAuditEntries` adds one table and two indexes. The script holds 3 migrations and no drop, rename, change of a table or trigger.
- In the app only `AuditWriter` makes an `AuditEntry` (searched the server code). The type has no public constructor.
- The table has no foreign key, so removing an account or an item cannot touch an entry (D-405).
- The IP address is empty in every row, and no method can set it (D-406).

## Task Commits

1. **Task 1: what an entry keeps of a change**: `83d37c7` (test), `9612544` (feat)
2. **Task 2: the table and the writer**: `d72750f` (test), `d695ac2` (feat)

## Test-first record

| Task | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| 1 | total 15, failed 13, passed 2. The stand-in found no change | `RED_EVIDENCE_OK` |
| 2 | total 11, failed 9, passed 2. The stand-in writer added nothing | `RED_EVIDENCE_OK` |

In both, the named test ran and failed on its own assertion for the planned behavior. The tests that passed from the start are guards: they say what must not happen. The records are in `.gsd/tdd-evidence/04-06/`, outside git.

The check for a name cut at 200 characters was widened after the code, to cover a character that takes two places. With that guard taken out, the test failed (1 of 16, with the throwaway test beside it). With it back, 15 of 15 passed.

## Verification

| Command | Result |
|---------|--------|
| `server-tests.mjs --filter-class "*AuditRulesTests" --minimum-expected-tests 8` | exit 0, total 15, passed 15 |
| `server-tests.mjs` for `AuditEntryTests`, `AuditRulesTests`, `MigrationTests`, `ModelRuleTests`, minimum 20 | exit 0, total 32, passed 32, skipped 0 |
| `dotnet tool restore` and `migration-script.mjs full TestResults/migrations.sql` | exit 0, "the database script holds 3 migrations" |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 802, passed 802, failed 0, skipped 0 |
| `coverage.mjs` on that run | exit 0, lines 1789 of 1807 (99%), branches 476 of 508 (93.7%) |
| `dotnet format --verify-no-changes`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |

The busy check before the full run showed no listener on our ports and no test or build process. The whole output is in `TestResults/04-06-full.log`, outside git. The migration ran on temporary databases only.

## Decisions Made

- **An added or deleted item always counts as changed.** A deleted role whose permissions were not loaded has no field to name. It still gets an entry.
- **A permission taken and given again in one save is no change.**
- **B-149 is not settled.** The rules name every changed field, as the plan says. Whether the check of 04-10 must demand them all is still your question.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] The action code is cleaned too**
- **Found during:** Task 2
- **Issue:** the action is the one free text a caller passes. A careless one could hold an address (T-04-18).
- **Fix:** it goes through the same cleaning as a name, and its column holds 200 characters like the names.
- **Committed in:** `d72750f`

**2. [Rule 2 - Missing critical] A job with a wrong kind wrote nothing**
- **Found during:** Task 2
- **Issue:** `RecordJob` with a misspelled kind found no item and added no entry, with no sign of it.
- **Fix:** it throws for a kind that no rule has.
- **Committed in:** `d695ac2` (test in `d72750f`)

**3. [Rule 3 - Blocking] The table is in the failing test commit**
- **Found during:** Task 2
- **Issue:** the new tests read the table, so without it they would fail on a missing table and not on what they check.
- **Fix:** the test commit holds the mapping and the migration. The writer there does nothing.
- **Committed in:** `d72750f`

**Total deviations:** 3 auto-fixed (2 missing checks, 1 commit order).
**Impact on plan:** all within the plan's files. No package was added or changed.

## Issues Encountered

- The secret scan stopped the first test commit. Made-up words stood in quotes beside a field named `Password`. They are now in two constants with plain names. The scan was not changed or skipped.
- The fault of B-150 did not show in the one full run of this plan. The text "log file has been disposed" is not in its output.

## Not covered

- Nothing refuses a save without an entry yet, and the writer is not registered. Both are plan 04-10.
- A private value in a name is known by its shape only. A short password typed into a name is kept. A six-digit code is removed only when it is the whole name.
- A password is kept out as a field value. That is shown with a made-up type, because no type in the app has such a field yet.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 04-10 can add the check on `AuditRules.Changed`.
- AUDIT-01 stays open until plan 04-10 is done too.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The eight new source and test files are there, and all four task commits are on this branch.
