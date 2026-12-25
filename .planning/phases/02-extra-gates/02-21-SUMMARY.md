---
phase: 02-extra-gates
plan: "21"
subsystem: infra
tags: [ci, zap, security-scan, published-app, docker, certificate]
status: complete
created: "2026-12-24T20:02:03-06:00"
updated: "2026-12-24T20:02:03-06:00"

requires:
  - phase: 02-extra-gates
    provides: "`findings.mjs` (plan 02-14), the docker rule of `workflow-rules.mjs` (plan 02-10) and the job `package` (plan 02-20)"
provides:
  - "`tools/with-app.mjs`: runs one command while the published app is up"
  - "`.github/workflows/zap.yml`: the ZAP baseline scan, and the job `zap` in `ci.yml`"
  - "`package` and `gate result` wait for `zap`"
  - "A content test that fails when a workflow has no list"
affects: [02-23, 02-24, 02-25, 02-27]

actuals:
  tokens: 7166
  tasks: 2
  commits: 5
commits: 5
plan_head_before: 6e421fe5a16612054bf4d8eea3c8d67c27620006
plan_head_after: 078133379a4f52cf0b1b649fcab76f47929fc198

tech-stack:
  added: []
  patterns:
    - "A check that needs the running app starts it with `tools/with-app.mjs`"
    - "Every workflow has an entry in the content test"

key-files:
  created:
    - tools/with-app.mjs
    - tools/with-app.test.mjs
    - .github/workflows/zap.yml
  modified:
    - .github/workflows/ci.yml
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The app's own output goes where the command's output goes, so with `--log` nothing of the app reaches the console"
  - "A command that does not start ends the script with 70"
  - "Only a refused connection shows that port 7218 is free"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "A command runs only while the published app answers with the parish page, and the app is stopped after it"
    requirement: CI-10
    verification:
      - kind: unit
        ref: "node --test tools/with-app.test.mjs (24 pass, 0 fail, 0 skipped)"
        status: pass
      - kind: manual_procedural
        ref: "node tools/with-app.mjs TestResults/app -- node -e \"console.log('scanned')\" (printed scanned, exit 0, port 7218 free)"
        status: pass
    human_judgment: false
  - id: D2
    description: "`zap.yml` holds the listed steps, the gate and the package wait for it, and the listed changes are refused"
    requirement: CI-10
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs tools/gates/workflow-rules.test.mjs (114 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D3
    description: "ZAP scans the app on GitHub, and only a number reaches the public log"
    requirement: CI-10
    verification: []
    human_judgment: true
    rationale: "No Docker on this PC, so ZAP has not run. The job runs first in plan 02-24."

duration: 8min
completed: 2026-12-24
---

# Phase 2 Plan 21: The ZAP scan Summary

**Every full run now publishes the app, checks that the parish page answers, and scans it with the approved ZAP image. The public log shows only the number of findings.**

## Performance

- **Duration:** about 8 min
- **Started:** 2026-12-24T19:54:25-06:00
- **Completed:** 2026-12-24T20:02:03-06:00
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments

- `with-app.mjs` starts the published app on port 7218 with no database, trusts only its own development certificate, and runs one command. It ends with 70, without the command, unless the parish page answers.
- `zap.yml` runs the image of D-135 by its digest, with `-silent`, no published port and one mounted folder. The log and the report stay on the runner.
- The job `zap` runs on full runs. `package` and `gate result` wait for it.
- The content test now reads every workflow in the folder.

## Task Commits

1. **Task 1: Run a command while the app is up**
   - `a368d59` test(02-21): expect a command to run beside the app
   - `bae9f00` feat(02-21): run a command while the app is up
2. **Task 2: zap.yml and the job that calls it**
   - `8618af3` test(02-21): expect the ZAP scan
   - `5fe93e8` test(02-21): match the image digest in its row
   - `0781333` ci(02-21): scan the running app with ZAP

Nothing is pushed. No package, action or image was added or changed.

## TDD evidence

- **Task 1 RED:** 24 tests, 1 pass, 23 fail. The record returned `RED_EVIDENCE_OK` for `the command runs once while the app is up, and the app is stopped after it`, which got nothing back instead of 0. The test that passed checks that no certificate switch is in the script.
- **Task 1 GREEN:** 24 pass, 0 fail, 0 skipped.
- **Task 2 RED:** 69 tests, 45 pass, 24 fail. The record returned `RED_EVIDENCE_OK` for `every workflow holds exactly the settings and steps on its list`, which failed because `zap.yml` was missing.
- **Task 2 GREEN:** the first run had 1 failure. The row `another image` looked for the wrong end of the digest, and its own guard showed that it changed nothing. Fixed in `5fe93e8`. Then 114 pass, 0 fail, 0 skipped.
- **REFACTOR:** none.

## Verification

| Command | Result |
|---------|--------|
| `node --test tools/with-app.test.mjs`, with the skip check | exit 0, `tests 24`, `pass 24`, `fail 0`, `skipped 0` |
| `node --test` on `workflow-content.test.mjs` and `workflow-rules.test.mjs`, with the skip check | exit 0, `tests 114`, `pass 114`, `fail 0`, `skipped 0` |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node tools/gates/licenses.mjs` | exit 0, `checked 182 npm packages: 0 failed, 14 excepted`, `3 workflow files` |
| `node --test "tools/**/*.test.mjs"`, with the skip check | exit 0, `tests 868`, `pass 868`, `fail 0`, `skipped 0` |
| `tools/accepted-findings.json` | still `[]` |

## Tries on the PC

The client was built, and the app published into the ignored folder `TestResults/app`. That folder is left there.

| Try | Result |
|-----|--------|
| A command that prints one word | `scanned`, exit 0 after 2 seconds |
| The same, with the certificate not trusted | `did not answer in 60 seconds (last: DEPTH_ZERO_SELF_SIGNED_CERT)`, exit 70, the command never ran |
| The exported certificate file | no private key in it |
| The shell lines of the scan step, with a stand-in scanner in place of `docker run`, one finding | `ZAP: 1 finding blocks. Details are in the Security tab.`, exit 1 |
| The same, clean report | `ZAP: 0 findings block.`, exit 0 |
| The same, no report | `findings check could not run: the exit code of ZAP is 3 or more`, exit 2 |

In the last three, a planted word was in the log file and not on the console. After each try port 7218 was free and no app process or temporary folder was left. The certificate store was not changed.

## Not proven

- **ZAP has not run.** There is no Docker on this PC. The first run is in plan 02-24.
- The job has not run on GitHub. `actionlint` and `zizmor` are not on the PC and run there.
- `with-app.mjs` has not started the app on Linux, so the certificate export and its trust are not tried there.
- That the runner can read the report that ZAP writes as user 1000.
- The scan looks at a Linux publish of the same code, not at the `win-x64` package itself.

## Decisions Made

None by the owner. The three small technical choices are in the frontmatter.

## Deviations from Plan

No change of behavior against the plan. Small points:

- The first test commit holds an empty stand-in `with-app.mjs`, so the tests fail on their assertions and not on the import. Plan 02-14 did the same.
- One extra test commit fixes the row named above.
- `with-app.mjs` also ends with 70 when the app ends right after its answer, so another program's answer is never used.
- The content test refuses a few more changes than the plan lists. Examples are a `--hook` option, a findings line that cannot fail and `secrets: inherit` on the call.
- The try with the stand-in scanner was not in the plan.

## TDD Gate Compliance

The code commit of task 2 is `ci(02-21)`, as the plan names it. A check that looks for `feat` or `fix` after the `test` commit will not count it.

## Issues Encountered

None besides the test row.

## To expect

- ZAP is expected to report small things on its first run. Then `zap` stays red, and so do `package` and `gate result`, until the owner can read the details and decide (plans 02-25, 02-26, 02-28).
- D-166 (the findings check ends with 2 when a ZAP report names no site) is ruled but not built. Until it is, such a report with exit code 0 passes.

## Proposals for the owner (not built)

- **An app that dies during the scan.** Today the script ends with the command's own code, so a scan of an app that stopped halfway could pass. Options: A (recommended) end with 70 when the app ends before the command does. B leave it.
- **A PC with no development certificate.** The export would then make one. On GitHub the job makes one first. Options: A (recommended) leave it. B let the script check first and end with 70.

## Open questions for the owner (not decided here)

- The notices still do not name Rolldown and es-module-shims. The answer is needed before plan 02-27.
- Should the package upload also name `main` in its condition (plan 02-20)?

## User Setup Required

None.

## Next Phase Readiness

Plan 02-22 can start. Plan 02-23 can use `with-app.mjs` for Lighthouse. CI-10 stays open, because later plans share it.

## Self-Check: PASSED
