---
phase: 03-design-system-shells-and-early-deploy
plan: "28"
created: "2026-12-29T16:17:00-06:00"
updated: "2026-12-29T16:25:35-06:00"
status: complete
subsystem: testing
tags: [playwright, screen-sizes, touch-targets, design-contract, large-text, fonts, accessibility]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: the public and admin shells and pages (03-16, 03-22, 03-24), the lock pages (03-25), skeletons and the start message (03-26)
provides:
  - One list of everything that can be seen, in e2e/support/pages.ts
  - Browser specs for screen sizes, size of controls, and the colors, sizes, spaces and fonts of the contract
  - A shared measure that waits for the layout of a new size
  - A check in every browser test that no request goes to another address
affects: [03-30, 03-18]
# Measured from plan_head_before to plan_head_after. Three of them are the orchestrator's docs commits.
commits: 13
plan_head_before: 8f69496092deb4ecebcd1f2eba11939564d24d90
plan_head_after: 37cd74e8777daaec823b12fd07df3cd54b522ada
actuals:
  tokens: 15449
  tasks: 3
  commits: 13
tech-stack:
  added: []
  patterns:
    - "A new page or message is added to `everything` in e2e/support/pages.ts, and the three specs then measure it"
    - "A browser test that changes a size measures through sidewaysScroll or waits with drawn()"
    - "Side spaces that must not grow with large text are written in px"
    - "Browser specs read the admin list through e2e/support/adminPages.ts, the one lint exception"
key-files:
  created:
    - olmcp.client/e2e/screens.spec.ts
    - olmcp.client/e2e/targets.spec.ts
    - olmcp.client/e2e/design.spec.ts
    - olmcp.client/e2e/support/pages.ts
    - olmcp.client/e2e/support/adminPages.ts
  modified:
    - olmcp.client/e2e/support/screens.ts
    - olmcp.client/e2e/support/watch.ts
    - olmcp.client/src/modules/admin/components/AdminPhoneHeader.tsx
    - olmcp.client/src/layouts/AdminFirstLoad.tsx
    - olmcp.client/src/modules/public/components/PublicHeader.tsx
    - OLMCP.Server/Shared/Preview/Files/preview.css
    - tools/deploy/app_offline.htm
key-decisions:
  - "B-100 is settled by the contract: the admin name wraps beside the button, and the 40 px mark and side spaces do not grow with the text"
  - "The offline page gives its letter sizes in rem, so it follows the reader's text size like the other pages"
  - "The phone browser project measures the phone sizes and the very low screen only; the desktop project measures every size"
requirements-completed: [UI-01, UI-02, UI-03, WEB-04, WEB-08]
coverage:
  - id: D1
    description: "Every page, message, menu, lock page and the offline page has no sideways scroll at each contract size, and the layout changes at 768 and 1280 px"
    requirement: UI-01
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/screens.spec.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "At 320 px with text at 200% no words are cut off or covered"
    requirement: UI-02
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/screens.spec.ts"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/modules/admin/components/AdminPhoneHeader.test.tsx#on a narrow phone with text at 200% the name wraps beside the button, which covers none of it"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every control is at least 44 by 44 px, and none lies on another"
    requirement: UI-03
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/targets.spec.ts"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/modules/public/components/PublicHeader.test.tsx"
        status: pass
    human_judgment: false
  - id: D4
    description: "Colors, sizes, spaces and fonts equal the contract at a phone, a tablet and a desktop, and no request leaves the site's own addresses"
    requirement: WEB-04
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/design.spec.ts"
        status: pass
    human_judgment: false
---

# Phase 3 Plan 28: Every screen size, control and number of the design Summary

The published site is now measured on every screen: width, size of controls, colors, sizes, spaces and fonts, from one list of everything that can be seen. It found four faults, and all four are fixed.

## What was built

- **A fix before the tasks.** A measure right after a change of screen size could see the old layout. Proven: 14 of 60 measures saw the desktop sidebar on a 320 px screen. After one frame: 0 of 60. With the processor slowed 20 times: 0 of 60. The shared measure now waits for two frames. With scripts off no frame is reported, so it does not wait there.
- **One list** (`e2e/support/pages.ts`): the 20 addresses, not found on both sides, load error on both sides, the loading shapes (3), the start message, both header menus, the More sheet, the admin phone menu, "Coming soon", the code page (plain, empty code, longest error) and the offline page. No entry sends a wrong code.
- **screens.spec.ts:** each entry at every contract size, then at 320 px with text at 200%. It reads every line of words and asks if something else lies on it, if it leaves its box, or if a box cuts it.
- **targets.spec.ts:** every link, button, field and check box at 320, 390, 834 and 1440. At least 44 by 44, takes a press on all of it, and lies on no other control. The skip link is measured while it has the focus. There is no list of exceptions.
- **design.spec.ts:** a table of parts and numbers from the contract, compared with the running site. Headings and text must be drawn with the two parish fonts from their files.

Each of the two new looks (hidden words, controls) has a test that puts faults into a page and expects them by name.

## Faults found and what happened to them

| Fault | Where | Outcome |
|---|---|---|
| The admin name and "Parish website" lay under the menu button at 320 px and 200% (B-100) | Admin phone header | Fixed, unit test first |
| The heading of the code page ran into the border of its panel at 320 px and 200% | `preview.css` | Fixed, server test first |
| The offline page did not grow with the reader's text size | `app_offline.htm` | Fixed, tool test first |
| The parish name beside the logo was 40 px high on a phone | Public header | Fixed, unit test first |

At the normal text size nothing looks different. The last fix makes the focus frame of the name 4 px taller on a phone.

Colors, sizes, spaces and fonts: no difference between the site and the contract in what is compared.

## Task commits

| Part | Test commit | Fix commit |
|---|---|---|
| Before the tasks: measure after a change of size | 15ad538 | de06f5c |
| Task 1: every size and large text | 06c1525 | 0ffc298 |
| Task 1: offline page | a3e61f8 | 45cb808 |
| Task 2: controls | c1fb3da, a439727 | 1050a08 |
| Task 3: numbers of the contract | 8601454 | none needed |

The range also holds 77f9c9e, bfe8f0e and 37cd74e, the orchestrator's records in `PROJECT.md`.

## TDD Gate Compliance

Each fix has a failing test committed before it. The failures of the header unit test, the code page test and the identity link test were checked with `check tdd-red-evidence` (all `RED_EVIDENCE_OK`). The size change test failed on both screen sizes, and the offline page test failed 1 of 5. Task 3 needed no code change, so it has no fix commit. To show that it can fail:

- A wrong color planted in the footer (`text-on-navy-small` for `text-on-navy`) failed it at 390, 834 and 1440: expected `rgb(213, 222, 248)`, received `rgb(195, 208, 245)`.
- A picture from another address planted in the offline page failed it: `request to another address: https://elsewhere.invalid`.

Both were taken out, and `git status` showed no change to either file.

## Checks on the final code

| Check | Result |
|---|---|
| Whole browser suite (desktop and phone, Chromium) | 524 passed, none failed, flaky or skipped, in 8.7 min (524 s). It was about 6 min before. |
| Client tests with coverage | 736 passed, 3 expected fail, 53 files. Lines 100%, branches 98.68% |
| Server tests (Release) | 595 passed, 0 skipped. Lines 99.15%, branches 91.29% |
| Script tests under `tools/` | 1672 passed, 0 skipped |
| Server build and format check | 0 warnings, 0 errors, no change |
| Client typecheck, lint, format check | clean |
| First-load size | public 117.5 KB of 150, admin 120.6 KB of 250 |
| Theme tokens, client layout, comments, commit titles, report gates, lint rule test | passed, 12 commit titles checked |

## Deviations from the plan

1. **[Rule 1] The shared measure waits for the new layout.** Asked by the orchestrator. Commit de06f5c.
2. **[Rule 1] B-100, one step more than its option A.** With only the side spaces fixed, the words broke inside ("OLM" and "C", "Admi" and "n"). The mark now also stays at its 40 px, the number of the contract, so the words stay whole. The first-load shapes of the header match it.
3. **[Rule 1] Code page.** Its side spaces are 20 px at every text size.
4. **[Rule 2] Offline page.** Letter sizes in rem, the same numbers at the normal size.
5. **[Rule 1] Parish name link** is at least 44 px high.
6. **The check for other addresses is in the shared watch**, not only in `design.spec.ts`, so every browser test has it.
7. **One lint exception, not two.** `admin-pages.spec.ts` and `loading.spec.ts` each had one. Both now read `e2e/support/adminPages.ts`, which has the only one. The text of B-102 still names the old file.
8. **`pages` and `openPage` moved** from `screens.ts` to `pages.ts`, and `pages` is made from `pageList`.
9. **The phone browser project** measures only the phone sizes and the very low screen.
10. **More than the plan's list:** the loading shapes, the start message and the longest code error are measured too.

**Older tests that changed:**

- `tools/deploy/app-offline.test.mjs`: the four letter sizes are expected in rem.
- `admin-shell`, `home`, `public-menus`, `loading` and `admin-pages` specs: import lines only.
- `AdminPhoneHeader.test.tsx` and `PublicHeader.test.tsx`: new tests; no older expectation changed.

## What the specs do not compare

- The sideways room of a desktop main menu link: it is built as a wider hit area that moves no word (D-294).
- The room above and below a sidebar item: the contract says none, and 4 px is built for wrapped words. The 46 px height is compared.
- Widths of words, because fonts differ a little on Linux.

## Not run

- Firefox and WebKit: GitHub only. The check of which font drew the letters runs in Chromium only.
- Nothing was run on Linux.

## Requirements

`UI-01`, `UI-02`, `UI-03`, `WEB-04` and `WEB-08` are complete. `WEB-05` stays open: later plans share it.

## Known Stubs

None. Texts such as [PARISH PHONE] are meant to stay until staff can enter them (D-250).

## Open for the owner

1. **The hills of "Coming soon" still grow with large text** (170 px, 340 px at 200%). D-330 fixed the height of the hills on the home page. No words are hidden here, so nothing was changed.
   - A (recommended, because the contract gives the height in px and D-330 treats the same drawing so): give them a fixed height too.
   - B: leave them.
2. **B-100 can be closed** (deviation 2).
   - A (recommended, because every word stays whole): keep the mark at 40 px.
   - B: let the mark grow again, and accept words broken inside.

## Pictures

Before and after, for the admin header, the code page and the parish name. They are in the session's scratchpad, outside the repo (D-261).

## Self-Check: PASSED

The five new files exist, and the ten commits of this plan are in the branch.
