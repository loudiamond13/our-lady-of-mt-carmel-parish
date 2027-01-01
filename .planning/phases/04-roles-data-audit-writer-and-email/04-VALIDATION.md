---
phase: "04"
slug: "roles-data-audit-writer-and-email"
# status lifecycle: draft (seeded by plan-phase), then validated (set by validate-phase)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-30T23:51:05-06:00"
updated: "2026-12-31T19:12:28-06:00"
---

# Phase 4: Validation Strategy

> How each requirement is tested while the phase is built. Test first: every test is seen to fail before the code is written.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | xUnit v3 4.0.4 on Microsoft.Testing.Platform. `node --test` for `tools/` |
| **Config file** | `OLMCP.Server.Tests/testconfig.json` |
| **Quick run command** | `node tools/server-tests.mjs --filter-class "*<TestClass>"` with `--minimum-expected-tests <n>`, so that a wrong name fails |
| **Full suite command** | `node tools/server-tests.mjs` |
| **Measured runtime** | 2026-12-31 on the PC: server tests 66 s, tool tests 160 s, run at the same time |

## Sampling Rate

- **After every task commit:** the test class of the task, and `dotnet build` with zero warnings
- **After every plan wave:** `node tools/server-tests.mjs`
- **Before `/gsd-verify-work`:** the full suite, `dotnet format --verify-no-changes`, the coverage gate and the migration script gate are green

## Requirement Test Map

Each test is written first and seen to fail. The task that writes it, with its own command, is in the task map below.

| Req ID | Behavior | Plan and task | Test Type | Automated Command | Result |
|--------|----------|---------------|-----------|-------------------|-------------|
| ROLE-01 | After the migrations, two roles exist | 04-01 T1 | integration | `node tools/server-tests.mjs --filter-class "*RoleSeedTests"` | green |
| ROLE-14 | The ten stored codes equal the list in code. Parish Admin has the eight of D-420 | 04-01 T1 | integration | same | green |
| ROLE-05 | IT Admin has all ten after a grant row is removed, and has a new code | 04-01 T1, T2 | integration | `--filter-class "*RolePermissionsTests"`, one path also in `RoleSeedTests` | green |
| ROLE-02 | Both roles renamed: same permissions. An unknown stored code is ignored | 04-01 T2 | integration | same | green |
| ROLE-02 | A planted `IsInRole` or `RequireRole` breaks the build | 04-02 T1 | unit, and once a build by hand | `--filter-class "*BannedSymbolTests"` and the summary of 04-02 | green |
| D-108 | Every type in the model has a row version, and no date is a text column | 04-01 T3 | unit on the model | `--filter-class "*ModelRuleTests"` | green |
| AUDIT-01 | An entry holds who, what, when and which item. A job entry says "System", names the kind and the fields, and cannot be made in a web request | 04-06 T2 | integration | `--filter-class "*AuditEntryTests"` | green |
| AUDIT-03 | Planted password, code, link and address never reach a row, also not in the name of the person. Only the fields of D-404 keep values | 04-06 T1, T2 | integration | `--filter-class "*AuditRulesTests"` and `"*AuditEntryTests"` | green |
| AUDIT-04 | The entry fails, so the change is not saved. The change fails, so no entry is saved | 04-10 T3 | integration | `--filter-class "*AuditTogetherTests"` | green |
| D-408 | No entry: refused, in all four forms of `SaveChanges`. Entry for another item: refused. Edited or deleted entry: refused. A job entry covers its kind only, and never a change of a person. An entry names every changed field (D-446) | 04-10 T1 | unit and integration | `--filter-class "*AuditCheckTests"` | green |
| D-408 | Bulk calls on audited types are refused twice in a row, also through `Select`. Emails are allowed | 04-10 T2 | unit, no database | `--filter-class "*BulkCallGuardTests"` | green |
| D-408 | Every type is in the audited list or the named exceptions | 04-10 T1 | unit | `--filter-class "*ModelRuleTests"` | green |
| MAIL-03 | Queuing returns at once while the sender hangs. The held sender is let go by the test, no fixed wait | 04-13 T2 | integration | `--filter-class "*EmailWorkerTests"` | green |
| MAIL-03 | Two workers, one row: one send | 04-11 T1 | integration | `--filter-class "*EmailClaimTests"` | green |
| MAIL-03 | 3 or 5 tries at the right times, then failed. A crash after the claim still counts | 04-11 T2 | integration, moved clock | `--filter-class "*EmailRetryTests"` | green |
| MAIL-03 | A throwing pass does not stop the app, and the next pass works | 04-13 T1 | integration | `--filter-class "*EmailWorkerTests"` | green |
| D-413 | At 40 in the hour only codes and resets go, at 50 nothing goes, an hour later all go. Every real try counts, however its row ended | 04-12 T1 | integration | `--filter-class "*EmailLimitTests"` | green |
| D-412, D-414, D-429 | 30 days, "not needed" gives its try back, and the old address erased on every ending | 04-11 T3, 04-12 T2 | integration | `--filter-class "*EmailEndingTests"` and `"*EmailCleanUpTests"` | green |
| MAIL-04 | A server on another machine stops the start in tests. Loopback starts. Missing settings on the live site start with a log line | 04-07 T1, T2 | integration | `--filter-class "*MailSettingsTests"` and `"*MailStartTests"` | green |
| MAIL-04 | An email arrives in Mailpit. With TLS required, nothing arrives | 04-15 T3 | integration | `--filter-class "*MailpitTests"` | green |
| MAIL-04 | A test inbox starts empty on the same machine, is read back, and stops with its test | 04-08 T1, T2 | integration | `--filter-class "*TestInboxTests"` | green |
| D-309 | Links start with the address from the settings, with the secret part after `#` | 04-07 T3 | unit | `--filter-class "*EmailLinkTests"` | green |
| D-409, D-429 | A row is saved with its change, and has no place for a code, a link or a normal address | 04-09 T1, T2 | integration | `--filter-class "*EmailQueueTests"` | green |
| MAIL-05 | Each of the six emails has both versions with the same code or link, no picture, the name of D-21, and the footer of D-427 | 04-04 T1, T2 | unit | `--filter-class "*EmailLayoutTests"` and `"*EmailSampleTests"` | green |
| MAIL-05 | A name with `<script>` is encoded. No code or link in the subject | 04-04 T1 | unit | same | green |
| SEC-10 | Planted address, code, token, link and mail error never reach the log file. Counts and times stay. A long token in a request path also stays (D-437) | 04-03 T1, T2 | unit and integration | `--filter-class "*LogSafetyTests"` and `"*PrivateTextTests"` | green |
| D-419 | Second call for Mailpit downloads nothing. A wrong checksum installs nothing. The other tools download each time, as today | 04-05 T1 | tool | `node --test tools/get-tools.test.mjs` | green |
| D-439 | A delete of a role fails until its permissions were read | review | integration | `--filter-class "*AuditCheckTests"` and `"*MigrationTests"` | green |
| D-440, D-452, D-455, D-457 | An entry fits the saved change exactly. No entry without a change, and no second one | review | integration | `--filter-class "*AuditCheckTests"` | green |
| D-459 | Audited data that was not read cannot be changed or removed | final check | integration | `--filter-class "*AuditReadTests"` | green |
| D-447, D-463, D-467 | The ban list holds each call that goes around the audit check | review, final check | unit | `--filter-class "*BannedSymbolTests"` and `"*TrackerWriteTests"` | green |
| D-436, D-438 | An address check goes first near the limit. A saved email ends a long pause | review | integration | `--filter-class "*EmailLimitTests"` and `"*EmailWorkerTests"` | green |
| D-442 | Without the setting for the live site, no email is sent and the log says why | 04-07 T1 | unit and integration | `--filter-class "*MailSettingsTests"` and `"*MailStartTests"` | green |
| D-444, D-448 | The footer names the parish office. Two emails say that they can be ignored | review | unit | `--filter-class "*EmailSampleTests"` | green |
| D-445 | One command starts the test inbox and the app, and stops both | review | tool | `node --test tools/dev.test.mjs` | green |
| SEC-10 | A database or mail message in the text of an entry, or in the key of a map, is removed too | validation | integration | `--filter-class "*LogSafetyTests"` | green, added 2026-12-31 |
| SEC-02 | The owner approves the threat model | 04-14 T1, T2 | manual only: a judgment | none | approved by the owner (D-460, D-464, D-468) |
| D-422 | The owner approves the look of the emails | 04-04 T3 | manual only: a judgment | none | approved by the owner (D-450) |

Not proven here: a send over TLS that works, on a real mail server. That is in Phase 6 (D-338, D-456).

## Task Map

Commands start in the root of the repo. "Suite" means that the last task of the plan also runs the full suite and both format checks. Test classes are in `OLMCP.Server.Tests/`.

| Task | Plan | Wave | Requirement | Test Type | Test class or file | Status |
|------|------|------|-------------|-----------|--------------------|--------|
| 04-01 T1 (tracer) | 01 | 1 | ROLE-01, ROLE-05, ROLE-14 | integration, migration script | `Data/RoleSeedTests`, `Data/MigrationTests` | green |
| 04-01 T2 | 01 | 1 | ROLE-02, ROLE-05 | integration | `Shared/Security/RolePermissionsTests` | green |
| 04-01 T3 | 01 | 1 | ROLE-14, D-108 | unit, suite | `Data/ModelRuleTests` | green |
| 04-02 T1 | 02 | 1 | ROLE-02 | build check, once by hand | the summary quotes the four build errors | green |
| 04-02 T2 | 02 | 1 | ROLE-02 | suite | all | green |
| 04-03 T1 | 03 | 1 | SEC-10 | unit | `Unit/Shared/Logging/PrivateTextTests` | green |
| 04-03 T2 | 03 | 1 | SEC-10 | integration, suite | `Shared/Logging/LogSafetyTests` | green |
| 04-04 T1 | 04 | 1 | MAIL-05 | unit | `Unit/Shared/Email/EmailLayoutTests` | green |
| 04-04 T2 | 04 | 1 | MAIL-05 | unit, suite | `Unit/Shared/Email/EmailSampleTests` | green |
| 04-04 T3 | 04 | 1 | MAIL-05 | text check | B-145 names the samples | done, approved by the owner (D-450) |
| 04-05 T1 | 05 | 1 | MAIL-04 | tool | `tools/get-tools.test.mjs` | green |
| 04-05 T2 | 05 | 1 | MAIL-04 | tool | `tools/gates/workflow-content.test.mjs` | green |
| 04-06 T1 | 06 | 2 | AUDIT-01, AUDIT-03 | unit | `Unit/Data/AuditRulesTests` | green |
| 04-06 T2 | 06 | 2 | AUDIT-01, AUDIT-03 | integration, migration script, suite | `Data/AuditEntryTests` | green |
| 04-07 T1 | 07 | 2 | MAIL-04 | unit | `Unit/Shared/Email/MailSettingsTests` | green |
| 04-07 T2 | 07 | 2 | MAIL-04 | integration | `Hosting/MailStartTests` | green |
| 04-07 T3 | 07 | 2 | MAIL-04 | unit, suite | `Unit/Shared/Email/EmailLinkTests` | green |
| 04-08 T1 | 08 | 2 | MAIL-04 | integration | `Shared/Email/TestInboxTests` | green |
| 04-08 T2 | 08 | 2 | MAIL-04 | integration, suite | `Shared/Email/TestInboxTests` | green |
| 04-09 T1 | 09 | 3 | MAIL-03 | integration, migration script | `Shared/Email/EmailQueueTests` | green |
| 04-09 T2 | 09 | 3 | MAIL-03 | integration, suite | `Shared/Email/EmailQueueTests` | green |
| 04-10 T1 | 10 | 4 | AUDIT-01, AUDIT-04 | unit and integration | `Data/AuditCheckTests`, with the older `Shared/Security/RolePermissionsTests`, `Data/AuditEntryTests`, `Shared/Email/EmailQueueTests` | green |
| 04-10 T2 | 10 | 4 | AUDIT-04 | unit | `Data/BulkCallGuardTests` | green |
| 04-10 T3 | 10 | 4 | AUDIT-04 | integration, suite | `Data/AuditTogetherTests` | green |
| 04-11 T1 | 11 | 5 | MAIL-03 | integration | `Shared/Email/EmailClaimTests` | green |
| 04-11 T2 | 11 | 5 | MAIL-03 | integration, moved clock | `Shared/Email/EmailRetryTests` | green |
| 04-11 T3 | 11 | 5 | MAIL-03, SEC-10 | integration, suite | `Shared/Email/EmailEndingTests` | green |
| 04-12 T1 | 12 | 6 | MAIL-03 | integration, moved clock | `Shared/Email/EmailLimitTests` | green |
| 04-12 T2 | 12 | 6 | MAIL-03 | integration, suite | `Shared/Email/EmailCleanUpTests` | green |
| 04-13 T1 | 13 | 7 | MAIL-03, MAIL-04 | integration | `Shared/Email/EmailWorkerTests`, `Support/AppFactoryTests` | green |
| 04-13 T2 | 13 | 7 | MAIL-03 | integration | `Shared/Email/EmailWorkerTests` | green |
| 04-13 T3 | 13 | 7 | MAIL-03, MAIL-04 | suite, coverage, migration script, tools | all | green |
| 04-14 T1 | 14 | 8 | SEC-02 | text check, then the owner | `.planning/THREAT-MODEL.md` | done, approved by the owner |
| 04-14 T2 | 14 | 8 | SEC-02 | text check, then the owner | SEC-02 and B-146 name the file | done, approved by the owner |
| 04-15 T1 | 15 | 9 | MAIL-04 | the owner's answer | B-139 | done, answered by the owner (D-431) |
| 04-15 T2 | 15 | 9 | MAIL-05 | unit, package gates | `Shared/Email/EmailMessageTests` | green |
| 04-15 T3 | 15 | 9 | MAIL-04, MAIL-05 | integration, suite, coverage | `Shared/Email/MailpitTests` | green |

## Wave 0 Requirements

- [x] `TestApp`: worker off by default, with a switch, and in `AppFactory` a way to plant an `IEmailSender`, named `ExtraServices` (04-13 T1)
- [x] A test double for `IEmailSender` that can hold, fail and record: `PlantedSender` (04-11 T1)
- [x] A way to give one test class its own temporary database, using the guard in `TestDatabase`: `OwnDatabase` (04-01 T2)
- [x] A helper that starts Mailpit on free loopback ports, waits for `/readyz`, and stops it by its own handle: `TestInbox` (04-08 T1)
- [x] CI step `bash tools/get-tools.sh mailpit` in the server test job. A missing program fails the test and does not skip it (D-84) (04-05 T2)
- [x] Framework install: none needed

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The owner approves the threat model | SEC-02, D-425 | A judgment | Done: D-460, D-464, D-468 |
| The owner approves how the emails look and read | D-422 | A judgment | Done: D-450 |

## Validation Sign-Off

- [x] All tasks have an automated check or a Wave 0 dependency, except the steps of the owner (04-04 T3, 04-14 T1 and T2, 04-15 T1)
- [x] No 3 tasks in a row without an automated check. The two tasks of 04-14 have a text check only
- [x] Wave 0 covers all missing files
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in the frontmatter

**Approval:** 2026-12-31. Checked by the session, on top of `12f3b83`. Every behavior was compared with the tests that exist. The full server run passed 1307 of 1307, none skipped, with 98.85% of lines and 94.76% of branches covered. The tool tests passed 1766 of 1766.

The lines and branches of the audit, log and email code that no test reaches were read. Two were a gap in SEC-10: the log cleaner did the right thing, but no test would have noticed if it stopped. Two tests were added. They were seen to fail with the code broken on purpose, and to pass with the real code. No app code changed.

The other open branches there are extra safeguards behind a tested check, shortcuts that change no result, or need a second kind of audited item.

## Validation Audit 2026-12-31

| Metric | Count |
|---|---|
| Gaps found | 2 |
| Resolved | 2 |
| Escalated | 0 |

## A test that failed by chance, 2026-12-31

After the merge, the `ci` run on `main` failed on one test: `AServerThatNeverAnswersIsGivenUpAfterEightSecondsAndTheConnectionIsClosed`. The same files had passed on the pull request.

- **Cause, as found on the PC:** a send that is cut off just after the connection opens gives `OperationCanceledException`. A moment later it gives `TaskCanceledException`. The test took only the second name. In a throwaway loop the sender gave the first name in 4 of 600 tries.
- **Not seen directly:** the log of the failed run is cut short, so it does not show which name it got.
- **The app is right.** Both names mean the send was cut off, and the email waits for its next try.
- **Fix:** the test takes both names, and still refuses any other error. No app code changed.
