---
phase: quick-261229-hk3
plan: "01"
created: "2026-12-29T11:50:15-06:00"
updated: "2026-12-29T11:50:15-06:00"
status: complete
subsystem: ui
tags: [css, focus, skip-link, forced-colors, playwright]
requires:
  - phase: quick-261229-fr1
    provides: the finding that an inward outline is painted over by the welcome area
provides:
  - One blue 3 px frame inside the page area after "Skip to main content" (D-327, D-334)
  - A browser test helper that reads the painted pixels on each side of the page area
affects: [03-31]
commits: 2
plan_head_before: 29cb005daafad33ef60251ab5f9bd21e18a55cd1
plan_head_after: 05662e6ec327496bee98005282a0270800358493
actuals:
  tokens: 1940
  tasks: 1
  commits: 2
tech-stack:
  added: []
  patterns:
    - "The frame of the page area is a pseudo element above the content, in one shared rule"
key-files:
  created:
    - olmcp.client/e2e/support/mainFrame.ts
  modified:
    - olmcp.client/src/index.css
    - olmcp.client/e2e/public-shell.spec.ts
    - olmcp.client/e2e/admin-shell.spec.ts
key-decisions:
  - "D-334 built as ruled: blue, one line, on every page, also on navy"
requirements-completed: []
coverage:
  - id: D1
    description: "A 3 px blue line is painted on all four sides of the page area at 390, 834 and 1440 px, on the home page, News and the admin portal, and moves nothing"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#\"Skip to main content\" draws one blue line inside the page area (D-334)"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/admin-shell.spec.ts#\"Skip to main content\" draws one blue line inside the admin page area (D-334)"
        status: pass
    human_judgment: false
  - id: D2
    description: "No frame after a mouse press, it takes no click, a later fixed bar lies above it, it goes when the focus moves on, and it shows in forced colors"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#the frame shows for the keyboard only, takes no click and goes when the focus moves on (D-334)"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#the frame also shows in forced colors (D-334)"
        status: pass
    human_judgment: false
duration: 20min
completed: 2026-12-29
---

# Quick task 261229-hk3: the blue frame of D-334

**After "Skip to main content" a single 3 px blue line now lies inside the page area, with all four sides showing, on the public site and in the admin portal.**

## Commits

| Commit | What |
|---|---|
| `677d9aa` | test: the painted frame on all four sides (16 new browser tests) |
| `05662e6` | fix: one shared rule in `index.css` |

## How it works

The line is drawn by `main:focus-visible::after`, a layer above the content. It takes no clicks and has no size of its own. The page area gets its own stacking context while it has the frame, so anything fixed over the page later stays above the line. The old outline around the page area is off. No other focus ring changed.

## Test first

All 16 new tests failed before the fix: 0 px was painted where 3 was expected. `check tdd-red-evidence` answered `RED_EVIDENCE_OK`. It cannot read Playwright's own report, so a small script (kept out of git) turned that JSON report into JUnit form, result by result.

Two guards could not fail in that run, because there was no frame yet. Each fault was then planted once. Without `isolation` the later fixed bar test failed. Without `pointer-events` the click test failed. The file was restored both times.

## Checks on the final code

| Check | Result |
|---|---|
| `npm run e2e` (published app, Chromium desktop and phone) | 240 passed, 0 failed, 0 skipped |
| `npm run test:coverage` | 42 files, 528 passed, 3 expected fail (older tests of the console rule). Lines 100%, branches 98.56% |
| Script tests with the no-skips reporter | 1670 passed, 0 failed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed |
| typecheck, lint, format check, build | clean |
| Size | public first load 115.0 KB of 150, admin 116.0 KB of 250 |
| Theme tokens, client layout | 116 tokens, 0 findings; passed |

The contrast of the line on navy is 2.4 to 1, approved by D-334. No other contrast check changed.

## Pictures

In the session scratchpad folder `frame/`, not in the repository: home, News and the admin portal at 390, 834 and 1440 px, the home page in forced colors, and a short phone screen. All were looked at.

## Differences from the plan

**1. One test line was wrong in the failing test commit.** The expected ring of the next control was written in the wrong order. It is corrected in the fix commit. The ring itself was right.

**2. The open header menu has no test of its own.** It sits in the flow of the page and pushes the page area down, so nothing can lie under it. The later fixed bar test covers things that lie over the page.

No package was added. No limit changed. No word or color changed.

## Good to know

- **A long page:** the line runs round the whole page area. When that is taller than the screen, the first screen shows the top and both sides, and the bottom comes into view on scrolling.
- **Mouse, then arrow key:** after a press in the page area with the mouse, the browser shows the frame as soon as a key such as the down arrow is used. This is the browser's own keyboard rule, seen in Chromium. Before this change the same outline was there, mostly out of sight.

## Found, not changed

In forced colors (high contrast), "See Mass Times" and "Give Online" lose their button shape, and the lines of the logo mark disappear. This was there before and is outside this task.

## Not run

Server tests (no server file changed), Firefox and WebKit, a screen reader, a real phone, real Windows high contrast (the browser's forced colors setting was used), Lighthouse, GitHub CI (nothing is pushed).

## Known stubs

None.

---
*Completed: 2026-12-29*

## Self-Check: PASSED

The new and changed files exist, and both commits are in the branch history.
