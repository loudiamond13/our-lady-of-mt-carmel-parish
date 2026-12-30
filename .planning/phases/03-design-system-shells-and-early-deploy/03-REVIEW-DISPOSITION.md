---
phase: 03
review: 03-REVIEW.md
created: "2026-12-29T19:42:31-06:00"
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "A search for the port number could match other digits in a log line."
  - id: WR-02
    severity: warning
    disposition: open
    title: "The test of a silent database could end before the app had asked the database."
  - id: WR-03
    severity: warning
    disposition: open
    title: "A web page in place of an API answer, such as \"Coming soon\", counted as success when the caller checks no value."
  - id: WR-04
    severity: warning
    disposition: open
    title: "A sign-in refresh that is itself refused waited for itself for 15 seconds."
  - id: WR-05
    severity: warning
    disposition: skipped
    title: "The report said that no test ties the admin pages to their \"ready\" mark."
  - id: WR-06
    severity: warning
    disposition: open
    title: "When an inner page is built, no test would show that its file and its loading shapes were forgotten."
  - id: WR-07
    severity: warning
    disposition: open
    title: "The test that nothing jumps used a measure that only Chromium has, so it would fail in Firefox and WebKit."
  - id: WR-08
    severity: warning
    disposition: open
    title: "Some tests passed on a phone project without measuring anything."
  - id: WR-09
    severity: warning
    disposition: open
    title: "The test of the pressed color never pressed."
  - id: WR-10
    severity: warning
    disposition: open
    title: "The contrast test of the open sheet could pass with no words measured."
  - id: WR-11
    severity: warning
    disposition: open
    title: "The watch for page errors asked every browser for a message that Chromium writes."
  - id: WR-12
    severity: warning
    disposition: open
    title: "The package check missed three ways to open the \"Coming soon\" lock in `web.config`."
  - id: WR-13
    severity: warning
    disposition: deferred
    title: "The comment claims more than the check does."
  - id: WR-14
    severity: warning
    disposition: deferred
    title: "The login file of the host is not ignored by git."
  - id: IN-01
    severity: info
    disposition: open
    title: "A test about log lines did not show that the lines it reads are the right ones."
  - id: IN-02
    severity: info
    disposition: deferred
    title: "Another way to steady the database tests of backlog item B-82."
  - id: IN-03
    severity: info
    disposition: deferred
    title: "One note was given to the owner in private (D-45, D-101)."
  - id: IN-04
    severity: info
    disposition: deferred
    title: "\"Try again\" loads the page file again, not data that failed. No page reads data yet."
  - id: IN-05
    severity: info
    disposition: deferred
    title: "A break in a layout would show the technical error page of the router."
  - id: IN-06
    severity: info
    disposition: open
    title: "The word \"Loading.\" stayed in the hidden line for screen readers after the page had come."
  - id: IN-07
    severity: info
    disposition: open
    title: "In development two routers were made and one was never used."
  - id: IN-08
    severity: info
    disposition: open
    title: "A lint exception for the admin layout also covered a public file."
  - id: IN-09
    severity: info
    disposition: open
    title: "One test could not fail."
  - id: IN-10
    severity: info
    disposition: open
    title: "The contrast helper gave no fault when it had measured no words."
  - id: IN-11
    severity: info
    disposition: open
    title: "The button size helper gave no fault when it had found no buttons."
  - id: IN-12
    severity: info
    disposition: deferred
    title: "The logo mark in the sidebar grows with large text. D-341 says 40 px."
  - id: IN-13
    severity: info
    disposition: deferred
    title: "Four tests wait a fixed time to show that nothing happens."
  - id: IN-14
    severity: info
    disposition: open
    title: "A deploy that is stopped with Ctrl+Break ended at once, without its cleanup."
  - id: IN-15
    severity: info
    disposition: deferred
    title: "Nothing checks that the host login is stored in the environment and not for the whole repo."
open: 19
total: 29
recorded: "2026-12-29T19:42:49-06:00"
updated: "2026-12-29T19:42:49-06:00"
---

# Phase 03: Code Review Disposition

What happened to each finding. The full report and the commits are in `03-REVIEW.md`.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | To be fixed |
| WR-02 | warning | open | To be fixed |
| WR-03 | warning | open | To be fixed |
| WR-04 | warning | open | To be fixed |
| WR-05 | warning | skipped | Not a fault. `AdminNotReadyPage.test.tsx` already checks each admin page against its mark |
| WR-06 | warning | open | To be fixed |
| WR-07 | warning | open | To be fixed |
| WR-08 | warning | open | To be fixed |
| WR-09 | warning | open | To be fixed |
| WR-10 | warning | open | To be fixed |
| WR-11 | warning | open | To be fixed |
| WR-12 | warning | open | To be fixed |
| WR-13 | warning | deferred | Waits for the owner (B-118) |
| WR-14 | warning | deferred | Waits for the owner, before Phase 6 (B-119) |
| IN-01 | info | open | To be fixed |
| IN-02 | info | deferred | Kept with B-82 |
| IN-03 | info | deferred | Waits for the owner's answer, given in private |
| IN-04 | info | deferred | Put off to the first plan that reads data. The owner decides then (D-322, B-78) |
| IN-05 | info | deferred | Waits for the owner (B-115) |
| IN-06 | info | open | To be fixed |
| IN-07 | info | open | To be fixed |
| IN-08 | info | open | To be fixed |
| IN-09 | info | open | To be fixed |
| IN-10 | info | open | To be fixed |
| IN-11 | info | open | To be fixed |
| IN-12 | info | deferred | Waits for the owner (B-116) |
| IN-13 | info | deferred | Waits for the owner (B-117) |
| IN-14 | info | open | To be fixed |
| IN-15 | info | deferred | Waits for the owner, before Phase 6 (B-120) |

`fixed`: 0. `skipped` (no change was needed, or the owner accepted it): 1. `deferred`: 9. `open`: 19.
