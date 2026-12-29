---
phase: 03-design-system-shells-and-early-deploy
plan: "21"
created: "2026-12-29T10:36:00-06:00"
updated: "2026-12-29T10:36:00-06:00"
status: complete
subsystem: ui
tags: [react, tailwind, home-page, svg, layout-shift, accessibility, playwright, web-05, load-02, ui-01]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: tokens (03-08), Ridgeline, arch drawing and buttonClasses (03-11), useScreenRange (03-12), PageHeading and useArrival (03-16), public header (03-18), PageLink (03-34)
provides:
  - WelcomeArea, the first screen of the home page
  - ArchPicture, which takes the parish photo later through its src
  - A Ridgeline that stays inside the screen
  - A browser test of the welcome area, with the layout shift measured
affects: [03-22, 03-30, 03-31]
# Measured from plan_head_before to plan_head_after. One of the six is the orchestrator's ruling commit (D-325).
commits: 6
plan_head_before: 2de53f6bf19d2f7d8d89a07d1aa33e1bb25b9446
plan_head_after: aa2ae6ba0bfe1fd10141ad0e64eb155880898cd6
actuals:
  tokens: 9817
  tasks: 2
  commits: 6
tech-stack:
  added: []
  patterns:
    - "The navy band is as wide as the window. Only the column inside it stops at 1240 px"
    - "A drawing is cut to the part each screen shows, so nothing reaches past the sides"
    - "A picture that failed is taken out of the page, and its frame keeps the size and color"
key-files:
  created:
    - olmcp.client/src/modules/public/components/WelcomeArea.tsx
    - olmcp.client/src/modules/public/components/WelcomeArea.test.tsx
    - olmcp.client/src/modules/public/components/ArchPicture.tsx
    - olmcp.client/src/modules/public/components/ArchPicture.test.tsx
    - olmcp.client/e2e/welcome.spec.ts
  modified:
    - olmcp.client/src/modules/public/pages/HomePage.tsx
    - olmcp.client/src/modules/public/pages/HomePage.test.tsx
    - olmcp.client/src/components/Ridgeline.tsx
    - olmcp.client/src/components/Ridgeline.test.tsx
key-decisions:
  - "The home heading keeps letter spacing -0.035em at every size, as the type table and the screens give it. The plan says normal on tablet and desktop; the owner has not ruled"
  - "The ridgeline draws one cut picture for each screen range, so it cannot cause sideways scroll"
  - "A picture that failed is removed, because the browser draws a grey frame around it"
requirements-completed: []
coverage:
  - id: D1
    description: "Welcome area with the heading, words, buttons, arch and ridgeline at the sizes of the contract; no Next Mass, date, quote or photo"
    requirement: UI-01
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/WelcomeArea.test.tsx and pages/HomePage.test.tsx"
        status: pass
    human_judgment: false
  - id: D2
    description: "The arch keeps its size and color while the picture loads and after it fails, with no broken picture sign"
    requirement: LOAD-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/ArchPicture.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/welcome.spec.ts#the arch keeps its size and color while the picture loads, and after it failed"
        status: pass
    human_judgment: false
  - id: D3
    description: "With a slow picture and slow fonts the layout shift is 0.1 or less"
    requirement: LOAD-02
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/welcome.spec.ts, the layout shift test"
        status: pass
    human_judgment: false
  - id: D4
    description: "No sideways scroll and no covered words at every size, also at 200% text; both edges reached on a wide screen"
    requirement: WEB-05
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/welcome.spec.ts and home.spec.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "No shape of the ridgeline reaches past the sides of the screen"
    requirement: WEB-05
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/components/Ridgeline.test.tsx"
        status: pass
    human_judgment: false
  - id: D6
    description: "The first screen looks like the designed screens"
    verification: []
    human_judgment: true
    rationale: "Pictures were compared by the executor only. The owner looks in plan 31."
  - id: D7
    description: "The page in Firefox and Safari, on a real device and with a real screen reader"
    verification: []
    human_judgment: true
    rationale: "Only Chromium ran on this PC, and no screen reader was used."
duration: 28min
completed: 2026-12-29
---

# Phase 03 Plan 21: Welcome area of the home page Summary

**The home page now opens with the designed navy welcome area: heading, words, two buttons, the arch drawing and the ridgeline, which holds still while pictures and fonts arrive (layout shift about 0.001).**

## Task Commits

1. **Task 1: Welcome area and arch**
   - `2e5b185` test(03-21): describe the welcome area of the home page and its arch
   - `6a70f32` feat(03-21): add the welcome area with the arch and the ridgeline to the home page
   - `3ee7f6f` test(03-21): no shape of the ridgeline reaches past the sides of the screen
   - `7c42574` fix(03-21): cut the ridgeline to the part each screen shows
2. **Task 2: On the published app, without a jump**
   - `aa2ae6b` test(03-21): check the welcome area on the published app

## Measured layout shift

The browser's own report, summed, with fonts held 1 s and the arch drawing 2 s. The limit is 0.1. The phone and desktop test projects gave the same numbers.

| Window | Shift |
|---|---|
| 320 x 640 (phone) | 0.0016 |
| 390 x 844 (phone) | 0.0007 |
| 834 x 1194 (tablet) | 0.0008 |
| 1280 x 800 (desktop) | 0.0010 |
| 1440 x 900 (desktop) | 0.0009 |

## Tests failing first

- Task 1: 24 of 29 failed before the code (`check tdd-red-evidence`: RED_EVIDENCE_OK).
- Ridgeline: 11 of 19 failed before the fix (RED_EVIDENCE_OK).
- Task 2: this test was written after the code, so it has no failing commit. It was checked against two planted faults, no space under the text and a failed picture left in the page. 11 of 21 desktop tests failed. The code was then restored. The shift test also adds a block on purpose, to prove it sees a shift.

## Checks run, on the final code

| Check | Result |
|---|---|
| Plan verify: build, `e2e -- welcome.spec.ts` | 42 passed, 0 failed, 0 skipped |
| `npm run e2e` (published app, Chromium desktop and phone) | 212 passed, 0 failed, 0 skipped |
| `npm run test:coverage` | 520 passed, 3 expected fail, 0 skipped; lines 100%, statements 99.13% |
| Script tests with the no-skips reporter | 1611 passed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed |
| typecheck, lint, format check, build | clean, 0 warnings |
| Licenses (lock files and installed), client layout | passed |
| Package age | 369 packages, 0 failed |
| Theme tokens | 116 tokens, 0 findings |
| Size | public first load 114.9 KB of 150 (was 113.3); admin 116.0 KB of 250 |
| Notices on a fresh publish | 53 packages, 0 findings |
| Lighthouse, home page | accessibility 100, best practices 100, SEO 100; **performance 66, limit 90: fails** |

Not run: server tests (no server file changed), Firefox, WebKit, a screen reader, GitHub CI.

**The Lighthouse failure was there before this plan.** The home page with its old file put back for one build scored 67 and 68. The privacy page scored 70. Details are in `deferred-items.md`.

## Compared with the design screens

Pictures of the built app at 390, 834, 1280, 1440 and 1920 px are in the session scratchpad, not in the repository. Columns, sizes, colors, arch and ridgeline match. These differ:

| Difference | Why |
|---|---|
| The heading says "Mt.", so it takes two lines, not three, and the area is one line shorter | D-21 |
| The arch holds our drawing, not a photo label | D-251, D-277 |
| No Next Mass card on the phone and no card over the ridgeline on wide screens | D-249, D-272 |
| Office hours show as a placeholder (header, plan 18) | Placeholder of the contract |
| Page color under the ridgeline on tall screens, then the footer | Nothing else is built yet |
| Phone has no bottom menu | Plan 22 |

At 200% text:
- On a 320 px screen "Carmel" splits across two lines, and the ridgeline hides most of the arch. No words are covered and nothing scrolls sideways.
- On a tablet the arch moves under the text, with a wide gap above it.

## Decisions Made

See `key-decisions`. None is a ruling of the owner. Closest readings also taken:
- The heading is balanced on phones too. The tablet paragraph is balanced, as in the screens.
- On the phone the arch follows the words by 32 px, as the Next Mass card is left out.
- The column counts its side space inside 1240 px, as the header does (B-58).

## Deviations from Plan

**1. [Rule 3 - Blocking] The ridgeline caused sideways scroll**
- Found when it first stood on a page: 17 of the 38 tests of `home.spec.ts` failed.
- Its drawing and shapes reached past the screen. It now cuts them to the part each screen shows. The numbers of the shapes did not change.
- Files beyond the plan's list: `Ridgeline.tsx` and its test (plan 11).
- **Commits:** `3ee7f6f`, `7c42574`

**2. [Rule 1 - Bug] A failed picture drew a grey frame**
- The browser frames a broken picture with no text. The picture is now removed when it fails.
- **Commit:** `6a70f32`

**3. Task 2 has no failing-first commit.** See "Tests failing first".

**Total:** 2 auto-fixed. No change of scope, no package added, no limit changed.

## The page list of the server

The home page already has `Listed: true` in `PageList.cs`. No change was needed.

## Issues Encountered

The Lighthouse failure above. Not fixed, as this plan did not cause it.

## Open for the owner

**1. Letter spacing of the big home heading on tablet and desktop.** The plan says normal spacing. The type table of the contract and the screens say slightly tight (-0.035em). D-291 gives normal spacing to the parish name, which reads as the name beside the logo.
- A (recommended, built now): tight, as the screens.
- B: normal on tablet and desktop.

**2. A 320 px phone with text at 200%.**
- A: keep it. No words are hidden.
- B (recommended): give the ridgeline a fixed height, so it does not grow with the text and the arch shows.
- C: B, and also less side space on very narrow screens, so "Carmel" stays whole.

**3. Lighthouse performance.**
- A (recommended): a short debugging task before plan 30 finds the cause.
- B: leave it to plan 30.
- C: push the branch first, to see whether GitHub shows it too. A push needs your word.

## Requirements

`requirements ready-ids` reports WEB-05, LOAD-02 and UI-01 as blocked, because later plans declare them too. None is marked.

## Known Stubs

None. The arch shows the project's own drawing until the parish gives a photo, as D-251 and D-277 rule.

## Threat Flags

None. No picture of the design or the church is in the repository (T-03-43). No package was added (T-03-SC).

## User Setup Required

None.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

## Self-Check: PASSED

The created files are on disk and the five commits of the plan are in the branch.
