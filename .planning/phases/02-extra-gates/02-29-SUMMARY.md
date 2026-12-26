---
phase: 02-extra-gates
plan: "29"
subsystem: testing
tags: [codeql, merge-rules, license-gates, node-test]

requires:
  - phase: 02-extra-gates
    provides: "The merge rules, the license gates and the first full CodeQL run"
provides:
  - "`withoutComments(text)`, the one place that takes comments out, used by four scripts"
  - "Merge rules that read what follows each of the two comment ends"
  - "The patterns behind the twelve CodeQL findings are gone from the code"
affects: ["02-26", "02-30", "02-31"]

actuals:
  tokens: 3829
  tasks: 3
  commits: 5

commits: 5
plan_head_before: cddb35edf5f733da384253b578ac8ecd630680b8
plan_head_after: 35af2eee0334158ae8eb686f14a142e73f347c0c

tech-stack:
  added: []
  patterns:
    - "Comments are taken out with a search for the start and the end, not with a pattern"

key-files:
  created:
    - tools/gates/comments.mjs
    - tools/gates/comments.test.mjs
  modified:
    - tools/gates/licenses.mjs
    - tools/gates/notices.mjs
    - tools/gates/runtime-packs.mjs
    - tools/merge/merge-rules.mjs
    - tools/merge/merge-rules.test.mjs
    - tools/merge/merge-pull-request.test.mjs
    - tools/gates/licenses.test.mjs
    - tools/gates/runtime-packs.test.mjs
    - tools/gates/package-age.test.mjs
    - tools/gates/package-content.test.mjs
    - tools/gates/dependency-review.test.mjs
    - tools/gates/scan-text.test.mjs
    - tools/hooks/pre-commit.test.mjs

key-decisions:
  - "Two gate tests copy the new helper into their test repo. Their checks did not change"

requirements-completed: []

coverage:
  - id: D1
    description: "One helper takes comments out, and the license check, the notices file and the runtime pack check use it"
    verification:
      - kind: unit
        ref: "node --test tools/gates/comments.test.mjs tools/gates/licenses.test.mjs tools/gates/notices.test.mjs tools/gates/runtime-packs.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "An open box behind either comment end stops a merge, and nothing passes that was refused before"
    requirement: "GATE-03"
    verification:
      - kind: unit
        ref: "node --test tools/merge/*.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Five test files replace every match and compare whole addresses"
    verification:
      - kind: unit
        ref: "node --test on the five files of Task 3"
        status: pass
    human_judgment: false
  - id: D4
    description: "CodeQL reports none of the twelve findings any more"
    verification: []
    human_judgment: true
    rationale: "CodeQL does not run on this PC. The next run on GitHub shows it (Plan 02-26)."

duration: 7min
completed: 2026-12-25
status: complete
created: "2026-12-25T19:52:23-06:00"
updated: "2026-12-25T19:52:23-06:00"
---

# Phase 02 Plan 29: The twelve CodeQL findings fixed in the code Summary

**One helper now takes comments out in four scripts, the merge rules read both comment ends, and the reported test lines say exactly what they mean. No finding was accepted or silenced (D-203).**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-25T19:45:20-06:00
- **Completed:** 2026-12-25T19:52:23-06:00
- **Tasks:** 3
- **Files:** 15

## Accomplishments

- `withoutComments(text)` in `tools/gates/comments.mjs` is the one place that takes comments out. It uses no pattern.
- The merge rules refuse an open box behind `-->` or `--!>`, whatever their order. A text without `--!>` gets the same refusals as before, word for word.
- Five test files hold none of the reported patterns. The address check is stricter than before.

## Task Commits

1. **Task 1: One helper takes comments out**
   - `a5b8092` test(02-29): expect one helper that takes comments out
   - `b72718b` fix(02-29): take comments out with one helper
2. **Task 2: The merge rules know both ends of a comment**
   - `7eb85d0` test(02-29): expect an open box behind each comment end
   - `55c838a` fix(02-29): read both ends of a comment in the merge rules
3. **Task 3: Five test files say what they mean**
   - `35af2ee` test(02-29): replace every match and compare whole addresses

## Failing runs before the code

**Task 1.** The helper did not exist yet. So the test was run once against a stand-in that gave every text back unchanged, to see it fail on its own check and not on a missing file. The stand-in was not committed. Result: `# pass 0`, `# fail 1`, `expected: 'ab'`. The evidence check said `RED_EVIDENCE_OK`.

**Task 2.** `node --test tools/merge/merge-rules.test.mjs` before the change of `behindDoubt`:

- `# tests 48`, `# pass 46`, `# fail 2`
- `not ok 44 - an open box behind each comment end is refused`, at the row "behind --!>"
- `not ok 45 - over all mixes of comment marks, nothing that was refused before passes`, at "a box behind --!> passes"
- The check for texts refused before stands first in test 45 and passed.
- Each row of test 44 was also run on its own. The 3 rows that are refused as before were refused. The 5 new rows were not.
- The evidence check said `RED_EVIDENCE_OK` for both tests.

**Task 3.** These lines were already green. To show that the new address check can fail, the expected address was changed once: `# fail 1`, `Expected values to be strictly deep-equal`. Then it was put back.

## Comparison with the old merge rules

The old `merge-rules.mjs` was taken from `b72718b` with `git show`, run beside the new one over 19,530 mixes in each way, and deleted.

| Way | Refused before | Refused now | Refused before but not now |
|-----|----------------|-------------|----------------------------|
| As in the test | 6030 | 8874 | 0 |
| Without the `$$` line | 5640 | 8484 | 0 |
| Behind a lone carriage return | 6030 | 8874 | 0 |
| All three | 17700 | 26232 | 0 |

The 16380 texts without `--!>` got the same refusal texts, 0 differed. A second run joined the parts with nothing between them and gave the same numbers.

## Checks

| Check | Result |
|-------|--------|
| Task 1: comments, licenses, notices and runtime pack tests | 116 tests, 116 pass, 0 fail, 0 skipped |
| Task 1: import of the helper in each of the three gates | 1 in each file |
| Task 2: `node --test "tools/merge/*.test.mjs"` | 151 tests, 151 pass, 0 fail, 0 skipped |
| Task 3: the five test files | 148 tests, 148 pass, 0 fail, 0 skipped |
| Task 3: count of the reported line in `package-age.test.mjs` | 0 |
| All gate, hook and merge tests | 935 tests, 935 pass, 0 fail, 0 skipped |
| `node tools/gates/workflow-rules.mjs` | ended with 0 |

The busy check before the wider run found only idle editor helpers and no listener on our ports.

## Decisions Made

None by the owner was needed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Two tests had to copy the new helper**

- **Found during:** Task 1
- **Issue:** `licenses.test.mjs` and `runtime-packs.test.mjs` each build a small repo from a fixed list of scripts. The command tests failed there, because the helper was missing (116 tests, 2 fail).
- **Fix:** Added `comments.mjs` to both lists. No check changed. This is why the plan's "pass unchanged" holds for the checks but not for these two lines.
- **Files modified:** tools/gates/licenses.test.mjs, tools/gates/runtime-packs.test.mjs
- **Committed in:** `b72718b`

### Small additions

- The row test of Task 2 has one row more than the plan lists. It covers "with its comments taken out" in step 3 of the action.
- The comparison test takes the text without its comments from the tested helper, which searches with `indexOf`. It does not copy any old pattern.

**Total deviations:** 1 auto-fixed (blocking).
**Impact on plan:** None on behavior.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Ready for Plan 02-32.
- CodeQL does not run on this PC. Whether all twelve findings are gone shows on the next run on GitHub. If one is still reported, it goes back to the owner (D-203, Plan 02-26).
- Plan 02-31 already names `comments.mjs` as one of the merge script's rule files (D-211).
- Nothing was pushed.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*

## Self-Check: PASSED

- FOUND: tools/gates/comments.mjs
- FOUND: tools/gates/comments.test.mjs
- FOUND: a5b8092
- FOUND: b72718b
- FOUND: 7eb85d0
- FOUND: 55c838a
- FOUND: 35af2ee
