---
phase: 03-design-system-shells-and-early-deploy
plan: "31"
created: "2026-12-30T08:24:03-06:00"
updated: "2026-12-30T08:24:03-06:00"
status: complete
subsystem: testing
tags: [owner-check, keyboard, screen-reader, narrator, layout]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: the finished layouts and their limits (03-28, 03-29, 03-30)
provides:
  - "The owner's answer to every row of 03-OWNER-CHECK.md, with an outcome for each remark"
affects: [the merge of Phase 3, 06-02]
tech-stack:
  added: []
  patterns:
    - "Beside a notch a part lets its color run to the edge with the utility to-edges"
key-files:
  created:
    - .planning/phases/03-design-system-shells-and-early-deploy/03-OWNER-CHECK.md
  modified:
    - olmcp.client/src/index.css
    - olmcp.client/src/modules/admin/components/AdminPhoneHeader.tsx
    - olmcp.client/src/modules/public/components/PublicHeader.tsx
    - olmcp.client/src/modules/public/components/BottomMenu.tsx
    - olmcp.client/src/core/routes/LoadError.tsx
    - olmcp.client/src/ui/Skeleton.tsx
    - olmcp.client/src/ui/buttonClasses.ts
requirements-completed: [WEB-05, A11Y-05]
coverage:
  - id: D1
    description: "The owner looked at every screen of the phase at the named widths"
    requirement: WEB-05
    verification:
      - kind: manual
        ref: "03-OWNER-CHECK.md, table Look, rows L1 to L14"
        status: pass
    human_judgment: true
  - id: D2
    description: "The owner used both parts of the site with the keyboard alone, and went through the main steps with Narrator"
    requirement: A11Y-05
    verification:
      - kind: manual
        ref: "03-OWNER-CHECK.md, table Keyboard and screen reader, rows K1 to K9"
        status: pass
    human_judgment: true
---

# Plan 03-31: the owner looks, uses the keyboard and listens

The owner went through all 23 rows on 2026-12-29 and 2026-12-30. Every row has an answer in the owner's words, and every remark has an outcome.

## What the owner changed, and what was built

| Ruling | Change | Commit |
|---|---|---|
| D-347 | "More" is yellow while its sheet is open | `9fa00b9` |
| D-352 | The menu of the public header slides, and its lines become a cross | `6b9ef83`, `971ec44` |
| D-354 | The admin menu of a phone is a white side panel | `99e2588` |
| D-359 | Buttons and the logo keep their shape in high contrast mode | `c5cd026` |
| D-360, D-361 | "Coming soon" has the parish icon, and its name breaks evenly | `bed5eb5` |
| D-365, D-366 | "Try again" turns pale while it works, and our message stays without a connection | `a817c61` |
| D-367 | Each line of a loading title has its own shape | `55a0a4c` |
| D-377 | Beside a notch the colors run to the edge of the screen | `ef797c3` |

One fault of the development server was repaired too: the start message no longer flashes in the copy of F5 (`7afda63`).

## Keyboard and Narrator

- Rows K1 to K9 work with the keyboard alone.
- With Narrator the owner did K1, K2, K5, K7 and K8. All were clear.
- **Not done with Narrator:** K3 (the More sheet), K4 (the header menu on a tablet), K6 (the admin portal) and K9 (the message when a page cannot load). The tests check the names and messages there. The plan asked for all rows. The owner was told which rows stay without Narrator, and did not object. The check on a real phone, plan 06-02, is the next chance.

## Checks

The full check at `ef797c3`: 17 of 18 steps passed.

- Browser tests: 374 passed at desktop size, 374 at phone size. Server tests: 598 passed.
- One client test failed: it read the line for screen readers 6 ms before "Loading." was taken off. The cause was measured. The test now waits for it (`79f8f61`). The site was right.
- After that change the client step ran again: 803 passed, 3 failures that are expected, and coverage above every limit. Lint, types and format are clean.

## Not run

- Firefox, WebKit and Linux: GitHub only (D-137). Nothing was pushed since these changes.

## Issues

None open.

## Self-Check: PASSED

Every row of both tables has an answer. The commits above are in the branch.
