---
phase: "4"
slug: "roles-data-audit-writer-and-email"
status: open
# threats_open counts the threats rated high or above that are not closed. The unbuilt plan 04-15 is counted apart.
threats_open: 1
threats_not_built: 7
asvs_level: 1
created: "2026-12-31T04:57:42-06:00"
updated: "2026-12-31T04:57:42-06:00"
---

# Phase 4: Security

> The threats that the plans of Phase 4 named, and whether the code handles them. The code was read at commit `ee7f66d`. Nothing was built or run for this check. Notes on later fixes name their commit.

## Result

**Not closed.** One threat rated high, T-04-44, needs a ruling by the owner (B-161). Plan 04-15 is not built (B-139).

| Severity | Closed | Open | Not accepted yet | Not built (04-15) |
|---|---|---|---|---|
| high | 25 | 0 | 1 | 4 |
| medium | 20 | 0 | 1 | 2 |
| low | 6 | 0 | 2 | 1 |
| total | 51 | 0 | 4 | 7 |

- No threat was rated critical.
- "Not accepted yet" means that a plan proposed to accept or move the threat, and no ruling says so. T-04-44 is B-161. The other three are in B-146.
- Four of the threats that are not built are rated high. They must be checked after plan 04-15.

## Trust Boundaries

| Boundary | What crosses it |
|---|---|
| Internet to the app | Requests, none of them trusted |
| App to the database | Roles, audit entries and waiting emails |
| App to the log files | Text that may hold private values |
| App to the mail server | Codes, links and addresses. Not built yet |
| CI to the internet | The download of the test inbox program |

## Threat Register

Line numbers are from `ee7f66d`. `S/` is `OLMCP.Server/`, `T/` is `OLMCP.Server.Tests/`.

| Threat | Category | Severity | Plan was to | Proof and remarks | Status |
|---|---|---|---|---|---|
| T-04-01 | Elevation | high | mitigate | `S/Shared/Security/RolePermissions.cs:13-23` reads by id and flag. `T/Shared/Security/RolePermissionsTests.cs:24` renames both roles. No caller enforces permissions yet. | CLOSED |
| T-04-02 | Elevation | medium | mitigate | `RolePermissions.cs:23` ordinal match against `Permissions.All`. `RolePermissionsTests.cs:84` stores an unknown code and a wrong-case one. | CLOSED |
| T-04-03 | DoS | medium | mitigate | `RolePermissions.cs:13-15`. `RolePermissionsTests.cs:43` removes all grant rows. | CLOSED |
| T-04-04 | Tampering | high | mitigate | `T/Support/TestDatabase.cs:103-108,113`. `T/Unit/Support/TestDatabaseRefusalTests.cs:170`. Remark: the older `T/Support/DatabaseFixture.cs:49` migrates without the second proof, on a database the guard has just made. | CLOSED |
| T-04-05 | Elevation | high | mitigate | `BannedSymbols.txt:39-45`, `Directory.Build.props:15` (RS0030 is an error). Proven once by hand (`04-02-SUMMARY.md:90-113`), as planned. **No test holds the ban lines.** Removing one fails nothing. | CLOSED |
| T-04-06 | Tampering | low | mitigate | `T/Support/PlantedEndpoints.cs:23-25`, one pragma with its reason. A review rule, so no test. | CLOSED |
| T-04-07 | Info discl. | high | mitigate | `S/Shared/Logging/PrivateText.cs:29-45`, `SafeSink.cs:68-171`. `T/Shared/Logging/LogSafetyTests.cs:518,577,726`; all read the written file. Remark: the path exception (`SafeSink.cs:74`) goes by property name, so any top-level `Path` value also keeps link tails and six digits. In app code, only the request line uses that name today. B-148, B-152. | CLOSED |
| T-04-08 | Info discl. | high | mitigate | `SafeSink.cs:20,173-175,194`. `LogSafetyTests.cs:639,679`, with stand-in types in the mail namespaces. | CLOSED |
| T-04-09 | DoS | medium | mitigate | `PrivateText.cs:14` non-backtracking. `T/Unit/Shared/Logging/PrivateTextTests.cs:157`, one million characters. | CLOSED |
| T-04-10 | Repudiation | low | mitigate | `LogSafetyTests.cs:693,627`. "A real log is read once" rests only on a summary note. | CLOSED |
| T-04-11 | Tampering | high | mitigate | `S/Shared/Email/EmailLayout.cs:108-152,168`, every value encoded. `T/Unit/Shared/Email/EmailLayoutTests.cs:69,79`. | CLOSED |
| T-04-12 | Info discl. | medium | mitigate | `S/Shared/Email/EmailTexts.cs:13-86`, fixed headings are the subjects. `T/Unit/Shared/Email/EmailSampleTests.cs:63`. | CLOSED |
| T-04-13 | Spoofing | medium | mitigate | `EmailLayout.cs:71-74`. `EmailLayoutTests.cs:151`. B-145 judges the words only. | CLOSED |
| T-04-14 | Info discl. | medium | mitigate | Samples hold only `example.test`. `EmailSampleTests.cs:37,147` tie them to made-up inputs. Hook: `tools/hooks/pre-commit` runs `tools/gates/private-details.mjs` (addresses and domains; it cannot tell a real name). | CLOSED |
| T-04-SC (05) | Tampering | high | mitigate | `tools/get-tools.sh:16-17,55,59`. `tools/get-tools.test.mjs:84,101,151`. D-416 approves the version. Remark: no test holds "https only"; the curl stand-in ignores the flags. | CLOSED |
| T-04-15 | Tampering | medium | mitigate | `get-tools.sh:49,75`. `get-tools.test.mjs:92,119,132`. | CLOSED |
| T-04-16 | Tampering | high | mitigate | `tools/gates/workflow-content.test.mjs:1009-1014`; planted cases at `:1101-1103`. | CLOSED |
| T-04-17 | Elevation | low | accept | No ruling in `.planning/PROJECT.md`. Waits in B-146. The facts hold: `ci.yml` gives `contents: read` and uses no `secrets.`. | NOT ACCEPTED |
| T-04-18 | Info discl. | high | mitigate | `S/Data/Audit/AuditRules.cs:185-186`, `AuditWriter.cs:8-43` takes no field value. `T/Data/AuditEntryTests.cs:192,255`, `T/Unit/Data/AuditRulesTests.cs:43`. Remarks: the table test plants only in names and the action. `AuditEntry` has an internal constructor, so only habit stops app code from passing values. B-152. | CLOSED |
| T-04-19 | Info discl. | medium | mitigate | `AuditActor.cs:26`, `AuditRules.cs:71,84,222`. `AuditEntryTests.cs:192`, `AuditRulesTests.cs:216`. | CLOSED |
| T-04-20 | Repudiation | medium | mitigate | `AuditEntry.cs` stores names; the migration has no foreign key. `AuditEntryTests.cs:52,229`. | CLOSED |
| T-04-21 | Repudiation | low | mitigate | Own id per row. `AuditEntryTests.cs:155`. The "fixed order" is the test's own sort; the app has no reader yet. | CLOSED |
| T-04-22 | Info discl. | high | mitigate | `S/Shared/Email/MailSettings.cs:56-66,120-121`, `S/Program.cs:79`. `T/Hosting/MailStartTests.cs:20,55`, `T/Unit/Shared/Email/MailSettingsTests.cs:22,97`. B-140 (provisional). | CLOSED |
| T-04-23 | Info discl. | high | mitigate | `MailSettings.cs:87`. `MailSettingsTests.cs:162`. The "TLS never falls back" proof is in 04-15: not built (B-139). | CLOSED (settings part) |
| T-04-24 | Spoofing | high | mitigate | `S/Shared/Email/EmailLink.cs:9-31` takes only configuration. `T/Unit/Shared/Email/EmailLinkTests.cs:17`. | CLOSED |
| T-04-25 | Info discl. | high | mitigate | `MailSettings.cs:58-59,132-135` names settings only. `MailSettingsTests.cs:195`, `MailStartTests.cs:20`, `T/Shared/Email/EmailWorkerTests.cs:393`. Remark: the log file is searched for the host name only. The password is searched in reason texts and message lines. | CLOSED |
| T-04-26 | DoS | medium | mitigate | `MailSettings.cs:62-104` never throws on Production. `MailStartTests.cs:55`, `MailSettingsTests.cs:97,195`. D-418. | CLOSED |
| T-04-27 | Info discl. | medium | mitigate | `T/Support/TestInbox.cs:172`. `T/Shared/Email/TestInboxTests.cs:117` reads the real listeners. | CLOSED |
| T-04-28 | Info discl. | high | mitigate | `TestInbox.cs:186-190,213`. `TestInboxTests.cs:204` plants an `MP_` variable. | CLOSED |
| T-04-29 | DoS | medium | mitigate | `TestInbox.cs:282-296`, own handle. `TestInboxTests.cs:88`. | CLOSED |
| T-04-SC (08) | Tampering | high | mitigate | Same script and tests as T-04-SC (05). The test helper only runs the file from `tools/bin`. | CLOSED |
| T-04-30 | Info discl. | high | mitigate | Migration `AddWaitingEmails`. `T/Shared/Email/EmailQueueTests.cs:26` holds the exact column list. | CLOSED |
| T-04-31 | Info discl. | medium | mitigate | `S/Shared/Email/EmailQueue.cs:29-37`. `EmailQueueTests.cs:257`. The backup risk is row 39 of the threat model. D-429. | CLOSED |
| T-04-32 | Repudiation | low | mitigate | `EmailQueue.cs:24` only adds to the context. `EmailQueueTests.cs:127,168`. | CLOSED |
| T-04-33 | Repudiation | high | mitigate | `S/Data/AppDbContext.cs:21-32`, `AuditCheck.cs:14-42`. `T/Data/AuditCheckTests.cs:55` (three changes, four save forms). B-153 names what it does not see. B-149 is the strictness. | CLOSED (see B-153) |
| T-04-34 | Repudiation | high | mitigate | `S/Data/Audit/BulkCallGuard.cs:14-27`, `AppDbContext.cs:36`. `T/Data/BulkCallGuardTests.cs:29`. Remark: `SqlBulkCopy` (inserts only) is not banned and not seen. No code uses it. | CLOSED |
| T-04-35 | Tampering | high | mitigate | `AuditCheck.cs:16-18` and the guard. `AuditCheckTests.cs:315`, `BulkCallGuardTests.cs:29`. | CLOSED |
| T-04-36 | Info discl. | low | mitigate | `AuditCheck.cs:28-29`. `AuditCheckTests.cs:346`. | CLOSED |
| T-04-37 | Tampering | medium | accept | No ruling. Waits in B-146. Threat model row 40. | NOT ACCEPTED |
| T-04-59 | Repudiation | high | mitigate | `AuditWriter.cs:20`, `AuditCheck.cs:37`. `AuditEntryTests.cs:119`, `AuditCheckTests.cs:210,223,241`. Remark: inside a web request, `Record(item, action, AuditActor.System)` for one item is still accepted. It is not a job entry, so the declared defense holds. Worth a later rule. | CLOSED |
| T-04-38 | Info discl. | high | mitigate | `S/Shared/Email/EmailSending.cs:183,262-279`. `T/Shared/Email/EmailRetryTests.cs:225` reads the file. | CLOSED |
| T-04-39 | DoS | medium | mitigate | `EmailSending.cs:14,16,175`, `EmailRules.cs:15-19`. `EmailRetryTests.cs:32,152`, `EmailClaimTests.cs:40`. The handler is cut off after 8 seconds too, since `317b1ee`. | CLOSED |
| T-04-40 | Tampering | medium | mitigate | `EmailSending.cs:139-157,240`. `EmailClaimTests.cs:57` is a real race; `EmailEndingTests.cs:147`. | CLOSED |
| T-04-41 | Info discl. | medium | mitigate | `EmailSending.cs:222-232`. `EmailEndingTests.cs:75` covers all four endings. | CLOSED |
| T-04-42 | Repudiation | low | accept | No ruling. Waits in B-146. Threat model row 48. | NOT ACCEPTED |
| T-04-43 | DoS | medium | mitigate | `EmailLimit.cs:47-58`, `EmailSending.cs:40`. `EmailLimitTests.cs:33,70`. B-147, B-154. | CLOSED |
| T-04-44 | DoS | high | transfer | The move to Phase 5 is written in SEC-07, the roadmap and threat model row 8. The limits themselves rest on D-14. **No ruling records the transfer.** Not reachable now: there is no "Forgot password" page. It is asked in B-161. | NOT ACCEPTED |
| T-04-45 | Info discl. | low | mitigate | `EmailCleanUp.cs:11,21`. `EmailCleanUpTests.cs:29`. D-412. | CLOSED |
| T-04-46 | DoS | high | mitigate | `EmailWorker.cs:51-57`. `EmailWorkerTests.cs:36,59`. B-156. | CLOSED |
| T-04-47 | DoS | high | mitigate | The page only saves a row (`EmailQueue.cs:24`). `EmailWorkerTests.cs:241` holds the sender. | CLOSED |
| T-04-48 | Info discl. | high | mitigate | `T/Support/TestApp.cs:79-85`. `T/Support/AppFactoryTests.cs:47`, three environments. | CLOSED |
| T-04-49 | Info discl. | medium | mitigate | `MailSettings.cs:132-135`, `EmailWorker.cs:76-79`. `EmailWorkerTests.cs:393`. | CLOSED |
| T-04-50 | Info discl. | high | mitigate | `.planning/THREAT-MODEL.md`, "Open holes", gives the count only. Whether the private advisory exists is not shown in the repo (B-146). | CLOSED |
| T-04-51 | Repudiation | medium | mitigate | The approval line is empty, B-146 is open, and no row says "accepted" any more. | CLOSED |
| T-04-52 | Spoofing | medium | mitigate | Each "built" row names a test class that exists. Some rows claimed more than is built. They were corrected after this check, together with this file. No second check was made. | CLOSED (corrected) |
| T-04-SC (15) | Tampering | high | mitigate | Plan 04-15. No mail package in the repo. | NOT BUILT, waits for B-139 |
| T-04-53 | Info discl. | high | mitigate | Plan 04-15. | NOT BUILT, waits for B-139 |
| T-04-54 | Spoofing | high | mitigate | Plan 04-15. | NOT BUILT, waits for B-139 |
| T-04-55 | Info discl. | high | mitigate | Plan 04-15. The log filter of T-04-08 is already there. | NOT BUILT, waits for B-139 |
| T-04-56 | Info discl. | low | mitigate | Plan 04-15. | NOT BUILT, waits for B-139 |
| T-04-57 | DoS | medium | mitigate | Plan 04-15. The 8 second cut of T-04-39 is already there. | NOT BUILT, waits for B-139 |
| T-04-58 | Tampering | medium | mitigate | Plan 04-15. | NOT BUILT, waits for B-139 |

## Found outside the register

| Id | Severity | Finding | Outcome |
|---|---|---|---|
| N-1 | low | A request path that looked like a printed error was removed from the log as a whole | fixed: the path of a request stays, and real errors are still cleaned. Commits `ed68ba4`, `c90ff02`. The same treatment of the request method was left as it is |
| N-2 | low | The threat model called some rows "built" that are not fully built, and called a design choice an accepted risk | fixed in `.planning/THREAT-MODEL.md` |
| N-3 | low | No test holds the list of refused role calls. Removing a line fails nothing | deferred: the threat model says so in row 30, and B-151 is open |
| N-4 | low | The bulk copy of the database driver is not seen by the audit check. No code uses it | deferred: B-153 |
| N-5 | low | Inside a web request, code can still name "the system" as the actor of one change. No code does | deferred: looked at again when the first screen changes audited data |
| N-6 | question | The public files name limits of some defenses | waits for the owner before a push: B-162 |

## Approval

The owner has not approved this check or the threat model (B-146).
