---
phase: 04-roles-data-audit-writer-and-email
plan: "05"
subsystem: infra
tags: [mailpit, ci, supply-chain, checksum, gates]
status: complete
created: "2026-12-31T01:46:58-06:00"
updated: "2026-12-31T01:47:46-06:00"

requires:
  - phase: 01-core-gates
    provides: tools/get-tools.sh and the workflow gate
provides:
  - Mailpit 1.35.1 installed by tools/get-tools.sh, checked and downloaded once
  - A CI step that installs it before the server tests
  - A workflow gate that allows exactly that step
affects: [04-08, 04-13]

actuals:
  tokens: 3913
  tasks: 2
  commits: 4

commits: 4
plan_head_before: 3e1fabc55f9f2bd490f31c348437499f7fdaee51
plan_head_after: 73b02bbeaebee9b0ac8a43c5f8a06b707d94b7af

tech-stack:
  added: ["Mailpit 1.35.1 as a test tool (D-416), not a package of the app"]
  patterns:
    - "A kept tool has a note beside it with the checksums of the download and of the program"

key-files:
  created: []
  modified:
    - tools/get-tools.sh
    - tools/get-tools.test.mjs
    - tools/gates/workflow-content.test.mjs
    - .github/workflows/ci.yml

key-decisions:
  - "The note is tools/bin/mailpit.note: one line with both checksums"
  - "The scanner rule holds a list of two exact texts, and no pattern"

patterns-established:
  - "Only Mailpit is skipped when it is there. Each scanner is downloaded and checked on every call"

requirements-completed: []

coverage:
  - id: D1
    description: "One command installs Mailpit 1.35.1 with a checked download, and a second call downloads nothing"
    requirement: MAIL-04
    verification:
      - kind: unit
        ref: "tools/get-tools.test.mjs"
        status: pass
      - kind: other
        ref: "bash tools/get-tools.sh mailpit, run twice on the PC (Windows)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The workflow gate allows the one install line in the server job and refuses it elsewhere"
    requirement: MAIL-04
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "CI installs the test inbox on the GitHub Linux machine before the server tests"
    requirement: MAIL-04
    verification: []
    human_judgment: true
    rationale: "The step has not run on GitHub. It can only run after a push, and nobody pushes while the owner is away (D-430)."

duration: 6min
completed: 2026-12-31
---

# Phase 4 Plan 05: The test inbox Summary

**Mailpit 1.35.1 now installs with one command, is checked against a written checksum and is downloaded once. CI has the step, but it has not run on GitHub yet.**

*Created: 2026-12-31T01:46:58-06:00 · Updated: 2026-12-31T01:47:46-06:00*

## Performance

- **Duration:** about 6 min
- **Tasks:** 2 of 2
- **Files changed:** 4

## Accomplishments

- `bash tools/get-tools.sh mailpit` installs the test inbox into the ignored `tools/bin` folder.
- A file with a wrong checksum is not installed. An older program and its note stay as they were.
- A program that was changed, cut short or removed is downloaded again. So is one without its note.
- The four scanners work as before.
- The server job of CI installs the inbox before its tests.
- The scanner rule of the workflow gate allows that one line, in that one job.

## Task Commits

1. **Task 1: Install Mailpit once, and only the right file**
   - `2712a16` test(04-05): expect the test inbox to be downloaded once
   - `a4e37b6` build(04-05): install the test inbox once, with a checksum
2. **Task 2: The server tests of CI get the inbox**
   - `e810991` test(04-05): expect the test inbox before the server tests
   - `73b02bb` ci(04-05): install the test inbox before the server tests

## Verification

| Command | Result |
|---|---|
| `node --test tools/get-tools.test.mjs` | exit 0, tests 12, pass 12, fail 0, skipped 0 |
| `bash tools/get-tools.sh mailpit && bash tools/get-tools.sh mailpit` | exit 0. First line: `installed mailpit 1.35.1 in tools/bin`. Second line: `mailpit 1.35.1 is already in tools/bin` |
| `node --test tools/gates/workflow-content.test.mjs` | exit 0, tests 177, pass 177, fail 0, skipped 0 |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node --test "tools/**/*.test.mjs"` | exit 0, tests 1739, pass 1739, fail 0, skipped 0 |
| `bash -n tools/get-tools.sh` | exit 0 |
| Commit hook on every commit | passed |

The downloaded Windows file matched the checksum in the plan. Git ignores the program and its note. The program was not started. The busy check before the full tool run showed nothing. The whole output of that run is in `TestResults/04-05-tools-all.txt`, outside git.

## Test-first record

| Step | Seen failing | `tdd-red-evidence` |
|---|---|---|
| Task 1 | tests 12, pass 3, fail 9. The script had no Mailpit row | `RED_EVIDENCE_OK` |
| Task 2 | tests 177, pass 175, fail 2. The workflow had no such step | No verdict: the checker could not read the report |

- The checker was run after the code, not before it. Both records come from a rerun of the exact files of the two test commits. They are in `.gsd/tdd-evidence/04-05/`, outside git.
- Task 2: the checker said `invalid_record` for Node's TAP report ("Non-TAP data", "Malformed TAP") and for its XML report ("Misplaced test case"). The reports were not edited. The failing test was the step list, and its message showed the missing line `run: bash tools/get-tools.sh mailpit`.
- The 3 tests of Task 1 that passed at once describe the scanners, which did not change.
- In Task 2, two of the three planted cases were already caught by the old rule. The third had no line to change until the step existed.

## Deviations from Plan

The code is as planned. Two notes:

- **More tests than listed.** A program that was cut short, removed or left without its note is tested too, and so are the two exact Mailpit rows of the table.
- **The record check came late.** See the test-first record.

## Not proven

- **The CI step has not run on GitHub.** It runs only after a push, and there is no push while the owner is away (D-430).
- **The Linux download was not installed here.** A test holds its row letter for letter, but this PC can only run the Windows one. The first CI run checks the Linux checksum.
- `actionlint` and `zizmor` run on Linux only in this project, so they have not seen the changed workflow. The CI run of the hygiene checks does that.

## Backlog

No new number. Two open items are close to this plan: B-141 (the dev command, not built here) and B-146 (the threat model, which holds the accepted risk of running the program in CI).

## Known Stubs

None. Nothing starts the test inbox yet, by design: plan 04-08 does that.

## Threat Flags

None. The download and the workflow rule are both in the threat list of the plan.

## Self-Check: PASSED

The four commits are in the branch and the five changed or written files exist.
