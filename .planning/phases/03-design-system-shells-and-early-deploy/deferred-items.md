---
created: "2026-12-29T10:36:00-06:00"
updated: "2026-12-29T15:00:26-06:00"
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

- status: open
- Where: `olmcp.client/src/modules/admin/components/AdminPhoneHeader.tsx`. The name box does not shrink or wrap.
- Seen in the pictures of plan 03-24. No test looks for words under another part: the sideways scroll test passes.

## The admin 320 px browser test can measure before the phone layout is drawn (found by plan 03-26)

In one full browser run, "every admin page opens, fits 320 px also with text at 200%" failed once, on
`/admin/users-and-roles`: the desktop sidebar was still on screen, 560 px wide at 200%. Run alone, it passed
12 of 12 times (6 on each size).

- status: open
- Where: `olmcp.client/e2e/admin-pages.spec.ts`. The test sets the small size and measures at once.
- Possible fix: wait for the phone header's "Menu" button before measuring. This makes the test no weaker.
