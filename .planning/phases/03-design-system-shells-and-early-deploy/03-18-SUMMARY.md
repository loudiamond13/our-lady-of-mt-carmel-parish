---
phase: 03-design-system-shells-and-early-deploy
plan: "18"
created: "2026-12-29T09:12:00-06:00"
updated: "2026-12-29T09:12:00-06:00"
status: complete
subsystem: ui
tags: [react, tailwind, header, footer, navigation, lucide, accessibility, playwright]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: useMenu, useScreenRange and SkipLink (03-12), LogoMark (03-11), buttons (03-10), PageLink (03-34), pageList (03-16), lucide-react 1.90.0 (03-08, D-323)
provides:
  - PublicHeader in three forms with its menu, and PublicFooter, around every public page
  - publicMenus, the one list of public menu items
  - A public layout with the skip link, a focusable main area and the footer at the bottom of short pages
affects: [03-19, 03-20, 03-21, 03-22, 03-26, 03-28, 03-31]
# Measured from plan_head_before to plan_head_after.
commits: 5
plan_head_before: 2dc7310933dfbb031610ed8a1dc6f2671a20a0f2
plan_head_after: 58c0e8555fc6cd754e707b8f34d9410079d30b45
actuals:
  tokens: 14500
  tasks: 2
  commits: 5
tech-stack:
  added: []
  patterns:
    - "Only the header form of the present screen range is on the page"
    - "An open menu on a very low screen is limited to the screen less what stands above it, and scrolls inside itself"
    - "Menu items come from publicMenus, with addresses from pageList"
key-files:
  created:
    - olmcp.client/src/modules/public/components/publicMenus.ts
    - olmcp.client/src/modules/public/components/PublicHeader.tsx
    - olmcp.client/src/modules/public/components/PublicFooter.tsx
    - olmcp.client/src/modules/public/components/publicMenus.test.ts
    - olmcp.client/src/modules/public/components/PublicHeader.test.tsx
    - olmcp.client/src/modules/public/components/PublicFooter.test.tsx
    - olmcp.client/e2e/public-shell.spec.ts
  modified:
    - olmcp.client/src/layouts/PublicLayout.tsx
    - olmcp.client/src/layouts/PublicLayout.test.tsx
    - olmcp.client/vite.config.ts
    - olmcp.client/src/core/routes/router.test.tsx
    - olmcp.client/src/core/routes/LoadError.test.tsx
    - olmcp.client/e2e/loadError.spec.ts
    - olmcp.client/e2e/pages.spec.ts
key-decisions:
  - "The tablet menu is named Main, as in the designed screen; the contract gives it no name"
  - "On a phone the home link is read as it shows, Our Lady of Mt. Carmel, with no hidden Parish; the owner has not ruled"
  - "Give Online keeps its look on its own page, because gold words on white fail contrast; only screen readers are told"
  - "The gold line under the current menu link is a 2 px underline where the browser places it"
  - "The footer takes a `now` function, so a test can set the moment"
requirements-completed: []
coverage:
  - id: D1
    description: "The header in its three forms, with the items, order, addresses, sizes and colors of the contract"
    requirement: WEB-05
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/PublicHeader.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#every link of the header and the footer opens its page"
        status: pass
    human_judgment: false
  - id: D2
    description: "The menu opens and closes by the rules of D-295, is not a dialog, and marks the current page"
    requirement: A11Y-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/PublicHeader.test.tsx"
        status: pass
    human_judgment: false
  - id: D3
    description: "The footer with the year in the Philippines and its three links, at the bottom of a short page"
    requirement: WEB-05
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/PublicFooter.test.tsx and src/layouts/PublicLayout.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#on a short page the footer sits at the bottom of the screen"
        status: pass
    human_judgment: false
  - id: D4
    description: "No sideways scroll on any size with the menu open, also at 200% text, and the 1240 px column at 1920 px"
    requirement: UI-02
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#an open menu causes no sideways scroll on any size, also with text at 200%"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#at 1920 px header, content and footer keep the 1240 px column, with navy to both edges"
        status: pass
    human_judgment: false
  - id: D5
    description: "Icons are the lucide Menu and X at 22 px with a line of 1.9, imported by name"
    requirement: WEB-06
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/components/PublicHeader.test.tsx#the menu button has its size, fill and icon, and shows a cross while open"
        status: pass
    human_judgment: false
  - id: D6
    description: "The header and footer look like the designed screens"
    verification: []
    human_judgment: true
    rationale: "Pictures were compared by the executor only. The owner looks in plan 31."
  - id: D7
    description: "Header and footer in Firefox and Safari, and with a real screen reader"
    verification: []
    human_judgment: true
    rationale: "Only Chromium runs on this PC, and no screen reader was used."
duration: 23min
completed: 2026-12-29
---

# Phase 3 Plan 18: Public header, menu and footer Summary

**Every public page now has the designed header, with its menu in three forms for phone, tablet and desktop, and the footer with the year in the Philippines.**

## Performance

- **Duration:** about 23 min from the first recorded time, plus reading before it
- **Started:** 2026-12-29T08:48:44-06:00
- **Completed:** 2026-12-29T09:12:00-06:00
- **Tasks:** 2 of 2
- **Files changed:** 14

## Accomplishments

- Desktop shows the whole menu, tablet shows "Mass Times", "Give Online" and a menu button, a phone shows the logo, the name and a menu button.
- The open menu pushes the page down. On a screen under 500 px high it fits the screen and scrolls inside itself.
- The strip shows `[OFFICE HOURS]`, `[PARISH PHONE]` and `[PARISH EMAIL]` as plain text.
- The footer stands on every size and sits at the bottom of a short page.
- The skip link is the first Tab stop and moves focus to the main area.
- Header and footer are the same elements while pages change. A failed page keeps them too.
- First-load JavaScript of the public pages is **113.2 KB** of 150 (before: 109.7). `lucide-react` 1.90.0 is now named in the notices file.

## Task Commits

1. **Task 1** - `5d0c330` (test), `3567a7a` (feat)
2. **Task 2** - `152b545` (test), `a2fcc0c` (feat)
3. **Two older browser tests** - `58c0e85` (test)

## Checks run, on the final code

| Check | Result |
|---|---|
| `npm run test -- src/modules/public/components src/layouts` | 86 passed, six runs in a row |
| `npm run test:coverage` | 35 files, 413 passed, 3 expected fail (older tests of the console rule), 0 skipped. Lines 100%, branches 98.19% |
| `typecheck`, `lint`, `format:check` | exit 0, no warning |
| `npm run build`, `build:report` | exit 0, no warning |
| `npm run e2e -- public-shell.spec.ts` | 22 passed |
| `npm run e2e` (published app, Chromium desktop and phone) | 154 passed, 0 failed, 0 skipped |
| Script tests with the no-skips reporter | 1611 passed, 0 failed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed, 0 skipped |
| Licenses (lock files and installed), package age | exit 0; 369 packages, 0 failed for age |
| Size, theme and client layout checks | exit 0. 113.2 KB, 116 tokens, 0 findings |
| Notices on a publish made as CI makes it | 53 packages, 0 findings |

Not run: server tests (no server file changed), Firefox and WebKit, Lighthouse, a screen reader, and CI on GitHub (nothing is pushed). The browser test of Task 2 was not run before the footer was written; its red proof is the two client test sets.

**Test first:** Task 1 ran against stand-ins that were not committed: 48 failed, 15 passed. Task 2: the footer tests failed 12 of 19 and the layout tests 3 of 15. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for one target of each task.

## Compared with the design screens

Pictures were taken of the published app at 390, 834, 1440 and 1920 px, menu closed and open, and compared with the screens. Places and sizes match. These differ:

| Difference | Why |
|---|---|
| "Mt. Carmel", not "Mount Carmel" | D-21 |
| "[OFFICE HOURS]", not the drawn hours | D-290 |
| The footer also has "Mass Intentions", and shows on phones | D-252, D-273 |
| The current desktop menu link is gold with a gold line | D-294. The screens show no current page |
| The open menu button shows a cross | D-295. The screens keep the three lines |
| The three lines of the menu icon stand a little wider apart | The contract names the lucide `Menu` icon. The screens draw their own lines |
| The footer is 100 px high, not 99 | Links are at least 44 px high; the drawn ones are 43 |

The home page is still only its heading, without style. The welcome area is plan 21.

## Deviations from Plan

**1. [Rule 3 - Blocking] Older tests looked for the home link by the full name**
- **Found during:** Tasks 1 and 2
- **Issue:** a phone now reads "Our Lady of Mt. Carmel", as the plan asks. Four client tests and four browser tests (phone project) failed.
- **Fix:** they look for the phone name. In the browser tests the match holds for both forms.
- **Files:** `router.test.tsx`, `LoadError.test.tsx`, `loadError.spec.ts`, `pages.spec.ts`
- **Commits:** `3567a7a`, `58c0e85`

**2. One test number corrected after the red run.** The desktop header is 130.5 px high, not 131: the drawn row is 44.5 px and the capture had rounded it.

**Also:** `vite.config.ts` now bundles `lucide-react` up front, as plan 03-08 asked of its first user.

**Total:** 1 auto-fixed. No change of scope.

## Open for the owner

**1. The skip link leaves a blue line under the header.** After "Skip to main content", the focus ring goes around the main area. Its top side lies on the navy header, where blue is weak, and the footer covers the bottom.
- A (recommended): draw this one ring inside the main area, so all four sides show on the light page. One class in `PublicLayout.tsx`.
- B: keep it as it is.

**2. "Give Online" on its own page.** Gold words on white fail contrast, so the button does not change. Screen readers are told it is the current page.
- A (recommended): keep it.
- B: add a gold line under the button.

**3. What a screen reader calls the home link on a phone.** The phone shows no "Parish".
- A (recommended, built now): read what shows, "Our Lady of Mt. Carmel".
- B: add a hidden "Parish", so it is the same on every size. One span in `PublicHeader.tsx`.

**Readings built as the dispatch asked**
- B-52: an open menu stays open on Back or Forward. To change it, close on a change of address in `src/hooks/useMenu.ts`.
- B-58: the 24 px at the sides are inside the 1240 px column. To change it, edit the column classes in `PublicHeader.tsx`, `PublicFooter.tsx` and `MessagePage.tsx`.

## Notes for later plans

- **Plan 22:** the More sheet uses `phoneMenu` from `publicMenus.ts`. The bottom menu and `pb-menu-room` are not built here.
- **Plan 21:** the header is one navy block, and `main` starts right under it.
- **Plan 26:** the header and footer are in `PublicLayout`.

## Requirements

`requirements ready-ids` was asked about WEB-05, WEB-06, UI-02 and A11Y-02. Later plans declare all four, so none is marked here.

## Known Stubs

None added. The bracket placeholders are intended (D-250).

## Threat Flags

None. A test holds the exact placeholders (T-03-37). No package was added.

## User Setup Required

None.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

## Self-Check: PASSED

The seven new files exist, and the five commits are in the branch history.
