---
phase: 01-core-gates
plan: "04"
subsystem: testing
tags: [ci-gates, conventional-commits, coverage, cobertura, client-layout, github-actions, node-test]

requires:
  - phase: 01-core-gates
    provides: "Commit hook with secret and private details checks (01-01); server tests that coverage can measure (01-02)"
provides:
  - "tools/gates/commit-titles.mjs: Conventional Commit check of the pull request title and every commit title"
  - "tools/gates/coverage.mjs <folder>: server coverage limits of 90 percent of lines and 85 percent of branches"
  - "tools/gates/client-layout.mjs: client folders, one stylesheet, tests beside their files, TypeScript only"
  - "tools/gates/workflow-rules.mjs: action pins, image digests, permissions and the needs list of gate result"
affects: [01-09 (client folders), 01-11 (coverage run), 01-12 (CI calls all four), 01-14 (trial failures)]

actuals:
  tokens: 13445
  tasks: 3
  commits: 7
plan_head_before: bc9433620b85a778796c80694249c584e7f36143
plan_head_after: 4899aa23c04c4483c67e9803e7d6ed3d024a9b46

tech-stack:
  added: []
  patterns:
    - "Every gate exits 0 when clean, 1 on a finding and 2 when it cannot run; coverage also uses 2 for a report it cannot judge"
    - "Text from a workflow file or a title is printed in quotes, so it cannot act as a command in the CI log"
    - "A reader with no parser library fails on any shape it does not know"

key-files:
  created:
    - tools/gates/commit-titles.mjs
    - tools/gates/commit-titles.test.mjs
    - tools/gates/coverage.mjs
    - tools/gates/coverage.test.mjs
    - tools/gates/client-layout.mjs
    - tools/gates/client-layout.test.mjs
    - tools/gates/workflow-rules.mjs
    - tools/gates/workflow-rules.test.mjs
  modified: []

key-decisions:
  - "The title check needs both commit ids. A PR_TITLE that is set but empty fails, so a push must not set it."
  - "The title check reads every commit in the range, merge commits too, as the plan says. Whether to skip merge commits is open."
  - "The workflow gate also refuses read-all or write-all on a job, and a folder with no ci.yml. The owner has not ruled on this."
  - "The layout gate treats .mjs and .cjs like .js, .sass like .scss, and .spec like .test. The owner has not ruled on this."
  - "A coverage report with lines but no branch points passes the branch limit and prints 0 of 0."

patterns-established:
  - "Coverage limits are compared by whole counts, and the printed percent is rounded down"
  - "Test samples of workflows are text in the test file, never files in the repo"

requirements-completed: [TEST-06, WEB-02, WEB-03, CI-04, CI-06, CI-08, SUP-01]

coverage:
  - id: D1
    description: "A commit or pull request title that is not a Conventional Commit fails, and no title text is run"
    requirement: "CI-08"
    verification:
      - kind: integration
        ref: "tools/gates/commit-titles.test.mjs (13 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Server coverage under 90 percent of lines or 85 percent of branches fails, and so does a report that is empty, missing, doubled or without the server"
    requirement: "TEST-06"
    verification:
      - kind: integration
        ref: "tools/gates/coverage.test.mjs (13 pass, 0 fail, 0 skipped)"
        status: pass
      - kind: manual_procedural
        ref: "coverage.mjs on a real coverlet report: 49 of 49 lines, 7 of 8 branches, the same as the report totals"
        status: pass
    human_judgment: false
  - id: D3
    description: "A client file outside the agreed folders, a second stylesheet, a JavaScript file or a test away from its file fails"
    requirement: "WEB-02"
    verification:
      - kind: unit
        ref: "tools/gates/client-layout.test.mjs (14 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A loose pin, an unapproved action, an image without a digest, wide permissions, a forgotten job or an unreadable shape fails"
    requirement: "SUP-01"
    verification:
      - kind: integration
        ref: "tools/gates/workflow-rules.test.mjs (23 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D5
    description: "No script reads the private design folder, and title text reaches git or the shell only as data"
    verification: []
    human_judgment: true
    rationale: "The plan marks both prohibitions as judged by a person. The folder list is written in the script, and git runs with an argument list."

duration: 7min
completed: 2026-12-23
status: complete
created: "2026-12-23T03:55:00-06:00"
updated: "2026-12-23T03:55:00-06:00"
---

# Phase 1 Plan 04: Repo gates Summary

**Four dependency-free Node gates, written test first: commit titles, server coverage, client folders and workflow rules. CI does not call them yet.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-23T09:47:43Z
- **Completed:** 2026-12-23T09:54:28Z
- **Tasks:** 3 of 3
- **Files:** 8 created

## Accomplishments

- Each rule has a sample that breaks it and a test that expects the failure.
- The whole git history passes the title check.
- The coverage gate reads the report that coverlet really writes, and its counts match the report totals.
- The workflow gate passes the sample workflows in the phase research, and names a job that is left out of `needs`.
- No package was added.

## Task Commits

1. **Task 1: commit title gate and coverage gate**
   - `b0efd09` (test)
   - `4035609` (feat)
2. **Task 2: client folder, CSS and test position gate**
   - `766ac04` (test)
   - `ea661f8` (feat)
3. **Task 3: workflow gate**
   - `3b2c946` (test)
   - `fd9c9c4` (test): keys that GitHub could read in another letter case
   - `4899aa2` (feat)

## TDD Gate Compliance

Every `feat` commit follows its `test` commit. Each test run below was made against a stand-in that judged nothing, and the classifier returned `RED_EVIDENCE_OK` each time.

| Tests | Before the code | Target that failed on its assertion | After |
|---|---|---|---|
| Commit titles | 13 fail | any other title fails | 13 pass |
| Coverage | 12 fail, 1 pass | one line less than the limit fails | 13 pass |
| Client layout | 10 fail, 4 pass | a second CSS file is refused wherever it is | 14 pass |
| Workflow rules | 19 fail, 3 pass | a job left out of needs is refused and named | 22 pass |
| Workflow keys (added after) | 1 fail, 22 pass | a key or an indent that GitHub could read in another way | 23 pass |

The passes before the code were cases that expect no finding. The last row was run against the first real version, not a stand-in.

## Verification

```
$ node --test "tools/gates/commit-titles.test.mjs" "tools/gates/coverage.test.mjs"
tests 26, pass 26, fail 0, skipped 0
$ BASE_SHA=<all zeros> HEAD_SHA="$(git rev-parse HEAD)" node tools/gates/commit-titles.mjs
checked 33 commit titles   (exit 0)
$ node --test "tools/gates/client-layout.test.mjs"
tests 14, pass 14, fail 0, skipped 0
folders listed in client-layout.mjs: 18
$ node --test "tools/gates/workflow-rules.test.mjs"
tests 23, pass 23, fail 0, skipped 0
$ node --test "tools/**/*.test.mjs"
tests 103, pass 103, fail 0, skipped 0   (exit 0)
$ node tools/gates/private-details.mjs --history
(no output, exit 0)
```

The busy check ran before the coverage run and before the full script run. Both times only an idle editor helper was running.

## Decisions Made

See `key-decisions` above. No new owner ruling was made.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] The workflow gate could pass without doing its job**
- **Found during:** Task 3
- **Issue:** A folder with no `ci.yml` skipped all `gate result` rules. A job could ask for `write-all`. A key in another letter case, or an indent made of other blank characters, could be read here in one way and by GitHub in another.
- **Fix:** Each of these is now a finding, with a test.
- **Files:** `tools/gates/workflow-rules.mjs` and its test
- **Commits:** `fd9c9c4`, `4899aa2`

**2. [Rule 2 - Missing Critical] The other gates could pass by checking nothing**
- **Found during:** Tasks 1 and 2
- **Issue:** The plan does not say what happens when an input is missing or has a near twin.
- **Fix:** The title check fails without both commit ids, and refuses anything that is not a full commit id. The layout gate also covers `.mjs`, `.cjs`, `.sass` and `.spec` files.
- **Files:** `tools/gates/commit-titles.mjs`, `tools/gates/client-layout.mjs` and their tests
- **Commits:** `4035609`, `ea661f8`

### One extra test commit

Task 3 has two test commits, because a gap found on review got its failing test before the fix.

---

**Total deviations:** 2 auto-fixed (both missing checks), 1 extra commit
**Impact on plan:** Stricter than the plan in the points above. No new file beyond the eight planned.

## Issues Encountered

None.

## Open findings

2 new open findings, tracked privately (D-45). The owner has not ruled on them.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- **Plan 09:** the layout gate fails on the starter client until it is converted, as planned. It also refuses `src/vite-env.d.ts`, the file Vite usually adds, so those types must come another way.
- **Plan 11:** coverlet names its report `coverage.cobertura.<time>.xml`. The results folder must hold exactly one.
- **Plan 12:** give the title check full history and both full commit ids. On a push, unset `PR_TITLE` instead of leaving it empty.
- **Plan 12:** workflow files must keep to the shape the gate reads: two-space indents, lists indented under their key, no quoted keys, no anchors, and `# v1.2.3` after each pinned action.
- **Open for the owner:** the title check also reads merge commits, so updating a pull request branch with a merge would fail it.

## Self-Check: PASSED

The 8 files exist, and the 7 commits are ancestors of HEAD.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*
