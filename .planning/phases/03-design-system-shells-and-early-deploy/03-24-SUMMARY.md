---
phase: 03-design-system-shells-and-early-deploy
plan: "24"
created: "2026-12-29T14:17:00-06:00"
updated: "2026-12-29T14:17:26-06:00"
status: complete
subsystem: ui
tags: [react, react-router, admin-layout, not-found, load-error, lazy-loading, accessibility, playwright, net-04]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: AdminLayout, adminMenu and DashboardPage (03-20), PageList with 20 addresses (03-19), lazyPage, LoadError and PageLink (03-34), Panel and buttonClasses (03-10)
provides:
  - All seven admin addresses with their heading, tab title and "This page is not ready yet."
  - AdminMessage, the one layout for not ready, not found and load error in the admin portal
  - The admin not found page at every other address below /admin
  - adminPageList, the address, heading and tab title of each admin page
  - A browser test that compares the app's two address lists with the server's list of 20
affects: [03-26, 03-28, 03-30, 03-31]
# Measured from plan_head_before to plan_head_after.
commits: 6
plan_head_before: 65f884c989a2a173e9b75f6fa444d7035db4285f
plan_head_after: 2b3d42ed52e6e9b5bb935114f09dc3fd23be6d1d
actuals:
  tokens: 10400
  tasks: 2
  commits: 6
tech-stack:
  added: []
  patterns:
    - "The routes name admin addresses only (adminNotReadyAddresses in pageFiles.ts). Headings and titles are in adminPageList"
    - "A layout hands its message look to LoadError as the outlet context, so LoadError imports no admin file"
    - "An admin page that is only a message is AdminMessage"
    - "A menu item takes its name from adminPageList"
key-files:
  created:
    - olmcp.client/src/modules/admin/components/AdminMessage.tsx
    - olmcp.client/src/modules/admin/pages/adminPageList.ts
    - olmcp.client/src/modules/admin/pages/AdminNotReadyPage.tsx
    - olmcp.client/src/modules/admin/pages/AdminNotFoundPage.tsx
    - olmcp.client/e2e/admin-pages.spec.ts
  modified:
    - olmcp.client/src/core/routes/router.tsx
    - olmcp.client/src/core/routes/pageFiles.ts
    - olmcp.client/src/core/routes/LoadError.tsx
    - olmcp.client/src/layouts/AdminLayout.tsx
    - olmcp.client/src/modules/admin/components/adminMenu.ts
    - olmcp.client/src/modules/admin/pages/DashboardPage.tsx
    - olmcp.client/src/components/MessagePage.tsx
key-decisions:
  - "The admin layout gives the tab the name of an admin page that could not load, as the contract asks. LoadError still gets no admin title. The owner has not ruled"
  - "On a phone the admin panel's margins and padding stay in px when text grows, so long words fit at 200%. The owner has not ruled"
  - "The browser spec that reads adminPageList switches one lint rule off for that one import line. The owner has not ruled"
requirements-completed: [PUB-13]
coverage:
  - id: D1
    description: "All seven admin addresses open in the admin layout with their heading, the sentence in a white panel and their tab title; the menu item is marked"
    requirement: ADM-01
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/core/routes/router.test.tsx and src/modules/admin/pages/AdminNotReadyPage.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/admin-pages.spec.ts#every admin page opens, fits 320 px also with text at 200%, and axe finds nothing"
        status: pass
    human_judgment: false
  - id: D2
    description: "An unknown admin address keeps the menu, shows the not found words with \"Go to the dashboard\", has the admin tab title and answers 404"
    requirement: PUB-13
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/admin-pages.spec.ts#/admin/x answers 404 with the admin title, and keeps the admin layout"
        status: pass
    human_judgment: false
  - id: D3
    description: "An admin page that cannot load says so in the white panel, the menu keeps working, and Try again works, also when the layout file itself is missing"
    requirement: LOAD-04
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/core/routes/LoadError.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/admin-pages.spec.ts, the three blocked file tests"
        status: pass
    human_judgment: false
  - id: D4
    description: "The app's two address lists hold the server's 20, and the server sends each admin title with noindex"
    requirement: ADM-01
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/admin-pages.spec.ts, the list test and the head tests"
        status: pass
    human_judgment: false
  - id: D5
    description: "No public file holds admin words"
    requirement: NET-04
    verification:
      - kind: other
        ref: "node tools/gates/size-budgets.mjs: admin code: public files searched: 4, findings: 0"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/admin-shell.spec.ts#no public page asks for an admin file"
        status: pass
    human_judgment: false
  - id: D6
    description: "The admin messages look as the contract says"
    verification: []
    human_judgment: true
    rationale: "Pictures were compared by the executor only. The design has no screen for these messages (D-25). The owner looks in plan 31."
  - id: D7
    description: "The admin messages in Firefox and Safari, on a real device and with a real screen reader"
    verification: []
    human_judgment: true
    rationale: "Only Chromium runs on this PC, and no screen reader was used."
duration: 36min
completed: 2026-12-29
---

# Phase 3 Plan 24: Admin pages and admin messages Summary

**Every admin menu item now opens its own page, and "not ready", "not found" and "could not load" keep the admin menu, with the words in a white panel.**

## Performance

- **Duration:** about 36 min, plus reading before it
- **Started:** 2026-12-29T13:40:00-06:00
- **Completed:** 2026-12-29T14:17:00-06:00
- **Tasks:** 2 of 2
- **Files changed:** 21

## Accomplishments

- Six new addresses below `/admin` show their heading and "This page is not ready yet." `/admin` looks as before.
- Any other address below `/admin` shows "We could not find that page." with "Go to the dashboard". No menu item is marked.
- A page that cannot load says so in the panel. The tab takes the name of that page, and every other menu item still works.
- When the layout file itself is missing, the message stands alone and "Try again" works.
- The app's two address lists hold the same 20 as the server. Client and server titles agree: no difference found.
- First load: public **116.4 KB** of 150 (before: 116.0), admin **117.7 KB** of 250 (before: 116.7). Admin words in public files: 0 findings.
- No package was added. No server file changed.

## Task Commits

1. **Task 1: All admin pages and the admin messages**
   - `deb0d65` test: describe every admin page and the admin messages
   - `293212d` feat: give every admin address its page and the admin messages
   - `adb98a1` test: follow the lint rules and the new admin page files
2. **Task 2: Server and client agree, on the published app**
   - `9055a9c` test: check every admin address on the published app
3. **Long words at 200% text**
   - `5cd727f` test, `2b3d42e` fix

## Tests failing first

- **Task 1:** against empty stand-ins that were not committed, 51 failed and 185 passed. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for `/admin/mass-schedule opens in the admin layout ...`: the public "not found" page showed there, which is the planned reason.
- **Task 2:** the spec was written before the code of task 1. Its failing run was made afterwards, with the old `router.tsx` put back for one build: 8 failed, 20 passed. The 20 check what the server (plan 19) and the load error (plan 34) already did. This run was not put through `check tdd-red-evidence`.
- **Long words:** 2 failed, 85 passed. A word stood 44 px outside the button.

## Checks run, on the final code

| Check | Result |
|---|---|
| `npm run e2e` (published app, Chromium desktop and phone) | 298 passed, 0 failed, 0 skipped. The report gate passed |
| `npm run test:coverage` | 48 files, 642 passed, 3 expected fail (older tests of the console rule), 0 skipped. Lines 100%, branches 98.64% |
| Script tests with the no-skips reporter | 1672 passed, 0 failed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed, 0 skipped |
| typecheck, lint, format check, build, build report | exit 0, no warning |
| Size budgets, theme tokens, client layout | exit 0. 116 tokens, 0 findings |
| Licenses (lock files and installed), package age | 258 npm packages 0 failed; 369 packages 0 failed for age |

**Not run:** server tests (no server file changed), `npm audit` and the notices check (no package change), Firefox and WebKit, a real phone, a screen reader, Lighthouse, GitHub CI (nothing is pushed).

## Older tests that changed

| Test | Change | Why |
|---|---|---|
| `router.test.tsx` | "another admin address shows the public not found page" is gone. The route lists hold the admin routes | Those addresses have pages now |
| `pageFiles.test.ts` | `/admin/mass-schedule` no longer gives the public "not found" file | The same |
| `e2e/admin-shell.spec.ts` | Opening `/admin` asks for exactly the files of the layout and the dashboard, not every admin file | Each other admin page has a file of its own. It is still an equality check |
| `LoadError.test.tsx` | Tests added only | The admin panel form |
| `test/contract.ts` | One helper added, `wordsOutside` | The long words test |

## Compared with the contract and the design

Pictures of the published app are in the session scratchpad folder `admin-pages/`, not in the repository: not ready, not found, load error, load error without the layout, and the dashboard, each at 390, 834 and 1440 px and at 320 px with text at 200%. All 390, 834 and 1440 px pictures of the four messages were looked at, and the 320 px ones.

- The design has no screen for these messages (D-25). The heading and the panel sit where the design's admin screen puts its heading and cards.
- Without the layout, the message uses the public light page, as the plan's flagged assumption says.

## Deviations from Plan

**1. [Rule 2 - Missing] The tab kept the name of the page before**
- After a menu press to a page that could not load, the tab still said the old page. The contract says the tab keeps the page's own name.
- The admin layout now hands `LoadError` a look (`AdminLoadMessage`) that also sets the title. `LoadError` gets no admin title and imports no admin file.
- Commit `293212d`

**2. [Rule 1 - Bug] A long word spilled out of the button at 200% text**
- At 320 px, "dashboard" was wider than the button, and its end letters were white on white.
- On a phone, the panel's margins (20) and padding (24) and the button's side padding (20) are now in px. At normal text size nothing moves.
- Commits `5cd727f`, `2b3d42e`

**3. [Rule 3 - Blocking] A lint rule and the browser spec**
- "Public and shared files import no admin code" also refuses `e2e/admin-pages.spec.ts`, which the plan says must use `adminPageList`.
- One `oxlint-disable-next-line` with its reason stands above that one import. No config and no limit changed. See question 1.
- Commit `adb98a1`

**4. Files beyond the plan's list:** `AdminLayout.tsx`, `adminMenu.ts`, `pageFiles.ts`, `pageFiles.test.ts`, `MessagePage.tsx` (the props type is exported), `test/contract.ts`, `e2e/admin-shell.spec.ts`.

**Total:** 3 auto-fixed, plus the smaller changes. No package added. No limit changed.

## Issues Encountered

- **The shared mouse.** One new test saw the hover color of a button under the resting pointer. The test now moves the pointer onto the text first.
- Git Bash turned a test name that starts with `/` into a Windows path in the first evidence record. The record was written again with that conversion off.

## Good to know

- At 320 px with text at 200%, "Bulletin" in a heading takes 227 of 240 px. With the wider letters on Linux it may break inside the word. Nothing is cut off.

## Decisions Made

See `key-decisions`. None is a ruling of the owner.

## Open for the owner

**1. The lint exception in the admin browser spec.**
- A (recommended, built now): keep the one line with its reason.
- B: add a rule to `.oxlintrc.json` that lets admin browser specs import admin files, with a case in `lint-rules.check.mjs`.
- C: the spec reads `adminPageList.ts` as text, as it reads the server's list. No exception, but easy to break.

**2. The phone admin header with large text** (from plan 03-20, not changed here). At 320 px and 200%, the menu button lies over half of "OLMC Admin" and "Parish website". The contract says nothing may be cut off. It is in `deferred-items.md`.
- A (recommended): let the name wrap beside the button, and keep the header's side spaces from growing, as this plan did for the panel.
- B: show the logo alone when there is no room for the name.
- C: leave it.

**3. Long headings with large text on a narrow phone** (the heading size is from the contract). "Dashboard" breaks as "Dashbo" and "ard".
- A (recommended): leave it. All letters show.
- B: make the admin heading smaller on very narrow phones.

**4. WEB-09 has no plan left in this phase, but no email exists yet.**
- A (recommended): keep it open and mark it done with the first email, as with NET-01 (D-310).
- B: mark it done now for the screens, and let the email plans carry the name.

## Requirements

- **PUB-13** is marked done. Every plan that declares it is finished. Unknown public addresses show the public "page not found", and unknown admin addresses show it in the admin layout (D-285).
- **ADM-01** and **LOAD-04** stay open. Later plans declare them too.
- **WEB-09** stays open, though `requirements ready-ids` calls it ready. It says every screen **and email** uses the name, and no email exists yet. See question 4.

## Known Stubs

| File | What | Who finishes it |
|---|---|---|
| `olmcp.client/src/modules/admin/pages/AdminNotReadyPage.tsx` | "This page is not ready yet." on six pages (D-285) | The phase that builds each page |
| `olmcp.client/src/modules/admin/pages/DashboardPage.tsx` | The same on the dashboard (D-254) | The phase that builds the dashboard |

## Threat Flags

None. The pages are open to anyone with the preview code, as D-253 says, and hold no data. No public file holds an admin title or menu word (T-03-49). No package was added (T-03-SC).

## User Setup Required

None.

## Next Phase Readiness

- **Plan 26:** the admin page skeleton goes around the same parts as `AdminMessage`. The one before the admin code arrives cannot import it.
- A plan that builds an admin page takes its address out of `adminNotReadyAddresses`, gives it its own route and file, and keeps its entry in `adminPageList`.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

## Self-Check: PASSED

The five new source files exist, and the six commits are in the branch history.
