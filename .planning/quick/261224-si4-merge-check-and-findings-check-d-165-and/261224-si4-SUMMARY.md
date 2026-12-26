---
phase: quick-261224-si4
plan: "01"
subsystem: infra
tags: [merge-script, pull-request-checklist, findings-gate, zap, codeql, unicode]
created: "2026-12-24T20:54:58-06:00"
updated: "2026-12-24T20:55:37-06:00"

requires:
  - phase: 02-extra-gates
    provides: the merge script, its rules and the findings check for ZAP and CodeQL
provides:
  - a tick counts only where GitHub surely shows a checkbox
  - hidden characters in printed lines show as escapes
  - a title that changed at the second read stops the merge
  - a ZAP report without a site and a CodeQL report of a failed run end with 2
  - a wrong accepted ZAP entry is refused
affects: [02-extra-gates, "plan 02-24", "plan 02-25"]

actuals:
  tokens: 4934
  tasks: 2
  commits: 6
commits: 6
plan_head_before: 46473f66f1268872d01dcfbbf5c169c7a2ea7425
plan_head_after: 0a247821af4292ee78cf131b0e6dbc45a19bdcdb

tech-stack:
  added: []
  patterns:
    - "When the script is not sure what GitHub shows, it refuses"

key-files:
  created: []
  modified:
    - tools/merge/merge-rules.mjs
    - tools/merge/merge-rules.test.mjs
    - tools/merge/merge-pull-request.mjs
    - tools/merge/merge-pull-request.test.mjs
    - tools/gates/findings.mjs
    - tools/gates/findings.test.mjs

key-decisions:
  - "After a doubtful line, a box right behind a comment end is still refused, as it was before (needed so that no gate is looser)"

requirements-completed: [GATE-02, GATE-03, GATE-04, GATE-05, CI-09, CI-10]

coverage:
  - id: D1
    description: "A tick in code, in a comment or in HTML does not count, and every open box is still refused"
    requirement: "GATE-02"
    verification:
      - kind: unit
        ref: "tools/merge/merge-rules.test.mjs#a tick that GitHub may not show as a box does not count"
        status: pass
      - kind: unit
        ref: "tools/merge/merge-rules.test.mjs#an open box in code, in HTML or behind comment marks is refused"
        status: pass
    human_judgment: false
  - id: D2
    description: "The ticked template passes, also filled in with proof below each line"
    requirement: "GATE-02"
    verification:
      - kind: unit
        ref: "tools/merge/merge-rules.test.mjs#a ticked checklist with proof, code or comments around it passes"
        status: pass
    human_judgment: false
  - id: D3
    description: "Hidden characters show as escapes, and a new title stops the merge"
    requirement: "GATE-04"
    verification:
      - kind: unit
        ref: "tools/merge/merge-pull-request.test.mjs#a title, a commit title and a check name show hidden characters as escapes"
        status: pass
      - kind: unit
        ref: "tools/merge/merge-pull-request.test.mjs#14: another title at the second read ends with 1"
        status: pass
    human_judgment: false
  - id: D4
    description: "A scan that reached nothing or failed ends with 2, and a wrong accepted entry is refused"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "tools/gates/findings.test.mjs#a CodeQL report that says its run did not succeed ends with 2"
        status: pass
      - kind: unit
        ref: "tools/gates/findings.test.mjs#an accepted ZAP entry needs a number as its rule and a path that starts with /"
        status: pass
    human_judgment: false
  - id: D5
    description: "That real ZAP and CodeQL reports have the shape these rules expect"
    requirement: "CI-10"
    verification: []
    human_judgment: true
    rationale: "No real report exists yet. Plans 02-24 and 02-25 give the first ones."

duration: 8min
completed: 2026-12-24
status: complete
---

# Quick task 261224-si4: Stricter merge check and findings check (D-165, D-166) Summary

**The merge check now counts only ticks that GitHub surely shows, prints hidden characters as escapes and stops on a new title. The findings check ends with 2 for a scan that did not work.**

## Performance

- **Duration:** about 8 min of work, not counting the reading before it
- **Completed:** 2026-12-24
- **Tasks:** 2 of 2
- **Files modified:** 6

## Accomplishments

- A tick in a code block, a comment or HTML no longer counts. A doubtful text is refused.
- The ticked template passes, also in the form of the open pull request (made-up proof below each line).
- Direction marks and invisible characters show as `\u` escapes in every printed line.
- A title that changed while the question was open ends with 1 and no merge.
- A ZAP report that names no site, and a CodeQL report of a failed run, end with 2.
- An accepted ZAP entry needs a number as its rule and a path that starts with `/`.

No package, no workflow, no template change. `tools/accepted-findings.json` is still empty. Nothing was run against GitHub and nothing was pushed.

## Task Commits

| Round | Commit | Title |
|-------|--------|-------|
| Task 1, round one, red | `472a5b6` | test(261224-si4): expect ticks in code not to count |
| Task 1, round one, green | `db4fc01` | feat(261224-si4): count only checkboxes that GitHub shows |
| Task 1, round two, red | `4142038` | test(261224-si4): expect hidden characters to show and a new title to stop the merge |
| Task 1, round two, green | `7cce08d` | feat(261224-si4): show hidden characters and stop on a new title |
| Task 2, red | `f8f1849` | test(261224-si4): expect scans that did not work to end with 2 |
| Task 2, green | `0a24782` | feat(261224-si4): refuse scans that did not work and wrong ZAP entries |

## TDD Evidence

Each red run failed on the assertions of the new cases. The classifier `check tdd-red-evidence` was not run.

| Round | Red result | Green result |
|-------|-----------|--------------|
| Ticks | 44 tests, 3 failed. Every new refusal row was also run on its own: all failed, except the three open boxes that the plan says held already | 44 pass |
| Titles | 103 tests, 5 failed. The accent test passed from the start | 162 pass with the Task 1 command |
| Findings | 40 tests, 4 failed. "Succeeded, or does not say" passed from the start | 40 pass |

No refactor commit.

## Verification

| Check | Result |
|-------|--------|
| `node --test "tools/merge/*.test.mjs" "tools/gates/project-settings.test.mjs"` | exit 0, 162 pass, 0 fail, 0 skipped |
| `node --test "tools/gates/findings.test.mjs"` | exit 0, 40 pass, 0 fail, 0 skipped |
| `git diff --quiet 46473f6 -- tools/accepted-findings.json .github` | exit 0 |
| All script tests with the CI skip check | exit 0, 901 pass, 0 fail, 0 skipped, nothing on stderr |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node tools/gates/licenses.mjs` | exit 0, "checked 182 npm packages: 0 failed, 14 excepted" |
| `node tools/gates/hidden-files.mjs --history` | exit 0 |
| `git diff --name-only 46473f6 HEAD` | the six files of the plan |

A busy check before the full run showed only the idle node helpers of Visual Studio.

Extra checks on the final merge rules, not asked for by the plan:

- 500,000 random checklists, of which 94,853 were accepted. None of those is refused by the old rules. In none does the Markdown reader that comes with VS Code hide one of the seven ticks or show an open box. This reader is not GitHub's, so this is strong but no proof.
- The longest text GitHub allows (65,536 characters) was read in at most about 0.3 s, in a line full of comment starts. The other hostile texts took under 10 ms.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A box behind a comment end was no longer refused**
- **Found during:** Task 1, round one, green (random comparison with the old rules)
- **Issue:** With the rules as planned, a line such as `--> - [ ] Extra` below a doubtful comment start passed. The old rules refused it. GitHub's kind of reader shows no box there, so no real open box was missed.
- **Fix:** After a doubtful line, the text behind a comment end is read too.
- **Tests:** Two rows. Both failed against the first draft. They are in the green commit `db4fc01`, not in the red one, because the fault was found after it. Both pass with the old rules.
- **Files modified:** `tools/merge/merge-rules.mjs`, `tools/merge/merge-rules.test.mjs`

**Total deviations:** 1 auto-fixed (bug). **Impact:** keeps open boxes as strict as before. No scope change.

The plan says not to commit this summary and not to change STATE.md, ROADMAP.md or REQUIREMENTS.md. That was followed, over the general brief. `requirements-completed` above copies the plan's list, as the template asks. It does not mean that these requirements are done.

## Older tests

Only what the plan names changed: the two ZAP tests with an empty list of sites, and the wider check in `assertOneLineEach` (its message now says "hidden character").

## Open questions for the owner

Not decided here.

**1. A CodeQL report can say nothing about whether its run succeeded.** D-166 covers a report that says no. The standard allows a report to leave this out, and GitHub's page does not say what CodeQL writes. Today such a report is counted as usual, and this plan keeps that.

Options:
- **A (recommended):** wait for the first real report in plan 02-25. If real reports always say it, then end with 2 when it is missing.
- **B:** end with 2 now. If CodeQL never writes it, every scan fails until this is changed again.
- **C:** leave it as it is.

**2. An open box inside a code block.** D-165 speaks of ticks. Today an open box in a code block also stops the merge, and this plan keeps that.

Options:
- **A (recommended):** keep refusing. It is the stricter side, and the box is easy to remove.
- **B:** do not count it, as with ticks.

**3. A ZAP report with a site that has no name.** D-166 says "names no site". This plan refuses an empty list only. A site entry without a name still passes, as today.

Options:
- **A (recommended):** end with 2 as well. ZAP's report template always writes the name, so a missing one means a broken report.
- **B:** leave it as it is.

## Limits

- HTML, a folded part or a formula above the checklist now stops the merge, even when GitHub shows the boxes well. The message then says that the lines are not there and ticked. The way out is to move that part below the checklist.
- The rules follow GitHub's Markdown source, but only GitHub itself shows the final page.
- Unusual spaces, letters that look alike, accents on letters and emoji are shown as they are. Some emoji hold an invisible character, and that part shows as an escape.
- A title can still change in the short time between the second read and the merge by GitHub.
- That ZAP writes an empty list of sites when it reaches nothing is not proven until plan 02-24. That CodeQL writes `executionSuccessful` is not proven until plan 02-25.

## Stricter rules, proposed and not built

- **An open box behind a lone carriage return.** This gap is older than this task. In `text`, carriage return, `- [ ] Extra`, the VS Code reader shows an open box, and neither the old nor the new rules refuse it. It matters only when the seven ticked lines stand above it. Fix: split lines at a lone carriage return when looking for open boxes.
- **HTML that does not start a line.** As planned, only a line that starts with HTML is doubtful. HTML right behind a one-line comment or in the middle of a line is not looked at. Whether GitHub can hide a box that way was not tested.
- **A CodeQL run record of a wrong shape.** An `invocations` that is not a list, or `executionSuccessful` written as the text `"false"`, is counted as usual. Fix: end with 2.

## Known Stubs

None.

## Threat Flags

None. No new network, login, file or data path.

## User Setup Required

None.

## Self-Check: PASSED

- The six files listed above exist and are the only ones changed since `46473f6`.
- The commits `472a5b6`, `db4fc01`, `4142038`, `7cce08d`, `f8f1849` and `0a24782` are on `gsd/phase-02-extra-gates`.
- `git status --short` showed only `.planning/state.json` and the folder of this quick task.
- No process of this session was left running.
