---
phase: 02-extra-gates
plan: "30"
subsystem: infra
tags: [node, merge-script, github, graphql, node-test]
created: "2026-12-25T20:21:28-06:00"
updated: "2026-12-25T20:22:23-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The merge rules and the merge script with their stand-ins for gh"
provides:
  - "The 7-day limit counts for every check in the newest run of `ci.yml`, `hygiene.yml` and `codeql.yml`"
  - "The merge script shows the line `Merges as:` and passes that title to `gh` with an empty message"
  - "A later page without checks ends the merge script with 2"
affects: ["02-31", "02-26", "02-27"]

actuals:
  tokens: 5488
  tasks: 3
  commits: 6

commits: 6
plan_head_before: 38ff3ffb80981b4fe903c82730724797c0de9bc8
plan_head_after: 24b4d991fe8368e999db92f86c21f3d72554c607

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - tools/merge/merge-rules.mjs
    - tools/merge/merge-rules.test.mjs
    - tools/merge/merge-pull-request.mjs
    - tools/merge/merge-pull-request.test.mjs

key-decisions:
  - "A later page with an empty list of checks stops the script too, not only a later page that says there are none"

requirements-completed: []

coverage:
  - id: D1
    description: "Every finished check in the newest run of the three workflow files may be 7 days old at most, and a refusal names the check and its time (D-208)"
    requirement: "GATE-03"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-rules.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The script shows the title of the merge before it asks, and hands exactly that title and an empty message to gh (D-209)"
    requirement: "GATE-02"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-pull-request.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A later page of checks without any checks ends with 2, and the query no longer asks for mergeStateStatus or isRequired"
    requirement: "GATE-03"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-pull-request.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "On GitHub the merged commit carries the shown title and no message"
    requirement: "GATE-02"
    verification: []
    human_judgment: true
    rationale: "Not run against GitHub. Only the owner runs the merge script (D-118)."

duration: 3min
completed: 2026-12-25
status: complete
---

# Phase 2 Plan 30: Fresh checks and the shown title in the merge script Summary

**The merge script holds every check of the needed runs to 7 days, merges under the title it showed with an empty message, and stops when a later page of checks comes back empty**

## Performance

- **Duration:** 3 min, measured from after the reading
- **Started:** 2026-12-25T20:18:32-06:00
- **Completed:** 2026-12-25T20:21:28-06:00
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- A finished check in the newest run of `ci.yml`, `hygiene.yml` or `codeql.yml` is refused when it is more than 7 days old, has no readable finish time or has one in the future. The texts for the three required checks are unchanged.
- The script shows `Merges as: "<title> (#<number>)"` before it asks. `gh pr merge` gets that title as `--subject` and an empty `--body`.
- A later page of checks without any checks ends the script with 2.
- The query no longer asks for `mergeStateStatus` or `isRequired`.

## Task Commits

1. **Task 1: Every check of a needed run has to be fresh** - `a1d65b4` (test), `aeeb6d7` (fix)
2. **Task 2: The merge carries the title that was shown** - `840c3f1` (test), `43175b8` (fix)
3. **Task 3: The reader loses no page and asks for nothing it does not use** - `5d66d95` (test), `24b4d99` (fix)

## TDD evidence

| Task | Failing run | Passing run |
|------|-------------|-------------|
| 1 | 51 tests, 4 fail | 51 tests, 51 pass |
| 2 | 106 tests, 7 fail | 106 tests, 106 pass |
| 3 | 107 tests, 47 fail | 158 tests in `tools/merge`, 158 pass |

The case of the lost page was run first, while the test samples still had the two fields, so that it could only fail for its own reason:

```
✖ 15: a second page that says there are no checks ends with 2
    actual: 0,
    expected: 2,
✖ 15: a second page with an empty list of checks ends with 2
    actual: 0,
    expected: 2,
ℹ tests 108
ℹ pass 106
ℹ fail 2
```

In Task 3 most of the 47 failures are the samples without the two fields, which the code of that moment still required.

`check tdd-red-evidence` answered `RED_EVIDENCE_OK` for one target test of each task. In each, the target ran and failed on its assertion for the planned behavior. The records are in `.gsd/tdd-evidence/02-30/`, outside git.

## Checks

- `node --test "tools/merge/*.test.mjs"`: 158 tests, 158 pass, 0 fail, 0 skipped. The same with the `no-skips` reporter of `ci.yml` ends with 0.
- `node --test "tools/gates/project-settings.test.mjs" "tools/merge/merge-rules.test.mjs"`: 66 tests, 66 pass.
- `grep -cE "mergeStateStatus|isRequired" tools/merge/merge-pull-request.mjs`: 0.
- `node tools/gates/workflow-rules.mjs`: ends with 0.
- The other script tests of `tools/` were not run. No file of theirs changed.

## Files Created/Modified

- `tools/merge/merge-rules.mjs` - the age rule for every check of a needed run
- `tools/merge/merge-pull-request.mjs` - the shown title of the merge, the stop at a lost page, a smaller query
- `tools/merge/merge-rules.test.mjs` - the cases of D-208
- `tools/merge/merge-pull-request.test.mjs` - the cases of D-209 and of the lost page

## Decisions Made

None by the owner. See the first deviation for one choice made while building.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] An empty list on a later page stops the script too**
- **Found during:** Task 3
- **Issue:** The action names only the answer "no checks at all". The must-have says a second page "without any checks" stops the script, and an empty list is also that.
- **Fix:** A later page with an empty list of checks ends with 2 as well, with its own test case.
- **Files modified:** tools/merge/merge-pull-request.mjs, tools/merge/merge-pull-request.test.mjs
- **Verification:** 158 of 158 tests pass
- **Committed in:** `5d66d95`, `24b4d99`

**2. [Rule 3 - Blocking] Two changes to the test file beyond the named ones**
- The test "another commit between two pages" now has one check on its second page. With an empty page it would stop for the empty list and no longer test the changed commit.
- The loop over the unclear answers takes an optional pattern for the error text. The two new cases use it, so they cannot pass for another reason.
- **Committed in:** `5d66d95`

**3. Order of the TDD evidence check**
- `check tdd-red-evidence` ran after the code commits, on fresh exports of the three test commits, not before each code change. The failing runs themselves were seen before each code change.

---

**Total deviations:** 3 (1 missing critical, 1 blocking, 1 process)
**Impact on plan:** No rule and no test is looser. No new package and no change on GitHub.

## Issues Encountered

None.

## Next Phase Readiness

- The query still asks for `startedAt` and `headRefName`, and no rule and no shown line uses them. The plan allows no other change to the query, so they stay. The task's aim "asks only for what its rules use" is therefore met for the two named fields only.
- After 7 days, running all jobs of a run again should give every check a new time. This was not tried on GitHub.
- The merge script was not run against GitHub.

## User Setup Required

None - no external service configuration required.

## Self-Check: PASSED

The four files are there, and the six commits are in the history of HEAD.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*
