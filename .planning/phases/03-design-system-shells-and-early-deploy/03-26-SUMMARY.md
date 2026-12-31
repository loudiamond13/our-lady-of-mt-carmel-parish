---
phase: 03-design-system-shells-and-early-deploy
plan: "26"
created: "2026-12-29T15:03:00-06:00"
updated: "2026-12-29T15:19:30-06:00"
status: complete
subsystem: ui
tags: [react-router, skeleton, loading, first-load, start-message, reduced-motion, accessibility]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: SkeletonLine and SkeletonBlock (03-10), WelcomeArea and the page list (03-16, 03-22), the admin layout and pages (03-20, 03-24), LoadError, lazyPage and PageLink (03-34)
provides:
  - PageArea, the one part of both layouts that changes with a page, with the 200 ms wait, the shapes and "Loading."
  - Shapes of every public and admin page, made from the same parts as the real pages
  - The first load, with the public header and footer or the shapes of the admin menu
  - The start message of index.html, for a site that cannot start and for scripts off
  - Menu shapes after "Try again" when the admin layout itself had failed
affects: [03-18, 03-30]
# Measured from plan_head_before to plan_head_after.
commits: 12
plan_head_before: ec5c705fe45f83884fc08c9b1c1f56f1b01d7f91
plan_head_after: 24ab6a2ee0a1435d4783aab5df35ffa70a2b4976
actuals:
  tokens: 22200
  tasks: 3
  commits: 12
tech-stack:
  added: []
  patterns:
    - "A new page gives its shapes to publicSkeleton or adminSkeleton, using the same words and parts as the page"
    - "Words that a page and its shapes share live in pageList.ts"
    - "The open page stays mounted and is only hidden while shapes show"
    - "A browser test that reads the place of a part compares it before and after, never with a measured number"
key-files:
  created:
    - olmcp.client/src/components/PageArea.tsx
    - olmcp.client/src/hooks/useWaited.ts
    - olmcp.client/src/modules/public/components/PublicSkeletons.tsx
    - olmcp.client/src/modules/admin/components/AdminSkeletons.tsx
    - olmcp.client/src/layouts/AdminFirstLoad.tsx
    - olmcp.client/src/core/routes/FirstLoad.tsx
    - olmcp.client/src/core/routes/AdminLoadError.tsx
    - olmcp.client/e2e/loading.spec.ts
  modified:
    - olmcp.client/index.html
    - olmcp.client/src/index.css
    - olmcp.client/src/layouts/PublicLayout.tsx
    - olmcp.client/src/layouts/AdminLayout.tsx
    - olmcp.client/src/core/routes/router.tsx
    - olmcp.client/src/modules/public/components/WelcomeArea.tsx
    - olmcp.client/src/modules/public/components/ArchPicture.tsx
    - olmcp.client/src/components/MessagePage.tsx
key-decisions:
  - "Between the public site and the admin portal the present page stays, busy, and Loading is said: a layout has no shapes of the other one"
  - "The first load of an admin address shows the menu shapes and an empty busy page area: public files hold no admin title"
  - "The open page is hidden by a rule on the main area, so nothing is put between the two"
  - "The start message is pure style: a 15 second delayed step, and at once with the scripting media rule"
requirements-completed: [LOAD-01, LOAD-03]
coverage:
  - id: D1
    description: "A page slower than 200 ms shows shapes of the size of its real words, and the header, menu and footer stay"
    requirement: LOAD-01
    verification:
      - kind: unit
        ref: "olmcp.client/src/components/PageArea.test.tsx"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/modules/public/components/PublicSkeletons.test.tsx"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/modules/admin/components/AdminSkeletons.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts#a slow page from a link shows shapes where the page then stands"
        status: pass
    human_judgment: true
    rationale: "How the shapes look is the owner's to judge (B-47 is still open)"
  - id: D2
    description: "The first load shows the public header and footer, or the admin menu shapes, and says Loading once"
    verification:
      - kind: unit
        ref: "olmcp.client/src/core/routes/FirstLoad.test.tsx"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/layouts/AdminFirstLoad.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts#a slow admin address shows the shapes of the menu, then of the page, in their places"
        status: pass
    human_judgment: false
  - id: D3
    description: "A site that cannot start, or with scripts off, shows the parish name and the sentence (D-296)"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts#with the app's own script blocked, the start message shows after 15 seconds"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts#the start message shows at once"
        status: pass
    human_judgment: false
  - id: D4
    description: "After an early load the page opens without shapes, and with data saver nothing loads before the click"
    requirement: LOAD-03
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts#a pointer on a link loads its page, so the click shows it without shapes"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts#with data saver on, a pointer on a link loads nothing before the click"
        status: pass
    human_judgment: false
  - id: D5
    description: "Try again shows shapes after 200 ms, and a file that never answers shows the message after 15 seconds"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/core/routes/LoadError.test.tsx#when the admin layout cannot load, \"Try again\" shows the menu shapes after 200 ms"
        status: pass
    human_judgment: false
  - id: D6
    description: "With reduced motion nothing on any page runs an animation or a transition"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/loading.spec.ts#with reduced motion nothing on any page moves"
        status: pass
    human_judgment: false
---

# Phase 3 Plan 26: Loading pages Summary

A slow page now shows shapes of its own size after 200 ms, a first load keeps the frame of the site, and a site
that cannot start says so in its own words.

*Times: started 2026-12-29T14:27:46-06:00, about 40 minutes.*

## What was built

- **PageArea** is the only part of a layout that changes. While a page loads it is busy. At 200 ms the shapes of
  the target page show and "Loading." is said once. The open page stays mounted and hidden.
- **Shapes** use the same parts as the real pages, so sizes follow the words: the welcome area, every public
  message page and every admin page.
- **First load.** A public address shows the real header and footer with the shapes between them. An admin address
  shows the shapes of the sidebar, strip or phone header, in a public file with no admin word.
- **Start message** in `index.html`: hidden for 15 seconds, also from screen readers, at once with scripts off.
  No inline script or style. No server file changed.
- **Try again** shows shapes after 200 ms, also when the admin layout itself had failed.

## Task commits

| Task | What | Commits |
|---|---|---|
| 1 | The wait and the shapes | `615bb96` test, `bda7f17` feat |
| 2 | The first load and the start message | `d50d025` test, `afa1ee7` feat, `217fedb` fix |
| 3 | Slow, blocked and calm, on the published app | `194aac2` test |
| Fixes | Admin shapes at 320 px with large text | `8b03b6d` test, `e209c5a` fix |
| Fixes | Menu shapes after "Try again" | `a9508d7` test, `f8ea344` fix |
| Fixes | Nothing between the main area and the page | `cea20e4` test, `24ab6a2` fix |

## TDD Gate Compliance

- Tasks 1 and 2: the failing test was committed first. The target test failed on an assertion, and the evidence
  check answered `RED_EVIDENCE_OK` for both.
- Task 3 has no failing run of its own: Tasks 1 and 2 had built the behavior. To show the tests can fail, the
  wait and the start delay were broken for one run: 9 of 12 desktop tests failed. The files were then restored.
- Each of the three later fixes had its failing test first.

## Checks on the final code

| Check | Result |
|---|---|
| Client tests with coverage | 53 files, 732 passed, 3 expected fails (the console rule's own tests) |
| Coverage gate | lines 99.47% (limit 90), branches 90.8% (limit 85) |
| Browser tests, all (Chromium, desktop and phone) | 322 passed |
| Typecheck, lint, format | pass |
| Size | public 117.4 KB (limit 150), admin 120.5 KB (limit 250), no admin code in public files |
| Theme tokens, client layout, comments, skipped tests, commit titles | pass |

Not run: server build and server tests (no server file changed), Firefox and WebKit (GitHub only, D-137), the
Lighthouse check.

## Deviations from the plan

### Auto-fixed issues

**1. [Rule 1] Admin first load ran off a 320 px screen with text at 200%.** Found in the pictures. The two text
bars now give way. `e209c5a`.

**2. [Rule 2] "Try again" after a failed admin layout showed no shapes.** The UI contract asks for them after
200 ms. New `AdminLoadError`; the message stays mounted and hidden, so a second failure still opens the page
fresh. `f8ea344`.

**3. [Rule 1] The first version put a `div` around the open page.** `welcome.spec.ts` failed on it at both sizes.
The page is a direct child of the main area again. `24ab6a2`.

### Other differences

- Files the plan did not list: `useWaited.ts`, `FirstLoad.tsx` with its test (the layout check wants each test
  beside its file), `AdminLoadError.tsx`, `pageFiles.ts` (one admin address test), `pageList.ts` and five pages
  (shared words), `MessagePage.tsx` (takes shapes where it took words), `ArchPicture.tsx` (a skeleton switch).
- Browser tests hold a file until the shapes are seen, not for one second, so a fast or slow PC changes nothing.
- Layout shift is scored in Chromium only. Firefox and WebKit compare the places of the parts.
- A file that fails twice, and the menu beside a failure, stay proven in `loadError.spec.ts`.
- The welcome area is now part of the first script, because the first load draws its shapes: public 114.9 to
  117.4 KB, admin 116.0 to 120.5 KB.
- The header is drawn anew when the first load ends. It looks the same, but focus on one of its links would be
  lost at that moment.
- In the dev server only, the start message can show briefly: there the styles come with the script.
- The plan calls "header, menu and footer stay" WEB-06. In REQUIREMENTS.md, WEB-06 is "icons from
  `lucide-react` only". It is not marked.

### Older tests that changed

- `router.test.tsx`: the route check looks inside `AdminLoadError` where it looked inside `main`.
- `LoadError.test.tsx`: its routes wrap the admin error as the router does. Two tests were added.

## Requirements

LOAD-01 and LOAD-03 are marked. LOAD-02 is not: this plan adds nothing for it, and no image outside the first
screen exists yet. LOAD-04, A11Y-03 and A11Y-04 wait for other plans. WEB-06: see above.

## Flaky test

In one full browser run the older admin 320 px test failed once, with the desktop sidebar still on screen. Alone
it passed 12 of 12 times. It is in `deferred-items.md`.

## Known Stubs

None added. The "This page is not ready yet." pages come from earlier plans.

## Open for the owner

1. **Public site to admin portal, or back, on a slow connection.** The present page stays until the other one is
   there. a) Keep it (recommended: quiet, busy and said). b) Draw the other side's shapes.
2. **First load of an admin address.** Only the menu shapes show. a) Keep it (recommended: the contract names
   only the menu for this moment). b) Add a title bar and a white panel, without words.
3. **Admin menu shapes at the bottom** touch, because the two real items have no gap. a) Keep them in the exact
   places (recommended). b) Leave 4 px between the two shapes. It can be answered with B-47.

B-100 (the phone admin header at 320 px with large text) shows in this plan's pictures too and is unchanged.

## Pictures

Outside the repo, in the session scratch folder `loading/`: shapes beside the real page at 390, 834 and 1440 px,
both first loads, the start message, and 320 px with text at 200%. Compared with the UI contract. The design
screens hold no loading state.

## Repair after the full check

The first full check of all steps failed on one client test: "loading the open page again shows its shapes after 200 ms". The shapes were there too early.

- Cause: the test controls the clock, but Vitest moves a faked clock forward while its own click is under way. On the busy computer the click took 411 ms, so the wait of 200 ms was over before the test looked. The site was right.
- Proof: with a click made 400 ms slow on purpose, the old test failed in the same way, and the new one passed.
- Fix: this one test presses the button in the page itself. What it checks did not change.

## Self-Check: PASSED

The eight new source files exist, and all twelve commits are in the branch.
