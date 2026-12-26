---
phase: 02-extra-gates
plan: "25"
subsystem: infra
tags: [github-actions, ci, codeql, zap, sarif, security]
created: "2026-12-25T10:41:00-06:00"
updated: "2026-12-25T10:41:00-06:00"

requires:
  - phase: 02-extra-gates
    provides: findings.mjs with `--sarif` (Plan 14), zap.yml (Plan 21) and the license on `main` (Plan 12)
provides:
  - "codeql.yml: CodeQL scans C# and JavaScript, and `codeql result` always reports"
  - "zap.yml writes the ZAP findings as SARIF and uploads them to the Security tab"
  - "CodeQL action init, analyze and upload-sarif approved at one commit in workflow-rules.mjs"
affects: [02-28, 02-26, 02-27]

actuals:
  tokens: 5426
  tasks: 2
  commits: 4
commits: 4
plan_head_before: cc1afb09c027c96fd7d9e1c58ee4ce92ddd36586
plan_head_after: 2c0d98e2e402b23b22c6ffa0291a253a3be6f138

tech-stack:
  added: ["github/codeql-action v4.39.7 (CodeQL program 2.27.7), CI only"]
  patterns:
    - "Only the jobs that upload findings ask for security-events: write, and the content test holds each one"

key-files:
  created:
    - .github/workflows/codeql.yml
  modified:
    - .github/workflows/zap.yml
    - .github/workflows/ci.yml
    - .github/workflows/weekly.yml
    - tools/gates/workflow-rules.mjs
    - tools/gates/workflow-rules.test.mjs
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The CodeQL scan job runs no package check of its own: D-153 names only the restore and the counting script. The server job still runs that check"

patterns-established:
  - "A test holds the commit of every use of the CodeQL action"

requirements-completed: []

coverage:
  - id: D1
    description: "codeql.yml holds the two languages, the findings step, no database upload, and `codeql result` that always runs (CI-09, D-121, D-124)"
    requirement: CI-09
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs, the codeql.yml entry and its rows of refused changes"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only the named jobs may write security findings, and the limits of D-149 and D-153 hold"
    requirement: CI-09
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs, exact settings of each job and the D-153 and D-149 rows"
        status: pass
    human_judgment: false
  - id: D3
    description: "ZAP findings are uploaded as the small SARIF file only, also after a red scan (D-122)"
    requirement: CI-10
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs, the zap.yml entry; tools/gates/findings.test.mjs, the SARIF tests"
        status: pass
    human_judgment: false
  - id: D4
    description: "Both scans run on GitHub, the details reach the private Security tab, and the public log shows only a count"
    requirement: CI-09
    verification: []
    human_judgment: true
    rationale: "Nothing was pushed. Plan 28 makes the first upload."

duration: 9min
completed: 2026-12-25
status: complete
---

# Phase 2 Plan 25: CodeQL and ZAP details in the Security tab Summary

**`codeql.yml` scans C# and JavaScript with `codeql result` as its final job, and `zap.yml` now sends its findings as SARIF to the Security tab. Both are built and tested on the PC only. Nothing is pushed.**

## Performance

- **Duration:** about 9 min
- **Started:** 2026-12-25T10:32:31-06:00
- **Completed:** 2026-12-25T10:41:00-06:00
- **Tasks:** 2 of 2
- **Files modified:** 7

## Accomplishments

- `codeql.yml` runs on pull requests, on `main` and every Monday at 04:47 Chicago time. A draft makes `codeql result` red, a docs-only pull request makes it green, and a skipped or failed scan makes it red.
- `scan` may read the code and write security findings, and nothing else (D-153). `actions: read` is not given.
- `zap.yml` passes `--sarif` to `findings.mjs` and uploads that one file with the category `zap`, whenever the run was not stopped. `ci.yml` and `weekly.yml` hand the write right down to it (D-149).
- The three parts of the CodeQL action pass the workflow rules at the approved commit only.

## Check of the approved version

Done read-only at **2026-12-25T16:32:31Z to 16:34Z**, before the first edit.

- The tag `v4.39.7` points at commit `536ab0cf61cdc964bbc218ac93b5274e7c297b2c`.
- The release is not withdrawn, not a draft and not a pre-release. It is still the newest release of the action.
- No advisory affects the action at 4.39.7 or the CodeQL program at 2.27.7. The version fixes GHSA-r4rr-x8p7-qv2x (action) and GHSA-xxjw-29hm-5vc9 (program), both high.
- Issue 4401 (one analysis with "Unknown Error") is closed. The maintainers called it a passing fault on GitHub's side.
- Issue 4404 is open since 2026-12-23: 54 entries in the action's own lock file have SHA-1 hashes. The reporter says none are in the built files that run, which was not checked here. We do not install from that lock file. Judged no reason to stop.
- CodeQL issue 23472 is open: with `build-mode: none` it can miss inputs of one style of minimal API. The server has no such call.
- D-197 lifts the start date for this version only (owner, 2026-12-25). The license is on `main` (`git show origin/main:LICENSE` ends with 0 after a fetch).

## Task Commits

1. **Task 1: codeql.yml with its final job**
   - `03517e2` test(02-25): expect the CodeQL workflow
   - `d47a454` ci(02-25): scan the code with CodeQL
2. **Task 2: ZAP results to the Security tab**
   - `59af3c7` test(02-25): expect ZAP results in the Security tab
   - `2c0d98e` ci(02-25): send ZAP results to the Security tab

The planning commits that hold this summary follow these four. **No commit of this plan is pushed.** The remote phase branch is still at `52f504b`.

## TDD

| Task | Red run, before the code | Green run |
|------|--------------------------|-----------|
| 1 | 156 tests, 140 pass, 16 fail | 156 pass, 0 fail, 0 skipped |
| 2 | 142 tests, 135 pass, 7 fail | 142 pass, 0 fail, 0 skipped |

**The RED evidence check ran after the code, not before it.** It used clean copies of the two red commits in the scratch folder.

- Task 1: `RED_EVIDENCE_OK` for `D-136: only three parts of the CodeQL action are approved`. The message said the action was not on the approved list.
- Task 2: the run of both whole files returned `INVALID_RED` (`invalid_record`), because lines of Node's assertion diff made the report unreadable. A run of the one test `D-197: every part of the CodeQL action is at the approved commit` returned `RED_EVIDENCE_OK`. It failed because `zap.yml` had no upload step.

The code commits are `ci(...)`, as the plan says, not `feat(...)`.

## Results of the plan's checks

| Check | Result |
|-------|--------|
| `node --test` on the rules and content tests | exit 0, 156 pass |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node tools/gates/licenses.mjs` | exit 0, 250 npm packages, 0 failed, 5 workflow files |
| `node --test` on the content and findings tests | exit 0, 142 pass |
| `node --test "tools/**/*.test.mjs"` | exit 0, 1068 pass, 0 fail, 0 skipped |

No test was flaky.

## Decisions Made

- `scan` has two steps that the plan does not list: `setup-dotnet` (C# only, the SDK of `global.json`) and `setup-node` (for `findings.mjs`). Both actions are approved (D-53).
- The restore is that of the test project, which also restores the server.
- `scan` runs no `package-age.mjs`: D-153 names only the restore and the counting script.

## Deviations from Plan

None of the plan's tasks changed. Small additions:

- One content test and two rows more than the plan asks: the commit of every CodeQL use (threat T-02-67), a missing `--sarif`, and an upload that runs only after a passed scan.
- The old test line that refused `codeql-action/init` as not approved is gone, since it is approved now. New refused cases cover the other parts of the action.
- `mode` and the final steps are now written once in the content test, for `ci.yml` and `codeql.yml`.

## Issues Encountered

None that stopped the work.

## Known Stubs

None.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: information-disclosure | .github/workflows/codeql.yml | With debug logging on (a re-run with debug logging), the CodeQL action uploads the SARIF file, the database and its logs as a run artifact, and prints its logs. Anyone signed in to GitHub can download an artifact of a public repo. This goes against D-122. Open question 1 |

## Open questions for the owner

1. **A debug re-run of CodeQL would show the details.** Only someone with write access can start one, and nothing is pushed yet, so nothing is exposed now. Please answer before the first push (Plan 28).
   - A (recommended): `scan` stops at once when debug logging is on. One step and one test. It covers the artifact and the printed logs.
   - B: switch off the action's debug artifacts with its variable `CODEQL_ACTION_DEBUG_ARTIFACTS`. Debug logs still print, and the variable is not a documented input.
   - C: change nothing, and never re-run CodeQL with debug logging.

The `zap` upload is not affected.

## Not proven, for Plan 28

- No workflow ran on GitHub. `actionlint` and `zizmor` are not on this PC and first see `codeql.yml` in `hygiene`.
- **D-177 stays open:** look at `executionSuccessful` in the first real CodeQL report. No real report was seen.
- Whether `scan` needs `actions: read`. D-153 does not allow it, so ask the owner if the first run fails for it.
- Whether GitHub takes the ZAP file, makes no public note for it, and keeps an accepted finding from turning its own ZAP check red.
- How many findings CodeQL has on the first run.
- If `findings.mjs` cannot decide, it writes no SARIF file, so the upload step fails too. The job is red either way.
- The research assumes that a push to `main` after a Dependabot merge may get a read-only key (A5). If so, the ZAP upload fails there as well as the CodeQL one.

## Next Plan Readiness

Plan 02-28 is next. It needs the first push, which makes `codeql result` report for the first time.

## Self-Check: PASSED

- FOUND: `.github/workflows/codeql.yml`
- FOUND: commits `03517e2`, `d47a454`, `59af3c7`, `2c0d98e`
