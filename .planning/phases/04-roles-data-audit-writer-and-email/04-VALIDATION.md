---
phase: "04"
slug: "roles-data-audit-writer-and-email"
# status lifecycle: draft (seeded by plan-phase), then validated (set by validate-phase)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-30T23:51:05-06:00"
updated: "2026-12-31T00:42:16-06:00"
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
| **Estimated runtime** | not measured yet |

## Sampling Rate

- **After every task commit:** the test class of the task, and `dotnet build` with zero warnings
- **After every plan wave:** `node tools/server-tests.mjs`
- **Before `/gsd-verify-work`:** the full suite, `dotnet format --verify-no-changes`, the coverage gate and the migration script gate are green

## Requirement Test Map

Each test is written first and seen to fail. The task that writes it, with its own command, is in the task map below.

| Req ID | Behavior | Plan and task | Test Type | Automated Command | File Exists? |
|--------|----------|---------------|-----------|-------------------|-------------|
| ROLE-01 | After the migrations, two roles exist | 04-01 T1 | integration | `node tools/server-tests.mjs --filter-class "*RoleSeedTests"` | ❌ Wave 0 |
| ROLE-14 | The ten stored codes equal the list in code. Parish Admin has the eight of D-420 | 04-01 T1 | integration | same | ❌ Wave 0 |
| ROLE-05 | IT Admin has all ten after a grant row is removed, and has a new code | 04-01 T1, T2 | integration | `--filter-class "*RolePermissionsTests"`, one path also in `RoleSeedTests` | ❌ Wave 0 |
| ROLE-02 | Both roles renamed: same permissions. An unknown stored code is ignored | 04-01 T2 | integration | same | ❌ Wave 0 |
| ROLE-02 | A planted `IsInRole` or `RequireRole` breaks the build | 04-02 T1 | build check, once by hand | record the output in the summary | n/a |
| D-108 | Every type in the model has a row version, and no date is a text column | 04-01 T3 | unit on the model | `--filter-class "*ModelRuleTests"` | ❌ Wave 0 |
| AUDIT-01 | An entry holds who, what, when and which item. A job entry says "System", names the kind and the fields, and cannot be made in a web request | 04-06 T2 | integration | `--filter-class "*AuditEntryTests"` | ❌ Wave 0 |
| AUDIT-03 | Planted password, code, link and address never reach a row, also not in the name of the person. Only the fields of D-404 keep values | 04-06 T1, T2 | integration | `--filter-class "*AuditRulesTests"` and `"*AuditEntryTests"` | ❌ Wave 0 |
| AUDIT-04 | The entry fails, so the change is not saved. The change fails, so no entry is saved | 04-10 T3 | integration | `--filter-class "*AuditTogetherTests"` | ❌ Wave 0 |
| D-408 | No entry: refused, in all four forms of `SaveChanges`. Entry for another item: refused. Edited or deleted entry: refused. A job entry covers its kind only, and never a change of a person. "Names every changed field" is provisional (B-149) | 04-10 T1 | unit and integration | `--filter-class "*AuditCheckTests"` | ❌ Wave 0 |
| D-408 | Bulk calls on audited types are refused twice in a row, also through `Select`. Emails are allowed | 04-10 T2 | unit, no database | `--filter-class "*BulkCallGuardTests"` | ❌ Wave 0 |
| D-408 | Every type is in the audited list or the named exceptions | 04-10 T1 | unit | `--filter-class "*ModelRuleTests"` | ❌ Wave 0 |
| MAIL-03 | Queuing returns at once while the sender hangs. The held sender is let go by the test, no fixed wait | 04-13 T2 | integration | `--filter-class "*EmailWorkerTests"` | ❌ Wave 0 |
| MAIL-03 | Two workers, one row: one send | 04-11 T1 | integration | `--filter-class "*EmailClaimTests"` | ❌ Wave 0 |
| MAIL-03 | 3 or 5 tries at the right times, then failed. A crash after the claim still counts | 04-11 T2 | integration, moved clock | `--filter-class "*EmailRetryTests"` | ❌ Wave 0 |
| MAIL-03 | A throwing pass does not stop the app, and the next pass works | 04-13 T1 | integration | `--filter-class "*EmailWorkerTests"` | ❌ Wave 0 |
| D-413 | At 40 in the hour only codes and resets go, at 50 nothing goes, an hour later all go. Every real try counts, however its row ended | 04-12 T1 | integration | `--filter-class "*EmailLimitTests"` | ❌ Wave 0 |
| D-412, D-414, D-429 | 30 days, "not needed" gives its try back, and the old address erased on every ending | 04-11 T3, 04-12 T2 | integration | `--filter-class "*EmailEndingTests"` and `"*EmailCleanUpTests"` | ❌ Wave 0 |
| MAIL-04 | A server on another machine stops the start in tests. Loopback starts. Missing settings on the live site start with a log line | 04-07 T1, T2 | integration | `--filter-class "*MailSettingsTests"` and `"*MailStartTests"` | ❌ Wave 0 |
| MAIL-04 | An email arrives in Mailpit. With TLS required, nothing arrives | 04-15 T3 | integration, needs the answer to B-139 | `--filter-class "*MailpitTests"` | ❌ Wave 0 |
| MAIL-04 | A test inbox starts empty on the same machine, is read back, and stops with its test | 04-08 T1, T2 | integration | `--filter-class "*TestInboxTests"` | ❌ Wave 0 |
| D-309 | Links start with the address from the settings, with the secret part after `#` | 04-07 T3 | unit | `--filter-class "*EmailLinkTests"` | ❌ Wave 0 |
| D-409, D-429 | A row is saved with its change, and has no place for a code, a link or a normal address | 04-09 T1, T2 | integration | `--filter-class "*EmailQueueTests"` | ❌ Wave 0 |
| MAIL-05 | Each of the six emails has both versions with the same code or link, no picture, the name of D-21, and the footer of D-427 | 04-04 T1, T2 | unit | `--filter-class "*EmailLayoutTests"` and `"*EmailSampleTests"` | ❌ Wave 0 |
| MAIL-05 | A name with `<script>` is encoded. No code or link in the subject | 04-04 T1 | unit | same | ❌ Wave 0 |
| SEC-10 | Planted address, code, token, link and mail error never reach the log file. Counts and times stay. So does a long token in a request path (provisional, B-148) | 04-03 T1, T2 | unit and integration | `--filter-class "*LogSafetyTests"` and `"*PrivateTextTests"` | ✅ extend `Shared/Logging/LogSafetyTests.cs` |
| D-419 | Second call for Mailpit downloads nothing. A wrong checksum installs nothing. The other tools download each time, as today | 04-05 T1 | tool | `node --test tools/get-tools.test.mjs` | ✅ extend |
| SEC-02 | The owner approves the threat model | 04-14 T1, T2 | manual only: a judgment | none | n/a |
| D-422 | The owner approves the look of the emails | 04-04 T3 | manual only: a judgment | none | n/a |

Plan 04-15 waits for the owner (B-139). Until it has run, the real delivery and "no TLS, no email" are not proven.

## Task Map

Commands start in the root of the repo. "Suite" means that the last task of the plan also runs the full suite and both format checks. Test classes are in `OLMCP.Server.Tests/`.

| Task | Plan | Wave | Requirement | Test Type | Test class or file | Status |
|------|------|------|-------------|-----------|--------------------|--------|
| 04-01 T1 (tracer) | 01 | 1 | ROLE-01, ROLE-05, ROLE-14 | integration, migration script | `Data/RoleSeedTests`, `Data/MigrationTests` | pending |
| 04-01 T2 | 01 | 1 | ROLE-02, ROLE-05 | integration | `Shared/Security/RolePermissionsTests` | pending |
| 04-01 T3 | 01 | 1 | ROLE-14, D-108 | unit, suite | `Data/ModelRuleTests` | pending |
| 04-02 T1 | 02 | 1 | ROLE-02 | build check, once by hand | the summary quotes the four build errors | pending |
| 04-02 T2 | 02 | 1 | ROLE-02 | suite | all | pending |
| 04-03 T1 | 03 | 1 | SEC-10 | unit | `Unit/Shared/Logging/PrivateTextTests` | pending |
| 04-03 T2 | 03 | 1 | SEC-10 | integration, suite | `Shared/Logging/LogSafetyTests` | pending |
| 04-04 T1 | 04 | 1 | MAIL-05 | unit | `Unit/Shared/Email/EmailLayoutTests` | pending |
| 04-04 T2 | 04 | 1 | MAIL-05 | unit, suite | `Unit/Shared/Email/EmailSampleTests` | pending |
| 04-04 T3 | 04 | 1 | MAIL-05 | text check | B-145 names the samples | pending |
| 04-05 T1 | 05 | 1 | MAIL-04 | tool | `tools/get-tools.test.mjs` | pending |
| 04-05 T2 | 05 | 1 | MAIL-04 | tool | `tools/gates/workflow-content.test.mjs` | pending |
| 04-06 T1 | 06 | 2 | AUDIT-01, AUDIT-03 | unit | `Unit/Data/AuditRulesTests` | pending |
| 04-06 T2 | 06 | 2 | AUDIT-01, AUDIT-03 | integration, migration script, suite | `Data/AuditEntryTests` | pending |
| 04-07 T1 | 07 | 2 | MAIL-04 | unit | `Unit/Shared/Email/MailSettingsTests` | pending |
| 04-07 T2 | 07 | 2 | MAIL-04 | integration | `Hosting/MailStartTests` | pending |
| 04-07 T3 | 07 | 2 | MAIL-04 | unit, suite | `Unit/Shared/Email/EmailLinkTests` | pending |
| 04-08 T1 | 08 | 2 | MAIL-04 | integration | `Shared/Email/TestInboxTests` | pending |
| 04-08 T2 | 08 | 2 | MAIL-04 | integration, suite | `Shared/Email/TestInboxTests` | pending |
| 04-09 T1 | 09 | 3 | MAIL-03 | integration, migration script | `Shared/Email/EmailQueueTests` | pending |
| 04-09 T2 | 09 | 3 | MAIL-03 | integration, suite | `Shared/Email/EmailQueueTests` | pending |
| 04-10 T1 | 10 | 4 | AUDIT-01, AUDIT-04 | unit and integration | `Data/AuditCheckTests`, with the older `Shared/Security/RolePermissionsTests`, `Data/AuditEntryTests`, `Shared/Email/EmailQueueTests` | pending |
| 04-10 T2 | 10 | 4 | AUDIT-04 | unit | `Data/BulkCallGuardTests` | pending |
| 04-10 T3 | 10 | 4 | AUDIT-04 | integration, suite | `Data/AuditTogetherTests` | pending |
| 04-11 T1 | 11 | 5 | MAIL-03 | integration | `Shared/Email/EmailClaimTests` | pending |
| 04-11 T2 | 11 | 5 | MAIL-03 | integration, moved clock | `Shared/Email/EmailRetryTests` | pending |
| 04-11 T3 | 11 | 5 | MAIL-03, SEC-10 | integration, suite | `Shared/Email/EmailEndingTests` | pending |
| 04-12 T1 | 12 | 6 | MAIL-03 | integration, moved clock | `Shared/Email/EmailLimitTests` | pending |
| 04-12 T2 | 12 | 6 | MAIL-03 | integration, suite | `Shared/Email/EmailCleanUpTests` | pending |
| 04-13 T1 | 13 | 7 | MAIL-03, MAIL-04 | integration | `Shared/Email/EmailWorkerTests`, `Support/AppFactoryTests` | pending |
| 04-13 T2 | 13 | 7 | MAIL-03 | integration | `Shared/Email/EmailWorkerTests` | pending |
| 04-13 T3 | 13 | 7 | MAIL-03, MAIL-04 | suite, coverage, migration script, tools | all | pending |
| 04-14 T1 | 14 | 8 | SEC-02 | text check, then the owner | `.planning/THREAT-MODEL.md` | pending |
| 04-14 T2 | 14 | 8 | SEC-02 | text check, then the owner | SEC-02 and B-146 name the file | pending |
| 04-15 T1 | 15 | 9 | MAIL-04 | the owner's answer | B-139 | waits for the owner |
| 04-15 T2 | 15 | 9 | MAIL-05 | unit, package gates | `Shared/Email/EmailMessageTests` | waits for the owner |
| 04-15 T3 | 15 | 9 | MAIL-04, MAIL-05 | integration, suite, coverage | `Shared/Email/MailpitTests` | waits for the owner |

## Wave 0 Requirements

- [ ] `TestApp`: worker off by default, with a switch, and in `AppFactory` a way to plant an `IEmailSender`, named `ExtraServices` (04-13 T1)
- [ ] A test double for `IEmailSender` that can hold, fail and record: `PlantedSender` (04-11 T1)
- [ ] A way to give one test class its own temporary database, using the guard in `TestDatabase`: `OwnDatabase` (04-01 T2)
- [ ] A helper that starts Mailpit on free loopback ports, waits for `/readyz`, and stops it by its own handle: `TestInbox` (04-08 T1)
- [ ] CI step `bash tools/get-tools.sh mailpit` in the server test job. A missing program fails the test and does not skip it (D-84) (04-05 T2)
- [ ] Framework install: none needed

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The owner approves the threat model | SEC-02, D-425 | A judgment | B-146 |
| The owner approves how the emails look and read | D-422 | A judgment | B-145 |

## Validation Sign-Off

- [ ] All tasks have an automated check or a Wave 0 dependency
- [ ] No 3 tasks in a row without an automated check
- [ ] Wave 0 covers all missing files
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in the frontmatter

**Approval:** pending
