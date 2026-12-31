---
phase: quick-261229-orb
plan: "01"
created: "2026-12-29T17:56:37-06:00"
updated: "2026-12-29T17:56:37-06:00"
status: complete
subsystem: ui
tags: [css, large-text, tests]
---

# Quick round 261229-orb: D-340 and two unsteady client tests

## What changed

- **Hills on "Coming soon" (D-340):** their height and the strip under them are now in px. The new test failed first (340 px in place of 170 px with text at 200%) and passes now at four screen sizes.
- **`PageArea.test.tsx`, "the header, menu and footer are the same elements":** the test gave the page two frames to start its wait. On a busy computer the page needs more. With the processor slowed 8 times the old steps found no shapes in 10 of 10 tries. The test now looks until the shapes show, for at most 10 seconds. What it checks is the same.
- **`AdminMessage.test.tsx`, "the button is the main one":** all tests share one pointer, and an earlier test could leave it on the button, which then had its hover color. The test now moves the pointer to the heading first.

## Checks

- Full client suite: 5 of 5 runs passed, 742 passed and 3 expected fail each, with server and browser tests running beside it. Before, 1 of 4 runs failed.
- The changed tests also pass with the processor slowed 8 times (10 of 10) and with the pointer put on the button on purpose (3 of 3).
- "Coming soon" server tests 19 of 19, lock browser tests 28 of 28. Lint, format and types are clean.

## Not run here

The full check of all suites. It runs after this round, together with plan 03-29.

## Self-Check: PASSED
