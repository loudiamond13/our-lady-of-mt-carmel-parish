---
phase: 02-extra-gates
plan: "20"
subsystem: infra
tags: [ci, package, publish, notices, migrations, artifact]
status: complete
created: "2026-12-24T19:50:46-06:00"
updated: "2026-12-24T19:50:46-06:00"

requires:
  - phase: 02-extra-gates
    provides: "`migration-script.mjs`, `apply-migrations.mjs`, `notices.mjs` and `package-content.mjs` (plans 02-08 to 02-10, 02-18), the job `browser` (02-19) and D-157 to D-159"
provides:
  - "The CI job `package`: it builds and checks the deploy package on every full run, and uploads it on a push to `main`"
  - "`gate result` waits for `package`"
  - "A trial on the PC that the package scripts work on the real published app"
affects: [02-21, 02-24, 02-27, phase-3-deploy]

actuals:
  tokens: 2888
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 99b956c06a7f0dc37ff09296e0f1184fb2faed4d
plan_head_after: fd7819847c79e86308dad919cca738bfd0946f7e

tech-stack:
  added:
    - "GitHub Action actions/upload-artifact v7.0.2 (approved in D-134)"
  patterns:
    - "A pull request builds and checks the same package as `main`, and uploads nothing"

key-files:
  created: []
  modified:
    - .github/workflows/ci.yml
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The run page shows the line: Package <name>, digest <digest>"
  - "Task 1 changes no tracked file, because neither script was wrong about a real package"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "The package is built on the PC from the real app and passes its check"
    requirement: CI-03
    verification:
      - kind: manual_procedural
        ref: "node tools/gates/package-content.mjs TestResults/package (402 files, 0 findings)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The first notices file made from real packages: 44 packages, 0 findings"
    requirement: CI-02
    verification:
      - kind: manual_procedural
        ref: "node tools/gates/notices.mjs TestResults/package/app TestResults/client-report/licenses.json TestResults/package/THIRD-PARTY-NOTICES.txt"
        status: pass
    human_judgment: false
  - id: D3
    description: "The job `package` holds the listed steps, the gate waits for it, and six changes to it are refused"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs tools/gates/workflow-rules.test.mjs (94 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The job passes on GitHub, and a push to `main` uploads the package with its digest on the run page"
    requirement: CI-03
    verification: []
    human_judgment: true
    rationale: "The job has not run on GitHub. It runs first in plan 02-24, and uploads first after the merge in plan 02-27."

duration: 8min
completed: 2026-12-24
---

# Phase 2 Plan 20: The deploy package Summary

**CI now has a job `package` that publishes the app, makes the database script and the notices, checks all of it, and keeps it for 90 days on a push to `main`. The same steps work on the PC with the real app.**

## Performance

- **Duration:** about 8 min
- **Started:** 2026-12-24T19:42:41-06:00
- **Completed:** 2026-12-24T19:50:46-06:00
- **Tasks:** 2
- **Files modified:** 2

## The trial on the PC (Task 1)

Built in the ignored folder `TestResults/package`. There was no older one to remove.

| Item | Result |
|------|--------|
| Both client builds | passed |
| Locked restore and publish | passed |
| Database script | `the database script holds 1 migration` |
| Notices | `notices: 44 packages, 0 findings`, 399,135 bytes |
| Content check | `checked 402 files of the package: 0 findings` |
| Size | 128,388,704 bytes, about 128 MB |
| Two script test files | `tests 125`, `pass 125`, `fail 0`, `skipped 0` |

The 44 packages are 37 server packages, the 2 .NET runtime packs that ship (10.0.16), `react`, `react-dom`, `scheduler`, `tailwindcss` and `vite`. `Microsoft.Data.SqlClient` 6.1.8 is there. No font file ships. No package lacked a license or a license text, so no exception was added.

In `app`:

- No log, no development settings, no design tools and no banned library.
- `appsettings.json` is the tracked file.
- No user folder and no machine name. `OLMCP.Server.dll` holds the folder where it was built, as .NET always does. On GitHub that is the folder of GitHub's machine.
- `OLMCP.Server.pdb`, the debug file, ships too. It comes from public code only.

`git status --short` showed no file from `TestResults`.

## Task Commits

1. **Task 1: Build the package once on the PC** - no commit, no file changed
2. **Task 2: The job `package`**
   - `3355e00` test(02-20): expect the package job
   - `fd78198` ci(02-20): build, check and keep the deploy package

Nothing is pushed. No package or version changed.

## TDD evidence

- **RED:** 49 tests, 42 pass, 7 fail. The record returned `RED_EVIDENCE_OK`. The target `both workflows hold exactly the settings and steps on the list` failed because `ci.yml` had no job `package` and the gate did not wait for one.
- The classifier could not read Node's own TAP or JUnit report of this file. The same tests, unchanged, were run inside one suite by a small wrapper in the ignored `.gsd` folder. The wrapper is removed.
- One new refused change (`a package that does not wait for a job`) passed before the code. Its text then matched the list of the gate. It now matches the list of `package`.
- **GREEN:** 94 pass, 0 fail, 0 skipped.
- **REFACTOR:** none.

## Verification

| Command | Result |
|---------|--------|
| `node --test` on `workflow-content.test.mjs` and `workflow-rules.test.mjs`, with the skip check | exit 0, `tests 94`, `pass 94`, `fail 0`, `skipped 0` |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node tools/gates/licenses.mjs` | exit 0, `checked 182 npm packages: 0 failed, 14 excepted` |
| `node --test "tools/**/*.test.mjs"`, with the skip check | exit 0, `tests 824`, `pass 824`, `fail 0`, `skipped 0` |
| `node tools/gates/package-content.mjs TestResults/package` | exit 0, 402 files, 0 findings |
| `node tools/gates/runtime-packs.mjs`, after a restore of the server project alone | exit 0, `checked 3 runtime packs: 0 findings` |

The publish options of the job are those of `PublishedAppTests.cs`. The test adds only two options that keep its own build apart. `needs` of `package` names `mode`, `server`, `web`, `browser` and `published-app`.

## Not proven yet

- The job has not run on GitHub. It runs first in plan 02-24.
- `actionlint` and `zizmor` are not on the PC. They run on GitHub.
- The publish for Windows on a Linux machine has not run.
- The two runs of the script on SQL Server, and the new part on a pull request, have not run.
- The upload and the digest line run first on the push after the merge (plan 02-27).
- The only migration is empty.

## Decisions Made

None beyond the plan.

## Deviations from Plan

No change of behavior. Small points:

- On the PC, the restore and the publish also had `--disable-build-servers`, and the build ran with build servers off for that one process. Nothing was left running. The CI commands do not have this.
- The existing refused change `a gate result that skips a job` now uses the longer list of the gate.
- `runtime-packs.mjs` was tried on the PC too, to see that the job's order of steps gives it what it needs.

## TDD Gate Compliance

The code commit is `ci(02-20)`, as the plan names it. A check that looks for `feat` or `fix` after the `test` commit will not count it.

## Issues Encountered

- A test report in TAP or JUnit form that the classifier could not read. See TDD evidence.

## Proposals for the owner (not built)

- **Upload only from `main` by name.** Today the upload runs on any push, and `ci.yml` starts on a push to `main` only. A second condition, `github.ref == 'refs/heads/main'`, would hold even if a later workflow calls this one. Options: A (recommended) add it, with a test row, in a later plan that edits `ci.yml`. B leave it.

## Open question for the owner (not decided here)

The notices still do not name Rolldown and es-module-shims, two small MIT pieces in the shipped script. See the summary of quick task 261224-qxr. The answer is needed before the first upload (plan 02-27).

## Seen, not changed

The published app has server garbage collection on, which is the default for web apps. It can use more memory. The limit of 200 MB (P-12) is measured in Phase 3.

## User Setup Required

None.

## Next Phase Readiness

Plan 02-21 can start. CI-02 and CI-03 stay open, because later plans share them.

## Self-Check: PASSED

The two changed files and this summary exist. Both commits are in the history of the branch.
