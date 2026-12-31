---
phase: 03
review: 03-REVIEW.md
created: "2026-12-29T19:42:31-06:00"
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "A search for the port number could match other digits in a log line."
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The test of a silent database could end before the app had asked the database."
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "A web page in place of an API answer, such as \"Coming soon\", counted as success when the caller checks no value."
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "A sign-in refresh that is itself refused waited for itself for 15 seconds."
  - id: WR-05
    severity: warning
    disposition: skipped
    title: "The report said that no test ties the admin pages to their \"ready\" mark."
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "When an inner page is built, no test would show that its file and its loading shapes were forgotten."
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "The test that nothing jumps used a measure that only Chromium has, so it would fail in Firefox and WebKit."
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "Some tests passed on a phone project without measuring anything."
  - id: WR-09
    severity: warning
    disposition: fixed
    title: "The test of the pressed color never pressed."
  - id: WR-10
    severity: warning
    disposition: fixed
    title: "The notch test could pass with no element measured."
  - id: WR-11
    severity: warning
    disposition: fixed
    title: "The watch for page errors asked every browser for a message that Chromium writes."
  - id: WR-12
    severity: warning
    disposition: fixed
    title: "The package check missed three ways to open the \"Coming soon\" lock in `web.config`."
  - id: WR-13
    severity: warning
    disposition: fixed
    title: "The comment claims more than the check does."
  - id: WR-14
    severity: warning
    disposition: fixed
    title: "The login file of the host is not ignored by git."
  - id: IN-01
    severity: info
    disposition: fixed
    title: "A test about log lines did not show that the lines it reads are the right ones."
  - id: IN-02
    severity: info
    disposition: deferred
    title: "Another way to steady the database tests of backlog item B-82."
  - id: IN-03
    severity: info
    disposition: skipped
    title: "One note was given to the owner in private (D-45, D-101)."
  - id: IN-04
    severity: info
    disposition: deferred
    title: "\"Try again\" loads the page file again, not data that failed. No page reads data yet."
  - id: IN-05
    severity: info
    disposition: fixed
    title: "A break in a layout would show the technical error page of the router."
  - id: IN-06
    severity: info
    disposition: fixed
    title: "The word \"Loading.\" stayed in the hidden line for screen readers after the page had come."
  - id: IN-07
    severity: info
    disposition: fixed
    title: "In development two routers were made and one was never used."
  - id: IN-08
    severity: info
    disposition: fixed
    title: "A lint exception for the admin layout also covered a public file."
  - id: IN-09
    severity: info
    disposition: fixed
    title: "One test could not fail."
  - id: IN-10
    severity: info
    disposition: fixed
    title: "The contrast helper gave no fault when it had measured no words."
  - id: IN-11
    severity: info
    disposition: fixed
    title: "The button size helper gave no fault when it had found no buttons."
  - id: IN-12
    severity: info
    disposition: fixed
    title: "The logo mark in the sidebar grows with large text. D-341 says 40 px."
  - id: IN-13
    severity: info
    disposition: fixed
    title: "Four tests wait a fixed time to show that nothing happens."
  - id: IN-14
    severity: info
    disposition: fixed
    title: "A deploy that is stopped with Ctrl+Break ended at once, without its cleanup."
  - id: IN-15
    severity: info
    disposition: fixed
    title: "Nothing checks that the host login is stored in the environment and not for the whole repo."
open: 0
total: 29
recorded: "2026-12-29T20:26:59-06:00"
updated: "2026-12-30T18:24:32-06:00"
---

# Phase 03: Code Review Disposition

What happened to each finding. The full report and the commits are in `03-REVIEW.md`.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | The test looks for the port with its colon |
| WR-02 | warning | fixed | The test waits until the app has asked the database |
| WR-03 | warning | fixed | A web page in place of an answer is an error of its own kind |
| WR-04 | warning | fixed | A call can say that it must not start a refresh. The sign-in work of Phase 5 has to use it for its own calls |
| WR-05 | warning | skipped | Not a fault. `AdminNotReadyPage.test.tsx` already checks each admin page against its mark |
| WR-06 | warning | fixed | Two tests follow the "ready" mark over all inner pages |
| WR-07 | warning | fixed | The places of four parts are compared in every browser. The other measure is used only where it exists |
| WR-08 | warning | fixed | A test must have at least one size to measure |
| WR-09 | warning | fixed | The menu item is pressed with a real mouse in the browser tests |
| WR-10 | warning | fixed | The test must find parts to measure |
| WR-11 | warning | fixed | The message is asked of Chromium only. Not yet proven in Firefox and WebKit, which run only on GitHub |
| WR-12 | warning | fixed | All three ways are refused, with samples in the test |
| WR-13 | warning | fixed | The check refuses colors and screen widths outside the design (D-386) |
| WR-14 | warning | fixed | Git ignores both files, and a test checks it (D-387) |
| IN-01 | info | fixed | The test looks for a line that must be there |
| IN-02 | info | deferred | Kept with B-82 |
| IN-03 | info | skipped | Accepted by the owner (D-383) |
| IN-04 | info | deferred | Put off to the first plan that reads data. The owner decides then (D-322, B-78) |
| IN-05 | info | fixed | The approved message shows there too, on its own (D-384) |
| IN-06 | info | fixed | The word is taken off when the page has come |
| IN-07 | info | fixed | The router is made once, outside the app part |
| IN-08 | info | fixed | The exception names the admin files only |
| IN-09 | info | fixed | Renamed to what it shows. The rule itself (D-326) is proven in `AdminPhoneHeader.test.tsx` |
| IN-10 | info | fixed | No words measured is now a fault |
| IN-11 | info | fixed | No controls found is now a fault, except in a named list of screens that have none |
| IN-12 | info | fixed | 40 px everywhere in the admin portal (D-379) |
| IN-13 | info | fixed | All but two wait for an event. Both are named, each with its reason beside it (D-385) |
| IN-14 | info | fixed | Ctrl+Break is cleaned up after, in both deploy scripts |
| IN-15 | info | fixed | The settings check reports it. It reads names only (D-388) |

`fixed`: 25. `skipped` (no change was needed, or the owner accepted it): 2. `deferred`: 2. `open`: 0.

## The second look, after the owner's check

Eight findings, S2-01 to S2-08 in `03-REVIEW.md`: 7 fixed, 1 accepted by the owner (S2-06, D-382). None is open.

## The third look, after the last answers

Thirteen findings, S3-01 to S3-13 in `03-REVIEW.md`: all fixed. None is open.

## The fourth look, right before the merge

No new finding at `cc5199a`.
