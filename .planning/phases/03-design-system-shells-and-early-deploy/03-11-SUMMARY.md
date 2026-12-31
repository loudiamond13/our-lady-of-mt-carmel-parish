---
phase: 03-design-system-shells-and-early-deploy
plan: "11"
created: "2026-12-27T22:25:30-06:00"
updated: "2026-12-27T22:25:30-06:00"
status: complete
subsystem: ui
tags: [svg, react, tailwind, drawings, share-card, playwright]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: design tokens, display font and stylesheet check (03-08, tasks done before its halt)
provides:
  - LogoMark in its looks for navy and for white
  - Ridgeline, and its points as plain data in ridgelineShapes
  - arch.svg, the church drawing for the arched picture
  - share-card.png and the script that draws it
affects: [03-16, 03-19, 03-21, 03-23, 03-28, 03-31]
actuals:
  tokens: 7000
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 91f6dee8cde258d64d026764054debdd1747d039
plan_head_after: 1be84fa41073c0309cbffb27a902a6e4014ab03f
tech-stack:
  added: []
  patterns:
    - "Drawings take their colors from token classes; a drawing file of its own holds the contract's values"
    - "One drawing shows a different middle part per screen size by its width and margin, with no script and no style attribute"
    - "A finished picture is checked from its own bytes, down to the pixels, with Node only"
key-files:
  created:
    - olmcp.client/src/components/LogoMark.tsx
    - olmcp.client/src/components/LogoMark.test.tsx
    - olmcp.client/src/components/Ridgeline.tsx
    - olmcp.client/src/components/Ridgeline.test.tsx
    - olmcp.client/src/components/ridgelineShapes.ts
    - olmcp.client/src/assets/arch.svg
    - olmcp.client/public/share-card.png
    - tools/share-picture/share-picture.mjs
    - tools/share-picture/share-picture.test.mjs
    - tools/share-picture/arch-colors.test.mjs
  modified:
    - olmcp.client/test/contract.ts
key-decisions:
  - "The ground in the arch is the brighter blue ridge-middle, so the ridgeline's dark mountains stay whole in front of it; the contract names no color per part and the owner has not ruled"
  - "The share picture breaks the name as 'Our Lady of' and 'Mt. Carmel Parish', with the line height and letter spacing of the home heading; the owner has not ruled"
  - "The cross on the drawn church is the light color, because the contract keeps gold in the arch for the star"
  - "The package gate already accepts the PNG, so it was not changed"
requirements-completed: []
coverage:
  - id: D1
    description: "The logo mark, with the contract's numbers, looks for navy and white, any size, skipped by screen readers"
    requirement: WEB-05
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/components/LogoMark.test.tsx"
        status: pass
    human_judgment: false
  - id: D2
    description: "The ridgeline: eleven shapes in token colors, 250, 200 and 170 px high, showing 1440, 960 and 720 of the drawing"
    requirement: WEB-05
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/components/Ridgeline.test.tsx"
        status: pass
    human_judgment: false
  - id: D3
    description: "The drawing in the arch: church with a cross, two layers of hills, one gold star, in the six colors only"
    requirement: WEB-05
    verification:
      - kind: unit
        ref: "tools/share-picture/arch-colors.test.mjs"
        status: pass
    human_judgment: true
    rationale: "Colors, content and framing are tested. Whether the drawing looks right is the owner's call in plan 31."
  - id: D4
    description: "The share picture: 1200 by 630, navy, the parish name in white in two lines, no hidden parts"
    requirement: PUB-14
    verification:
      - kind: unit
        ref: "tools/share-picture/share-picture.test.mjs"
        status: pass
    human_judgment: true
    rationale: "Size, colors, margins and parts are tested. The line break and the look are the owner's call."
duration: 11min
completed: 2026-12-27
---

# Phase 3 Plan 11: Logo mark, ridgeline, arch and share picture Summary

**The project now has its own pictures: the logo mark, the ridgeline, a church drawing for the arch and a navy share picture with the parish name. No package was added.**

## Performance

- **Duration:** 11 min
- **Started:** 2026-12-27T22:14:30-06:00
- **Completed:** 2026-12-27T22:25:30-06:00
- **Tasks:** 3
- **Files:** 10 new, 1 changed

No page uses these yet, so nothing changes on screen today.

## Task Commits

1. **Task 1 (logo mark, ridgeline)** - `c9b39a2` (test), `36632cc` (feat)
2. **Task 2 (arch drawing)** - `625052d` (test), `0bcbf16` (feat)
3. **Task 3 (share picture)** - `46ce5aa` (test), `1be84fa` (feat)

**Test first:** each test set ran against an empty stand-in, which was not committed. Task 1 failed 17 of 22, task 2 failed 4 of 6, task 3 failed 5 of 6. The tests that passed there guard things an empty stand-in cannot break (a size class, a file size). `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for a target of each task.

## What I saw

**The arch drawing**, at 460 by 600, 300 by 470 and 280 by 350, alone and with the ridgeline over it. These were mock pages with the sizes of the contract, because the real welcome area is built in plan 21.

- A pale church front with a pointed roof, a cross on top, a round window, an arched door and two side wings. A gold star sits up and to the right. Dark hills stand behind it and it stands on brighter blue ground.
- The church and the star are fully in view and easy to read at all three sizes, also on the phone.
- The ridgeline runs across the lower part and leaves the church clear. Its middle mountain shows whole in front of the arch on the phone.
- Below the church there is a large plain blue area, most of all on the desktop. It is calm but plain.
- My first colors had dark ground. The ridgeline's mountain then melted into the arch, so I swapped the two hill colors. I also closed two hairline gaps at the side wings.

**The share picture:** plain navy, with "Our Lady of" over "Mt. Carmel Parish" in large white Red Hat Display, centered, with wide margins. I compared the words with D-21 letter by letter: "Our Lady of Mt. Carmel", with "Mt." and not "Mount", then "Parish". Drawing it twice gave the same bytes.

**The logo mark** was checked by tests only, at 40, 44, 56 and 64 px. I did not look at a picture of it.

## How later plans use these

- `<LogoMark surface="navy" | "white" size="size-10 md:size-11" />`. The size is given as classes.
- `<Ridgeline className="absolute inset-x-0 -bottom-0.5" />`. It sets its own height and no position; the block gives the place and its last strip in the page color.
- `ridgelineShapes` is a list of `{ color, points }`. `color` is the token name, and a point is `[across, down]`. Plan 23 can build its file and compare with it.
- `arch.svg` is 460 by 600. Use it as a picture that fills the arch and stays centered. The test keeps the church and star inside the arch at all three sizes.
- To draw the share picture again: `node tools/share-picture/share-picture.mjs`. It needs the client packages and Playwright's Chromium.

## Questions for the owner

The contract gives no answer to these two. I took option A in both so the work could finish. Changing either one is a few minutes.

### 1. Hill colors in the arch

- **A (recommended, as built):** bright blue ground, dark hills behind. The ridgeline stays whole in front.
- **B:** dark ground, bright hills behind. Calmer, but the ridgeline's middle mountain disappears into the arch on the phone.

### 2. Where the name breaks on the share picture

- **A (recommended, as built):** "Our Lady of" / "Mt. Carmel Parish". The two lines are close in weight, and it breaks where the phone header does.
- **B:** "Our Lady of Mt. Carmel" / "Parish", as the desktop header does. The first line comes very near the 100 px margin.

The line height (1.02) and letter spacing are those of the home heading.

## Checks run

| Check | Result |
|---|---|
| `npm run test -- src/components` | 22 passed |
| `node --test tools/share-picture/arch-colors.test.mjs` | 6 passed |
| `node --test tools/share-picture/share-picture.test.mjs` | 6 passed |
| Script tests, as CI runs them | 1519 passed, 0 failed, 0 skipped |
| Typecheck, lint, format | clean |
| Client tests with coverage | 174 passed, 3 expected fail; lines 100%, branches 97.53% |
| Lint rule check | 54 passed |
| Client build and report build | no warnings |
| Size, theme and client layout gates | exit 0; 116 tokens, 0 findings; public first load 99.5 KB of 150 |
| Package gate on a sample package with the real picture | exit 0, 0 findings |

Not run: the browser suite (`npm run e2e`, no page uses these yet), the server build and tests (no server file changed), Firefox and WebKit, Lighthouse, a real screen reader, and CI on GitHub (nothing is pushed).

## Deviations from Plan

- **Package gate not changed.** `package-content.mjs` and its test are in the plan's file list. The gate already accepts a `.png` in the web folder, so the plan's condition for a change was not met.
- **`test/contract.ts`** gained three colors of the contract (middle ridge, its facets, page).
- **More checks than asked.** The picture test also reads the pixels: white on navy only, centered, 100 px margins, two lines. The arch test also checks the framing at the three sizes and that gold is only the star.
- **[Rule 1] A lint finding in my own test** (an unsafe type claim in `Ridgeline.test.tsx`) was fixed before the feature commit.

**No new token** was needed, so `index.css` and `theme-tokens.mjs` did not change.

The ridgeline's heights are written in the project's spacing steps, which are exactly 250, 200 and 170 px at the normal text size. With a larger browser text size they grow with it, as the other parts do.

## Issues Encountered

None besides the questions above.

## User Setup Required

None.

## Next Phase Readiness

- The welcome area (plan 21), the lock page (plan 23) and the share card (plan 19) have their pictures.
- WEB-05 and PUB-14 stay open: later plans share them.
- The owner looks at the drawings in plan 31. Nothing is approved yet.
- 03-08 stays halted for the owner.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-27*

## Self-Check: PASSED

The 10 new files exist, and the six commits are in the branch history.
