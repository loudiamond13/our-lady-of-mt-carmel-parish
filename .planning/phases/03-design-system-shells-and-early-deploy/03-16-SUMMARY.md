---
phase: 03-design-system-shells-and-early-deploy
plan: "16"
created: "2026-12-27T23:59:00-06:00"
updated: "2026-12-27T23:59:00-06:00"
status: complete
subsystem: ui
tags: [react, react-router, scroll-restoration, lazy-loading, not-found, accessibility]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: router, public layout and page not found (03-01), button looks (03-10), useArrival, PageHeading and Announcer (03-12)
provides:
  - pageList with address, heading, title and description of the 13 public pages
  - MessagePage, the layout of a page that is only a message
  - NotReadyPage for the twelve pages that are not built, and the finished page not found
  - RootLayout above every layout, with the scroll handling and the one message line
affects: [03-18, 03-19, 03-20, 03-24, 03-26, 03-28, 03-30, 03-34]
actuals:
  tokens: 12200
  tasks: 2
  commits: 6
commits: 6
plan_head_before: 5af2de7ad993fa3760708a18a32844e156a5a0f1
plan_head_after: f9029cbacf9f5084a8d9920362350a055f8f50c0
tech-stack:
  added: []
  patterns:
    - "One root route without an address holds every layout"
    - "The first load placeholder sits on the root route, so a reload keeps its place"
    - "A page calls useArrival with its title, and a message page uses MessagePage"
key-files:
  created:
    - olmcp.client/src/core/routes/pageList.ts
    - olmcp.client/src/components/MessagePage.tsx
    - olmcp.client/src/modules/public/pages/NotReadyPage.tsx
    - olmcp.client/src/layouts/RootLayout.tsx
  modified:
    - olmcp.client/src/core/routes/router.tsx
    - olmcp.client/src/modules/public/pages/NotFoundPage.tsx
    - olmcp.client/src/modules/public/pages/HomePage.tsx
    - olmcp.client/e2e/support/screens.ts
    - olmcp.client/e2e/pages.spec.ts
    - olmcp.client/e2e/home.spec.ts
key-decisions:
  - "The home page also sets its title and takes focus, as D-295 counts for every page"
  - "Each visit's first history entry gets a key of its own, so a new visit starts at the top"
  - "The Announcer is in RootLayout; the skip link and the main id are left to Plans 18 and 20"
  - "The two links of page not found keep the 16 px of normal text, as the contract gives no size; the owner has not ruled"
requirements-completed: []
coverage:
  - id: D1
    description: "All twelve addresses that are not built open with their heading, tab title and the one sentence"
    requirement: WEB-09
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/core/routes/router.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/home.spec.ts#every page fits a screen"
        status: pass
    human_judgment: false
  - id: D2
    description: "Page not found has the words, button and links of D-265, at the contract's sizes, and never repeats the typed address"
    requirement: PUB-13
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/pages/NotFoundPage.test.tsx"
        status: pass
    human_judgment: false
  - id: D3
    description: "A link starts at the top with focus on the heading; Back and a reload return to the old place; a new visit starts at the top"
    requirement: A11Y-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/layouts/RootLayout.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/pages.spec.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Each page's file loads only when its page opens"
    requirement: LOAD-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/core/routes/router.test.tsx#a page file is not asked for before its page opens"
        status: pass
    human_judgment: false
  - id: D5
    description: "No made-up news, names, hours or numbers on a page that is not built (D-248)"
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/modules/public/pages/NotReadyPage.test.tsx#the page holds the title and the sentence only"
        status: pass
    human_judgment: false
duration: 22min
completed: 2026-12-27
---

# Phase 3 Plan 16: Every public address has its page Summary

**Twelve "not ready" addresses and the finished page not found share one message layout, and one root route starts each page at the top and returns Back and reload to the old place.**

## Performance

- **Duration:** about 22 min
- **Started:** 2026-12-27T23:37:04-06:00
- **Completed:** 2026-12-27T23:59:00-06:00
- **Tasks:** 2
- **Files:** 19 (8 new, 9 changed, 2 removed)

## Accomplishments

- Every address of the contract opens its page. No link on a page leads nowhere.
- `NewsPage` and its test are gone. `/news` uses the shared page.
- The router's `ScrollRestoration` is rendered once, in `RootLayout`. It writes no script in our mode. The browser tests run under the real content policy and nothing was blocked.
- The home page now sets its tab title and takes focus after a link, like every other page.

## Task Commits

1. **Task 1: the message page and its pages** - `39e8185` (test), `f13f81d` (feat)
2. **Task 2: top after a link, old place after Back** - `a300f22` (test), `06c6de3` (feat)
3. **Fault found after Task 2** - `7f45545` (test), `f9029cb` (fix)

## Checks run, on the final code

| Check | Result |
|---|---|
| `npm run test:coverage` | 289 passed, 3 expected fail (older tests of the console rule), 27 files. Lines 100%, branches 98.41%. No warning |
| `typecheck`, `lint`, `format:check` | exit 0 |
| `npm run build` | exit 0, no warning |
| `npm run e2e` (published app, Chromium desktop and phone) | 50 passed, 0 failed, 0 skipped |
| Client layout, size and theme gates | exit 0. Public first load 101.6 KB of 150. 116 tokens, 0 findings |
| Scroll, router and layout tests, five runs in a row (before the last fix) | 47 of 47 each time |
| `ScrollRestoration` search | only `RootLayout.tsx` uses it |

Not run: server tests (no server file changed), the script tests, the lint rule check, Firefox and WebKit, Lighthouse, a screen reader, and CI on GitHub (nothing is pushed). No one has looked at the pages by eye; sizes, gaps and colors were measured by tests.

**Test first:** Task 1 ran against empty stand-ins, which were not committed: 51 of 59 failed. Task 2 ran against a `RootLayout` with only the outlet: 7 of 42 failed. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for a target of each task. The fault fix was seen to fail first in both test kinds (30 px instead of 0).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A new visit could start part way down**
- **Found during:** Task 2, after its commit
- **Issue:** The router files every first entry without a key under one name. A later visit in the same tab, to any address, stood at the kept place of the earlier one. This broke D-295 and "the first page is not scrolled".
- **Fix:** `createAppRouter` gives a keyless first entry its own key. The router's own part does this for server pages. A reload keeps the key. No scroll code of ours was added.
- **Files:** `router.tsx`, `router.test.tsx`, `e2e/pages.spec.ts`
- **Commits:** `7f45545`, `f9029cb`

**2. [Rule 2 - Missing] The home page had no arrival**
- `HomePage.tsx` and its test are not in the plan's file list. Without them the home page kept the old tab title and took no focus after a link.

**3. Browser tests, as the dispatch asked**
- The new pages are in `e2e/support/screens.ts`, so the sideways scroll and font tests cover them. Three tests were added to `e2e/pages.spec.ts`.
- The server answers 404 for the new addresses until Plan 19. So `openPage` loads the home page there and lets the app go on to the address. Those entries are marked `unknownToServer`.

**Corrections to my own tests**
- Chrome alone keeps the place on Back when both pages are already loaded, so the Back tests passed without the part. They now switch the browser's own restoring off, which is the state the part creates.
- A hand-made history entry had no key, and the router keeps a `Component` as an element. Both tests were fixed in the `feat` commits.

**Total:** 2 auto-fixed, plus the test changes above. No change of scope.

## Open for the owner

**1. Size of the "Mass Times" and "News" links on page not found.** The contract gives their color, weight, gaps and height, but no size. Built: 16 px, the size of normal text.
- A (recommended): keep 16 px. It is the body size.
- B: 17 px on tablet and desktop, like the sentence above the button.
- C: 15 px, like the button.

**2. Where the text starts on wide screens.** The contract says a 1240 px column with 24 px at its sides. The design screens count the 24 px inside the 1240, and one line of the contract calls 1240 the text column. Built as the screens draw it: at 1440 px the title starts 124 px from the left. The header and footer (Plan 18) should match.
- A (recommended): keep it, as the design is the contract.
- B: make the text itself 1240 px wide, starting 100 px from the left.

## Notes for later plans

- **Plan 18:** add `SkipLink` and `<main id={mainId} tabIndex={-1}>` to `PublicLayout`. This plan did not.
- **Plan 19:** remove `unknownToServer` from the addresses the server then knows in `screens.ts`. `/no-such-page` keeps it. The "noindex" of pages that are not ready is still to do.
- **Plan 20:** the admin layout route goes under the root route, beside the public one. The address list in `router.test.tsx` then grows.
- **Plan 26:** keep the first load placeholder on the root route. The research shows it on the layout routes, and there a reload loses its place: tried, and the test "a page that is opened again by a reload" failed. For the real header around the shapes, the root placeholder can draw them itself. While the first page loads, `RootLayout` and so the `Announcer` are not on the page, so "Loading." on a first load needs a place of its own.
- **Plan 34:** `PublicLayout` and `NotFoundPage` still use the router's `Link`.
- **Plan 30:** `pageList.ts` imports nothing, so Node can read it.

## Requirements

PUB-13, WEB-09, LOAD-02 and A11Y-02 stay open. Later plans also declare them, and `requirements.ready-ids` reports all four as blocked.

## Known Stubs

| File | What | Who finishes it |
|---|---|---|
| `olmcp.client/src/modules/public/pages/NotReadyPage.tsx` | "This page is not ready yet." on twelve addresses (D-248) | The phase of each page; Plan 30 adds the launch check |
| `olmcp.client/src/modules/public/pages/HomePage.tsx` | The heading only | Plan 21 |

## Threat Flags

None. The page not found never shows the typed address (T-03-32), with a test. No package was added.

## User Setup Required

None.

## Next Phase Readiness

Plans 18, 19 and 20 can build on this. 03-08 stays halted for the owner.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-27*

## Self-Check: PASSED

The four new source files exist, and the six commits are in the branch history.
