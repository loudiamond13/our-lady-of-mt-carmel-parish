---
phase: 03-design-system-shells-and-early-deploy
plan: "29"
created: "2026-12-29T17:33:00-06:00"
updated: "2026-12-29T17:45:59-06:00"
status: complete
subsystem: testing
tags: [playwright, axe, accessibility, keyboard, focus, contrast]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: the one list of everything that can be seen (03-28), the shells and menus (03-16, 03-22, 03-24), the lock pages (03-25), skeletons (03-26)
provides:
  - axe on every page, message, open menu and lock page, at each size
  - Hover and pressed colors of every button and link measured from the painted pixels
  - A walk of both shells with the keyboard, one test or more for each row of the contract's table
  - Focus on a part of the frame stays when the first page arrives
affects: [03-30]
# One of them, 20f1340, is a docs commit of the orchestrator.
commits: 12
plan_head_before: 805cab70bae0f0560d26e017871cd458b26b8afc
plan_head_after: d87ea82fa78663afeb3816bdcf6d4956c5711e9f
actuals:
  tokens: 14462
  tasks: 2
  commits: 12
tech-stack:
  added: []
  patterns:
    - "A new page or message goes into `everything` in e2e/support/pages.ts, and axe then reads it"
    - "Contrast that axe cannot tell is measured from the painted pixels with e2e/support/contrast.ts"
    - "Words that must not be seen are hidden with visibility, not with a clear color"
key-files:
  created:
    - olmcp.client/e2e/accessibility.spec.ts
    - olmcp.client/e2e/keyboard.spec.ts
    - olmcp.client/e2e/support/contrast.ts
    - olmcp.client/src/hooks/keptFocus.ts
  modified:
    - olmcp.client/src/ui/Skeleton.tsx
    - olmcp.client/src/layouts/PublicLayout.tsx
    - olmcp.client/src/core/routes/FirstLoad.tsx
    - olmcp.client/src/modules/admin/components/AdminPhoneHeader.tsx
    - olmcp.client/src/core/routes/FirstLoad.test.tsx
    - olmcp.client/src/ui/Skeleton.test.tsx
    - olmcp.client/src/modules/public/components/PublicSkeletons.test.tsx
    - olmcp.client/src/modules/admin/components/AdminSkeletons.test.tsx
key-decisions:
  - "The focus of a header, footer or bottom menu control is handed to the same control of the new frame when the first page arrives"
  - "The words under a loading shape are not visible, so no check of contrast reads them"
  - "Only the focused control of the admin phone header is positioned, so the header stays static and its ring shows whole"
requirements-completed: [A11Y-01, A11Y-02, A11Y-04, ADM-01]
coverage:
  - id: D1
    description: "axe finds no fault of WCAG 2.0 to 2.2, levels A and AA, on any page, message, open menu or lock page at each size"
    requirement: A11Y-01
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/accessibility.spec.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Everything on both shells is reached and used with the keyboard alone, in the order on screen, with a ring that can be seen"
    requirement: A11Y-02
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/keyboard.spec.ts"
        status: pass
    human_judgment: true
    rationale: "The tests prove the page. How a screen reader sounds is not heard by a test"
  - id: D3
    description: "Focus on a part of the frame stays when the first page arrives"
    requirement: A11Y-02
    verification:
      - kind: unit
        ref: "olmcp.client/src/core/routes/FirstLoad.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/keyboard.spec.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "The admin shell works with the keyboard at all three layouts"
    requirement: ADM-01
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/keyboard.spec.ts"
        status: pass
    human_judgment: false
---

# Phase 3 Plan 29: axe on everything and the site without a mouse Summary

axe now reads every page, message, open menu and lock page, and both shells are walked with the keyboard alone. The two new specs found three faults, and all three are fixed.

## What was built

- `accessibility.spec.ts`: axe on every entry of `everything` at 390, 834 and 1440 px. The phone project takes 390 px and 844 by 390, a phone held sideways. Where axe says it cannot tell the contrast, the test measures it from the painted pixels. The welcome area is measured by hand. Hover and pressed colors of every button and link are measured against 4.5 to 1 for words and 3 to 1 for icons.
- `keyboard.spec.ts`: a walk with Tab and back on home, a page that is not ready, not found and `/admin` at each layout, the messages, the code page, and every row of the contract's table.
- `support/contrast.ts`: reads the color behind words from a picture of the page.

## Faults found and what happened to them

| Fault | Found by | Fix |
|---|---|---|
| The words under a loading shape were only clear, so a contrast check read them as words on a page | axe | They are not visible now (98b163a) |
| The focus ring of the menu button and of "Sign out" in the admin phone header lost its bottom side | keyboard walk | The focused control is drawn above the block below (9257d2f, then 8eec333) |
| Focus on a header, footer or bottom menu control was lost when the first page arrived | keyboard walk (the known point of the plan's brief) | The focus is handed to the same control of the new frame (48f3dd1) |

Three more findings need no change:

- `page-has-heading-one` on the loading shapes. It is an advice of axe, not a rule of WCAG. The contract hides the headings of a loading page from screen readers. The test expects exactly this finding there, and no other.
- Under the fixed bottom menu, the outer edge of a focus ring touches whatever page color lies behind the bar. The inner side is on white and has its contrast. So for controls on a fixed layer the test reads the inner side of the ring.
- The one blue frame of the page area on navy has 2.4 to 1, as D-334 allows.

## The keyboard table of the contract

All tests are in `olmcp.client/e2e/keyboard.spec.ts`. `<menu>` is each of: header menu, phone; header menu, tablet; More sheet; admin menu, phone.

| Row of the contract | Test |
|---|---|
| First Tab on a page: the skip link appears, Enter goes to the main area | "at N px the first Tab on /news shows the skip link, and Enter goes to the main area", and the same for /admin, at 390, 834 and 1440 |
| Tab follows the order on screen. A closed menu is not reachable | "at N px Tab walks <address> in the order on screen, and back" (/, /news, not found, /admin), and "<message>: every stop has its ring, a name with its words, and Tab gets out" |
| Enter or Space on a menu button opens or closes it, focus stays, the button tells its state | "<menu>: Enter or Space opens and closes it, and focus stays on the button" |
| Tab with a header menu open goes from the button into the first item | "<menu>: Tab goes from the button into the first item, then through the others" (header menu, phone and tablet; admin menu, phone) |
| Tab with the More sheet open goes from "More" into the first item | "More sheet: Tab goes from the button into the first item, then through the others" |
| Escape closes the menu, focus returns to its button | "<menu>: Escape closes it, and focus returns to its button" |
| Choosing a link closes the menu, opens the page, focus on its heading | "<menu>: a chosen link closes it, opens the page and puts focus on its heading", and "the main menu", "the admin sidebar", "the admin strip: a chosen link opens the page and puts focus on its heading" |
| Pressing outside, or tabbing out of the last item, closes it, focus not pulled back | "<menu>: tabbing out or pressing outside closes it, and focus is not pulled back" |
| Opening one menu closes the other | "opening one menu closes the other" |
| Another size range closes any open menu | "<menu>: another size range closes it" |

Also: each menu is found by its own name and each button by the name "Menu" or "More". The chosen-link tests read `aria-current`. `accessibility.spec.ts` reads `lang="en"`, one `main`, one `h1` and the menu names on every entry. "after a link the page starts at the top with focus on its heading, and Back returns to the old place" covers D-295.

## The search for switched-off rules (T-03-59)

```
grep -rnE "disableRules|withRules|\.exclude\(|\.include\(|\.options\(|runOnly|rules:|AxeBuilder\(\{[^}]*(exclude|include)" olmcp.client/e2e
```

No hit (exit code 1). The spec chooses rules by tag only (`withTags`), and reads the whole page.

## Task commits

| Commit | What |
|---|---|
| cb7b21a | test: axe on every page, message, open menu and lock page |
| c06c125 | test: the words under a loading shape are not visible |
| 1b522c9 | test: the older skeleton tests ask for hidden words, not clear ones |
| 98b163a | fix: the words under a loading shape are hidden |
| 19032bb | test: the site without a mouse |
| 006b258 | test: focus on a part of the frame stays when the first page arrives |
| 48f3dd1 | fix: that focus stays |
| 9257d2f | fix: the focus ring of the admin phone header |
| e57dc4f | test: the axe spec reads each look once, to keep the run short |
| 8eec333 | fix: the admin phone header stays static |
| d87ea82 | test: the keyboard spec asks the browser which key reaches a link |

20f1340, a docs commit of the orchestrator, lies in the same range and is counted in `commits`.

## TDD Gate Compliance

- Each fix has a failing test committed before it. The Skeleton and first-load failures were checked with `check tdd-red-evidence` (both `RED_EVIDENCE_OK`).
- The ring fault failed the committed keyboard spec in two places.
- The two new specs test what was already built, so their passing parts had no failing run. That the checks can fail is proven inside the specs: "the three looks name a missing text, pale words, small targets, a second heading and a menu with no name" and "the look at a focus ring names a missing, pale or covered ring".

## Checks on the final code

| Check | Result |
|---|---|
| Whole browser suite, Chromium, in two halves | 736 passed (368 desktop, 368 phone), none failed, flaky or skipped. 9.2 and 8.0 min. Both halves: the code is in no report. Run on 8eec333 |
| `keyboard.spec.ts` again, after d87ea82 | 108 passed |
| Client tests with coverage | 742 passed, 3 expected fail, 53 files. Lines 100%, branches 98.38% |
| Client typecheck, lint, format check | clean |
| Script tests under `tools/` | 1672 passed, 0 skipped |
| Lint rule test | 54 passed |
| First-load size | public 117.6 KB of 150, admin 120.7 KB of 250 |
| Theme tokens, client layout, licenses, commit titles | passed: 116 tokens, 12 titles |
| Em or en dash in the client diff | none |

The pipeline's browser job has a limit of 40 minutes, and the weekly run uses all six browser setups in it. This plan adds about 3 minutes of tests to each setup on this PC. See "Open for the owner".

## Deviations from the plan

1. **[Rule 1] Three faults fixed in the code**, see above. The plan's file list names only tests.
2. **`support/pages.ts` did not change.** The new helper is `support/contrast.ts`.
3. **[Rule 1] The first ring fix made an older test fail.** It positioned the whole header, and `AdminPhoneHeader.test.tsx` asks for a static one. The test was kept and the fix was made smaller (8eec333).
4. **WebKit and Tab.** WebKit on a Mac skips links with Tab. The keyboard spec asks the browser which key reaches a link, and presses Alt and Tab where Tab does not. It was not seen on WebKit. The pipeline runs WebKit on Linux.
5. **Run time.** The plan's brief asked for lean specs. The axe spec was trimmed once (e57dc4f), and it is still the larger part of the added time.

**Older tests that changed:** `Skeleton.test.tsx`, `PublicSkeletons.test.tsx` and `AdminSkeletons.test.tsx` asked for a clear text color under a shape. They now ask for `visibility: hidden`, which hides more.

## Flaky tests

Two client tests failed now and then in full runs, also without this plan's changes: one in `PageArea.test.tsx`, one in `AdminMessage.test.tsx`. Both are written up in `deferred-items.md`. Neither failed in the last runs.

## Not run

- Firefox and WebKit: GitHub only (D-137). Nothing was run on Linux.
- Server tests and the server format check: this plan changes no server code. The browser run builds the server.
- The pipeline itself: nothing was pushed.
- No screen reader was used.

## Requirements

A11Y-01, A11Y-02, A11Y-04 and ADM-01 are complete. No later plan of phase 3 declares them. A11Y-04 rests on the reduced-motion tests of 03-26 and earlier: the loading shapes are the only motion.

A11Y-03 stays open, although `requirements.ready-ids` calls it ready: nothing in phase 3 saves, cancels or deletes.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, file access or data.

## Open for the owner

1. **A menu that is open when the first page arrives closes.** The frame is drawn anew at that moment. Focus on the menu button now stays. Focus on an item inside the open menu is still lost, because the new menu is closed. It can only happen during the first load, on a slow connection.
   - A (recommended, because it is rare and nothing is lost but one press): leave it.
   - B: keep one frame for the first load and the page. It changes how the router draws the first load, with its tests.
2. **A11Y-03 (save, cancel and delete are announced) stays open.** Phase 3 has nothing that saves or deletes. The one polite line that will say the results is built and tested (03-12).
   - A (recommended, because the words of the requirement cannot be proven yet): leave it open and finish it in the first phase with a save.
   - B: count the shared line as phase 3's part and mark it done.

3. **The weekly run in the pipeline will likely pass its 40 minute limit.** It runs six browser setups in one job. From the times on this PC that is over 40 minutes. This is an estimate, not seen on GitHub. Pushes and pull requests run two setups and stay well under.
   - A (recommended, because every test still runs and no limit changes): give each browser its own job in the weekly run.
   - B: raise the limit of that job.
   - C: run the color and hover rows of the axe spec in Chromium only.

## Pictures

The admin ring before and after, and the ring of a bottom menu item. They are in the session's scratchpad, outside the repo (D-261).

## Self-Check: PASSED

The four new files exist, and the eleven commits of this plan are in the branch.
