---
phase: 02-extra-gates
plan: "15"
subsystem: testing
tags: [merge, gate, gh, graphql, terminal]
status: complete
created: "2026-12-24T16:43:01-06:00"
updated: "2026-12-24T16:43:01-06:00"

requires:
  - phase: 02-extra-gates
    provides: "`refusals` and `newestChecks` from `tools/merge/merge-rules.mjs` (plan 11)"
provides:
  - "`node tools/merge/merge-pull-request.mjs <number>`: show, ask, read again and squash the checked commit"
  - "`readPull(gh, repo, number)`: what `refusals` takes, plus the commits. It only reads"
  - "A test for each of refusals 12 to 15 (GATE-05)"
affects: [02-26, 02-27, 02-28]

actuals:
  tokens: 10024
  tasks: 2
  commits: 5
commits: 5
plan_head_before: 76f814b64154876adcf30fa9875bc776a8b960e0
plan_head_after: 1de2028c073d73e66deaa29e3347d4de37720965

tech-stack:
  added: []
  patterns:
    - "GitHub, the question, the terminal mark, the clock and the merge are passed in, so no test can wait or merge"
    - "A GitHub answer is checked field by field. An unknown shape ends with 2"
    - "Every printed line has control characters and line separators escaped"

key-files:
  created:
    - tools/merge/merge-pull-request.mjs
    - tools/merge/merge-pull-request.test.mjs
  modified: []

key-decisions:
  - "Without a terminal the script still reads and shows the pull request, then ends with 2 and asks nothing"
  - "The commits come from GitHub's REST list, because the research checked the bot's account id there"
  - "The merge call is pinned to github.com, the host that was read"
  - "The checks read must belong to the head commit, or the script ends with 2"

patterns-established:
  - "A call that changes GitHub has its own small function: argument list, new empty folder, no input, time limit"

requirements-completed: []

coverage:
  - id: D1
    description: "A pull request is read with every page of checks and commits, and an answer that is not fully understood ends with 2"
    requirement: "GATE-05"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-pull-request.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "One question for the pull request number, then a second read, then a squash of exactly the checked commit. No option skips it"
    requirement: "GATE-04"
    verification:
      - kind: unit
        ref: "node --test tools/merge/merge-pull-request.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The owner merges a real pull request at a terminal"
    requirement: "GATE-02"
    verification: []
    human_judgment: true
    rationale: "No real merge was made and no test uses a terminal. The first real merge is the owner's, in plan 26"

duration: 7min
completed: 2026-12-24
---

# Phase 02 Plan 15: The merge command Summary

**One command now shows a pull request, asks for its number at a terminal, reads it again and squashes exactly the commit that was checked.**

## Performance

- **Duration:** about 7 minutes after the reading
- **Started:** 2026-12-24T22:36:02Z
- **Completed:** 2026-12-24T22:43:01Z
- **Tasks:** 2 of 2
- **Files modified:** 2 (both new)

## Accomplishments

- `readPull` makes one GraphQL query for the pull request and its checks, a comparison with `main`, and the list of commits.
- The command shows the title, the full commit id and the newest checks with result and time. Older runs of the same workflow are not listed.
- For Dependabot it lists each commit by someone else, with its title in quotes.
- The merge call is `gh pr merge <number> --squash --match-head-commit <commit> --repo <owner/repo>`. It has no admin or automatic option.
- Exit codes are 0 merged, 1 refused and 2 could not run. There is no option of any kind.

## Refusals and their tests

Refusals 1 to 11 are in `tools/merge/merge-rules.test.mjs`. Refusals 12 to 15 are in `tools/merge/merge-pull-request.test.mjs`.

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
| 12 | `a session that is not at a terminal`, `12: without a terminal a pull request with refusals` |
| 13 | `13:` another number, an empty answer, a space, a yes, a closed input, an aborted question |
| 14 | `14: another commit at the second read`, `14: ... while the question was open`, `14: the age of the checks` |
| 15 | `15:` one test for each unclear answer, three through the real `gh` client, and one for the second read |

## Task Commits

1. **Task 1: Read the pull request and refuse what is unclear** - `807a30c` (test), `8e5a169` (feat)
2. **Task 2: Show, ask, read again and merge** - `ce68b8e` (test), `4c52d80` (test), `1de2028` (feat)

## TDD Gate Compliance

Both tasks have a failing test commit before the code commit.

| Task | RED run | Verdict | GREEN run |
|---|---|---|---|
| 1 | 66 tests, 65 failed | `RED_EVIDENCE_OK` | 106 of 106 passed (merge folder) |
| 2 | 97 tests, 29 failed | `RED_EVIDENCE_OK` | 137 of 137 passed (merge folder) |

- Each RED run used a stand-in that did nothing, as in plan 11. The stand-ins were never committed, so the two RED commits fail on the import when checked out alone.
- The target tests failed on their assertions: exit `0 !== 1` for task 1, and exit `2 !== 0` for task 2.
- No refactor commit was needed.

## Checks run

- `node --test "tools/merge/**/*.test.mjs"`: tests 137, pass 137, fail 0, skipped 0.
- `node --test "tools/**/*.test.mjs"`: exit 0, tests 747, pass 747, fail 0, skipped 0. The busy check was clear first.
- One real run from a shell that is not a terminal: GitHub accepted the query, the script showed a merged pull request, refused it, asked nothing and ended with 2.
- A search of the script for `--admin` and `--auto` found nothing.
- The commit hook and both secret scans passed on each commit. No test reached the real `gh`.

## What the real run proved

- GitHub accepts the query, and the answer has the expected shape.
- The required checks are recognised by their app and workflow file. This confirms the first assumption of plan 11.

## Not proven yet

- No real merge was made. `gh pr merge` was tested with a stand-in only. The first real one is in plan 26.
- The question at a real terminal has no test. How Node ends a question on closed input was probed with streams in memory.
- The real run did not meet a second page, an old-style status, GitHub's code scanning check, an open pull request or a Dependabot pull request.
- GitHub lists at most 250 commits of a pull request. The script does not say when the list is cut.
- CI has not run these tests, because nothing is pushed.

## Characters that are left unchanged

Line breaks, all control characters (including DEL and the range U+0080 to U+009F), U+2028, U+2029 and lone surrogates are escaped. These stay as they are, and the wider question is open for the owner:

- Direction marks and overrides, such as U+061C, U+200E, U+200F, U+202A to U+202E and U+2066 to U+2069.
- Characters that cannot be seen, such as U+00AD, U+200B to U+200D, U+2060, U+FEFF and tag characters.
- Unusual spaces, such as U+00A0 and U+3000.
- Look-alike letters, combining marks, emoji and private-use characters.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] The checks must be those of the head commit**
- **Found during:** Task 1
- **Issue:** The checks are read from the last commit of the list. A push during the read could give the checks of one commit and the id of another.
- **Fix:** The script ends with 2 unless both ids match, also from page to page.
- **Files modified:** `tools/merge/merge-pull-request.mjs`
- **Committed in:** `8e5a169`

**2. [Rule 2 - Missing critical] The merge goes to the host that was read**
- **Found during:** Task 2
- **Issue:** `gh pr merge --repo owner/name` follows a `GH_HOST` setting, but the reads are fixed to github.com.
- **Fix:** The merge process gets `GH_HOST=github.com`, for that one process only. The argument list is as planned.
- **Files modified:** `tools/merge/merge-pull-request.mjs`
- **Committed in:** `1de2028`

**3. [Rule 1 - Bug] Two faults in the new tests**
- **Found during:** Task 2
- **Issue:** A failing test copied raw control characters into the report, so the RED record could not be read. One no-terminal case passed `undefined`, which the helper turned into `true`.
- **Fix:** The message is now encoded, and the case passes `null`.
- **Files modified:** `tools/merge/merge-pull-request.test.mjs`
- **Committed in:** `ce68b8e`, `4c52d80`

---

**Total deviations:** 3 auto-fixed.
**Impact on plan:** No new option and no change to `merge-rules.mjs` or `repo-settings.mjs`.

Small additions for the display and for plan 28: the time of an old-style status is read, and `readPull` also returns the time of the reading.

## Proposals for the owner (not built)

- A title changed while the question is open is not refused. GitHub may use the new title for the squash commit. The script could refuse when the title differs at the second read.
- The terminal could be checked before anything is read. Today a session can look at a pull request, but cannot merge it.
- `mergeStateStatus` is read, as the research lists it, but no rule uses it.

## Issues Encountered

None besides the test faults above.

## User Setup Required

None. The command needs `gh`, signed in.

## Next Phase Readiness

Plan 26 can use the command for the first real merge. Plan 28 can call `refusals` on `readPull` and add `codeql result` to `requiredChecks`.

GATE-02, GATE-04 and GATE-05 stay open, because plan 26 also covers them.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*

## Self-Check: PASSED

The three files are present, and the five commits are on this branch.
