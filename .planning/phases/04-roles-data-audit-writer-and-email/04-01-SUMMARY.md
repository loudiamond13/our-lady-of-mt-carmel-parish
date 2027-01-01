---
phase: 04-roles-data-audit-writer-and-email
plan: "01"
subsystem: database
tags: [ef-core, sql-server, migration, seeding, permissions, xunit]

requires:
  - phase: 01-core-gates
    provides: AppDbContext, the first migration and the guarded test database
provides:
  - Tables Roles and RolePermissions, seeded by the migration AddRoles
  - The ten permission codes of ROLE-14 in one place
  - RolePermissions.ForAsync, the one way to ask what a role may do
  - OwnDatabase and TestDatabase.MigrateAsync, a migrated database for one test class
  - ModelRuleTests, the D-108 rule for every type in the model
affects: [04-02, 04-06, phase-05-sign-in, phase-06-users-and-roles]

actuals:
  tokens: 7986
  tasks: 3
  commits: 5

commits: 5
plan_head_before: 5923c2d81fdf838d4dfdabbe24178693a3d901f5
plan_head_after: fd68cdda01c56259e1404da971e49decf2ac588a

tech-stack:
  added: []
  patterns:
    - "Seed rows are written by hand with InsertData, as plain values"
    - "Permissions are read by role id and flag, never by name"
    - "A test class that changes rows gets its own migrated database"

key-files:
  created:
    - OLMCP.Server/Data/Roles/Role.cs
    - OLMCP.Server/Data/Roles/RolePermission.cs
    - OLMCP.Server/Data/Roles/Permissions.cs
    - OLMCP.Server/Data/Roles/SeededRoles.cs
    - OLMCP.Server/Data/Migrations/20261231064951_AddRoles.cs
    - OLMCP.Server/Shared/Security/RolePermissions.cs
    - OLMCP.Server.Tests/Data/RoleSeedTests.cs
    - OLMCP.Server.Tests/Data/ModelRuleTests.cs
    - OLMCP.Server.Tests/Shared/Security/RolePermissionsTests.cs
    - OLMCP.Server.Tests/Support/OwnDatabase.cs
  modified:
    - OLMCP.Server/Data/AppDbContext.cs
    - OLMCP.Server/Program.cs
    - OLMCP.Server.Tests/Support/TestDatabase.cs
    - OLMCP.Server.Tests/Unit/Support/TestDatabaseRefusalTests.cs

key-decisions:
  - "RolePermissions has a foreign key to Roles, so a role's grants go with the role (cascade)"
  - "Role.HasEveryPermission can only be set when the object is made, so no code changes it later"
  - "The naming rule CA1711 is switched off for the one type RolePermission, to keep the planned name"

patterns-established:
  - "OwnDatabase with IClassFixture for any test that writes rows"
  - "Each model rule has a planted wrong model and the real check"

requirements-completed: [ROLE-01, ROLE-02, ROLE-05, ROLE-14]

coverage:
  - id: D1
    description: "The migrations make exactly two roles, with 10 grants for IT Admin and 8 for Parish Admin"
    requirement: ROLE-01
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/RoleSeedTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The ten permission codes, in the order of ROLE-14"
    requirement: ROLE-14
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Data/RoleSeedTests.cs#TheTenCodesStandInTheOrderOfTheRequirement"
        status: pass
    human_judgment: false
  - id: D3
    description: "IT Admin has all ten whatever rows it has, and a role's name changes nothing"
    requirement: ROLE-05
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Security/RolePermissionsTests.cs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Every type in the model has a row version and no date is kept as text"
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Data/ModelRuleTests.cs"
        status: pass
    human_judgment: false

duration: 17min
completed: 2026-12-31
status: complete
created: "2026-12-31T01:05:00-06:00"
updated: "2026-12-31T01:05:32-06:00"
---

# Phase 4 Plan 01: Roles data Summary

**Two seeded roles and ten permission codes in the database, read by one service that looks at the role id and a flag and never at the name.**

## Performance

- **Duration:** about 17 minutes
- **Started:** 2026-12-31T00:47:21-06:00
- **Completed:** 2026-12-31T01:04:01-06:00
- **Tasks:** 3
- **Files changed:** 16 (by the five task commits)

## What later plans build on

```csharp
// OLMCP.Server.Tests/Support/OwnDatabase.cs, used as IClassFixture<OwnDatabase>
public sealed class OwnDatabase(DatabaseFixture database) : IAsyncLifetime
{
    public string Name { get; }
    public string ConnectionString { get; }
    public AppDbContext Open();   // a new context each call
}

// OLMCP.Server.Tests/Support/TestDatabase.cs
public async Task<string> MigrateAsync(string name, CancellationToken cancel); // returns the connection string

// OLMCP.Server.Tests/Data/ModelRuleTests.cs
public sealed class ModelRuleTests
{
    [Fact] public void APlantedTypeWithoutARowVersionIsReported();
    [Fact] public void APlantedDateKeptAsTextIsReported();
    [Fact] public void EveryTableOfTheAppHasARowVersionAndNoDateKeptAsText();
    private static IReadOnlyList<string> WithoutRowVersion(IModel model);
    private static IReadOnlyList<string> DatesAsText(IModel model);
}

// OLMCP.Server/Shared/Security/RolePermissions.cs, registered as scoped
internal sealed class RolePermissions(AppDbContext db)
{
    public Task<IReadOnlyList<string>> ForAsync(Guid roleId, CancellationToken cancel);
}
```

- `Permissions` (`Data/Roles`) has `All` and ten constants: `EditParishInfo`, `ManageSchedule`, `ManageNews`, `ManageBulletinBoard`, `ManageWeeklyBulletins`, `ManagePages`, `ViewUsers`, `ManageUsers`, `ManageRoles`, `ViewAuditLog`.
- `SeededRoles.ItAdmin` and `SeededRoles.ParishAdmin` hold the two ids. Only the seeding, its tests and ROLE-07 may use them.

## Accomplishments

- The migration `AddRoles` makes both tables, the 2 roles and the 18 grants on an empty database.
- The script in `TestResults/migrations.sql` holds 2 role rows and 18 grant rows, each inside the check that the migration is not applied yet.
- The two role ids are in `SeededRoles.cs` and the migration only (checked with `git grep`).
- Every table now needs a row version. A date kept as text fails a test.

## Task Commits

1. **Task 1: one role from the migration to the list of permissions**: `08041d9` (test), `aa8f9ef` (feat)
2. **Task 2: the rules of reading, on a database of their own**: `7e4fae6` (test)
3. **Task 3: row versions and dates**: `0267f72` (test), `fd68cdd` (feat)

## Test results

### Failing runs first

| Task | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| 1 | total 9, failed 6, passed 3. Empty role list, empty code list | `RED_EVIDENCE_OK` |
| 2 | Planted breaks, below | `RED_EVIDENCE_OK` (break "no known list") |
| 3 | total 3, failed 2, passed 1. Both planted reports came back empty | `RED_EVIDENCE_OK` |

In each, the target test ran and failed on its assertion for the planned behavior. The records are in `.gsd/tdd-evidence/04-01/`, outside git.

Task 1 already read correctly, so Task 2 has no `feat` commit. Each rule was broken on purpose, seen to fail, and put back:

| Break | Failed | One failure |
|-------|--------|-------------|
| Read by name | 1 of 8 | `RenamingBothRolesChangesNoPermission("Administrator Niño", "IT Admin")`: the Parish Admin also got `roles.manage` and `audit.view` |
| No flag | 3 of 8 | `TheItAdminKeepsAllTenInOrderWhenItsGrantRowsAreGone`: expected the ten, got an empty list |
| No known list | 5 of 8 | `CodesThatThisReleaseDoesNotKnowGiveNothing`: got `News.Manage` and `sample.unknown` |
| `MigrateAsync` without proof | 7 of 66 | `TablesAreNotAddedToADatabaseWithoutProof("no record")`: no exception was thrown |

The first of the two rename cases does not catch a read by name, because the database ignores upper and lower case. The second case does.

### Passing runs

| Command | Result |
|---------|--------|
| `server-tests.mjs` for `RoleSeedTests` and `MigrationTests` | total 9, passed 9 (run twice, the second as the tracer check) |
| `dotnet tool restore` and `migration-script.mjs full` | exit 0, "the database script holds 2 migrations" |
| `server-tests.mjs` for `RolePermissionsTests` and `TestDatabaseTests` | total 12, passed 12, none skipped |
| `server-tests.mjs` for `ModelRuleTests` | total 3, passed 3 |
| Full suite with coverage | total 615, passed 615 (see Issues Encountered for one earlier failure) |
| `coverage.mjs` | lines 1094 of 1108 (98.73%, limit 90%), branches 281 of 308 (91.23%, limit 85%) |
| `dotnet format --verify-no-changes`, both projects | exit 0 |
| `dotnet build` of the test project and the server, not incremental | 0 warnings, 0 errors |

The untested `Down` of the migration did not push coverage under a limit. No record of a temporary database was left after the runs.

## Decisions Made

- The plan did not name a foreign key. `RolePermissions.RoleId` points to `Roles`, and deleting a role deletes its grants.
- `Role.HasEveryPermission` is set only when the object is made. There is no method or setter that changes it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The build refused the name `RolePermission`**
- **Found during:** Task 1
- **Issue:** the code rule CA1711 does not allow a public type name that ends in "Permission".
- **Fix:** switched that one rule off for that one type, with the reason beside it. The plan and plan 04-06 use the name.
- **Files modified:** `OLMCP.Server/Data/Roles/RolePermission.cs`
- **Committed in:** `08041d9`

**2. [Rule 3 - Blocking] The migration was made in the failing test commit**
- **Found during:** Task 1
- **Issue:** with the new sets in the context and no migration, every database test would stop on "pending model changes". That is not a failure on what the tests check.
- **Fix:** the test commit holds the migration with empty tables. The `feat` commit adds the seed rows to it. The migration was never released.
- **Committed in:** `08041d9`, `aa8f9ef`

**3. [Rule 2 - Missing critical] No test guarded the proof in `MigrateAsync`**
- **Found during:** Task 2
- **Issue:** threat T-04-04. The old tests covered the proof through `CreateTablesAsync` only.
- **Fix:** the same seven flaws are now also tried on `MigrateAsync`.
- **Files modified:** `OLMCP.Server.Tests/Unit/Support/TestDatabaseRefusalTests.cs` (not in the plan's file list)
- **Committed in:** `7e4fae6`

**Total deviations:** 3 auto-fixed (2 blocking, 1 missing test).
**Impact on plan:** none on scope. No package was added or changed.

## Issues Encountered

**One test failed once, and its name is lost (B-150).** The first full run with coverage gave total 615, failed 1, passed 614. My command kept only the end of the output. So the test could not be named or run alone. Nine later full runs passed 615 of 615, eight of them with coverage. The failed run also printed a logging error, "The log file has been disposed". None of the nine later runs prints it. I did not prove that the two belong together, or that the failure has nothing to do with this plan.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 04-02 can build on the tables and on `Permissions`.
- ROLE-02 stays open in `REQUIREMENTS.md` until plan 04-02 is done too.
- For the audit check (04-06): the database itself deletes grants when a role is deleted, so those rows do not show as tracked changes unless they were loaded first.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

All ten new source and test files are there, and all five task commits are on this branch.
