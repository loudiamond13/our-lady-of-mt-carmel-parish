---
phase: 01-core-gates
plan: "01"
subsystem: infra
tags: [git-hooks, betterleaks, secret-scanning, node-test, supply-chain]

requires: []
provides:
  - "Commit hook: betterleaks on the staged change, then a private details check; both fail closed"
  - "tools/get-tools.sh: one table of scanner versions, addresses and SHA-256 values"
  - "tools/gates/private-details.mjs with --staged and --history modes and findPrivateDetails(addedLines, words)"
  - "LF line endings and ignore rules for tool downloads, build output, reports and logs"
affects: [all later commits, 01-06 (adds the database instance name to the word list), 01-12 (CI scans), 01-13 (history check before the first push)]

actuals:
  tokens: 7448
  tasks: 2
  commits: 6
plan_head_before: 0cdfcc1ceff2f4503847dced5727efb8d5dce9ba
plan_head_after: 0ccf60b00c86de3eb2963bb761786c63875e601b

tech-stack:
  added: ["betterleaks 1.10.1 (D-43, D-59), downloaded to tools/bin, not tracked"]
  patterns:
    - "Gate scripts are dependency-free Node with node:test files beside them"
    - "Test samples that a check must find are joined at run time"
    - "Gate tests run real commits in throwaway repos, apart from the PC's git settings"

key-files:
  created:
    - tools/hooks/pre-commit
    - tools/hooks/pre-commit.test.mjs
    - tools/get-tools.sh
    - tools/gates/private-details.mjs
    - tools/gates/private-details.test.mjs
    - .gitattributes
  modified:
    - .gitignore

key-decisions:
  - "Task 1 is two commits, test then code, so the history shows the failing test first. Both went through the hook."
  - "The hook clears the four environment variables that can swap the scanner's rules."
  - "In the private word rule, an underscore separates words, so a name inside a file name such as backup_NAME_1 is still found."

patterns-established:
  - "A check that cannot run exits non-zero; nothing is skipped quietly"
  - "Findings show only the first two characters of a match"

requirements-completed: [SAFE-01, SAFE-02, SEC-08, TEST-01]

coverage:
  - id: D1
    description: "A planted fake secret is refused and masked, and a clean file is committed through the same hook"
    requirement: "SAFE-01"
    verification:
      - kind: integration
        ref: "tools/hooks/pre-commit.test.mjs#a staged fake secret is refused and masked"
        status: pass
      - kind: integration
        ref: "tools/hooks/pre-commit.test.mjs#a clean staged file is committed through the same hook"
        status: pass
    human_judgment: false
  - id: D2
    description: "A missing scanner, missing word list or broken check stops the commit"
    requirement: "SEC-08"
    verification:
      - kind: integration
        ref: "tools/hooks/pre-commit.test.mjs#a hook without the scanner refuses and says how to get it"
        status: pass
      - kind: integration
        ref: "tools/hooks/pre-commit.test.mjs#a hook without the word list setting refuses and says what to set"
        status: pass
      - kind: integration
        ref: "tools/hooks/pre-commit.test.mjs#a broken private details check stops the commit"
        status: pass
    human_judgment: false
  - id: D3
    description: "Local user paths, database instance names, personal emails, connection strings and private words in a staged change are found, sorted and masked"
    requirement: "SEC-08"
    verification:
      - kind: unit
        ref: "node --test \"tools/**/*.test.mjs\" (40 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D4
    description: "History mode checks added lines, messages and addresses on every branch, including merge commits"
    requirement: "SEC-08"
    verification:
      - kind: integration
        ref: "tools/gates/private-details.test.mjs#history mode reads removed files, messages, addresses and every branch"
        status: pass
      - kind: integration
        ref: "tools/gates/private-details.test.mjs#history mode reads what a merge commit adds"
        status: pass
    human_judgment: false
  - id: D5
    description: "The installer refuses a download with the wrong SHA-256, a tool with no build for the platform, and a call with no tool name"
    verification:
      - kind: manual_procedural
        ref: "tools/get-tools.sh run from a scratch copy with one hash changed, with gitleaks on Windows, and with no arguments: each exit 1"
        status: pass
    human_judgment: false
  - id: D6
    description: "No finding is sent to an outside service"
    verification: []
    human_judgment: true
    rationale: "The plan marks this prohibition as judged by a person. The hook passes no validation option, and the scanner's help shows validation only runs when asked for."
  - id: D7
    description: "Each commit lists only its own files, and each behavior had a failing test first"
    requirement: "SAFE-02"
    verification: []
    human_judgment: true
    rationale: "The plan says these working rules are reviewed by hand at the end of the phase."

duration: 21min
completed: 2026-12-23
status: complete
created: "2026-12-23T01:22:28-06:00"
updated: "2026-12-23T01:22:28-06:00"
---

# Phase 1 Plan 01: Safe commits Summary

**Every commit now runs betterleaks and a private details check, and stops on a finding or when either check cannot run.**

## Performance

- **Duration:** 21 min, about 8 of them waiting for another project's test run to end
- **Started:** 2026-12-23T07:01:56Z
- **Completed:** 2026-12-23T07:22:28Z
- **Tasks:** 2 of 2
- **Files:** 6 created, 1 changed

## Accomplishments

- The hook is on for this repo only (`core.hooksPath`), and all six commits of this plan went through it.
- betterleaks 1.10.1 is installed in `tools/bin` after its SHA-256 was checked. All five hashes in the installer also match the digests GitHub publishes for those releases.
- A private word list is set up outside the repo (Windows user name and computer name). Its words are not recorded anywhere in git.
- The history check ran over the whole repository and found nothing.

## Task Commits

1. **Task 1: one staged file through the scan to a commit**
   - `15c8c2f` (test): failing hook tests
   - `d5d4eb3` (feat): hook, installer, line endings, ignore rules
2. **Task 2: private details that scanners miss**
   - `2a12442` (test): failing tests
   - `4817f99` (feat): the check, called by the hook
   - `044e190` (test): failing test for a very long line
   - `0ccf60b` (fix): email pattern made quick on long lines

## Test-first evidence

- **Task 1:** run before the hook existed: `tests 8, pass 1, fail 7`. Target: "a staged fake secret is refused and masked", failed with "the commit must be refused". The one pass is the empty commit, which git allows without a hook. Classifier: `RED_EVIDENCE_OK`. The first run had 5 tests (`pass 1, fail 4`); three more (commit -a, named path, rules set in the environment) were written after the hook and then run again without it.
- **Task 2:** run against a stand-in module that found nothing: `tests 38, pass 16, fail 22`. Classifier: `RED_EVIDENCE_OK`. The passes were the "allowed" cases and the Task 1 tests. One more hook test (a private word added by naming a path) was written with the code; it fails when the new hook line is removed.
- **Long line fix:** `took 15964 ms` against a 5 second limit, then 27 of 27 passed.

## Verification

```
$ node --test "tools/hooks/**/*.test.mjs"
tests 13, pass 13, fail 0, skipped 0   (exit 0)
$ node --test "tools/**/*.test.mjs"
tests 40, pass 40, fail 0, skipped 0   (exit 0)
$ node tools/gates/private-details.mjs --staged
(no output, exit 0)
$ node tools/gates/private-details.mjs --history
(no output, exit 0)
core.hooksPath = tools/hooks, hook mode 100755, no global hooksPath
```

## Decisions Made

See `key-decisions` above. No new owner ruling was made.

## Deviations from Plan

### Task 1 committed as test then code

- **Found during:** Task 1
- **Issue:** The plan asks for one commit of five files. The run instructions and test-driven mode ask for a failing-test commit before the passing one.
- **What was done:** Two commits, `15c8c2f` (the test) and `d5d4eb3` (the other four files). Together they list exactly the five planned files. So the last commit of Task 1 lists four files, not five.

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Environment settings could swap the scan rules**
- **Found during:** Task 1
- **Issue:** The scanner reads replacement rules from four environment variables. The plan says no variable may turn the scan off.
- **Fix:** The hook clears them before the scan. The test for this fails without that line.
- **Files:** `tools/hooks/pre-commit`, `tools/hooks/pre-commit.test.mjs`
- **Commit:** `d5d4eb3`

**2. [Rule 1 - Bug] The email pattern was slow on long lines**
- **Found during:** self-review after Task 2
- **Issue:** Time grew with the square of the line length. An 80,000 character line took 10.7 seconds.
- **Fix:** A name is only tried from its start. The same line now takes a few milliseconds.
- **Files:** `tools/gates/private-details.mjs` and its test
- **Commits:** `044e190`, `0ccf60b`

---

**Total deviations:** 3 (1 commit split, 1 missing protection, 1 bug)
**Impact on plan:** No extra features. No packages beyond the approved scanner.

## Issues Encountered

- The busy check was run before the last full test run only. Earlier test runs in this plan skipped it. They use temporary folders, with no ports or databases.
- The last full run waited about 8 minutes for another project's tests to finish.

## Open findings

2 open findings, tracked privately (D-45). The owner has not yet ruled on them.

## Known Stubs

None.

## User Setup Required

None. A fresh clone or a new worktree needs three steps before it can commit: `bash tools/get-tools.sh betterleaks`, `git config core.hooksPath tools/hooks`, and `git config --local olmcp.privateWords <word list outside the repo>`.

## Next Phase Readiness

- Plan 02 can commit app files: the commit path is checked.
- Plan 06 adds the database instance name to the word list.

## Self-Check: PASSED

The 7 files exist, and the 6 commits are ancestors of HEAD.
