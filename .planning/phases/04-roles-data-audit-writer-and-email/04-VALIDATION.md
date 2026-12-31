---
phase: "04"
slug: "roles-data-audit-writer-and-email"
# status lifecycle: draft (seeded by plan-phase), then validated (set by validate-phase)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-30T23:51:05-06:00"
updated: "2026-12-30T23:51:05-06:00"
---

# Phase 4: Validation Strategy

> How each requirement is tested while the phase is built. Test first: every test is seen to fail before the code is written.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | xUnit v3 4.0.4 on Microsoft.Testing.Platform. `node --test` for `tools/` |
| **Config file** | `OLMCP.Server.Tests/testconfig.json` |
| **Quick run command** | `node tools/server-tests.mjs --filter-class "*<TestClass>"` (confirm the filter on first use) |
| **Full suite command** | `node tools/server-tests.mjs` |
| **Estimated runtime** | not measured yet |

## Sampling Rate

- **After every task commit:** the test class of the task, and `dotnet build` with zero warnings
- **After every plan wave:** `node tools/server-tests.mjs`
- **Before `/gsd-verify-work`:** the full suite, `dotnet format --verify-no-changes`, the coverage gate and the migration script gate are green

## Requirement Test Map

The planner names the real test classes and gives each task its own command.

Each test is written first and seen to fail. Class names are proposals.

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ROLE-01 | After the migrations, two roles exist | integration | `node tools/server-tests.mjs --filter-class "*RoleSeedTests"` | ❌ Wave 0 |
| ROLE-14 | The ten stored codes equal the list in code. Parish Admin has the eight of D-420 | integration | same | ❌ Wave 0 |
| ROLE-05 | IT Admin has all ten after a grant row is removed, and has a new code | integration | `--filter-class "*RolePermissionsTests"` | ❌ Wave 0 |
| ROLE-02 | Both roles renamed: same permissions. An unknown stored code is ignored | integration | same | ❌ Wave 0 |
| ROLE-02 | A planted `IsInRole` or `RequireRole` breaks the build | build check, once by hand | record the output in the summary | n/a |
| D-108 | Every type in the model has a row version, and no date is a text column | unit on the model | `--filter-class "*ModelRuleTests"` | ❌ Wave 0 |
| AUDIT-01 | An entry holds who, what, when and which item. A job entry says "System" | integration | `--filter-class "*AuditEntryTests"` | ❌ Wave 0 |
| AUDIT-03 | Planted password, code, link and address never reach a row. Only the fields of D-404 keep values | integration | same | ❌ Wave 0 |
| AUDIT-04 | The entry fails, so the change is not saved. The change fails, so no entry is saved | integration | `--filter-class "*AuditTogetherTests"` | ❌ Wave 0 |
| D-408 | No entry: refused, in all four forms of `SaveChanges`. Entry for another item: refused. Edited or deleted entry: refused | unit and integration | `--filter-class "*AuditCheckTests"` | ❌ Wave 0 |
| D-408 | Bulk calls on audited types are refused twice in a row, also through `Select`. Emails are allowed | unit, no database | `--filter-class "*BulkCallGuardTests"` | ❌ Wave 0 |
| D-408 | Every type is in the audited list or the named exceptions | unit | `--filter-class "*ModelRuleTests"` | ❌ Wave 0 |
| MAIL-03 | Queuing returns at once while the sender hangs. The held sender is let go by the test, no fixed wait | integration | `--filter-class "*EmailQueueTests"` | ❌ Wave 0 |
| MAIL-03 | Two workers, one row: one send | integration | `--filter-class "*EmailClaimTests"` | ❌ Wave 0 |
| MAIL-03 | 3 or 5 tries at the right times, then failed. A crash after the claim still counts | integration, moved clock | `--filter-class "*EmailRetryTests"` | ❌ Wave 0 |
| MAIL-03 | A throwing pass does not stop the app, and the next pass works | integration | `--filter-class "*EmailWorkerTests"` | ❌ Wave 0 |
| D-413 | At 40 in the hour only codes go, at 50 nothing goes, an hour later all go | integration | `--filter-class "*EmailLimitTests"` | ❌ Wave 0 |
| D-412, D-414, D-429 | 30 days, "not needed", and the old address erased on every ending | integration | `--filter-class "*EmailEndingTests"` | ❌ Wave 0 |
| MAIL-04 | A server on another machine stops the start in tests. Loopback starts. Missing settings on the live site start with a log line | integration | `--filter-class "*MailSettingsTests"` | ❌ Wave 0 |
| MAIL-04 | An email arrives in Mailpit. With TLS required, nothing arrives | integration, needs question 1 | `--filter-class "*MailpitTests"` | ❌ Wave 0 |
| MAIL-05 | Each of the six emails has both versions with the same code or link, no picture, the name of D-21, and the footer of D-427 | unit | `--filter-class "*EmailLayoutTests"` | ❌ Wave 0 |
| MAIL-05 | A name with `<script>` is encoded. No code or link in the subject | unit | same | ❌ Wave 0 |
| SEC-10 | Planted address, code, token, link and mail error never reach the log file. Counts and times stay | unit and integration | `--filter-class "*LogSafetyTests"` | ✅ extend `Shared/Logging/LogSafetyTests.cs` |
| D-419 | Second call downloads nothing. A wrong checksum installs nothing | tool | `node --test tools/get-tools.test.mjs` | ✅ extend |
| SEC-02 | The owner approves the threat model | manual only: a judgment | none | n/a |
| D-422 | The owner approves the look of the emails | manual only: a judgment | none | n/a |

"Needs question 1" means the MailKit answer, B-139.

## Wave 0 Requirements

- [ ] `AppFactory`: worker off by default, with a switch, and a way to plant an `IEmailSender`
- [ ] A test double for `IEmailSender` that can hold, fail and record
- [ ] A way to give one test class its own temporary database, using the guard in `TestDatabase`
- [ ] A helper that starts Mailpit on free loopback ports, waits for `/readyz`, and stops it by its own handle
- [ ] CI step `bash tools/get-tools.sh mailpit` in the server test job. A missing program fails the test and does not skip it (D-84)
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
