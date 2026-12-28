---
phase: 03-design-system-shells-and-early-deploy
plan: "10"
created: "2026-12-27T22:12:03-06:00"
updated: "2026-12-27T22:12:03-06:00"
status: complete
subsystem: ui
tags: [react, tailwind, shared-parts, button, skeleton, accessibility]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: design tokens, fonts and focus ring rules (03-08, tasks done before its halt)
provides:
  - Button and buttonClasses in five looks
  - IconButton, the menu button of the headers
  - Panel with padding 24 or 32
  - SkeletonLine and SkeletonBlock
affects: [03-11, 03-16, 03-18, 03-20, 03-22, 03-24, 03-26, 03-34]
actuals:
  tokens: 8300
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 68ec179cac47791538551c5e78984a1601001fcc
plan_head_after: e74166b537abc882850f505269e365b9f1bca176
tech-stack:
  added: []
  patterns:
    - "buttonClasses(look) is the one list of looks, for buttons and for links that look like buttons"
    - "Skeleton shapes all count their fade from the same moment"
    - "Browser tests of looks read colors from the running browser, with the contract values in test/contract.ts"
key-files:
  created:
    - olmcp.client/src/ui/buttonClasses.ts
    - olmcp.client/src/ui/Button.tsx
    - olmcp.client/src/ui/IconButton.tsx
    - olmcp.client/src/ui/Panel.tsx
    - olmcp.client/src/ui/Skeleton.tsx
    - olmcp.client/test/contract.ts
    - olmcp.client/src/ui/buttonClasses.test.tsx
    - olmcp.client/src/ui/Button.test.tsx
    - olmcp.client/src/ui/IconButton.test.tsx
    - olmcp.client/src/ui/Panel.test.tsx
    - olmcp.client/src/ui/Skeleton.test.tsx
  modified: []
key-decisions:
  - "A busy button has no look of its own, because the UI contract gives none; the owner is asked"
  - "Skeleton text shapes have the height the browser gives them; on tight titles two lines touch, and the owner is asked"
  - "Each button look takes its size from its one place in the contract; the secondary button takes that of the message button, and the owner has not ruled"
  - "Buttons show the hand pointer, as UP-12 speaks of the pointer"
requirements-completed: []
coverage:
  - id: D1
    description: "Five button looks with the contract's normal, hover, pressed and disabled colors, also on links"
    requirement: WEB-07
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/ui/buttonClasses.test.tsx"
        status: pass
    human_judgment: false
  - id: D2
    description: "A busy button stays focusable, says it is busy, and a second press does nothing"
    requirement: WEB-07
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/ui/Button.test.tsx"
        status: pass
    human_judgment: true
    rationale: "The behavior is tested. Whether busy needs a visible look is the owner's call, and no screen reader was tried."
  - id: D3
    description: "Buttons and the icon button are at least 44 by 44 px, also with 200% text, with the focus ring of their surface"
    requirement: UI-03
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/ui/Button.test.tsx and IconButton.test.tsx"
        status: pass
    human_judgment: false
  - id: D4
    description: "A panel with the contract's border, radius and padding"
    requirement: WEB-07
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/ui/Panel.test.tsx"
        status: pass
    human_judgment: false
  - id: D5
    description: "Skeleton lines and blocks that keep the size of the real words, fade together and stand still with reduced motion"
    requirement: A11Y-04
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/ui/Skeleton.test.tsx"
        status: pass
    human_judgment: true
    rationale: "Sizes, colors and motion are tested. The look of touching lines on tight titles is the owner's call."
duration: 10min
completed: 2026-12-27
---

# Phase 3 Plan 10: Button, icon button, panel and skeleton Summary

**Five button looks, the menu icon button, a panel and two skeleton shapes, built once for both faces of the site and tested in a real browser. No package was added.**

## Performance

- **Duration:** 10 min
- **Started:** 2026-12-27T22:02:37-06:00
- **Completed:** 2026-12-27T22:12:03-06:00
- **Tasks:** 2
- **Files:** 11 new

No page uses these parts yet, so nothing changes on screen today.

## Task Commits

1. **Task 1 (button, icon button, panel)** - `9c75518` (test), `b5ec741` (feat)
2. **Task 2 (skeleton)** - `82b21fb` (test), `e74166b` (feat)

## WEB-07 after this plan (D-312)

- **Exists now:** button (and the same look for a link), icon button, panel, skeleton line and block.
- **Still to come:** inputs, tables, dialogs, cards and empty states, with the first page that needs them.
- **WEB-07 stays open.** It is unticked in `REQUIREMENTS.md` with the status "Deferred", and I did not change it. The ready-ids tool called it ready, because no other plan lists it. D-312 wins.
- UI-03 and A11Y-04 are shared with later plans, so they stay open too.

## How later plans use the parts

- `<Button look="main" | "gold" | "white" | "outlined" | "secondary">`. The type is `button` unless set. `busy` keeps focus and ignores presses. Add layout classes with `className`; do not override the look's own classes.
- `buttonClasses(look)` gives a link the same look.
- `<IconButton label="Menu" icon={...}>` is the menu button only: 44 px, 46 px from tablet. The caller gives the icon and its size (22 px).
- `<Panel padding={24 | 32}>` sets the light focus ring inside it.
- `<SkeletonLine surface="page" | "panel" | "navy">` takes the words as a plain string. `<SkeletonBlock surface size radius>` takes size and radius as class names.
- For plan 03-26: the words in a `SkeletonLine` are hidden from screen readers, so a heading that holds only a line reads as empty. The busy mark of the page area and "Loading." are not part of these shapes.

## Questions for the owner

### 1. What should a busy button look like?

The contract says a working button "shows it is busy" (the "Try again" button), but gives no look for it. Today nothing changes to the eye, and hover and press still change the color. A screen reader is told it is busy and unavailable.

- **A (recommended):** use the disabled look while busy (pale fill, grey words). These colors are already in the contract, and no words change.
- **B:** keep it as it is. The skeleton shows after 200 ms anyway.
- **C:** keep the normal colors, but stop the hover and press changes while busy.

It is needed before the plan that builds "Try again".

### 2. Skeleton lines on big titles touch

The contract says a shape covers each line, with radius 6, but gives no height. The shapes are as tall as the browser makes them. On body text each line is its own bar. On big titles the lines are set close, so two bars overlap and look like one block (on the phone home heading, by 13 px).

- **A (recommended):** make text shapes a little shorter than that, about the size of the letters, so every line shows as its own bar. Nothing moves and the height of the page stays the same.
- **B:** keep it as it is.

### 3. Two small choices to confirm

- The **secondary** button has colors in the contract but no size. I gave it the size of the "Go to the home page" button (15 px, weight 600, padding 0 20, radius 10). No Phase 3 page uses it yet.
- Buttons show the **hand pointer**. Tailwind 4 shows the arrow by default, and UP-12 speaks of the pointer.

My recommendation is to keep both.

## Checks run

| Check | Result |
|---|---|
| `npm run test -- src/ui` | 71 passed |
| `npm run test -- src/ui/Skeleton.test.tsx` | 19 passed |
| Typecheck, lint, format | clean |
| Client tests with coverage | 152 passed, 3 expected fail; lines 100%, branches 97.46% |
| Script tests, as CI runs them | 1507 passed, 0 failed, 0 skipped |
| Lint rule check | 54 passed |
| Client build and report build | no warnings |
| Size, theme and client layout gates | exit 0; 116 tokens, 0 findings; public first load 99.5 KB of 150 |

Not run: the browser suite (`npm run e2e`, no page uses these parts), the server tests (no server file changed), Firefox and WebKit, Lighthouse, a real screen reader, Windows high contrast mode, and CI on GitHub (nothing is pushed).

**Test first:** both test sets were run against empty stand-ins, which were not committed. Task 1 failed 43 of 52 and task 2 failed 9 of 19. The height checks of task 2 passed against the plain stand-in, as they guard that a shape adds no height. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for one target of each task, from the JUnit report. It could not read Vitest's TAP report, which has error text over several lines.

## Deviations from Plan

**1. [Rule 3] A shared test helper**
- `olmcp.client/test/contract.ts` holds the contract's colors and the press and font helpers, so five test files do not repeat them. It is not in the plan's file list.

**2. [Rule 1] A fault in my own test**
- **Found during:** Task 1
- **Issue:** after a blur, Tab moved past the button, so two focus ring tests failed.
- **Fix:** keyboard focus is checked first, then the press with the pointer.
- **Committed in:** `b5ec741`

**Also:** the plan's line says busy looks come from the table of control states, but that table has no busy column. See question 1. The height test compares each skeleton with a paragraph that has the type classes of the real part, because no real page parts exist yet.

**No new token** was needed, so `index.css` and `theme-tokens.mjs` did not change.

## Issues Encountered

None besides the questions above.

## User Setup Required

None.

## Next Phase Readiness

- The layouts and message pages can be built from these parts.
- Questions 1 and 2 are open. Neither blocks the next plan.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-27*

## Self-Check: PASSED

The 11 files exist, and the four commits are in the branch history.
