---
phase: 02
review: 02-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "Running only the result job again made old checks count as new."
  - id: CR-02
    severity: critical
    disposition: fixed
    title: "The package check did not refuse one type of private key file."
  - id: CR-03
    severity: critical
    disposition: fixed
    title: "The console rule missed messages written outside a test."
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "For a pull request with one commit, `main` could get another title than the one shown."
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "A commit added by hand to a Dependabot pull request could stay off the list."
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "An accepted ZAP entry also covered other warnings of the same rule on that page."
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "ZAP stopped a rule after 10 alerts, so the report could be incomplete."
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "An accepted CodeQL entry could cover a different finding later."
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "The rule of one stylesheet missed five file types."
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "Source maps, database files and archives passed the package check."
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "A stop signal to the helper alone could leave the app running on Linux."
  - id: WR-09
    severity: warning
    disposition: fixed
    title: "No test failed when the shared console check was switched off."
  - id: IN-01
    severity: info
    disposition: fixed
    title: "An empty later page of checks was taken as \"no more checks\"."
  - id: IN-02
    severity: info
    disposition: fixed
    title: "Two open pull requests with the same last commit share their checks."
  - id: IN-03
    severity: info
    disposition: fixed
    title: "The merge rules are those of the checked-out branch."
  - id: IN-04
    severity: info
    disposition: fixed
    title: "`--update-rule` did not show a setting that only GitHub has."
  - id: IN-05
    severity: info
    disposition: fixed
    title: "Two fields were read and never used."
  - id: IN-06
    severity: info
    disposition: fixed
    title: "A ZAP report about another site counted as clean."
  - id: IN-07
    severity: info
    disposition: fixed
    title: "It was open what a CodeQL report without an answer about its run means."
  - id: IN-08
    severity: info
    disposition: skipped
    title: "New package code runs in a job that may write security findings."
  - id: IN-09
    severity: info
    disposition: fixed
    title: "The port was checked before a slow step, not right before the start."
  - id: IN-10
    severity: info
    disposition: fixed
    title: "The check did not ask for the .NET runtime pack itself."
  - id: IN-11
    severity: info
    disposition: deferred
    title: "Pages that load on demand will not count in the first load."
  - id: IN-12
    severity: info
    disposition: fixed
    title: "A test file with an odd ending passed the check and never ran."
  - id: IN-13
    severity: info
    disposition: fixed
    title: "One kind of database error was logged without its number."
  - id: IN-14
    severity: info
    disposition: fixed
    title: "A test did not check that its question was really late."
  - id: F-01
    severity: info
    disposition: fixed
    title: "Related names of databases, archives and keys still passed the package check."
  - id: F-02
    severity: info
    disposition: skipped
    title: "Two CodeQL findings of one rule at the same spot cannot both be accepted."
  - id: F-03
    severity: info
    disposition: skipped
    title: "An older run that is started again and turns red is not seen next to a newer green one."
  - id: F-04
    severity: info
    disposition: fixed
    title: "No test failed when the last console check of a test file was removed."
  - id: F-05
    severity: info
    disposition: skipped
    title: "The list of rule files was said to have no test that follows the imports."
open: 0
total: 31
recorded: 2026-12-26T14:04:59-06:00
created: 2026-12-26T14:04:59-06:00
updated: 2026-12-26T14:04:59-06:00
---

# Phase 02: Code Review Disposition

What happened to each finding. The full report and the commits are in `02-REVIEW.md`. The notes F-01 to F-05 came from the second review and have no severity there, so they count as info here.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | Fixed in Plan 30, Task 1 (D-208) |
| CR-02 | critical | fixed | Fixed in Plan 34, Tasks 1 and 2 (D-207) |
| CR-03 | critical | fixed | Fixed in Plan 36, Task 1 (D-108) |
| WR-01 | warning | fixed | Fixed in Plan 30, Task 2 (D-209) |
| WR-02 | warning | fixed | Fixed in Plan 31, Task 1 (D-210) |
| WR-03 | warning | fixed | Fixed in Plan 32, Task 1 (D-205) |
| WR-04 | warning | fixed | Fixed in Plan 33, Tasks 1 and 2, and Plan 32, Task 2 (D-205) |
| WR-05 | warning | fixed | Fixed in Plan 32, Task 3 (D-206) |
| WR-06 | warning | fixed | Fixed in Plan 34, Task 3 |
| WR-07 | warning | fixed | Fixed in Plan 34, Task 2 (D-207) |
| WR-08 | warning | fixed | Fixed in Plan 35, Tasks 1 and 2 |
| WR-09 | warning | fixed | Fixed in Plan 36, Task 1 (D-108) |
| IN-01 | info | fixed | Fixed in Plan 30, Task 3 |
| IN-02 | info | fixed | Fixed in Plan 31, Task 4. A second case is note F-03 below (D-214) |
| IN-03 | info | fixed | Fixed in Plan 31, Task 2 (D-211) |
| IN-04 | info | fixed | Fixed in Plan 31, Task 3 |
| IN-05 | info | fixed | Fixed in Plan 30, Task 3 |
| IN-06 | info | fixed | Fixed in Plan 32, Task 2 (D-205) |
| IN-07 | info | fixed | Prepared in Plan 32, Task 3. Fixed in Plan 26: real reports always say it, so a missing answer ends with 2 (D-177) |
| IN-08 | info | skipped | No change: the owner accepted the risk (D-213) |
| IN-09 | info | fixed | Fixed in Plan 35, Task 1 |
| IN-10 | info | fixed | Fixed in Plan 34, Task 3 |
| IN-11 | info | deferred | Deferred to Phase 3, the first one that loads a page on demand. Recorded in STATE.md and in Phase 3 of ROADMAP.md by Task 3 |
| IN-12 | info | fixed | Fixed in Plan 34, Task 3 |
| IN-13 | info | fixed | Fixed in Plan 36, Task 2 (D-103) |
| IN-14 | info | fixed | Fixed in Plan 36, Task 2 |
| F-01 | info | fixed | Fixed in Plan 26. Free endings such as `.bak1` or `.sql.old` stay out of the list, as no list can hold them all (D-217) |
| F-02 | info | skipped | No change until it happens. The check stays red, which is the safe side (D-218) |
| F-03 | info | skipped | No change: the owner accepted it (D-219) |
| F-04 | info | fixed | Fixed in Plan 26 |
| F-05 | info | skipped | Not a fault. That test is there since Plan 31: "the compared rule files are all that the script loads from this repo" |

`fixed`: 26. `skipped` (no change was needed, or the owner accepted it): 4. `deferred`: 1. `open`: 0.
