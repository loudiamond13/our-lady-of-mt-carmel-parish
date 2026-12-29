---
phase: 03-design-system-shells-and-early-deploy
plan: "20"
created: "2026-12-29T09:59:00-06:00"
updated: "2026-12-29T09:59:00-06:00"
status: complete
subsystem: ui
tags: [react, react-router, tailwind, admin-layout, lazy-loading, navigation, lucide, accessibility, playwright, net-04]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: size and admin code gate (03-07), tokens (03-08), LogoMark (03-11), useMenu, useScreenRange and SkipLink (03-12), RootLayout (03-16), PageLink, lazyPage and LoadError (03-34), public header and footer (03-18)
provides:
  - AdminLayout with a 280 px sidebar, a 96 px icon strip and a navy phone header with its menu
  - adminMenu, the one list of the seven items and the two bottom links
  - DashboardPage at /admin, which holds no data
  - A browser test that fails when a public page asks for an admin file
affects: [03-24, 03-26, 03-30, 03-31]
# Measured from plan_head_before to plan_head_after.
commits: 5
plan_head_before: 150e9e77e09494f09a8cb3d90ccfd5e47ad2db25
plan_head_after: c17ebd880d10665ae6206bfe6c266747955b1c82
actuals:
  tokens: 14100
  tasks: 3
  commits: 5
tech-stack:
  added: []
  patterns:
    - "The admin layout is a route without an address, loaded with lazyPage, and admin pages sit under it"
    - "Admin titles and items are in admin files. The router names only addresses and import()"
    - "On a phone a page's heading stands on a navy band of its own, right under the header. There is one h1"
    - "Menu items come from adminMenu"
key-files:
  created:
    - olmcp.client/src/layouts/AdminLayout.tsx
    - olmcp.client/src/modules/admin/components/adminMenu.ts
    - olmcp.client/src/modules/admin/components/AdminSidebar.tsx
    - olmcp.client/src/modules/admin/components/AdminPhoneHeader.tsx
    - olmcp.client/src/modules/admin/pages/DashboardPage.tsx
    - olmcp.client/e2e/admin-shell.spec.ts
  modified:
    - olmcp.client/src/core/routes/router.tsx
    - olmcp.client/src/core/routes/pageFiles.ts
    - olmcp.client/src/core/routes/LoadError.tsx
    - olmcp.client/src/hooks/useArrival.ts
    - olmcp.client/test/contract.ts
key-decisions:
  - "On a tablet, Weekly Bulletins (PDF) is read by its full name, as the contract changes only two names; the owner has not ruled"
  - "The current page has no look in the phone menu, only for screen readers, as in the designed screen"
  - "When the admin layout's own file fails, the load error stands alone, with no menu; the contract does not cover this"
  - "The admin load error gives no title, so the tab keeps the one the server sent"
requirements-completed: []
coverage:
  - id: D1
    description: "Sidebar of 280 px and strip of 96 px with the items, order, icons, names, sizes and colors of the contract, in view and scrolling inside themselves"
    requirement: ADM-01
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/admin/components/AdminSidebar.test.tsx"
        status: pass
    human_judgment: false
  - id: D2
    description: "Navy phone header with the menu of nine items by the rules of D-295, and one top heading at every size"
    requirement: ADM-01
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/admin/components/AdminPhoneHeader.test.tsx and src/layouts/AdminLayout.test.tsx"
        status: pass
    human_judgment: false
  - id: D3
    description: "/admin shows Dashboard and the sentence, with no names, numbers or data"
    requirement: ADM-01
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/admin/pages/DashboardPage.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/admin-shell.spec.ts#the admin portal shows its layout at each size, and axe finds nothing"
        status: pass
    human_judgment: false
  - id: D4
    description: "No public page asks for an admin file"
    requirement: NET-04
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/admin-shell.spec.ts#no public page asks for an admin file, with pointer and focus on every link"
        status: pass
      - kind: other
        ref: "node tools/gates/size-budgets.mjs: admin code: public files searched: 4, findings: 0"
        status: pass
    human_judgment: false
  - id: D5
    description: "No sideways scroll on any size, also with the menu open and at 200% text"
    requirement: WEB-05
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/admin-shell.spec.ts#/admin fits every screen size, also with the menu open and with text at 200%"
        status: pass
    human_judgment: false
  - id: D6
    description: "The layout looks like the designed screens"
    verification: []
    human_judgment: true
    rationale: "Pictures were compared by the executor only. The owner looks in plan 31."
  - id: D7
    description: "The layout in Firefox and Safari, on a real device and with a real screen reader"
    verification: []
    human_judgment: true
    rationale: "Only Chromium runs on this PC, and no screen reader was used."
duration: 27min
completed: 2026-12-29
---

# Phase 3 Plan 20: Admin layout and dashboard page Summary

**`/admin` now shows the designed admin frame (sidebar on a desktop, icon strip on a tablet, navy header with a menu on a phone) around an empty Dashboard page, and no public page downloads it.**

## Performance

- **Duration:** about 27 min from the first recorded time, plus reading before it
- **Started:** 2026-12-29T09:32:18-06:00
- **Completed:** 2026-12-29T09:59:00-06:00
- **Tasks:** 3 of 3
- **Files changed:** 19

## Accomplishments

- Seven menu items with "Pages and Links" third, then "View public site" and "Sign out". The current item is marked.
- Sidebar and strip stay in view and scroll inside themselves. The page behind does not move.
- The phone header scrolls away. Its menu follows the same rules as the public menus. When the window grows past 768 px it closes and the same heading moves to the work area.
- The layout and the page load only for `/admin`.
- First-load JavaScript: public **113.3 KB** of 150 (before: 113.2). Admin **116.0 KB** of 250, printed for the first time.
- No package was added. No server file changed.

## Task Commits

1. **Task 1** - `0d8a3b7` (test), `8eaba0a` (feat)
2. **Task 2** - `2cac0e0` (test), `f025a87` (feat)
3. **Task 3** - `c17ebd8` (test)

## Checks run, on the final code

| Check | Result |
|---|---|
| `npm run test:coverage` | 40 files, 482 passed, 3 expected fail (older tests of the console rule), 0 skipped. Lines 100%, branches 98.45% |
| `typecheck`, `lint`, `format:check` | exit 0, no warning |
| `npm run build`, `build:report` | exit 0, no warning |
| `npm run e2e -- admin-shell.spec.ts` | 16 passed |
| `npm run e2e` (published app, Chromium desktop and phone) | 170 passed, 0 failed, 0 skipped |
| Script tests with the no-skips reporter | 1611 passed, 0 failed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed, 0 skipped |
| Licenses (lock files and installed), package age, client layout | exit 0; 369 packages, 0 failed for age |
| Size and theme checks | exit 0. 116 tokens, 0 findings |
| Notices on a fresh publish | 53 packages, 0 findings |

Not run: server tests (no server file changed), Firefox and WebKit, Lighthouse, a screen reader, a real phone or tablet, and CI on GitHub (nothing is pushed).

**Test first:** tasks 1 and 2 ran against stand-ins that were not committed. Task 1: 44 of 140 failed. Task 2: 18 of 30 failed. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for one target of each, from the JUnit report (it could not read Vitest's TAP report with values over several lines). Task 3's test was written after the code, so it passed at once. It was then seen to fail against a planted load of the dashboard file on the home page.

## What a visitor sees where nothing is built

| Case | What shows |
|---|---|
| The other six admin addresses (every other menu link) | The public "We could not find that page." with the public header and footer. The server answers 200. Plan 24 builds these |
| The dashboard page's file cannot load | The load error with "Try again" in the work area, not yet in a white panel. Plan 24 |
| The admin layout's own file cannot load | The load error alone on the light page: no header, no menu. The tab keeps the server's title |

**Search engines:** `/admin` stays `Listed: false` in the server's `PageList`, so it is not offered to search engines. The "set Listed for a built page" step does not apply to admin pages.

## Compared with the design screens

Pictures of the built app are in the session scratchpad, not in the repository. Sidebar, strip, phone header and menu rows match the drawn places and sizes within 1 px. These differ:

| Difference | Why |
|---|---|
| "Dashboard" and one sentence, not the greeting, buttons and cards | D-254 |
| Seven menu items, the screens draw six | D-08, D-293 |
| The heading stands 2 px higher on tablet and desktop | The screens give the greeting a 2 px margin. The contract puts the heading at the top of the work area |
| The open menu button shows a cross | D-295 |
| The three lines of the menu icon stand a little wider apart | The lucide `Menu` icon |
| The phone header ends 20 px under the heading, not 92 | UP-11. The extra navy was for the number cards |
| Sidebar and strip stay while the page scrolls | D-276 |

On screens the pictures also show: at 600 px high the desktop sidebar fits whole, and the strip scrolls.

## Decisions Made

See `key-decisions`. None is a ruling of the owner.

## Deviations from Plan

**1. [Rule 3 - Blocking] Files beyond the plan's list**
- `pageFiles.ts` got the admin files, so that pointing at an admin link loads them early.
- `LoadError` and `useArrival` accept no title. An admin title in the router would break "titles live in admin files".
- **Commit:** `8eaba0a`

**2. [Rule 3 - Blocking] The browser test makes its own list of built files**
- CI's browser job makes only the shipped build, which has no list. The test runs the report build into a temporary folder. The file names are the same. No workflow changed.
- **Commit:** `c17ebd8`

**3. The walk over the public pages is one test for each size.** One test for all three ran past the 30 s limit of a test. The limit was not changed.

**4. Scrolling is also tested at 400 px high.** At 600 px the desktop sidebar (about 595 px) needs no scroll.

**5. The strip's logo is named by hidden words,** not by `role="img"`, which lint refuses.

**6. The heading is placed by screen range classes on the page, not by a CSS grid.** It is still one element.

**Total:** 2 auto-fixed, plus the smaller changes. No change of scope.

## Issues Encountered

None open. My first start of the app for the pictures left its process running after a shell `kill`. It was checked and stopped by its own id.

## Open for the owner

**1. What a tablet screen reader calls "Bulletins".** It hears "Weekly Bulletins (PDF)", which holds the word on screen but does not start with it. The plan says names start with the seen words. The contract changes only two names.
- A (recommended, built now): keep the contract.
- B: read "Bulletins, Weekly Bulletins (PDF)". One line in `adminMenu.ts`.

**2. When the admin layout itself cannot load.** The contract says header and menu stay, but there are none then.
- A (recommended, built now): the message and "Try again" alone.
- B: add a plain navy bar above it. It can hold no admin words, as those may not be in a public file.

**3. The focus ring after "Skip to main content".** On a tablet and desktop it cannot be seen: its left side is under the menu and the other sides are off the screen. This is like question 1 of plan 18.
- A (recommended): draw this one ring inside the main area, on the public and the admin layout.
- B: keep it as it is.

**4. The current page in the phone menu** has no look, as in the designed screen. Screen readers are told.
- A (recommended, built now): keep it.
- B: gold with a gold line, as the public desktop menu.

## Notes for later plans

- **Plan 24:**
  - The two blocks of `DashboardPage` (navy band with the heading, then the panel) are the message layout of the admin portal. Move them into one part and reuse it.
  - Add the other admin routes as children of the admin layout route in `router.tsx`, their files to `pageFiles.ts`, and their addresses to `router.test.tsx`.
  - Replace the dashboard route's `errorElement` with the panel form.
- **Plan 26:** the admin skeleton shows before the admin code arrives, so it cannot import `AdminSidebar` or `AdminPhoneHeader`. The size gate also refuses "Parish website" and "Users and Roles" in a public file.
- **B-52:** `useMenu` is unchanged.

## Requirements

`requirements ready-ids` reports ADM-01, NET-04 and WEB-05 as blocked, because later plans declare them too. None is marked.

## Known Stubs

| File | What | Who finishes it |
|---|---|---|
| `olmcp.client/src/modules/admin/pages/DashboardPage.tsx` | "This page is not ready yet." (D-254) | The phase that builds the dashboard |

## Threat Flags

None. The layout is open to anyone with the preview code, as D-253 says (T-03-41). No API address and no data were added (T-03-42).

## User Setup Required

None.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

## Self-Check: PASSED

The six new source files exist, and the five commits are in the branch history.
