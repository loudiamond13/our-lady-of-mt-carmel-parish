---
phase: 01-core-gates
plan: "06"
subsystem: testing
tags: [sql-server, localdb, ef-core, migrations, webapplicationfactory, xunit-v3, test-database, tdd]
created: "2026-12-23T09:49:00-06:00"
updated: "2026-12-23T09:49:23-06:00"

requires:
  - phase: 01-core-gates
    provides: "Locked NuGet restore and the health check (01-02); banned database create and drop calls (01-05)"
provides:
  - "Guarded temporary databases for the server tests: only a database the tests can prove they made is dropped"
  - "DatabaseFixture and AppFactory: one migrated temporary database for each run, and an app that starts only on it"
  - "The first EF Core migration (empty), proven on SQL Server 2025"
  - "/health proven to answer 200 with database ok on a real database"
affects: [01-07 (uses AppFactory), 01-08 (real database tests), 01-10 (the owner applies the first migration), CI plans (TestSql environment values and the SQL user path)]

actuals:
  tokens: 13434
  tasks: 3
  # Measured over the range below. 13 commits are this plan's; the others are from plans
  # 01-09, 01-10 and 01-12, run while this plan waited for the owner.
  commits: 34
plan_head_before: 63214e4
plan_head_after: c331dce

tech-stack:
  added: []
  patterns:
    - "Real database tests take DatabaseFixture in the constructor and await DatabaseAsync()"
    - "The app under test comes from AppFactory(databaseName, connectionString)"
    - "Records of test databases live outside the repo, one file each"

key-files:
  created:
    - OLMCP.Server.Tests/Support/TestDatabase.cs
    - OLMCP.Server.Tests/Support/DatabaseRecord.cs
    - OLMCP.Server.Tests/Support/TestSqlSettings.cs
    - OLMCP.Server.Tests/Support/DatabaseFixture.cs
    - OLMCP.Server.Tests/Support/AppFactory.cs
    - OLMCP.Server.Tests/Unit/Support/TestDatabaseRefusalTests.cs
    - OLMCP.Server.Tests/Data/TestDatabaseTests.cs
    - OLMCP.Server.Tests/Data/MigrationTests.cs
    - OLMCP.Server/Data/Migrations/20261223152925_InitialCreate.cs
    - OLMCP.Server/Data/Migrations/20261223152925_InitialCreate.Designer.cs
    - OLMCP.Server/Data/Migrations/AppDbContextModelSnapshot.cs
  modified:
    - OLMCP.Server.Tests/Health/HealthTests.cs
    - OLMCP.Server.Tests/OLMCP.Server.Tests.csproj
    - OLMCP.Server/OLMCP.Server.csproj

key-decisions:
  - "D-68 (owner, 2026-12-23): cleanup removes the record of a test database that was never made. It replaces the plan's rule of keeping it."
  - "The run's database is made when the first test asks for it, so tests that need no database run with no server."
  - "What the cleanup leaves in place is named by a skipped test, because dotnet test drops all other output of a passing run. The owner has not ruled on this."
  - "One cleanup runs at a time, also across test runs."

requirements-completed: [API-06, TEST-02]

coverage:
  - id: D1
    description: "A database is dropped only with a matching name, record, server and creation date"
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Support/TestDatabaseRefusalTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Real databases are created, dropped and cleaned up on the test server, and none is left"
    requirement: "TEST-02"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/TestDatabaseTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The first migration applies to SQL Server 2025 and the model has no change without one"
    requirement: "API-02"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Data/MigrationTests.cs"
        status: pass
    human_judgment: false
  - id: D4
    description: "/health answers 200 with database ok on a real database"
    requirement: "API-06"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Health/HealthTests.cs#ARealDatabaseGivesTheOkAnswer"
        status: pass
    human_judgment: false
  - id: D5
    description: "Tests never use the development database"
    verification:
      - kind: integration
        ref: "HealthTests.cs#TheServersUserSecretsAreNotLoadedInTesting and #AnAppThatIsNotOnTheTemporaryDatabaseDoesNotStart"
        status: pass
    human_judgment: false
  - id: D6
    description: "A record left in place is named on the screen"
    verification:
      - kind: manual_procedural
        ref: "A planted record for another server: the run exited 0 and the skipped test named it"
        status: pass
    human_judgment: true
    rationale: "The owner has not ruled on showing it as a skipped test"

duration: 35min
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 06: Safe temporary test databases Summary

**The server tests now use short-lived databases of their own on the shared SQL Server 2025 LocalDB instance, apply the first (empty) migration to them, and prove `/health` on a real database, with nothing left behind.**

## Performance

- **Duration:** about 35 min of work, in two sessions (Task 1 first, Task 3 after the owner's step)
- **Started:** 2026-12-23T10:28:55Z
- **Completed:** 2026-12-23T15:49:00Z
- **Tasks:** 3 (Task 2 was the owner's step)
- **Files:** 14 under the server and its tests

## Task Commits

1. **Task 1: the guard** - `fc3bbd8` (test), `665839a` (feat), `7ea5fdd` (docs)
2. **Task 2: owner's settings** - no code. `c12cf6a`, `626d636` (docs). The owner said "set", and both user secrets were checked by key name only
3. **D-68: record of a database never made** - `54485cf` (test), `21b7f80` (feat)
4. **Task 3: migration and health** - `c497e34` (test), `df68831` (feat)
5. **Fixes found while proving Task 3** - `43a1ec6` (test), `0d80cea` (fix), `583aca4` (test), `c331dce` (fix)

## Evidence for the acceptance points

Run on 2026-12-23, after the last code commit.

| Check | Result |
|---|---|
| Locked restore | exit 0 |
| Release build, no incremental | 0 Warning(s), 0 Error(s) |
| Task 3 verify 1 (three test classes, at least 8) | exit 0, 21 passed, 0 failed, 0 skipped |
| Task 3 verify 2 (full project, at least 20) | exit 0, 107 passed, 0 failed, 0 skipped |
| Full project twice in a row (Release) | 107 and 107 passed |
| Two full runs at the same time | 6 pairs, all 12 runs 107 passed |
| Full run with no server set | 99 passed; the 8 database tests failed with "Set TestSql:Server ..." |
| Full run with a fake server | database tests failed with the SQL error number only |
| `node --test "tools/**/*.test.mjs"` | 191 passed, 0 failed |
| `node tools/gates/private-details.mjs --history` | exit 0 |
| Only one `pragma warning disable` outside migrations | yes, in `TestDatabase.cs` |
| `git ls-files OLMCP.Server/Data/Migrations` | 3 files; `Up` and `Down` are empty |
| Commit hook on every commit | passed |

**Databases on the instance, by count only**

| When | All | Matching the test name pattern | Record files |
|---|---|---|---|
| Before Task 3 | 98 | 0 | 0 |
| Before the final runs | 98 | 0 | 0 |
| After all final runs | 98 | 0 | 0 |

During the session the total was also seen at 110, 112 and 114. The other project on the instance creates and removes databases, so only the pattern count and the record files are a hard check. Both stayed 0.

No flaky test was seen.

## TDD Gate Compliance

Every `feat` and `fix` commit has its `test` commit before it.

- **Task 1:** 39 of 41 failed against stand-ins. Classifier: `RED_EVIDENCE_OK`.
- **D-68:** 1 of 49 failed (`CleanUpRemovesTheRecordOfADatabaseThatWasNeverMade`). The other cases keep the record both before and after.
- **Task 3:** 6 of 72 failed: the missing migration, the health answer on a real database, the app that should not start, the connect wait, and the two "two runs at once" cases. Classifier on `TheFirstMigrationIsAppliedToAnEmptyDatabase`: `RED_EVIDENCE_OK`.
- **Error words:** 2 of 55 failed (`AServerErrorIsPassedOnWithoutItsWords`).
- **Removing a record while it is read:** 1 of 56 failed with a file sharing error.

## Deviations from Plan

### Owner change

- **D-68 (owner, 2026-12-23).** Cleanup now removes an undated record when the name fits the pattern, the record names that database, the server matches, the writing process has finished, and the server says there is no such database. Only the file is removed. In every other case the record stays and nothing is dropped. `TestDatabase` got an optional way to read a process start time, so a test can stand in for a process that cannot be read. Ruling and backlog entry B-11 are recorded by the coordinator.

### Auto-fixed

1. **[Rule 1] Two runs could clean up the same leftover.** One cleanup now waits for the other through a lock file that removes itself. `c497e34`, `df68831`
2. **[Rule 1] A record being read blocked its own save or removal on Windows.** Both now wait and try again. A record that disappears while it is looked up counts as not there. `c497e34`, `df68831`, `583aca4`, `c331dce`
3. **[Rule 1] Server error words reached the screen.** The first wrapper looked only at the innermost error. Found by a run with a fake server, before the plan closed. `43a1ec6`, `0d80cea`
4. **[Rule 3] Printing what was left in place.** The plan says to print the name on screen. Warnings, diagnostics and console text from a passing run do not show under `dotnet test`, so one test is skipped with the names. It passes when there is nothing to name. `df68831`

### From Task 1

- The server's `UserSecretsId` was added in Task 1, not Task 3, so `OLMCP.Server.csproj` did not change in Task 3.
- [Rule 1] The name pattern is stricter than written: `[0-9]` and `\z`. With `\d` and `$`, .NET also accepts other digits and a trailing line break.
- [Rule 2] Records have their own subfolder. After a drop the guard looks again. It also refuses a server value with `;` or `=`, a SQL user with no password, and a record that names another database.
- `DropAsync(name)` reads the record from disk, in place of `DropAsync(settings, record)`.
- Create uses EF Core's `IRelationalDatabaseCreator`, so the drop is the only banned call that is let through.

### Smaller choices

- The database of the run is made on first use, not when the run starts.
- `TestDatabase.ExistsAsync` was added for the tests.
- The test that runs in Development now removes the server's user secrets source, and a new test checks that Testing does not load it.
- `dotnet ef migrations add` ran with the environment set to `Testing` for that one process, so the server's user secrets were not loaded.

**Total deviations:** 1 owner change, 4 auto-fixed in this session, 3 in Task 1.

## Not run by any test yet

- The SQL user sign-in (used on GitHub only).
- The retry on SQL error 1807 against a real server (tested with a fake).

## Known Stubs

None. The migration is empty on purpose: no feature has a table yet.

## Open items for the owner

- The private word list does not hold the LocalDB instance name yet, so the commit hook would not catch it. Add it on its own line in the file shown by `git config olmcp.privateWords` (step 4 of Task 2).
- Whether a skipped test is the right way to name what cleanup left in place.

## Next Phase Readiness

- **01-07:** `AppFactory` needs a database name and a connection string, and starts only when they agree on the database. A test that needs no database can pass a fake name and a dead address with that name. It sets the environment `Testing`, the base address `https://localhost` and no redirects. HSTS skips `localhost`, so those tests need another host name. Test namespaces leave out the word `Shared` (CA1716).
- **01-10:** the first migration is `InitialCreate` and it is empty. `dotnet ef database update --project OLMCP.Server` reads the development connection from the server's user secrets. The owner runs it.
- **CI:** set `TestSql__Server`, `TestSql__User` and `TestSql__Password`. Coverage will see the generated migration code, including `Down`, which no test runs.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*

## Self-Check: PASSED

The listed server and test files exist, and the 13 commits are on the branch.
