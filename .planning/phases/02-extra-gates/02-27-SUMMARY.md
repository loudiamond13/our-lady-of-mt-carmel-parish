---
phase: 02-extra-gates
plan: "27"
subsystem: gates
tags: [package, ruleset, dependabot, weekly, docs-mode]
requires:
  - phase: 02-extra-gates
    provides: "Phase 2 on main (Plan 26)"
provides:
  - "The rule on main also asks for codeql result"
  - "Proof of the package, the docs mode, a Dependabot update and the weekly run"
  - "A start button on the weekly run (D-225)"
affects: [phase-3]
key-files:
  created: []
  modified:
    - .github/workflows/weekly.yml
    - tools/gates/workflow-content.test.mjs
    - tools/gates/ci-mode.test.mjs
    - .planning/phases/02-extra-gates/02-GITHUB-PROOF.md
key-decisions:
  - "D-222 to D-228: the rule change, three one-time merges, the start button and the package version"
requirements-completed: []
created: "2026-12-26T12:58:59-06:00"
updated: "2026-12-26T12:58:59-06:00"
---

# Plan 27: The checks that work only from main

**The package, the rule, the docs mode, a Dependabot update and the weekly run all work on GitHub. The details are in `02-GITHUB-PROOF.md`.**

## What was done

| Part | Result |
|---|---|
| Package | The green run on `main` left one package, named with the commit. After a download it had the same digest and passed the content check |
| Rule on `main` | It now also asks for `codeql result`. `--check` ends with 0 |
| Docs mode | [Pull request 21](https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/21) ran only the short checks and could be merged |
| Weekly run | [Started by hand](https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51985047107): 9 of 9 jobs green, 66 browser tests in six projects |
| Dependabot | [Pull request 10](https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/10) went through every check and is on `main` |

## Checks

| Check | Result |
|---|---|
| Start button, tests first | 2 failed before the change, 137 of 137 passed after it |
| All tool tests on this PC | 1261 of 1261 |
| `ci`, `codeql`, `hygiene` on `main` at `5b0d33f` | green, 0 CodeQL and 0 ZAP findings |
| Four scans before each push | all ended with 0 |

## Differences from the plan

- The weekly run was started by hand, not by its timer (D-225).
- The session merged pull requests 21, 22 and 10 on the owner's yes in the chat, without the typed number (D-223, D-227, D-228). Each yes was for that one only.

## Still open

- The timers of the weekly run and the weekly CodeQL run have not started a run yet. Both are due on Monday, 2026-12-28.
- Nobody has looked at the package text on the run page yet.
- Dependabot has opened no pull request for GitHub Actions, as there was nothing to update.
- Pull request 20 stays open until after Phase 2 (D-226).
- The window with buttons (D-224) comes after Phase 2.
