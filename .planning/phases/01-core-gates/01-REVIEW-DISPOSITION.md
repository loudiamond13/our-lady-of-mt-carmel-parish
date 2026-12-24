---
created: "2026-12-24T00:46:16-06:00"
updated: "2026-12-24T06:34:20-06:00"
phase: 01
review: 01-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "The layout check accepts `.spec` tests that Vitest never runs"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The test database clean-up can leave a database in place without naming it"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "The \"Bad request\" log entry is never written anywhere"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "A failed health check does not log why"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "A missing file answers 401 instead of 404"
  - id: IN-04
    severity: info
    disposition: deferred
    title: "A wrong method on an API route will answer 404 instead of 405"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "On Linux, a running test run can look finished"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "Some commit hook tests pass for any failure"
open: 0
total: 8
recorded: 2026-12-24T06:44:47.298Z
---

# Phase 01: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 4a04671 (D-102) |
| WR-02 | warning | fixed | 44b92a2 |
| IN-01 | info | fixed | 00685f8 |
| IN-02 | info | fixed | 5118779 (D-103) |
| IN-03 | info | fixed | 0dc88f1 (D-104) |
| IN-04 | info | deferred | Decided in the first feature phase, when it can be tested (D-104) |
| IN-05 | info | fixed | 44b92a2 |
| IN-06 | info | fixed | c986296 |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
