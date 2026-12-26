---
phase: 02-extra-gates
plan: "31"
subsystem: infra
tags: [merge-script, dependabot, merge-rules, pull-requests, repo-settings, node-test, gh-api]
created: "2026-12-25T20:57:33-06:00"
updated: "2026-12-25T20:58:37-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The merge script and its rules as of Plans 02-29 and 02-30, and `--update-rule` of Plan 02-16"
provides:
  - "The three short lines count only when every commit of a Dependabot pull request is its own (D-210)"
  - "The merge script refuses rule files that differ from those on `main` (D-211)"
  - "The merge script refuses a last commit that another open pull request also has (D-214)"
  - "`--update-rule` shows each setting that only GitHub's rule has"
affects: ["02-36", "02-26", "02-27"]

actuals:
  tokens: 13420
  tasks: 4
  commits: 12

commits: 12
plan_head_before: 23c72bc44fac920f8e6d64228cfefd8c2109c80b
plan_head_after: f8acd5a2b5690c160d305cdfba7e3dff323cf03a

tech-stack:
  added: []
  patterns:
    - "What the merge script shows and what it judges come from one function"
    - "A test walks the imports, so the list of compared rule files cannot fall behind"

key-files:
  created: []
  modified:
    - tools/merge/merge-rules.mjs
    - tools/merge/merge-rules.test.mjs
    - tools/merge/merge-pull-request.mjs
    - tools/merge/merge-pull-request.test.mjs
    - tools/repo-settings/repo-settings.mjs
    - tools/repo-settings/repo-settings.test.mjs

key-decisions:
  - "This pull request must be in the list of open ones only while it is open. A closed one is refused with 1, as before"
  - "`--update-rule` hides any id inside a setting that only GitHub has"

requirements-completed: []

coverage:
  - id: D1
    description: "A commit of someone else, or a doubt, asks for all seven boxes on a Dependabot pull request (D-210)"
    requirement: "GATE-03"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-rules.test.mjs tools/merge/merge-pull-request.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Rule files that differ from those on main are refused at both readings (D-211)"
    requirement: "GATE-04"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-pull-request.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A last commit shared by two open pull requests is refused at both readings (D-214)"
    requirement: "GATE-03"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-rules.test.mjs tools/merge/merge-pull-request.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "--update-rule shows each setting that only GitHub has, before the question"
    requirement: "GATE-05"
    verification:
      - kind: unit
        ref: "node --test tools/repo-settings/repo-settings.test.mjs"
        status: pass
    human_judgment: false
  - id: D5
    description: "The new readings fit what GitHub really answers"
    verification: []
    human_judgment: true
    rationale: "Only stand-ins were used. The first real run of the merge script is in Plans 26 and 27"

duration: 10min
completed: 2026-12-25
status: complete
---

# Phase 2 Plan 31: Whose commits, and which merge rules Summary

**The merge script now asks for seven boxes when a Dependabot pull request holds other work, refuses rule files that differ from `main` and a shared last commit, and the rule update shows what only GitHub has**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-26T02:47:27Z
- **Completed:** 2026-12-26T02:57:33Z
- **Tasks:** 4
- **Files modified:** 6

## Accomplishments

- A commit counts as Dependabot's own only with its author id, GitHub as committer and a valid signature. From 250 commits on, or with a list that does not end with the checked commit, the script is not sure and asks for seven boxes.
- The script compares its four rule files byte for byte with `main`, at both readings. While `main` has no merge script, it compares them with the files of the checked commit, and says so.
- It reads every page of the open pull requests, at both readings, and refuses when another one has the same last commit. It shows numbers only.
- `--update-rule` prints one `only on GitHub:` line for each such setting. What it asks and what it sends stay the same.

## What you should know

- **Run the merge script from an up to date `main`:** `git switch main`, `git pull`, then the script. The comparison finds changed rule files and an old checkout. It runs inside the checked-out script, so it cannot stop a branch that changes the script itself.
- **For the Phase 2 pull request only:** `main` has no merge script yet, so have the last commit of that pull request checked out when you run it.
- **Dependabot and three boxes:** the button "Update branch" on GitHub adds a commit of yours, and then all seven boxes are needed. The comment `@dependabot rebase` keeps it at three.
- **In Plan 27:** `--update-rule` will likely print `only on GitHub:` lines. They name settings that the planned file does not have. Read them before you type yes.

## Task Commits

1. **Task 1: Three boxes only for Dependabot's own commits** - `e44156c`, `2c35df7` (test), `e14bc5b` (fix)
2. **Task 2: The script refuses rule files that differ from main** - `d992ca5`, `6703413` (test), `929c905` (fix)
3. **Task 3: The rule update shows what only GitHub has** - `2a9efb8` (test), `1e5d3ef` (fix)
4. **Task 4: A last commit that two open pull requests share** - `9c64e95` (test), `d504b74` (fix)
5. **Line width** - `b89edc6`, `f8acd5a` (style)

## TDD Gate Compliance

Each test commit comes before its fix, and each red run was seen before the code.

| Red run | Target test | Why it failed | Verdict |
|---|---|---|---|
| Task 1: 14 of 170 failed | all refusals are judged with the commits that were read | a foreign commit gave no refusal | `RED_EVIDENCE_OK` |
| Task 2: 20 of 188 failed | a rule file that differs from main is refused with 1 | the script merged | `RED_EVIDENCE_OK` |
| Task 3: 5 of 101 failed | each setting that only GitHub has is shown | no line was printed | `RED_EVIDENCE_OK` |
| Task 4: 16 of 204 failed | a shared last commit is refused | the script merged | `RED_EVIDENCE_OK` |

One thing was done late. The classifier was run after all four tasks, not before each fix. Each test commit was extracted into the scratchpad and run again for it. The counts above are from the first runs. The classifier takes one test file, so its records hold the failures of that file only.

Some tests failed with "is not a function", for the new exports. Each target test above failed on an assertion.

## Checks

| Check | Result |
|---|---|
| `node --test "tools/merge/*.test.mjs" "tools/repo-settings/*.test.mjs"` | 305 pass, 0 fail, 0 skipped |
| `node --test "tools/gates/project-settings.test.mjs" "tools/merge/merge-rules.test.mjs"` | 77 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | 1246 pass, 0 fail, 0 skipped |
| `node tools/gates/workflow-rules.mjs` | exit 0 |

The busy check before the wide run showed no listener on our ports and only idle editor helpers.

The merge script and `repo-settings.mjs` were not run against GitHub. No setting of GitHub changed, and no package was added. The working copies of the four rule files have the same bytes as the committed ones.

## Files Created/Modified

- `tools/merge/merge-rules.mjs` - `commitsByOthers`, `rulesRefusals` and the refusal for a shared commit
- `tools/merge/merge-pull-request.mjs` - `ruleFiles`, `ownFile`, and the readings from GitHub
- `tools/repo-settings/repo-settings.mjs` - the `only on GitHub:` lines
- The test file of each

## Decisions Made

No ruling was needed. The two points under `key-decisions` are named below.

## Deviations from Plan

**1. [Rule 1 - Bug] A closed pull request is not looked for in the list of open ones**
- **Found during:** Task 4
- **Issue:** The plan says a list without this pull request ends with 2. GitHub leaves a closed or merged one out of that list. Taken literally, such a pull request would end with "could not run" instead of the refusal that says it is closed.
- **Fix:** The list must hold this pull request only while it is open. A closed one is refused with 1, as before. It cannot be merged either way.
- **Committed in:** `d504b74`

**2. [Rule 2 - Missing critical] No id in the new lines of `--update-rule`**
- **Found during:** Task 3
- **Issue:** A setting that only GitHub has can hold an id, for example of a team. The plan asks for the real value and also forbids printing an id.
- **Fix:** The value of each `id` field reads `(not shown)`. A setting name that is not one plain word is quoted.
- **Committed in:** `1e5d3ef`

**3. [Rule 2 - Missing critical] The real reader of the local files is tested**
- **Found during:** Task 2
- **Issue:** The reader sat in the start block, where no test reaches it. A wrong path would end every real run with 2.
- **Fix:** It is the export `ownFile`, with a test.
- **Committed in:** `6703413`, `929c905`

**4. Test changes that the plan did not name**
- Two tests on hidden characters use commits of others, so they now tick all seven boxes. Their checks did not change.
- One case of my own red test of Task 1 was wrong. It asked pure Dependabot commits to pass with seven boxes and without the three lines. Corrected in `2c35df7`.

**5. Wording the plan did not give**
- For a `main` with no merge script, a file that differs from the commit is refused with "Check out that commit, and run this script again".
- With several pull requests on one commit, the refusal says "Other open pull requests have ... Close them".

**Total deviations:** 1 bug, 2 missing pieces, test and wording details.
**Impact on plan:** Nothing is let through that the plan would refuse.

## Issues Encountered

None.

## Next Phase Readiness

Plan 36 is next, then Plans 26 and 27.

GitHub's real answers for the folder, the files, the committer of a Dependabot commit and the list of open pull requests are not tried yet.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*

## Self-Check: PASSED

The six changed files and the summary exist, and the twelve commits are in the branch.
