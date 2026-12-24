---
phase: 02-extra-gates
plan: "19"
subsystem: testing
tags: [ci, playwright, sql-server, migrations, health-check]
status: complete
created: "2026-12-24T17:17:17-06:00"
updated: "2026-12-24T17:17:17-06:00"

requires:
  - phase: 02-extra-gates
    provides: "`migration-script.mjs` and `apply-migrations.mjs` (plan 02-08), and the job `browser` with its JSON report (plans 02-17 and 02-18)"
provides:
  - "A browser test of `/health`: 200 with a database, 503 without one"
  - "Browser test settings TestSql__Server, TestSql__User, TestSql__Password and E2E_DATABASE, which CI must give"
  - "A SQL Server database in the job `browser`, made by the migration script"
affects: [02-20, 02-22, 02-24]

actuals:
  tokens: 2650
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 30ba4a747604de722f311e542af87bbb97193637
plan_head_after: de08da60b173e0fd38196540b29526369317d749

tech-stack:
  added: []
  patterns:
    - "A wrong test setting stops the run while the config is read, and the message names the setting only"

key-files:
  created:
    - olmcp.client/e2e/health.spec.ts
  modified:
    - olmcp.client/playwright.config.ts
    - .github/workflows/ci.yml
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The database is switched on by TestSql__Server alone. Without it, on the PC, the other three settings are not read"
  - "The test list holds one SQL Server service block that both jobs share"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "On the PC the app is checked with no database: /health answers 503, and no real database is reached"
    requirement: "CI-02"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/health.spec.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "With CI set and no database, the browser tests stop before any test"
    requirement: "CI-02"
    verification:
      - kind: manual_procedural
        ref: "CI=true npm --prefix olmcp.client run e2e ends with 1 and the message"
        status: pass
    human_judgment: false
  - id: D3
    description: "The job browser holds the database steps, and a copy without them is refused"
    requirement: "CI-02"
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "In CI the script makes the database and /health answers 200"
    requirement: "CI-02"
    verification: []
    human_judgment: true
    rationale: "There is no Docker on the PC (D-52) and nothing is pushed. The first real run is in plan 24"

duration: 8min
completed: 2026-12-24
---

# Phase 2 Plan 19: Browser tests against SQL Server Summary

**The browser job now makes a SQL Server database with the migration script, and one browser test proves through `/health` that the app uses it. The job has not run on GitHub yet.**

## Performance

- **Duration:** about 8 minutes
- **Started:** 2026-12-24T17:09:57-06:00
- **Completed:** 2026-12-24T17:17:17-06:00
- **Tasks:** 2 of 2
- **Files:** 1 new, 3 changed

## Accomplishments

- `health.spec.ts` asks `/health` with `request`. It expects 200 and `ok` when `TestSql__Server` is set, and 503 and `unavailable` when not. It has no skip.
- `playwright.config.ts` builds the connection from the four settings. All four are needed when the server is given.
- With `CI` set and no server, the run stops while the config is read.
- A value with `;`, `=`, a quote or a line break stops the run. The message names the setting, never its value.
- The job `browser` has the same SQL Server service as `server`, restores `dotnet ef`, makes the script, runs it twice and then runs the browser tests. Its time limit is 25 minutes.

## Task Commits

| Task | RED | GREEN |
|------|-----|-------|
| 1: The browser tests know if there is a database | `b695ab5` | `5d4eeb5` |
| 2: A database in the browser job | `234b62c` | `de08da6` |

The second commit of task 1 is named `test`, as the plan asks. It changes only test settings.

## TDD Gate Compliance

| Step | RED run | `tdd-red-evidence` | GREEN run |
|---|---|---|---|
| Task 1, first form | expects 200 with no database: 2 failed, 503 received | not checked | 2 passed with the chosen form |
| Task 1, committed test | made-up server, old config: 503, not 200 | `RED_EVIDENCE_OK` | 16 passed on the PC |
| Task 2 | 43 tests, 3 failed | `RED_EVIDENCE_OK` for each new row alone | 43 of 43 |

- The committed test of task 1 passes on the PC without settings, before and after the config change. It fails against the old config only when a server is set. No 200 answer can be shown on the PC.
- The content test of task 2 ran and failed, but its report has a difference too long for the checker (`invalid_record`), as in plans 02-17 and 02-18.

## Proof runs

All values were made up. Each variable was set only for its own command.

**`CI=true` and no database**, the full run: exit code 1, no test ran, and no server was started. The message:

```
Error: With CI set, the browser tests need a database. Set TestSql__Server, TestSql__User, TestSql__Password, E2E_DATABASE.
```

| Run | Result |
|---|---|
| User, password or database name missing, server given | exit 1 each, the missing setting named |
| Each of the four settings with `;`, `=`, `'`, `"`, a line feed and a carriage return (24 runs) | exit 1 each, the setting named, no value shown |
| All four given, with `CI` set (test list only) | exit 0 |
| Server missing, the other three set, no `CI` | exit 0, the PC form: 2 passed |
| All four set, the server being a listener of this session on loopback, `CI` set | 1 call arrived, first byte `0x12` (a SQL Server login request). The test expected 200, got 503, was tried twice and failed |

The last run shows that the settings reach the app. It does not show a working connection.

## Checks

| Command | Result |
|---------|--------|
| `npm --prefix olmcp.client run e2e && node tools/gates/client-reports.mjs playwright TestResults/playwright.json` | exit 0, 16 passed |
| `npm --prefix olmcp.client run typecheck`, `lint`, `format:check` | 0, 0, 0 |
| `node --test tools/gates/workflow-content.test.mjs && node tools/gates/workflow-rules.mjs && node tools/gates/licenses.mjs` | exit 0, 43 of 43 |
| Script tests with the skip reporter, `tools/**/*.test.mjs` | exit 0, 797 pass, 0 fail, 0 skipped |
| `dotnet tool restore`, then `migration-script.mjs full TestResults/migrations.sql` | exit 0, "the database script holds 1 migration" |
| The two service blocks of `ci.yml` compared | identical, comments included |
| Commit hook, secret scans and private details gate | passed on each commit |

No password stands on a `run` line. The image is the approved digest, and `workflow-rules.mjs` accepts it.

## Decisions Made

None by the owner was needed. The two choices under `key-decisions` follow the plan's text.

## Deviations from Plan

None - plan executed as written. `ci.yml` also got one short comment, and the workflow test now holds the service block once for both jobs.

## Issues Encountered

- One row of a first proof script removed nothing, so it did not test a missing server. That case was run again on its own.
- The script step left one compiler server running (`VBCSCompiler`). This session started it and stopped it by its id.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: local report holds settings | olmcp.client/playwright.config.ts | `TestResults/playwright.json` holds the environment of the app, so also the connection string. In CI the password is a throwaway one and nothing uploads the file. The folder is not in git |

## Proposals for the owner

Not built.

- Set the connection string through `process.env` in the config, so the browser report no longer holds it. Until then, no later step should upload `playwright.json`.

## Not proven yet

Only CI (plan 24) can show these:

- The container starts in the job `browser`, and the script runs twice on it.
- `job.services.sql.id` is accepted by `apply-migrations.mjs`.
- The app signs in with these settings and `/health` answers 200.
- The first `/health` call of a fresh app answers within its 3 second limit. A slow first call would show as a test that passed on its second try.
- 25 minutes is enough. `dotnet ef` builds the project once more.
- `actionlint` and `zizmor` have not read the changed workflow. They are not on this PC.

## User Setup Required

None.

## Next Phase Readiness

- Plan 02-22 calls `ci.yml` for the weekly run, so that run gets the database too.
- Any other run of the browser tests with `CI` set must give the four settings.
- CI-02 stays open, because later plans also cover it.

## Self-Check: PASSED

- `olmcp.client/e2e/health.spec.ts` and the three changed files exist.
- The commits `b695ab5`, `5d4eeb5`, `234b62c` and `de08da6` are on the branch.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*
