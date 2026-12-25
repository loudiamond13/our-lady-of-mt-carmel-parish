---
phase: 02-extra-gates
plan: "22"
subsystem: infra
tags: [ci, playwright, browsers, schedule, reusable-workflow]
status: complete
created: "2026-12-24T20:10:04-06:00"
updated: "2026-12-24T20:10:04-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The local call rule of `workflow-rules.mjs` (plan 02-05), `full` mode for a schedule (plan 02-05) and the job `zap` (plan 02-21)"
provides:
  - "`E2E_BROWSERS`: `chromium` (the default) or `all`"
  - "`ci.yml` can be called with the input `browsers`"
  - "`.github/workflows/weekly.yml`: every job of `ci.yml` on Mondays at 04:17 US Central time, with every browser"
affects: [02-23, 02-24, 02-25, 02-27]

actuals:
  tokens: 2224
  tasks: 2
  commits: 3
commits: 3
plan_head_before: ed0607e7f9084a674906844496dbf80649d97e84
plan_head_after: cfa418df59622961b85b8278ac9ead821f826a90

tech-stack:
  added: []
  patterns:
    - "A run that needs all the jobs calls `ci.yml`. No job is written twice"

key-files:
  created:
    - .github/workflows/weekly.yml
  modified:
    - .github/workflows/ci.yml
    - olmcp.client/playwright.config.ts
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "An empty `E2E_BROWSERS` stops the run, like any other word"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "One word decides which browsers the Playwright tests use, and a wrong word stops the run"
    requirement: CI-11
    verification:
      - kind: manual_procedural
        ref: "playwright test --list: 16 tests with chromium, 48 with all; firefox, All and an empty word stop with exit 1"
        status: pass
    human_judgment: false
  - id: D2
    description: "`weekly.yml` calls `ci.yml` with every browser and may only read, and the listed changes are refused"
    requirement: CI-11
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs tools/gates/workflow-rules.test.mjs tools/gates/ci-mode.test.mjs (139 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The weekly run starts on GitHub and all the tests pass in Chromium, Firefox and WebKit"
    requirement: CI-11
    verification: []
    human_judgment: true
    rationale: "A schedule runs only from main, and Firefox and WebKit are not installed on this PC. The trial is in plan 02-24 and the first weekly run in plan 02-27."

duration: 5min
completed: 2026-12-24
---

# Phase 2 Plan 22: The weekly run Summary

**`weekly.yml` runs every job of `ci.yml` once a week, and one word now tells the browser tests to use Chromium only or all three engines.**

## Performance

- **Duration:** about 5 min after the reading
- **Started:** 2026-12-24T20:05:03-06:00
- **Completed:** 2026-12-24T20:10:04-06:00
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- `E2E_BROWSERS` not set or `chromium` gives the two projects of before, with the same names. `all` adds Firefox and WebKit, each with a desktop and a phone screen.
- `ci.yml` can be called with `browsers`. The job `browser` installs Firefox and WebKit only for `all`, and may take 40 minutes.
- `weekly.yml` runs on Mondays at 04:17 in `America/Chicago`. It calls `ci.yml` with `browsers: all`. It has no step of its own, opens no issue and keeps no package.
- A weekly run and a push of the same commit no longer share a group.

## Task Commits

1. **Task 1: Playwright can use every browser**
   - `abc468a` test(02-22): let the browser tests use every engine
2. **Task 2: The weekly workflow**
   - `cd1ef3e` test(02-22): expect the weekly run
   - `cfa418d` ci(02-22): run the full suite every week

Nothing is pushed. No package, action or image was added or changed. No browser was installed.

## Browser choice on the PC

Only `--list` was used, so no browser and no server started.

| `E2E_BROWSERS` | Result |
|----------------|--------|
| not set | `Total: 16 tests in 2 files` |
| `chromium` | `Total: 16 tests in 2 files` |
| `all` | `Total: 48 tests in 2 files`, 8 in each of the six projects |
| `firefox` | `Error: E2E_BROWSERS must be chromium or all.`, exit 1 |
| `All` | the same message, exit 1 |
| empty | the same message, exit 1 |

## Permissions of the call

`weekly.yml` gives only `contents: read`. Each job of `ci.yml` asks for `contents: read` and nothing else: `mode`, `server`, `web`, `browser`, `published-app`, `zap`, `package` and `gate-result`. The job `scan` of `zap.yml`, one call deeper, asks for the same. So no job asks for more than the caller gives.

Plan 02-25 adds `security-events: write` to the ZAP and CodeQL jobs. Its text already gives the same right to `full-suite`.

## TDD evidence

- **RED:** 73 tests, 68 pass, 5 fail. The record returned `RED_EVIDENCE_OK` for `every workflow holds exactly the settings and steps on its list`, which failed because `weekly.yml` was not in the folder. I read the report: it is an assertion on the planned list.
- Of the four new rows, two failed on "the sample no longer matches the workflow". The two for `weekly.yml` failed because the file did not exist yet.
- **GREEN:** 139 pass, 0 fail, 0 skipped.
- **REFACTOR:** none.

## Verification

| Command | Result |
|---------|--------|
| The plan's `--list` for `phone webkit` and `phone firefox` | exit 0, `Total: 16 tests in 2 files` |
| `typecheck`, `lint` and `format:check` of the client | exit 0, `All matched files use Prettier code style!` |
| `node --test` on the three workflow test files, with the skip check | exit 0, `tests 139`, `pass 139`, `fail 0`, `skipped 0` |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node --test "tools/**/*.test.mjs"`, with the skip check | exit 0, `tests 872`, `pass 872`, `fail 0`, `skipped 0` |
| `node tools/gates/licenses.mjs` | exit 0, `checked 182 npm packages: 0 failed, 14 excepted`, `4 workflow files` |
| Schedules in `.github/workflows` | only `weekly.yml` |
| The roadmap line of D-142 | there, nothing added |

The busy check showed only Visual Studio's own helpers before the full test run.

## Not proven

- **The weekly run has not run.** A schedule starts only from `main`. The first run is in plan 02-27.
- **No test ran in Firefox or WebKit.** They are not on this PC. The trial is `trial/browsers` in plan 02-24.
- `actionlint` and `zizmor` are not on the PC. They run on GitHub.
- That GitHub accepts the call and the nested call of `zap.yml`.
- That the three times longer browser job fits in 40 minutes.

## Firefox and `isMobile` (research A2)

The plan says Firefox does not support `isMobile`, and asks to check the type file of the installed version. The type file of Playwright 1.65.2 says nothing about Firefox. Its Firefox driver also passes `isMobile` on to the browser. So the assumption looks out of date, but no run has shown it.

I built what the plan says: the Firefox phone has touch and no `isMobile`.

## Decisions Made

None by the owner. The one small technical choice is in the frontmatter.

## Deviations from Plan

No change of behavior against the plan. Small points:

- The content test holds the whole of `weekly.yml`, so it refuses more changes than the four rows.
- The first test commit was amended at once to restore two lost spaces. It was not pushed.

## TDD Gate Compliance

The code commit of task 2 is `ci(02-22)`, as the plan names it. A check that looks for `feat` or `fix` after the `test` commit will not count it.

## Issues Encountered

None.

## Proposals for the owner (not built)

- **The phone screen of Firefox.** Options: A (recommended) keep it without `isMobile` until the trial in plan 02-24. B set `isMobile` there too, like the other phones.
- **A weekly run that quietly uses Chromium only.** The list holds the text of the workflow, but nothing on the run itself checks that all six projects ran. Options: A (recommended) read the project names in the log of the first weekly run. B let the report check ask for all six when `browsers` is `all`.

## Open questions for the owner (not decided here)

- The notices still do not name Rolldown and es-module-shims. The answer is needed before plan 02-27.
- Should the package upload also name `main` in its condition (plan 02-20)?
- What should `with-app.mjs` do when the app ends during the scan (plan 02-21)?
- What should `with-app.mjs` do on a PC with no development certificate (plan 02-21)?

## User Setup Required

None.

## Next Phase Readiness

No plan of this phase can run without the owner now. Plan 02-16 is next after the owner merges the early pull request of plan 02-12. Plan 02-23 can start too, but it has steps for the owner. CI-11 stays open, because later plans share it.

## Self-Check: PASSED

- `.github/workflows/weekly.yml`: found
- `abc468a`, `cd1ef3e`, `cfa418d`: found in the history of `HEAD`
