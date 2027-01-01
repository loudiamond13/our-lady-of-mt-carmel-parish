---
phase: 04-roles-data-audit-writer-and-email
created: "2026-12-31T04:57:42-06:00"
updated: "2026-12-31T08:23:26-06:00"
reviewed: "2026-12-31T04:17:25-06:00"
depth: standard
files_reviewed: 96
files_reviewed_list:
  - .github/workflows/ci.yml
  - BannedSymbols.txt
  - OLMCP.Server.Tests/Data/AuditCheckTests.cs
  - OLMCP.Server.Tests/Data/AuditEntryTests.cs
  - OLMCP.Server.Tests/Data/AuditTogetherTests.cs
  - OLMCP.Server.Tests/Data/BulkCallGuardTests.cs
  - OLMCP.Server.Tests/Data/ModelRuleTests.cs
  - OLMCP.Server.Tests/Data/RoleSeedTests.cs
  - OLMCP.Server.Tests/Health/HealthTests.cs
  - OLMCP.Server.Tests/Hosting/MailStartTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailClaimTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailCleanUpTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailEndingTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailLimitTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailNextTimeTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailQueueTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailRetryTests.cs
  - OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs
  - OLMCP.Server.Tests/Shared/Email/TestInboxTests.cs
  - OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs
  - OLMCP.Server.Tests/Shared/Security/RolePermissionsTests.cs
  - OLMCP.Server.Tests/Support/AppFactory.cs
  - OLMCP.Server.Tests/Support/AppFactoryTests.cs
  - OLMCP.Server.Tests/Support/EmailTestHost.cs
  - OLMCP.Server.Tests/Support/OwnDatabase.cs
  - OLMCP.Server.Tests/Support/PlantedEmails.cs
  - OLMCP.Server.Tests/Support/PlantedEndpoints.cs
  - OLMCP.Server.Tests/Support/PlantedMailErrors.cs
  - OLMCP.Server.Tests/Support/PlantedSender.cs
  - OLMCP.Server.Tests/Support/TestApp.cs
  - OLMCP.Server.Tests/Support/TestDatabase.cs
  - OLMCP.Server.Tests/Support/TestInbox.cs
  - OLMCP.Server.Tests/Unit/Data/AuditRulesTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Email/EmailLayoutTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Email/EmailLinkTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Email/EmailSampleTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Email/MailSettingsTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/address-changed.html
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/address-changed.txt
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/confirm-address.html
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/confirm-address.txt
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/invitation.html
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/invitation.txt
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/new-password.html
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/new-password.txt
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/payment-details-changed.html
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/payment-details-changed.txt
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/sign-in-code.html
  - OLMCP.Server.Tests/Unit/Shared/Email/Samples/sign-in-code.txt
  - OLMCP.Server.Tests/Unit/Shared/Logging/PrivateTextTests.cs
  - OLMCP.Server.Tests/Unit/Support/TestDatabaseRefusalTests.cs
  - OLMCP.Server/Data/AppDbContext.cs
  - OLMCP.Server/Data/Audit/AuditActor.cs
  - OLMCP.Server/Data/Audit/AuditChange.cs
  - OLMCP.Server/Data/Audit/AuditCheck.cs
  - OLMCP.Server/Data/Audit/AuditEntry.cs
  - OLMCP.Server/Data/Audit/AuditRules.cs
  - OLMCP.Server/Data/Audit/AuditWriter.cs
  - OLMCP.Server/Data/Audit/BulkCallGuard.cs
  - OLMCP.Server/Data/Email/EmailKind.cs
  - OLMCP.Server/Data/Email/EmailStatus.cs
  - OLMCP.Server/Data/Email/WaitingEmail.cs
  - OLMCP.Server/Data/Migrations/20261231064951_AddRoles.Designer.cs
  - OLMCP.Server/Data/Migrations/20261231064951_AddRoles.cs
  - OLMCP.Server/Data/Migrations/20261231075547_AddAuditEntries.Designer.cs
  - OLMCP.Server/Data/Migrations/20261231075547_AddAuditEntries.cs
  - OLMCP.Server/Data/Migrations/20261231083242_AddWaitingEmails.Designer.cs
  - OLMCP.Server/Data/Migrations/20261231083242_AddWaitingEmails.cs
  - OLMCP.Server/Data/Migrations/AppDbContextModelSnapshot.cs
  - OLMCP.Server/Data/Roles/Permissions.cs
  - OLMCP.Server/Data/Roles/Role.cs
  - OLMCP.Server/Data/Roles/RolePermission.cs
  - OLMCP.Server/Data/Roles/SeededRoles.cs
  - OLMCP.Server/Program.cs
  - OLMCP.Server/Shared/Email/EmailCleanUp.cs
  - OLMCP.Server/Shared/Email/EmailLayout.cs
  - OLMCP.Server/Shared/Email/EmailLimit.cs
  - OLMCP.Server/Shared/Email/EmailLink.cs
  - OLMCP.Server/Shared/Email/EmailQueue.cs
  - OLMCP.Server/Shared/Email/EmailRules.cs
  - OLMCP.Server/Shared/Email/EmailSending.cs
  - OLMCP.Server/Shared/Email/EmailSetup.cs
  - OLMCP.Server/Shared/Email/EmailTexts.cs
  - OLMCP.Server/Shared/Email/EmailWakeUp.cs
  - OLMCP.Server/Shared/Email/EmailWorker.cs
  - OLMCP.Server/Shared/Email/IEmailHandler.cs
  - OLMCP.Server/Shared/Email/IEmailSender.cs
  - OLMCP.Server/Shared/Email/MailSettings.cs
  - OLMCP.Server/Shared/Email/WrittenEmail.cs
  - OLMCP.Server/Shared/Logging/PrivateText.cs
  - OLMCP.Server/Shared/Logging/SafeSink.cs
  - OLMCP.Server/Shared/Pages/SiteAddress.cs
  - OLMCP.Server/Shared/Security/RolePermissions.cs
  - tools/gates/workflow-content.test.mjs
  - tools/get-tools.sh
  - tools/get-tools.test.mjs
findings:
  critical: 0
  warning: 10
  info: 16
  total: 26
status: issues_found
---

# Phase 04: Code Review Report

## Summary

Two reviewers read the code of plans 04-01 to 04-14 at the same time, at commit `ee7f66d` against `a8e8562`. One read the data, audit, role, log and start code. The other read the email code, the tools and the workflow. This page holds their merged results. The security check is in `04-SECURITY.md`.

There were no critical findings, 8 warnings and 9 notes. The reviewers read the code. They ran no build and no tests.

Plan 04-15, the part that sends email, is not built. It waits for the owner (B-139) and has had no review.

Every finding has an outcome: 12 are fixed and 5 are deferred. Three of the five wait for the owner. Details are in `04-REVIEW-DISPOSITION.md`.

The "first id" is the one that the reviewers gave. The commit titles use it.

## Critical Issues

None.

## Warnings

| Id | First id | Finding | Outcome |
|---|---|---|---|
| WR-01 | WR-A1 | A deleted role records its permissions only if they were read first. | deferred |
| WR-02 | WR-A2 | An audit entry for a change that never happened can be saved. | deferred |
| WR-03 | WR-A3 | The log cleaner did not know private names in the plural, such as RecoveryCodes. | fixed |
| WR-04 | WR-A4 | An entry did not say whether a role was given every permission. | fixed |
| WR-05 | WR-B1 | A faulty registration of an email handler used up every email of its kind and stopped the pass. | fixed |
| WR-06 | WR-B2 | An email handler that hangs stopped all email until a restart. | fixed |
| WR-07 | WR-B3 | A clean-up that keeps failing slowed all sending to once in 15 minutes. | fixed |
| WR-08 | WR-B4 | The test of two copies did not hold them where it said it does. | fixed |

## Info

| Id | First id | Finding | Outcome |
|---|---|---|---|
| IN-01 | IN-A1 | Part of a name before the @ could stay in the log. | fixed |
| IN-02 | IN-A2 | A speed test could fail on a busy PC. | fixed |
| IN-03 | IN-A3 | A test name promised an order that only the test made. | fixed |
| IN-04 | IN-A4 | The test about private settings could pass without checking anything. | fixed |
| IN-05 | IN-B1 | A slow mail server may deliver one email several times. | deferred |
| IN-06 | IN-B2 | The log said "the app stopped" when a delivered email could not be recorded. | fixed |
| IN-07 | IN-B3 | The old address was not checked to be one plain address. | fixed |
| IN-08 | IN-B4 | A web address typed as a name can become a link in an email. | deferred |
| IN-09 | IN-B5 | A waiting email of a kind with no handler says nothing in the log. | deferred |

## The fixes, looked at once more

The change of the server code from `ee7f66d` to `c90ff02` was read in full, and no new fault was found. This was one reading by the session that ordered the fixes, not a new review by a separate reviewer.

After the fixes, all 1167 server tests passed twice, once for the agent that made them and once more after it. The agent's build had 0 warnings. Its coverage was 99.13% of lines and 94.67% of branches.

## Second review: the rulings of 2026-12-31 and plan 04-15

Read at `01e93a3`, from `2d919ea`. MailKit was read in its source for 5.2.1. No critical fault was found. What happened to each finding is in `04-REVIEW-DISPOSITION.md`.

| Id | Where | Finding |
|---|---|---|
| WR-09 | `BannedSymbols.txt`, `AuditRules.cs` | The build ban of Attach and Update left a side way open. |
| WR-10 | `AuditRules.cs` | Permissions read after the role was removed were deleted without being named. |
| IN-10 | `MailSender.cs` | A slow or stopped TLS greeting was logged like a bad certificate. |
| IN-11 | `MailSettings.cs` | The settings accepted an address that the mail package cannot use. |
| IN-12 | `EmailSending.cs` | A wrong mail password or server uses up the tries of an email. |
| IN-13 | `BannedSymbols.txt` | No test noticed a missing line of the ban. |
| IN-14 | `tools/dev.mjs` | A forced stop of the dev command left old emails in the temp folder. |
| IN-15 | `EmailSending.cs` | Two branches for "no sender" can only be reached by tests. |
| IN-16 | `MailSender.cs` | The mail message was not disposed. |

The fixes after `01e93a3` were read once more by the session, not by a second reviewer.
