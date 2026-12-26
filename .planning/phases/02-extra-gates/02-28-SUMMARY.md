---
phase: 02-extra-gates
plan: "28"
subsystem: infra
tags: [github-actions, ci, codeql, zap, merge-rules, security]
created: "2026-12-25T16:40:24-06:00"
updated: "2026-12-25T16:40:24-06:00"

requires:
  - phase: 02-extra-gates
    provides: codeql.yml and the ZAP upload (Plan 25), the merge script (Plan 15) and the rule file (Plan 16)
provides:
  - "The merge script and the planned rule ask for `codeql result`"
  - "The CodeQL scan stops in debug mode (D-198) and reports everything on a pull request (D-200)"
  - "A tested way for an accepted CodeQL finding, and for an accepted ZAP finding"
affects: [02-26, 02-27]

key-files:
  created: []
  modified:
    - tools/merge/merge-rules.mjs
    - tools/merge/merge-rules.test.mjs
    - tools/merge/merge-pull-request.test.mjs
    - tools/repo-settings/ruleset.json
    - tools/repo-settings/repo-settings.test.mjs
    - .github/workflows/codeql.yml
    - tools/gates/workflow-content.test.mjs
    - .planning/phases/02-extra-gates/02-GITHUB-PROOF.md

key-decisions:
  - "D-198 to D-201, all by the owner on 2026-12-25"

requirements-completed: []

completed: 2026-12-25
status: complete
---

# Phase 2 Plan 28: The CodeQL result is required, and the way of an accepted finding Summary

**A finding that is not accepted blocks a merge, and this was seen on GitHub. An accepted CodeQL finding needs two steps: an entry in the list and a dismissal on GitHub. A visitor sees no detail of a ZAP finding.**

## Accomplishments

- The merge script and `ruleset.json` ask for `codeql result` (D-139). The rule on GitHub changes in Plan 27.
- Two trials ran on GitHub with made-up findings only, as pull requests 18 and 19. Both are closed without a merge, and their branches are deleted.
- The list entry turned our own check green. GitHub's own `CodeQL` check turned green 12 seconds after the dismissal, without a new run.
- An accepted ZAP finding needs the list entry only. GitHub's own `ZAP` check was never red.
- The owner looked signed out and signed in. D-122 and D-138 are met. Details are in `02-GITHUB-PROOF.md`.

## Commits

- `07ee0c9` test, `9c13962` feat: the required check
- `3d938b9` test, `0a9995a` ci: stop in debug mode (D-198)
- `0ee2067` test, `cf21d64` ci: report everything (D-200)
- `b9fa0e5`, `bde291c`, `d130bf0`, `cbf401d`, `ba2853a` and the commit of this summary: docs

The phase branch was not pushed. Its commits up to `cbf401d` are public through the trial.

## Checks

- Full script tests on the phase branch after the trials: 1079 tests, 1079 pass, 0 fail, 0 skipped.
- `workflow-rules.mjs` ends with 0.
- The accepted list is `[]`, and no planted script is in the tree.
- All four scans ended with 0 before each push.

## Deviations from Plan

- **The first run hid findings.** The CodeQL action reported only changed lines, and GitHub sent no changes for 79 of 157 files. Fixed with D-200. The switch is internal to the action, so read its source again at each version change.
- The scan of `trial/codeql` was limited to the planted file, as the plan allows.
- The made-up ZAP alert was closed by GitHub itself. The dismissal that D-201 allowed was not needed.
- The test that keeps the accepted list empty was changed on the trial branches only.

## Known Stubs

None.

## For Plan 26

- **12 real CodeQL findings** in the JavaScript scan, content not read yet. C# has none.
- A push of the phase branch sends the real findings to GitHub. A CodeQL finding on a changed line can show as a public note (D-138).
- An accepted finding also changes the test that keeps the list empty.
- D-177 is still open. GitHub's copy of the real reports does not say whether the run succeeded, and GitHub may have removed it. The report that CodeQL itself writes was not seen. It is counted as today until then.
- The number of ZAP findings was between 6 and 8, with no change to the app. Find out why first.

## Self-Check: PASSED
