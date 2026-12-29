---
phase: 03-design-system-shells-and-early-deploy
plan: "22"
created: "2026-12-29T13:14:00-06:00"
updated: "2026-12-29T13:36:44-06:00"
status: complete
subsystem: ui
tags: [react, tailwind, navigation, bottom-menu, safe-area, lucide, accessibility, playwright]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: pb-menu-room and the sheet tokens (03-08), useMenu and useScreenRange (03-12), public header, footer and publicMenus (03-18), the welcome area (03-21), the closing of menus on a page change (261229-fr1), the blue frame (261229-hk3)
provides:
  - BottomMenu and MoreSheet on every public page below 768 px
  - Room below the footer, so the menu never covers a page
  - A page that draws into the safe areas and keeps its sides clear of a notch
  - A browser test of the phone menus on the published app
affects: [03-26, 03-28, 03-30, 03-31]
# Measured from plan_head_before to plan_head_after.
commits: 11
plan_head_before: 635be4fb3808ffe7756d10e6767c918d7739a1ea
plan_head_after: 217235b4bb935790cc356bd20bf0bd2ede6d46a9
actuals:
  tokens: 10501
  tasks: 2
  commits: 11
tech-stack:
  added: []
  patterns:
    - "A fixed bar and its sheet share one fixed box, bar first in the page and drawn at the bottom, so the sheet follows its button in reading order"
    - "The room for a fixed bar is padding of the footer, so no other color shows above the bar"
    - "Safe areas: the body keeps the sides clear, and each fixed part adds its own"
key-files:
  created:
    - olmcp.client/src/modules/public/components/BottomMenu.tsx
    - olmcp.client/src/modules/public/components/MoreSheet.tsx
    - olmcp.client/src/modules/public/components/BottomMenu.test.tsx
    - olmcp.client/src/modules/public/components/MoreSheet.test.tsx
    - olmcp.client/e2e/public-menus.spec.ts
  modified:
    - olmcp.client/src/layouts/PublicLayout.tsx
    - olmcp.client/src/layouts/PublicLayout.test.tsx
    - olmcp.client/src/modules/public/components/PublicHeader.tsx
    - olmcp.client/src/modules/public/components/PublicFooter.tsx
    - olmcp.client/src/modules/public/components/publicMenus.ts
    - olmcp.client/src/components/SkipLink.tsx
    - olmcp.client/src/index.css
    - olmcp.client/index.html
    - olmcp.client/e2e/pages.spec.ts
    - olmcp.client/e2e/support/mainFrame.ts
key-decisions:
  - "The More button keeps its look while the sheet is open, as the design screen shows. The owner has not ruled"
  - "Where a word does not fit a fifth of the screen, the bottom menu wraps to a second row and no word is broken"
  - "A sheet link turns navy under the pointer, the hover of a link on light. The contract names no hover for the sheet"
  - "viewport-fit=cover was missing and is now set, with the sides kept clear of a notch"
requirements-completed: []
coverage:
  - id: D1
    description: "Bottom menu with Home, Mass, News, Bulletin and More, below 768 px only, at any height"
    requirement: UI-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/BottomMenu.test.tsx and src/layouts/PublicLayout.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/public-menus.spec.ts#on a phone the public pages are reached by pressing links, starting at home"
        status: pass
    human_judgment: false
  - id: D2
    description: "More sheet with the links of the header menu, not a dialog, with the menu rules of D-295 and D-326"
    requirement: WEB-05
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/MoreSheet.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/public-menus.spec.ts#Tab goes from \"More\" into the sheet, which leaves the page where it is"
        status: pass
    human_judgment: false
  - id: D3
    description: "The menu covers no focused control, footer link or end of a page (D-273)"
    requirement: UI-01
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/public-menus.spec.ts, the Tab walk and the end of page tests"
        status: pass
    human_judgment: false
  - id: D4
    description: "Menu, sheet and page stay clear of a notch and a home bar"
    requirement: UI-03
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/public-menus.spec.ts#the menu, the sheet and the page stay clear of a notch and of the home bar"
        status: pass
    human_judgment: true
    rationale: "Only Chromium's pretended safe areas. No real iPhone was used."
  - id: D5
    description: "The phone menus look like the designed screen"
    verification: []
    human_judgment: true
    rationale: "Pictures were compared by the executor only. The owner looks in plan 31."
duration: 50min
completed: 2026-12-29
---

# Phase 3 Plan 22: Bottom menu and More sheet Summary

**Below 768 px every public page now has the fixed menu of Home, Mass, News, Bulletin and More, with a sheet for Sacraments, About, Contact and Give Online, and nothing is hidden behind it.**

## Performance

- **Duration:** about 50 min, from 12:31, plus reading before it
- **Started:** 2026-12-29T12:31:02-06:00
- **Completed:** 2026-12-29T13:14:00-06:00
- **Tasks:** 2 of 2
- **Files changed:** 15

## Accomplishments

- The menu is white with a top line, five equal items of 60 px, the current page blue and bold.
- The sheet sits right above the menu, comes after "More" in reading order, and scrolls inside itself on a low screen.
- The footer keeps the room below, in navy, so no other color shows between it and the menu.
- From 768 px there is no bottom menu and no room for one, at any height.
- The blue frame of D-334 stays under the menu, and its bottom side can be scrolled into view.
- First load of the public pages is **116.0 KB** of 150 (before: 115.0).

## Task Commits

1. **Task 1: Bottom menu and More sheet**
   - `60036ad` test: describe the bottom menu of a phone and its More sheet
   - `9fce14e` feat: add the bottom menu of a phone and its More sheet
   - `fbad63c` test: allow for rounding and follow the lint rules
2. **Task 2: On the published app**
   - `c7cdc9d` test: check the phone menus on the published app
   - `fbdf3df` test: correct three mistakes of the phone menu test
3. **Words apart with enlarged text**
   - `c5c73c4`, `b483a40` (test), `bb33e95` (fix)
4. **Two older browser tests**
   - `0b8f095` (test)
5. **Two rows fit the room at every text size**
   - `6081d3c` (test), `217235b` (fix)

## Tests failing first

- Task 1: 38 of 56 failed against empty stand-ins. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for one target.
- Task 2: 28 of 30 failed on the published app before the menu existed. This run was not put through `check tdd-red-evidence`.
- Words apart: the test failed at 150% and 200%. Its first form asked for 6 px between words. The space that gave that made two rows at 150%, so it now asks for 3.5 px. That form failed against the old part at 200%, and that evidence was accepted.
- Two rows: the test failed at 157% and 165% with 139.8 px against 138.2 and 145.8 against 145.2. `RED_EVIDENCE_OK`.

## The trial of the plan

With the room below the content taken away (`PublicFooter` without `pb-menu-room`), all 8 walk tests failed:

```
Error: /
-  Array []
+  Array [
+    "Mass Intentions: 10 px",
+    "Privacy: 10 px",
+    "Staff sign in: 54 px",
+  ]
8 failed
```

The room was then put back and the client built again.

## Checks run, on the final code

| Check | Result |
|---|---|
| `npm run e2e` (published app, Chromium desktop and phone) | 270 passed, 0 failed, 0 skipped. The report gate passed |
| `npm run test:coverage` | 44 files, 582 passed, 3 expected fail (older tests of the console rule), 0 skipped. Lines 100%, branches 98.59% |
| Script tests with the no-skips reporter | 1672 passed, 0 failed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed, 0 skipped |
| typecheck, lint, format check, build, build report | exit 0, no warning |
| Size budgets | public 116.0 KB of 150, admin 116.7 KB of 250 |
| Theme tokens, client layout | 116 tokens, 0 findings; passed |
| Licenses (lock files and installed), package age | passed; 369 packages, 0 failed |

The script tests, `lint-rules.check.mjs`, licenses, package age and client layout ran before the last three commits, which change the bottom menu, its test and two browser test files. The rest ran on the final code.

**Not run:** server tests (no server file changed), Firefox and WebKit, a real phone, a screen reader, Lighthouse, the notices check (no package change), GitHub CI (nothing is pushed).

## Compared with the design screen

Pictures of the published app are in the session scratchpad folder `bottom-menu/`, not in the repository: 320, 390 and 767 px with the menu closed and the sheet open, pages scrolled to their end, 640 by 320, 844 by 390, 320 px with text at 150% and 200%, and pretended notches. All were looked at. Sizes, colors and places match. These differ:

| Difference | Why |
|---|---|
| Five items of one width. In the screen "More" is 12 px wider | The contract asks for five equal items |
| The dots of "More" look heavier | The contract names lucide `Ellipsis` at a 3.4 line. The screen draws its own dots |
| The footer stands above the menu | D-273 |
| The sheet comes after the menu in the page, not before | The contract asks for that reading order |

## Deviations from Plan

**1. [Rule 2 - Missing] The viewport tag had no `viewport-fit=cover`**
- Without it the safe area of `pb-menu-room` is always 0.
- Added, test first. The body keeps `env(safe-area-inset-left)` and `-right`, so a phone held sideways looks as before. The menu, the sheet and the skip link add their own.
- Files: `index.html`, `index.css`, `SkipLink.tsx`. Commits `60036ad`, `9fce14e`.

**2. [Rule 1 - Bug] The bottom menu covered the header menu on a very low screen**
- At 640 by 320 the last link of the open header menu lay under the new menu.
- The header menu now ends above it and scrolls inside itself (D-271).
- File: `PublicHeader.tsx`. Commit `9fce14e`.

**3. [Rule 1 - Bug] With enlarged text the words ran into each other**
- At 320 px and 200% it read "HomeMassNewsBulletin". The pictures showed it, not the tests.
- Each item has 2 px at each side. A first try with more space was too wide at 150% text and was dropped before its commit.
- Commits `c5c73c4`, `b483a40`, `bb33e95`.

**4. [Rule 1 - Bug] Two rows were a little taller than the room**
- Measured at 320 px: from about 156% to 165% text the menu was up to 1.6 px taller than the room, against D-273.
- The space above and below the menu is now in px (4 and 8), the same at normal text size. With large text the menu is a little shorter than in the design's proportion.
- Commits `6081d3c`, `217235b`.

**5. [Rule 3 - Blocking] Two older browser tests**
- `pages.spec.ts` found two "News" links. It now takes the one of the page.
- The frame test compares where everything stands. The home page at 390 by 844 now scrolls a few px, and the helper added that scroll to fixed and hidden elements. It measures those from the screen. They are still checked.
- Commit `0b8f095`.

**6. "Every public page is reached by links" has two exceptions.** "Plan a Visit" has no link on a phone (D-290). "Sign out" is a link of the admin portal. The test names both, so a new page without a link fails.

**7. Files beyond the plan's list:** `publicMenus.ts` (the four links of the bottom menu), `PublicFooter.tsx` (a `className`), and the files named above.

**Total:** 5 auto-fixed. No package added. No limit changed.

## Good to know

- **Enlarged text on a 320 px phone.** Measured on the published app, menu height against room: 150% one row, 73 in 132; 157% two rows (three items and two), 133 in 138; 165%, 138 in 145; 200%, 153 in 176. The footer links stay 43 px or more above the menu.
- **Little room to spare.** At 150% one row has 12 px to spare, about 4%. At 157% two rows have 5 px to spare.
- **Linux letters are wider.** The 150% test has about 4% to spare. It has not run on GitHub.

## Decisions Made

See `key-decisions`. None is a ruling of the owner.

## Open for the owner

**1. "More" while its sheet is open.**
- A (recommended, built now): no change of look, as the design screen. Screen readers hear that it is open.
- B: a cross in place of the dots, as the header menu button does (UP-14 speaks of a cross).
- C: blue words and dots while open.

**2. The bottom menu with enlarged text on a narrow phone.**
- A (recommended, built now): a second row, with whole words.
- B: always one row, with words broken inside their place, such as "Bulle" and "tin".

**3. A sheet link under a mouse pointer.** A phone has no pointer, so this shows only in a narrow desktop window.
- A (recommended, built now): navy words, the hover of links on light. It is hardly visible on the dark words.
- B: a pale blue fill behind the row, the hover of white surfaces.

## Requirements

`requirements ready-ids` was asked about UI-01, UI-02, UI-03 and WEB-05. Later plans declare them too, so none is marked here.

## Known Stubs

None.

## Threat Flags

None. The menus hold fixed links to our own pages. The browser test compares the boxes at every Tab stop (T-03-44). No package was added (T-03-SC).

## User Setup Required

None.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

## Self-Check: PASSED

The five new files and the eleven commits are present.

## Repair after the full check

- The full check after this plan failed once: 269 of 270 browser tests passed. The walk at 320 by 640 px reported the file of the home page as a dropped request.
- Cause: a link loads its page early on focus, as planned. The test left the page before the file was there. With that file made slow on purpose, all four walk tests failed in the same way.
- Repair, in the tests only: the walk waits until no file is loading (`allLoaded` in `e2e/support/watch.ts`). With the slow file, all four then passed and no request was dropped. No check was loosened.
