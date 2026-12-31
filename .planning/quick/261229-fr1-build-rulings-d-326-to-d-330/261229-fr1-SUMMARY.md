---
phase: quick-261229-fr1
plan: "01"
created: "2026-12-29T11:22:00-06:00"
updated: "2026-12-29T11:22:00-06:00"
status: halted
subsystem: ui
tags: [react, react-router, tailwind, lighthouse, menus, ridgeline, focus, playwright]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: useMenu (03-12), public and admin layouts (03-18, 03-20), Ridgeline and welcome area (03-11, 03-21), run-lighthouse.mjs
provides:
  - An open menu closes on every change of page (D-326)
  - Hills and the room kept for them at a fixed height (D-330)
  - Lighthouse with the graphics card off (D-328)
affects: [03-22, 03-30, 03-31]
# Measured from plan_head_before to plan_head_after. One of the 8 is the orchestrator's ruling commit (D-331 to D-333).
commits: 8
plan_head_before: 876d79d5ffc57a4fe06a24d976af07138180a524
plan_head_after: 953965ebb7db06fd500632522b2b4b5c2cab4aba
actuals:
  tokens: 2464
  tasks: 3
  commits: 8
tech-stack:
  added: []
  patterns:
    - "A menu remembers the screen range and page path it was opened on"
    - "The hills have pixel heights, so enlarged text does not make them taller"
key-files:
  modified:
    - olmcp.client/src/hooks/useMenu.ts
    - olmcp.client/src/components/Ridgeline.tsx
    - olmcp.client/src/modules/public/components/WelcomeArea.tsx
    - tools/run-lighthouse.mjs
key-decisions:
  - "Task 2 (D-327) is not built: no existing focus color can be read on both navy and light"
requirements-completed: []
coverage:
  - id: D1
    description: "Back, Forward and any other change of path close an open menu; the query and the part after # keep it open"
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/hooks/useMenu.test.tsx and AdminPhoneHeader.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/public-shell.spec.ts#Back and Forward close the open menu"
        status: pass
    human_judgment: false
  - id: D2
    description: "Hills stay 170, 200 and 250 px with text at 200%, and more than half of the arch shows"
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/components/Ridgeline.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/welcome.spec.ts#the hills keep their height and most of the arch shows"
        status: pass
    human_judgment: false
  - id: D3
    description: "Lighthouse runs with the graphics card off, and the home page passes every limit"
    verification:
      - kind: unit
        ref: "tools/run-lighthouse.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/with-app.mjs, run-lighthouse.mjs, then gates/lighthouse-scores.mjs on a fresh publish"
        status: pass
    human_judgment: false
  - id: D4
    description: "The focus frame inside the page area (D-327)"
    verification: []
    human_judgment: true
    rationale: "Not built. It waits for the owner's answer on the color."
duration: 22min
completed: 2026-12-29
---

# Quick task 261229-fr1: rulings D-326, D-328 and D-330 built, D-327 waits

**Menus now close on every change of page, the hills keep a fixed height, and Lighthouse runs without the graphics card (home page 100 on performance). The focus frame is not built: it needs one answer from the owner.**

## Task commits

| Task | Commits |
|---|---|
| 1, D-326 menus | `0b64995` (test), `6c10d60` (fix) |
| 2, D-327 focus frame | none, stopped by the plan's own rule |
| 3, D-330 hills | `c1e7ad7` (test), `e58780f` (fix), `953965e` (test, a name lint refused) |
| 4, D-328 Lighthouse | `0ba629f` (test), `5ae1d43` (fix) |

## Tests failing first

`check tdd-red-evidence` answered `RED_EVIDENCE_OK` for each built task.

- Task 1: 3 of 43 failed before the fix. The menu stayed open.
- Task 3: 3 of 22 component tests failed (340, 400 and 500 px). The 6 new welcome tests failed on the published app.
- Task 4: 2 of 25 failed. The setting was missing.

## Checks on the final code

| Check | Result |
|---|---|
| `npm run test:coverage` | 42 files, 528 passed, 3 expected fail (older tests of the console rule), 0 skipped. Lines 100%, branches 98.56% |
| `npm run e2e` (published app, Chromium desktop and phone) | 224 passed, 0 failed, 0 skipped |
| Script tests with the no-skips reporter | 1665 passed, 0 failed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed |
| typecheck, lint, format check, build | clean |
| Size | public first load 115.0 KB of 150, admin 116.0 KB of 250 |
| Theme tokens, client layout | 116 tokens, 0 findings; passed |

The client tests and the script tests ran before the one-line rename in `welcome.spec.ts` (`953965e`). That file is not part of either. Typecheck, lint, format, the lint check and the browser suite ran after it.

## Lighthouse, home page, five runs

| Score | Result | Limit |
|---|---|---|
| Performance | 100, 100, 100, 100, 100 | 90 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 95 |
| SEO | 100 | 95 |

Total blocking time was 4 to 18 ms. Before D-328 it was 8 to 10 seconds on this PC.

## Differences from the plan

**1. The welcome test counts the painted hills, not their box.** My first version measured down to the top of the box around the hills and said 45% of the arch showed. The hills are jagged and mostly lower than that box. The test now samples what the hills paint inside the arch: 63% shows with 170 px hills, 25% with the old 340 px. The limit stayed "more than half". The corrected test is in the fix commit `e58780f`.

**2. The admin browser test for D-326 is a guard only.** The portal has one page, so leaving it removes the menu anyway. That test would pass without the change. The failing proof for the admin portal is in `AdminPhoneHeader.test.tsx`.

**3. At 320 px with text at 200% the arch is 240 by 300 px,** not 280 by 350, because the side space grows with the text. "Carmel" still splits over two lines, as before.

No package was added. No limit changed. No word or color changed.

## Task 2: open question for the owner

After "Skip to main content", what color is the frame inside the page area?

The plan says to stop if no existing focus color works on both a navy part and a light part. That is the case. The contract asks 3 to 1 for a focus frame.

| Color | On navy | On the light page |
|---|---|---|
| Blue | 2.41, too weak | 6.58 |
| Gold | 10.86 | 1.46, nearly invisible |

The home page starts navy and ends light. The admin phone page has a navy heading band over a light page.

- **A (recommended): both colors side by side,** a 3 px blue line with a 3 px gold line inside it. One shared rule, readable on every part, also on the hills and on later pages. It is a new look: a double line.
- **B: the color follows what lies under it,** gold on navy parts and blue on light parts, as D-07 does for other controls. It keeps a single line. Each navy block needs its own part of the frame, and gold gets weak on the light foot of the home page's navy block.
- **C: blue everywhere.** The simplest. Below the contract's 3 to 1 on the navy parts.

**Also found:** moving the outline inward is not enough. The welcome area of the home page is painted over it, so only the sides below the hills show. The frame has to be drawn on a layer above the content. All three options need that.

**Pictures** are in the session scratchpad folder `rulings/`, not in the repository. `sheet-home-*.png` and `sheet-admin-*.png` show, at 390, 834 and 1440 px: today, a plain inside outline, blue, gold, A (`4-two-colors`) and B (`5-by-surface`). The options are trial styles put into the running page. No source holds them. `home-320-text-200.png` shows the hills at 320 px with text at 200%.

## Not run

Server tests (no server file changed), Firefox and WebKit, a screen reader, a real phone, GitHub CI (nothing is pushed). Lighthouse ran on the home page only.

## Known stubs

None.

---
*Completed: 2026-12-29*
