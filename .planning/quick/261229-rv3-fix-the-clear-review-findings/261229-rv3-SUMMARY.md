---
phase: quick-261229-rv3
plan: "01"
created: "2026-12-29T20:26:59-06:00"
updated: "2026-12-29T20:26:59-06:00"
status: complete
subsystem: testing
tags: [review, client, deploy-tools, playwright]
---

# Quick round 261229-rv3: the clear review findings are fixed

19 findings of `03-REVIEW.md` that needed no answer of the owner. The outcome and the commit of each one are in that file.

| Part | Findings | Commit |
|---|---|---|
| Package check and deploy scripts | WR-12, IN-14 | `ef34b7a` |
| Server tests | WR-01, WR-02, IN-01 | `e0993f8` |
| Client | WR-03, WR-04, WR-06, IN-06, IN-07, IN-08 | `9b3c573` |
| Browser tests | WR-07 to WR-11, IN-09, IN-10, IN-11 | `b719e72` |
| Repairs after the second look | WR-07, WR-12, IN-06 | `ebb9bc1` |

WR-09 moved from the client tests to the browser tests, because only a real mouse shows the pressed color of a link.

## Checks

- Full check at `ebb9bc1`: 18 of 18 steps passed. The three phase gates do not block.
- New tests for changed code failed first. Several stricter tests were shown to fail on purpose. The three server tests were only made stricter.
- A second reviewer read the changed lines and found four faults in tests and records. All four are fixed.

## Not run

Firefox, WebKit and Linux. They run only on GitHub, and nothing is pushed. So WR-07 and WR-11 are not yet proven there.

## Self-Check: PASSED
