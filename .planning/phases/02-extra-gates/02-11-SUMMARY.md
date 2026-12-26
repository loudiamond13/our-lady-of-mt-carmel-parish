---
phase: 02-extra-gates
plan: "11"
subsystem: testing
tags: [merge, gate, checks, dependabot, checklist]
status: complete
created: "2026-12-24T16:05:43-06:00"
updated: "2026-12-24T16:05:43-06:00"

requires: []
provides:
  - "`tools/merge/merge-rules.mjs`: every decision about a pull request, with no call to GitHub"
  - "`refusals({ pull, contexts, behindBy, now })` returns one text for each refusal, state first, then the text"
  - "One test for each of refusals 1 to 11 of the research (GATE-05)"
affects: [02-15, 02-26, 02-27, 02-28]

actuals:
  tokens: 7714
  tasks: 2
  commits: 5
commits: 5
plan_head_before: 4753b25aaa93c6a1ab66bd731adebec6a4443ca6
plan_head_after: 6c31cc5edf1b6be3e27344a814a5c031b270f49d

tech-stack:
  added: []
  patterns:
    - "Merge rules are pure functions. Each test changes one thing in a good sample and expects the exact texts"
    - "What cannot be read is refused, never passed"

key-files:
  created:
    - tools/merge/merge-rules.mjs
    - tools/merge/merge-rules.test.mjs
  modified: []

key-decisions:
  - "An old-style status with the name of a required check is refused, like a check of another app with that name"
  - "A check run that cannot be placed in a workflow run is kept, so a newer one never hides it"
  - "A comment that is never closed hides the ticked lines after it, but never an open box"
  - "The three Dependabot lines must match to the letter: a capital X or a trailing space is refused"

patterns-established:
  - "Text from GitHub goes through JSON.stringify before it is part of a message"

requirements-completed: []

coverage:
  - id: D1
    description: "A required check that is missing, failed, skipped, still running, too old, from another app, event or workflow file stops the merge, as does any other red or unfinished check"
    requirement: "GATE-03"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-rules.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "An open, missing or hidden box stops the merge. Only a real Dependabot pull request may use the three lines, and only at the start of its text"
    requirement: "GATE-03"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-rules.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The rules fit the answers GitHub really gives"
    requirement: "GATE-03"
    verification: []
    human_judgment: true
    rationale: "Tested on made-up samples only. GitHub was not called. Plans 15, 27 and 28 see the real answers"

duration: 6min
completed: 2026-12-24
---

# Phase 02 Plan 11: Merge rules Summary

**Every refusal of the merge script about checks, branch, checklist and author is now a plain function with its own test.**

## Performance

- **Duration:** about 6 minutes
- **Started:** 2026-12-24T22:00:21Z
- **Completed:** 2026-12-24T22:05:43Z
- **Tasks:** 2 of 2
- **Files modified:** 2 (both new)

## Accomplishments

- `newestChecks` counts only the newest run of each workflow. For checks without a run, it counts the newest of each app and name.
- `stateRefusals` covers refusals 1 to 8, in that order. The order in which GitHub lists the checks changes nothing.
- `textRefusals` covers refusals 9 to 11, for the seven template lines and the three Dependabot lines.
- There is no option, environment name or list of exceptions that skips a refusal. The file imports nothing.

## Refusals and their tests

All are in `tools/merge/merge-rules.test.mjs`.

| Refusal | Test name starts with |
|---|---|
| 1 | `1: a pull request that is not open` |
| 2 | `2: a missing required check` |
| 3 | `3: a required check from another app` |
| 4 | `4: a required check that did not end with success` |
| 5 | `5: any other check`, `5: an old-style status`, `a red check of another app` |
| 6 | `6: a check that has not finished` |
| 7 | `7: a required check may have finished`, `7: a required check without a usable finish time` |
| 8 | `8: a branch that is behind main` |
| 9 | `9: a text without any box`, `9: one box that is not ticked` |
| 10 | `10: each of the seven template lines`, `10: a different start`, `10: a line in a hidden comment` |
| 11 | `11: each of the three short lines`, `11: the three lines must be exact`, `11: the three lines further down` |

Refusals 12 to 15 belong to plan 15.

## Task Commits

1. **Task 1: Refusals about the state and the checks** - `4358b42` (test), `027a4ea` (test), `f2d84c8` (feat)
2. **Task 2: Refusals about the text and the author** - `ffc055a` (test), `6c31cc5` (feat)

## TDD Gate Compliance

Both tasks have a failing test commit before the code commit.

| Task | RED run | Verdict | GREEN run |
|---|---|---|---|
| 1 | 21 tests, 19 failed | `RED_EVIDENCE_OK` | 21 of 21 passed |
| 2 | 40 tests, 16 failed | `RED_EVIDENCE_OK` | 40 of 40 passed |

Each RED run used a stand-in module that returned nothing, so the tests failed on their assertions and not on the import. The stand-ins were never committed, so the two RED commits fail on the import when checked out alone. No refactor commit was needed.

## Checks run

- `node --test "tools/merge/merge-rules.test.mjs"`: tests 40, pass 40, fail 0, skipped 0.
- `node --test "tools/**/*.test.mjs"`: tests 613, pass 613, fail 0, skipped 0. The busy check was clear first.
- A search of `merge-rules.mjs` for environment, arguments, imports, branch name, title, login, allow, skip and except found nothing.
- The commit hook and both secret scans passed on each commit.

## Not proven yet

No call to GitHub was made. These rest on the research and on made-up samples:

- The workflow path of a run ends in `/actions/workflows/<file>`.
- The id of the Dependabot bot in GraphQL is 49699333, as it is in REST.
- GitHub's own code scanning check comes without a workflow run.
- When failed jobs are run again, GitHub lists only the newest attempt. If it lists both, the old red one still refuses, and a new commit is needed.

If one of the first two is wrong, the script refuses too much, never too little. CI has not run these tests, because nothing is pushed.

## For plan 15

`readPull` must hand on the GraphQL fields as they are. The research query lists the check runs only, so it also needs:

- `__typename` on each context and on the author.
- `... on StatusContext { context state }`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] One test row changed two things**
- **Found during:** Task 1
- **Issue:** The row for a wrong workflow file moved `hygiene` into another run, so `gate result` went missing too.
- **Fix:** The row now adds a second job named `hygiene` in `ci.yml`.
- **Files modified:** `tools/merge/merge-rules.test.mjs`
- **Committed in:** `027a4ea`

---

**Total deviations:** 1 auto-fixed (test only).
**Impact on plan:** None on the rules.

## Proposals for the owner (not built)

- A ticked checklist line inside a code block still counts. It could be left out.
- `JSON.stringify` leaves a few rare control characters as they are. Plan 15 shows titles from GitHub, and could escape those too.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

Plan 15 can add the reading, the question and the merge. Plan 28 adds `codeql result` to `requiredChecks`.

GATE-03 and GATE-05 stay open, because plans 15, 26 and 28 also cover them.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*

## Self-Check: PASSED

The three files are present, and the five commits are on this branch.
