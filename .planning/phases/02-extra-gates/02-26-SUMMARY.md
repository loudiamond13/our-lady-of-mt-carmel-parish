---
phase: 02-extra-gates
plan: "26"
subsystem: gates
tags: [zap, codeql, merge-script, review, security]
requires:
  - phase: 02-extra-gates
    provides: "The fixes of Plans 29 to 36"
provides:
  - "Phase 2 on main, merged with the merge script"
  - "The three accepted ZAP warnings (D-204)"
  - "A CodeQL report that does not say whether its run succeeded ends with 2 (D-177)"
  - "The merged code review and the security report"
affects: [02-27, phase-3]
key-files:
  created:
    - tools/gates/console-setup.test.mjs
    - .planning/phases/02-extra-gates/02-REVIEW.md
    - .planning/phases/02-extra-gates/02-SECURITY.md
  modified:
    - tools/accepted-findings.json
    - tools/gates/findings.mjs
    - tools/gates/key-files.mjs
    - tools/gates/package-content.mjs
    - tools/merge/merge-rules.mjs
    - .gitignore
key-decisions:
  - "D-217 to D-220: the owner decided on the notes of the second review and security check"
  - "D-221: a one-time exception for how pull request 11 was ticked and started"
requirements-completed: []
created: "2026-12-26T07:34:45-06:00"
updated: "2026-12-26T07:34:45-06:00"
---

# Plan 26: The real findings and the merge

**Phase 2 is on `main`. The owner merged pull request 11 with the merge script, and all 16 checks were green.**

## What was done

- **CodeQL:** 0 findings. The 12 earlier ones were fixed, none was accepted. Real reports say whether their run succeeded, so a report without that answer now stops the check (`193974d`, `1ca0a33`).
- **ZAP:** the complete list held only the three warnings that the owner accepted. They are on the list with the owner's reasons (`ac85891`).
- **Second review of the fixes:** no critical finding, no warning, 5 notes. Two led to a change (`4d4937e`, and `03bc64c` with `6f1f1bd`), two were left as they are by the owner, and one was no fault.
- **Security check of the fixes:** all 23 new threats are closed. One note led to new advice in the merge script (`b5a81ff`, `38ffb21`).
- **Reports:** `02-REVIEW.md` and `02-SECURITY.md`.

These ids are from the phase branch. On `main` they are one commit, `cde82d8`.

## Checks

| Check | Result |
|---|---|
| Tool tests, on this PC and on GitHub | 1260 of 1260 |
| Server tests on GitHub | 216 passed |
| Client tests on GitHub | 23 passed, 3 fail as expected |
| Browser tests on GitHub | 22 passed |
| Four scans before each push | all ended with 0 |
| Pull request 11 at `4ff550b` | 16 of 16 green |

## Differences from the plan

- The owner had the session tick the seven boxes and start the script. The owner typed the number (D-221).
- The changes of D-217 and D-220 and the test for the last console check were added after the second review.

## Still open

- Three high threats and two medium ones stay open in `02-SECURITY.md` until the merge is recorded there and Plan 27 is done.
- Requirements are not marked as complete here. They are shared with Plan 27.
