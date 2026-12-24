---
phase: 02-extra-gates
plan: "05"
subsystem: testing
tags: [ci, gate, node-test, git]
created: "2026-12-24T14:47:40-06:00"
updated: "2026-12-24T14:47:40-06:00"

requires:
  - phase: 01-core-gates
    provides: The gate scripts in tools/gates, the git helper and the JSON reader
provides:
  - "`ci-mode.mjs` decides draft, docs or full, and writes it for the later jobs (D-124, D-125)"
  - "`gate-result.mjs` passes or fails a run from its mode and the result of each job"
affects: [02-13, 02-24, 02-27, merge script]

actuals:
  tokens: 5708
  tasks: 2
  commits: 4
commits: 4
plan_head_before: b9fb1482ea7305a5db16d5feab2521c429d5eb78
plan_head_after: 0336ec6daa3d0ecb058657f7efd253eaf0d572e1

tech-stack:
  added: []
  patterns:
    - "A gate script exports its rule as a function and has a `run` that takes its inputs and outputs"

key-files:
  created:
    - tools/gates/ci-mode.mjs
    - tools/gates/ci-mode.test.mjs
    - tools/gates/gate-result.mjs
    - tools/gates/gate-result.test.mjs
  modified: []

key-decisions:
  - "D-125: the change list also counts a submodule that git is told to ignore. This is stricter than the plan, and the owner has not ruled on it"
  - "D-124: the gate ends with 2 when MODE is not set at all, and with 1 when it is empty or unknown"

patterns-established:
  - "Git names are listed with -z and never printed to the CI log"

requirements-completed: [CI-05]

coverage:
  - id: D1
    description: "The mode of a run is draft, docs or full, and any doubt gives full"
    requirement: CI-05
    verification:
      - kind: unit
        ref: "tools/gates/ci-mode.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only a full run with every job passed, or a docs run, passes the gate"
    requirement: CI-05
    verification:
      - kind: unit
        ref: "tools/gates/gate-result.test.mjs"
        status: pass
    human_judgment: false

duration: 7min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 05: The mode of a run and its result Summary

**Two tested scripts decide whether a CI run is draft, docs or full, and pass it only when every job that had to run has passed. No workflow uses them yet.**

## Performance

- **Duration:** about 7 min
- **Started:** 2026-12-24T14:40:53-06:00
- **Completed:** 2026-12-24T14:47:40-06:00
- **Tasks:** 2
- **Files:** 4 new

## Accomplishments

- A draft is always a draft, and the gate never passes it (D-124).
- A pull request is docs only when every changed file ends in `.md` (D-125). A rename, a deletion or an unclear list gives full.
- In a full run, a skipped, cancelled or missing result fails the gate. GitHub alone would count a skipped job as passed.

## Task Commits

1. **Task 1: The mode of a run** - `f9b452a` (test), `5b44b74` (feat)
2. **Task 2: The result of a run** - `2f5ddf9` (test), `0336ec6` (feat)

## TDD Gate Compliance

Each `test` commit comes before its `feat` commit. Each test commit holds an empty module, so the tests fail on their assertions and not on a missing file.

| Task | RED | Evidence check | GREEN |
|---|---|---|---|
| 1 | 21 tests, 21 failed | `RED_EVIDENCE_OK` | 21 of 21 passed |
| 2 | 12 tests, 12 failed | `RED_EVIDENCE_OK` | 12 of 12 passed |

No refactor commit was needed.

## Planted failures

Three temporary mistakes in `ci-mode.mjs`. The file was restored after them.

| Planted | Result |
|---|---|
| Ignored submodules are left out | 1 test failed: the submodule case |
| Renames are detected | 1 test failed: the rename from `.cs` to `.md` |
| The list is not read with `-z` | 5 tests failed |

## Checks

| Check | Result |
|---|---|
| `node --test "tools/gates/ci-mode.test.mjs"` | 21 tests, 21 passed, 0 skipped |
| `node --test "tools/gates/gate-result.test.mjs"` | 12 tests, 12 passed, 0 skipped |
| The gate command with `MODE=full` and two passed jobs | Exit 0, `the gate passes: mode full` |
| The same with `MODE=draft` | Exit 1, `A draft never counts as a pass` |
| `node --test "tools/**/*.test.mjs"` | 355 tests, 355 passed, 0 failed, 0 skipped |

## Decisions Made

- `changedFiles` takes a second, optional argument: the git runner. A test uses it to give a list that does not end in NUL.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A submodule could be left out of the change list**
- **Found during:** Task 1
- **Issue:** `.gitmodules` can tell git to ignore a submodule in a diff. A change of its commit beside a `.md` file would then count as docs (T-02-09). The repo has no submodule today.
- **Fix:** The diff runs with `--ignore-submodules=none`. A test covers it.
- **Files:** `tools/gates/ci-mode.mjs`, `tools/gates/ci-mode.test.mjs`
- **Commit:** `5b44b74`

### Smaller differences

- The diff command ends in `--`, so no file name can be read as a commit.
- `MODE` that is not set ends with 2, as other missing input does. An empty `MODE`, which a failed mode job gives, ends with 1.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 13 puts both scripts into the workflows. The mode job needs `fetch-depth: 2`. Without it every pull request is full.
- The job that must be called `mode` is the one the gate looks for.
- CI-05 stays open in `REQUIREMENTS.md`. Plans 13, 24 and 27 also cover it.
- The trials in Plans 24 and 27 show live that HEAD of a pull request run is a merge commit (research A8).

## Self-Check: PASSED

The four files exist and the four commits are on the branch.
