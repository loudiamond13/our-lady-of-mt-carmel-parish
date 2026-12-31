---
created: "2026-12-29T10:36:00-06:00"
updated: "2026-12-29T20:27:11-06:00"
---

# Phase 03: found outside a plan's scope, not fixed

## Lighthouse performance is under its limit on the development PC (found by plan 03-21)

The limit is 90 (middle of five runs). Accessibility, best practices and SEO are 100.

| Page and code | Performance | Total blocking time |
|---|---|---|
| Home, with the welcome area, five runs | 64, 66, 66, 64, 66 | 8.8 to 10.0 s |
| Home, with the welcome area, single runs | 63, 66, 65 | 7.0 to 9.9 s |
| Home as it was before plan 03-21 (heading only), two runs | 67, 68 | 7.0 to 7.9 s |
| Privacy page, one run | 70 | 2.9 s |

- It is not caused by the welcome area alone: the old home page fails too.
- The time is one long task that Lighthouse cannot tie to a script or file. Script time is about 0.2 s. Layout shift is about 0.001 and paint times are under 2 s.
- The cause was found later the same day: the browser waits 2 to 3 seconds for the graphics card of this PC to get ready. Four runs in turn, card on, off, on, off, gave 68, 100, 62, 100. The owner decides in B-86.
- On this PC the placeholder page of plan 02-23 scored 100.
- GitHub has not run it: no branch of phase 3 is on the remote.
- Plan 03-30 checks this limit. The limit must not be changed (D-263).

## The phone admin header hides part of its name with large text (found by plan 03-24)

At 320 px with text at 200%, the menu button lies over "OLMC Admin" and "Parish website", so about half of each
shows. The header is from plan 03-20. The contract says text at 200% cuts nothing off.

- status: resolved
- Fixed by plan 03-28, because the contract asks it ("Words wrap and rows grow, with nothing cut off"): the name
  wraps beside the button. The side spaces of the header and the 40 px mark are in px, so they stop growing with
  the text. At normal text size nothing changes.
- Tests: a unit test in `AdminPhoneHeader.test.tsx`, and every admin page in `e2e/screens.spec.ts`.

## The admin 320 px browser test can measure before the phone layout is drawn (found by plan 03-26)

In one full browser run, "every admin page opens, fits 320 px also with text at 200%" failed once, on
`/admin/users-and-roles`: the desktop sidebar was still on screen, 560 px wide at 200%. Run alone, it passed
12 of 12 times (6 on each size).

- status: resolved
- Cause, proven by plan 03-28: the app learns of a new size from a `matchMedia` change event, which the browser
  sends with its next frame. Right after the change of size, 14 of 60 measures saw the desktop sidebar (280 px) on a
  320 px screen, while the browser already reported the new width. After one frame: 0 of 60. With the processor
  slowed 20 times: 0 of 60, because the measure itself then comes after the frame.
- Fix: the shared measure `sidewaysScroll` in `olmcp.client/e2e/support/screens.ts` waits for two frames first. With
  scripts off no frame is ever reported, so it does not wait there. No check is weaker.
- Test: `olmcp.client/e2e/screens.spec.ts`, "a measure right after a change of size sees the layout of the new size".
  It failed on both sizes before the fix.

## Two client tests fail now and then in a full run (found by plan 03-29)

Both also fail without the changes of plan 03-29. Each passes when its file runs alone.

| Test | Seen |
|---|---|
| `PageArea.test.tsx`, "the header, menu and footer are the same elements before, during and after" | 3 of 6 full runs without the new code, 2 of 6 with it. Alone: 5 of 5 passed |
| `AdminMessage.test.tsx`, "at 390 px the button is the main one, with a blue ring" | Once. The button had its hover color, so the shared pointer of the run stood on it |

- status: fixed in quick round 261229-orb, both causes proven
- The first waited for shapes after two frames and 200 ms of a faked clock, which a busy
  run can miss. In the second the pointer stood on the button.

## The helper that starts the app for a scan does not clean up after Ctrl+Break (found by the second look at the review fixes)

- File: `tools/with-app.mjs`, `stopSignals`. Both deploy scripts got `SIGBREAK` in `ef34b7a`. This helper did not.
- Effect: on Windows, Ctrl+Break during a scan can leave the app running. No effect on the site or on a deploy.
- status: open, small. Add the signal, with a test first.
