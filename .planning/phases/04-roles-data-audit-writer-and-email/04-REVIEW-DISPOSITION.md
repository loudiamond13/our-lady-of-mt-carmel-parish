---
phase: 04
review: 04-REVIEW.md
created: "2026-12-31T04:57:42-06:00"
updated: "2026-12-31T04:57:42-06:00"
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: deferred
    title: "A deleted role records its permissions only if they were read first."
  - id: WR-02
    severity: warning
    disposition: deferred
    title: "An audit entry for a change that never happened can be saved."
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "The log cleaner did not know private names in the plural, such as RecoveryCodes."
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "An entry did not say whether a role was given every permission."
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "A faulty registration of an email handler used up every email of its kind and stopped the pass."
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "An email handler that hangs stopped all email until a restart."
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "A clean-up that keeps failing slowed all sending to once in 15 minutes."
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "The test of two copies did not hold them where it said it does."
  - id: IN-01
    severity: info
    disposition: fixed
    title: "Part of a name before the @ could stay in the log."
  - id: IN-02
    severity: info
    disposition: fixed
    title: "A speed test could fail on a busy PC."
  - id: IN-03
    severity: info
    disposition: fixed
    title: "A test name promised an order that only the test made."
  - id: IN-04
    severity: info
    disposition: fixed
    title: "The test about private settings could pass without checking anything."
  - id: IN-05
    severity: info
    disposition: deferred
    title: "A slow mail server may deliver one email several times."
  - id: IN-06
    severity: info
    disposition: fixed
    title: "The log said \"the app stopped\" when a delivered email could not be recorded."
  - id: IN-07
    severity: info
    disposition: fixed
    title: "The old address was not checked to be one plain address."
  - id: IN-08
    severity: info
    disposition: deferred
    title: "A web address typed as a name can become a link in an email."
  - id: IN-09
    severity: info
    disposition: deferred
    title: "A waiting email of a kind with no handler says nothing in the log."
---

# Phase 04: what happened to each finding

| Id | Severity | Outcome | Note |
|---|---|---|---|
| WR-01 | warning | deferred | Waits for the owner: B-158. It changes a rule in the database. No code deletes a role today |
| WR-02 | warning | deferred | Waits for the owner: B-159. It is stricter than D-408 asks. No code does it today |
| WR-03 | warning | fixed | Each private ending also counts with a final "s". Commits `e0b6fc1`, `f385347` |
| WR-04 | warning | fixed | The old and new value are kept (D-404). A deleted role keeps it too. Commits `2251966`, `770ce8c`. The owner is told in the backlog |
| WR-05 | warning | fixed | It costs one try of that email only. Commits `9ddd6c3`, `317b1ee`. What stays: a handler that can never be made still stops the pass, earlier, and uses no tries |
| WR-06 | warning | fixed | The 8 second limit covers the handler too. Commits `9ddd6c3`, `317b1ee` |
| WR-07 | warning | fixed | The clean-up has its own catch, is logged, and runs again after an hour. Commits `39cedf3`, `3044eed` |
| WR-08 | warning | fixed | They now meet at the read of the waiting email. The test was seen to fail without the claim condition. The old test failed then too, so it was weaker than it said, not useless. Commit `3e6484c` |
| IN-01 | info | fixed | More marks count as part of a name. Commits `6bab047`, `91dab4d`. What stays: a name ends at `/`, `=` and `?`, because these part a web address, and a mark in front of a name stays. The full address is never left |
| IN-02 | info | fixed | The limit is 10 seconds. The slowest case took 173 ms. A slow pattern was seen to fail. Commit `642ae7f` |
| IN-03 | info | fixed | Renamed. Commit `44a808f` |
| IN-04 | info | fixed | It first shows that the rule finds the source. Commit `00c7c94` |
| IN-05 | info | deferred | The sender is not built. A line in plan 04-15 asks it to close its connection. The risk that stays is in B-146 |
| IN-06 | info | fixed | It says that the last try was not recorded, so the email may have gone. Commits `38dc6a3`, `ed6f25a` |
| IN-07 | info | fixed | The queue refuses anything else, and the error does not quote it. Commits `79648bf`, `910bcc7` |
| IN-08 | info | deferred | Waits for the owner: B-160. Nobody can type a name today |
| IN-09 | info | deferred | For each later phase that queues an email: a test that the kind has a handler. Noted in the backlog |

`fixed`: 12. `deferred`: 5. `open`: 0.

The findings of the security check have their outcomes in `04-SECURITY.md`.
