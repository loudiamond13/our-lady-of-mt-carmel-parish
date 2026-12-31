---
phase: 03-design-system-shells-and-early-deploy
plan: "12"
created: "2026-12-27T22:53:00-06:00"
updated: "2026-12-27T22:53:00-06:00"
status: complete
subsystem: ui
tags: [react, react-router, accessibility, focus, menus, matchmedia, vitest]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: design tokens, breakpoints and focus ring classes (03-08, tasks done before its halt), button classes (03-10)
provides:
  - useArrival, the tab title and heading focus of a page
  - PageHeading, SkipLink with mainId, and Announcer with announce()
  - useMenu, the opening and closing rules of every menu
  - useScreenRange, phone, tablet or desktop by width
affects: [03-16, 03-18, 03-20, 03-22, 03-26, 03-28, 03-31]
actuals:
  tokens: 8591
  tasks: 2
  commits: 4
commits: 4
plan_head_before: bc48a664d4b36259289af9ece9816ba12c5d57cb
plan_head_after: 17c7a70a47617769f4832896d12458964ce88d7b
tech-stack:
  added: []
  patterns:
    - "A page calls useArrival(title, heading) and renders PageHeading with that ref"
    - "A menu spreads buttonProps on its button and panelProps on the part it opens, placed right after it"
    - "A message is said with announce(); one Announcer on the page reads it out"
key-files:
  created:
    - olmcp.client/src/hooks/useArrival.ts
    - olmcp.client/src/hooks/useArrival.test.tsx
    - olmcp.client/src/hooks/useMenu.ts
    - olmcp.client/src/hooks/useMenu.test.tsx
    - olmcp.client/src/hooks/useScreenRange.ts
    - olmcp.client/src/hooks/useScreenRange.test.tsx
    - olmcp.client/src/components/PageHeading.tsx
    - olmcp.client/src/components/PageHeading.test.tsx
    - olmcp.client/src/components/SkipLink.tsx
    - olmcp.client/src/components/SkipLink.test.tsx
    - olmcp.client/src/components/Announcer.tsx
    - olmcp.client/src/components/Announcer.test.tsx
    - olmcp.client/test/listeners.ts
  modified: []
key-decisions:
  - "A press outside a menu counts when the press is finished, so an open menu that pushes the page down does not move what is being pressed"
  - "The skip link has the look of the secondary button, 8 px from the top and left; the contract gives no look and the owner has not ruled"
  - "An open menu stays open on Back and Forward, because D-295 does not list it; the owner has not ruled"
  - "The skip link leaves the address alone, so the router does not read it as a new page"
requirements-completed: []
coverage:
  - id: D1
    description: "Arrival: the title is set, then the heading has focus after a link, Back, Forward and the link of the open page; the first load takes no focus; nothing scrolls"
    requirement: A11Y-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/hooks/useArrival.test.tsx"
        status: pass
    human_judgment: false
  - id: D2
    description: "Menus: open and close by the keyboard table of the contract, one at a time, with no listener left behind"
    requirement: A11Y-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/hooks/useMenu.test.tsx"
        status: pass
    human_judgment: false
  - id: D3
    description: "Three screen ranges at 767, 768, 1279 and 1280 px, by width only, changing with the window"
    requirement: UI-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/hooks/useScreenRange.test.tsx"
        status: pass
    human_judgment: false
  - id: D4
    description: "One top heading that code can focus, with the focus ring of its surface"
    requirement: A11Y-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/components/PageHeading.test.tsx"
        status: pass
    human_judgment: false
  - id: D5
    description: "Skip link: first Tab stop, seen only with focus, moves focus to the main area"
    requirement: A11Y-02
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/components/SkipLink.test.tsx"
        status: pass
    human_judgment: true
    rationale: "Its look is not in the contract, so the owner has to accept it"
  - id: D6
    description: "One polite line that says a message, also the same one twice"
    requirement: A11Y-03
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/components/Announcer.test.tsx"
        status: pass
    human_judgment: true
    rationale: "The tests prove the page changes, not that a screen reader reads them aloud"
duration: 23min
completed: 2026-12-27
---

# Phase 3 Plan 12: Shared behavior of both layouts Summary

**Three hooks and three small parts that give every page its title, heading focus, menu rules, screen range, skip link and spoken messages**

## Performance

- **Duration:** about 23 min
- **Started:** 2026-12-27T22:30:25-06:00
- **Completed:** 2026-12-27T22:53:00-06:00
- **Tasks:** 2
- **Files:** 13 new

Nothing here is on a page of the running app yet. The tab title there still does not change between pages. Plan 16 wires the pages to `useArrival`.

## Task Commits

1. **Task 1: Arrival, page heading, skip link and spoken messages** - `21f1a1b` (test), `845a046` (feat)
2. **Task 2: Menus and screen ranges** - `ddac8fb` (test), `17c7a70` (feat)

## How to wire them (for Plans 16 to 26)

- **A page:** `const heading = useRef<HTMLHeadingElement>(null); useArrival(fullTabTitle, heading);` then `<PageHeading ref={heading}>`. Do not also render a React `<title>`.
- **A layout:** `<SkipLink className="surface-navy" />` first, and `<main id={mainId} tabIndex={-1}>`. Where the top left is white (admin sidebar and strip), pass `surface-light` for that range, or the focus ring has the wrong color.
- **A heading on navy:** `className="surface-navy"`, or `surface-navy md:surface-light` for the admin heading.
- **A menu:** `const { open, buttonProps, panelProps } = useMenu();` The panel may be hidden (`panelProps` does that) or left out of the page while `open` is false.
- **Messages:** render `<Announcer />` once, then call `announce('Loading.')`. No later plan names the place for it yet. Plan 16 (root layout) or Plan 26 has to add it.
- **Tests of pages:** call `forgetVisit()` before each test, so the first page counts as the first load.

## Checks

Run on the final code.

| Check | Result |
|---|---|
| `test -- src/hooks/useArrival.test.tsx src/components` and `test -- src/hooks` | pass. Both sets together: 78 of 78, eight runs in a row |
| `test:coverage`, the whole client | 24 files, 230 passed, 3 expected fail (the older tests of the console rule). Lines 100%, branches 98.33% |
| `typecheck`, `lint`, `format:check` | exit 0, no warnings |
| `build`, then `theme-tokens.mjs` | exit 0, 116 tokens, 0 findings |

Not run: browser end-to-end tests, the server tests, the size check, and a screen reader.

**Test first:** each test set ran against an empty stand-in, which was not committed. Task 1 failed 22 of 22 new tests. Task 2 failed 29 of 31, and the two that passed guard things an empty stand-in cannot break. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for a target of each task.

Some test code changed in the two `feat` commits:

- The message tests no longer wrap `announce` in React's `act`, which wrote to the console.
- Three tests were added for the menus: a press on a control under the open menu, a button whose icon changes, and listener counting moved to `test/listeners.ts`.
- The rest are type and lint fixes.

The scroll test and the icon test were also seen to fail with the protection taken out.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A press under an open menu was lost**
- **Found during:** Task 2
- **Issue:** My first version closed the menu on the first touch of a press. A menu that pushes the page down then moved the target away, and the press did nothing.
- **Fix:** It closes when the press is finished (the `click`). Leaving focus closes it only when Tab caused that.
- **Effect:** A swipe to scroll outside a menu leaves it open.
- **Verification:** a test that failed with 0 presses, then passed
- **Committed in:** `17c7a70`

**2. [Rule 3 - Blocking] One file outside the plan's list**
- `olmcp.client/test/listeners.ts` counts listeners, for threat T-03-23. Both hook tests use it.

**3. [Rule 2 - Missing] `forgetVisit()` for tests**
- "First load" is remembered for the whole document. Without a reset, only the first test of a file could check it.

The plan points at "Pattern 6" of the research for arrival. That is the fetch client. Arrival is Pattern 4, and the research has no separate note on focus.

**Total deviations:** 3 (1 bug, 1 blocking, 1 missing). **Impact:** no change of scope.

## Open for the owner

**1. How the skip link looks.** The contract says where it appears, not how it looks. Built: the white secondary button, 8 px from the top and left, fixed there while it has focus.
- A (recommended): keep it. It is an existing control and reads well on navy and on white.
- B: the gold button, as the main action on navy. It is weaker on the white admin sidebar.
- C: give your own look.

**2. An open menu when the visitor presses Back or Forward.** D-295 lists what closes a menu, and Back is not on the list. Built: the menu stays open over the new page, and focus goes to the page heading.
- A (recommended): also close it on any page change, so no menu hangs over a new page.
- B: keep it as built.

## Known limits

- A screen reader has not been tried. The repeat of a message relies on a new part in the line. Plan 31 has the manual check.
- Closing by a press was tested in Chromium only, not on a phone.
- Two messages sent in the same instant both stay in the line until the next one.

## Requirements

A11Y-02, A11Y-03, WEB-09 and UI-02 stay open. Later plans also declare them, and `requirements.ready-ids` reports all four as blocked.

## Known Stubs

None.

## Next Phase Readiness

Plans 16, 18, 20 and 22 can use these parts. 03-08 stays halted for the owner.

## Self-Check: PASSED

All 13 files and all 4 commits are there.
