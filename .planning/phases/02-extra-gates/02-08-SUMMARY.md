---
phase: 02-extra-gates
plan: "08"
subsystem: testing
tags: [ci, gate, database, migrations, ef-core, sqlcmd]
created: "2026-12-24T15:15:01-06:00"
updated: "2026-12-24T15:15:01-06:00"

requires: []
provides:
  - "`migration-script.mjs` makes the whole idempotent script, and shows the new part of a pull request on the run page (D-127)"
  - "`apply-migrations.mjs` runs the script twice in the CI job's own SQL Server and compares the applied migrations (CI-03, D-144)"
affects: [02-19, 02-20, 02-24]

actuals:
  tokens: 7478
  tasks: 2
  commits: 4
commits: 4
plan_head_before: e917ba2a72395b1ee52888fb33f590137c2289eb
plan_head_after: 832b1fa0fa76563bacfdb72343e989a1b5cba360

tech-stack:
  added: []
  patterns:
    - "A tool that needs .NET or Docker is passed in as a function, so its tests need neither"
    - "Error text from a tool is printed quoted, so no line of it can act as a command of the run"

key-files:
  created:
    - tools/gates/migration-script.mjs
    - tools/gates/migration-script.test.mjs
    - tools/gates/apply-migrations.mjs
    - tools/gates/apply-migrations.test.mjs
  modified: []

key-decisions:
  - "D-127: when no migration comes after the start (the last one was removed), the page says so and dotnet ef is not started"
  - "CI-03: the two SQL statements of D-144 stay in apply-migrations.mjs, and its test knows them by shape only"

patterns-established:
  - "A gate that writes a file removes the old one first, so an old file cannot pass as new"

requirements-completed: []

coverage:
  - id: D1
    description: "The whole idempotent script is made from the model with no database and no connection string"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "tools/gates/migration-script.test.mjs"
        status: pass
      - kind: integration
        ref: "node tools/gates/migration-script.mjs full TestResults/migrations.sql"
        status: pass
    human_judgment: false
  - id: D2
    description: "A pull request that changes a migration shows its new part on the run page, never cut off"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "tools/gates/migration-script.test.mjs"
        status: pass
    human_judgment: true
    rationale: "The real run page exists only in CI. No workflow runs the script yet (plan 20)"
  - id: D3
    description: "The script runs twice and the list of applied migrations stays the same"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "tools/gates/apply-migrations.test.mjs"
        status: pass
    human_judgment: true
    rationale: "There is no Docker on the PC (D-52), so no real SQL Server has run the script. The first real run is in plan 24"

duration: 6min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 08: Database script of the package Summary

**Two new gates for the database part of the package: one makes the script and shows what a pull request changes, one runs it twice in the job's SQL Server. No workflow runs them yet.**

## Performance

- **Duration:** about 6 min
- **Started:** 2026-12-24T15:09:56-06:00
- **Completed:** 2026-12-24T15:15:01-06:00
- **Tasks:** 2
- **Files:** 4 new

## Accomplishments

- `full <file>` makes the whole idempotent script and says how many migrations it holds.
- `new-part` adds the script from the migration before the first changed one to the run page. It names a changed or removed migration of `main` in the first line. A part over 1048576 bytes fails and nothing is added.
- `apply-migrations.mjs` copies the script into the container, makes the database, runs the script twice and compares the two lists of applied migrations.
- No call holds a password. It comes from the container's own environment.

## Task Commits

| Task | RED | GREEN |
|------|-----|-------|
| 1: The whole script and its new part | `f0a34de` | `3c46b41` |
| 2: Run the script twice in the job's container | `7922533` | `832b1fa` |

## TDD Gate Compliance

| Task | RED | Evidence check | GREEN |
|------|-----|----------------|-------|
| 1 | 20 tests, 20 failed on their assertions | `RED_EVIDENCE_OK` | 20 of 20 passed |
| 2 | 11 tests, 11 failed on their assertions | `RED_EVIDENCE_OK` | 11 of 11 passed |

- Each RED commit holds an empty module, so the tests fail on assertions and not on the import.
- In the first RED run of task 2, one test passed because there were no calls to look at. It now also counts the calls, and failed before the commit.

## Checks

| Command | Result |
|---------|--------|
| `node --test tools/gates/migration-script.test.mjs` | exit 0, 20 pass, 0 fail, 0 skipped |
| `dotnet tool restore && node tools/gates/migration-script.mjs full TestResults/migrations.sql` | exit 0, "the database script holds 1 migration" |
| `node --test tools/gates/apply-migrations.test.mjs` | exit 0, 11 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | exit 0, 448 pass, 0 fail, 0 skipped |

**The real script (research A7):** `dotnet ef` needed no connection string. It ran in the Production environment, so no user secret was loaded, and no connection string was set. No database was contacted. The script holds the history table and the one empty migration, `InitialCreate`. A second call with start `0` also passed, which is the call form of `new-part`.

## Not proven yet

- No real SQL Server has run the script. `docker cp`, `sqlcmd` and its options are tested with a stand-in only (plan 24).
- No run page has shown a new part. No workflow calls either script (plans 19 and 20).
- A migration with real changes has not been run. The only migration today is empty (trial in plan 24).

## Files Created/Modified

- `tools/gates/migration-script.mjs` - `startOf`, `full <file>` and `new-part`
- `tools/gates/migration-script.test.mjs` - temporary repositories and a stand-in for `dotnet ef`
- `tools/gates/apply-migrations.mjs` - the two runs, with the two SQL statements of D-144
- `tools/gates/apply-migrations.test.mjs` - a stand-in for `docker`

## Decisions Made

- No owner decision was needed. The two choices in `key-decisions` are edge cases that the plan does not name.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removing the last migration would have failed the check**
- **Found during:** Task 1
- **Issue:** with no migration after the start, the script is empty, and an empty script ends with 2
- **Fix:** the page names the removed migration and says there is no script to show
- **Committed in:** `3c46b41`

**2. [Rule 2 - Missing Critical] An old script file could pass as a new one**
- **Found during:** Task 1
- **Issue:** a tool that ends well and writes nothing would leave an earlier file in place
- **Fix:** the target file is removed before the tool starts
- **Committed in:** `3c46b41`

**Total deviations:** 2 auto-fixed. No new scope.

## Notes for the owner

None of these blocks a plan. Nothing here was built.

- **Sample SQL in a test.** The plan asks for a sample `CREATE TABLE` as text in `migration-script.test.mjs`. It is there as data for the page, and nothing runs it. D-144 allows two statements that run, in `apply-migrations.mjs`.
- **A changed old migration** is named on the page and does not fail (flagged in the plan). It could fail once real data exists.
- **Proposal:** `apply-migrations.mjs` could also compare the applied list with the migrations in the folder. Today it checks that both runs give the same list and that it is not empty.
- A part that is too large adds nothing to the page. The reason is in the job log only.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plans 19 and 20 can put both scripts into CI. `dotnet tool restore` must come first.
- `new-part` needs the merge commit and both of its parents, so the checkout needs `fetch-depth: 2`. Plan 20 already says so.

## Self-Check: PASSED

- The 4 new files exist.
- The commits `f0a34de`, `3c46b41`, `7922533` and `832b1fa` are on the branch.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*
