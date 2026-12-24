---
phase: 02-extra-gates
plan: "18"
subsystem: testing
tags: [ci, size-budget, vite, manifest, licenses, runtime-packs]
status: complete
created: "2026-12-24T17:07:30-06:00"
updated: "2026-12-24T17:07:30-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The runtime pack check (plan 02-06), the size check (plan 02-07) and the jobs `server` and `web` in `ci.yml`"
provides:
  - "A report build of the client with a manifest and a license list, outside the shipped folder"
  - "The first-load size check in the `web` job"
  - "The .NET runtime pack check in the `server` job"
affects: [02-19, 02-20, 02-23, 02-24]

actuals:
  tokens: 1082
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 4471cfdb8e78e4418d238571c8fb6c438a7c4379
plan_head_after: 290caed1a82bfc451a6d9035d06e19ed73fedfaa

tech-stack:
  added: []
  patterns:
    - "Lists that only the checks need come from a second build, not from the build that ships"

key-files:
  created: []
  modified:
    - olmcp.client/vite.config.ts
    - olmcp.client/package.json
    - .github/workflows/ci.yml
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The manifest and the license list are on only in the Vite mode `report`, written to TestResults/client-report"
  - "The server job checks the runtime packs after the restore of the test project, which also restores the server project"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "A report build writes the manifest and the license list, and the shipped folder gets neither"
    requirement: "TEST-07"
    verification:
      - kind: manual_procedural
        ref: "npm run build && npm run build:report && node tools/gates/size-budgets.mjs TestResults/client-report OLMCP.Server/wwwroot"
        status: pass
    human_judgment: false
  - id: D2
    description: "ci.yml holds the size check and the runtime check, and a copy without either is refused"
    requirement: "CI-02"
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Both checks run and pass on GitHub's machines"
    requirement: "CI-02"
    verification: []
    human_judgment: true
    rationale: "Nothing was pushed, so CI has not run these steps yet"

duration: 5min
completed: 2026-12-24
---

# Phase 2 Plan 18: Size limits and runtime packs in CI Summary

**CI now builds a report copy of the client to check the first-load size (67.9 KB of 150 KB), and checks the three .NET runtime packs that ship.**

## Performance

- **Duration:** about 5 minutes
- **Started:** 2026-12-24T23:01:51Z
- **Completed:** 2026-12-24T23:06:48Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- `npm run build:report` writes `.vite/manifest.json` and `licenses.json` to `TestResults/client-report`. The normal build keeps both off.
- The `web` job runs the build, the report build and then the size check.
- The `server` job runs `runtime-packs.mjs` right after the locked restore and before the build.

## Task Commits

1. **Task 1: A second client build for the reports** - `024cd1f` (build)
2. **Task 2: Both checks in CI** - `11dc02e` (test, RED), `290caed` (ci, GREEN)

## Results

### Task 1

| Check | Result |
|---|---|
| Failing start: build, then the size check with no report | build 0, check 2: `the manifest is missing or cannot be read, run the report build first` |
| `npm run build`, `npm run build:report`, no warning | both 0 |
| Size check | 0: `public (index.html): 67.9 KB of first-load JavaScript, limit 150 KB, files: 1` |
| Shipped folder holds no `.vite` and no `licenses.json` | test ends with 0 |
| `.js`, `.css` and `index.html` in both folders | same names and same bytes |
| `typecheck`, `lint`, `format:check` | 0, 0, 0 |

### Task 2

| Check | Result |
|---|---|
| RED run of `workflow-content.test.mjs` | 41 tests, 3 failed: the content test and the two new rows |
| GREEN run | 41 of 41 |
| `node tools/gates/workflow-rules.mjs` | 0 |
| All script tests with the skip reporter | 795 of 795, 0 skipped |
| Locked restore of the server project, then `runtime-packs.mjs` | 0: `checked 3 runtime packs: 0 findings, 0 excepted` |
| The same after the restore of the test project, as CI does it | 0, same three packs |

The three packs, all MIT and published 2026-12-08:

| Pack | Version |
|---|---|
| `Microsoft.AspNetCore.App.Runtime.win-x64` | 10.0.16 |
| `Microsoft.NETCore.App.Runtime.win-x64` | 10.0.16 |
| `Microsoft.WindowsDesktop.App.Runtime.win-x64` | 10.0.16 |

## The client license list against `notices.mjs`

This plan is the first to make a real `licenses.json`.

- **It fits.** It is a list of `name`, `version`, `identifier` and `text`, which is what `notices.mjs` reads.
- **It names** `react` 19.3.1, `react-dom` 19.3.1 and `scheduler` 0.28.0, all MIT with the full text.
- **Tried:** `notices.mjs` ran on the real list with a made-up server list of one package. It ended with 0 and 0 findings. A full run on a published app is not proven yet.
- **Missing: Tailwind CSS.** The shipped style file starts with its one-line MIT banner, but the list does not name it. This is the open question of plan 02-09.
- **Missing: Vite's own helper.** The shipped script holds Vite's small `modulepreload` helper (MIT), and the list does not name Vite. It belongs to the same question.

## TDD Gate Compliance

RED (`11dc02e`) comes before GREEN (`290caed`). No refactor commit.

- The record check refused the report of the whole RED run. The TAP report holds a very long difference that its parser cannot read, and the JUnit report of Node has no `testsuite` wrapper. Both gave `INVALID_RED (invalid_record)`.
- As in plan 02-17, each new row was then run alone. Both gave `RED_EVIDENCE_OK`, before `ci.yml` was changed.
- The test commit was made before the first verdict was read. It holds only the test file.

## Decisions Made

None beyond the two under `key-decisions`. No owner decision was needed.

## Deviations from Plan

None - plan executed as written. `ci.yml` also got two short comments.

## Issues Encountered

Only the unreadable RED report described above.

## Not proven yet

- Nothing was pushed, so neither new step has run on GitHub. On a clean Linux checkout the list of runtime packs could differ from the one on this PC.
- `actionlint` and `zizmor` are not on this PC. The `hygiene` job runs them.
- The 250 KB admin limit has no real page to measure. Its tests use samples.
- That a page over its limit stops a merge is shown by the tests of the size check, not by a run on GitHub.

## Proposal for the owner

The package check refuses a `.vite` folder, but it would let `licenses.json` through in `app/wwwroot`. Refusing that name too would check the rule for the license list on every package. Not built.

## User Setup Required

None.

## Next Phase Readiness

Plan 02-19 can run. Plan 02-20 still waits for the two questions of plan 02-09. `TEST-07` and `CI-02` stay open, because later plans cover them.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*

## Self-Check: PASSED

The three commits and the four changed files were found.
