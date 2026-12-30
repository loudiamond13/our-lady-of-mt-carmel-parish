---
phase: quick-261229-pws
plan: "01"
created: "2026-12-29T18:14:55-06:00"
updated: "2026-12-29T18:14:55-06:00"
status: complete
subsystem: ci
tags: [github-actions, playwright]
---

# Quick round 261229-pws: one job for each browser (D-342)

- The job `browser` runs once for each browser. The weekly run gives it three, a pull request or a push gives it Chromium only. Each job installs only its own browser.
- `E2E_BROWSER` (chromium, firefox or webkit) takes the place of `E2E_BROWSERS`. Any other value stops the run.
- The branch rule asks for "gate result", which waits for all three.
- On GitHub the check of a pull request is now called "browser (chromium)".

## Checks

- The list check of the workflows failed first (4 tests) and passes now, with three new planted mistakes: no WebKit, the same browser in each job, and one failure that stops the others.
- Each browser lists all 738 tests, at both sizes. All 1,221 tests of the gates and the merge tool pass, none skipped. Types and lint are clean.

## Not run

The weekly run itself. It runs only on GitHub, and nothing is pushed. So the time of each job is not known yet.

## Self-Check: PASSED
