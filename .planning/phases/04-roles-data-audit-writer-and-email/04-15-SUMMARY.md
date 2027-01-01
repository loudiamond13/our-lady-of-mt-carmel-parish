---
phase: 04-roles-data-audit-writer-and-email
plan: "15"
subsystem: infra
tags: [email, mailkit, mimekit, smtp, tls, mailpit, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-08: TestInbox. Plan 04-11: EmailSending and IEmailSender. Plan 04-13: EmailWorker. Ruling D-431: MailKit 5.2.1 and MimeKit.Core 5.2.1"
provides:
  - MailSender, the real sender, with TLS or not at all
  - EmailMessage, the message with a plain-text and an HTML version
  - A signal from the sender that the server has the email
  - FakeMailServer, for tests of a server that refuses, breaks off, stays silent or shows a false certificate
affects: [phase-05-sign-in, phase-06-users-and-roles]

actuals:
  tokens: 10863
  tasks: 3
  commits: 7

commits: 7
plan_head_before: 4060d8fcf77998c4c735964318c84c5b5618df55
plan_head_after: 89c07cb036459720b89328d32b4fdcd798488967

tech-stack:
  added: ["MailKit 5.2.1 (MIT)", "MimeKit.Core 5.2.1 (MIT)"]
  patterns:
    - "A send error is replaced by one that holds only its kind and its two numbers"
    - "The sender says when the server has the email, so nothing after that counts as a failed try"

key-files:
  created:
    - OLMCP.Server/Shared/Email/MailSender.cs
    - OLMCP.Server/Shared/Email/EmailMessage.cs
    - OLMCP.Server.Tests/Shared/Email/MailpitTests.cs
    - OLMCP.Server.Tests/Shared/Email/EmailMessageTests.cs
    - OLMCP.Server.Tests/Support/FakeMailServer.cs
  modified:
    - Directory.Packages.props
    - OLMCP.Server/OLMCP.Server.csproj
    - OLMCP.Server/packages.lock.json
    - OLMCP.Server.Tests/packages.lock.json
    - tools/gates/package-exceptions.json
    - tools/gates/package-age.test.mjs
    - OLMCP.Server/Shared/Email/EmailSending.cs
    - OLMCP.Server/Shared/Email/EmailSetup.cs
    - OLMCP.Server/Shared/Email/IEmailSender.cs
    - OLMCP.Server.Tests/Shared/Email/EmailRetryTests.cs
    - OLMCP.Server.Tests/Support/EmailTestHost.cs
    - OLMCP.Server.Tests/Support/PlantedSender.cs
    - OLMCP.Server.Tests/Support/PlantedMailErrors.cs
    - OLMCP.Server.Tests/Support/TestInbox.cs
    - .planning/THREAT-MODEL.md
    - .planning/REQUIREMENTS.md
    - .planning/BACKLOG.md

key-decisions:
  - "An email that the server has taken counts as sent, also when the goodbye fails, runs out of time or the app stops"
  - "With no Site:Address, the greeting and the message id use the domain of Mail:From, never the name of the machine"

requirements-completed: [MAIL-03, MAIL-04, MAIL-05, WEB-09]

coverage:
  - id: D1
    description: "Each of the six emails arrives in the test inbox with its subject, one receiver, both versions and the parish name"
    requirement: MAIL-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/MailpitTests.cs#AnEmailOfEachKindArrivesWithBothVersionsAndTheParishName"
        status: pass
    human_judgment: false
  - id: D2
    description: "With TLS asked for and none offered, or a certificate that nobody vouches for, nothing is sent"
    requirement: MAIL-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/MailpitTests.cs#WithTlsAskedForNothingGoesToAServerThatOffersNone"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/MailpitTests.cs#AServerWithACertificateThatNobodyVouchesForGetsNoEmail"
        status: pass
    human_judgment: false
  - id: D3
    description: "The message has the plain text and then the HTML, and no header names the machine"
    requirement: MAIL-05
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Shared/Email/EmailMessageTests.cs"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/MailpitTests.cs#TheEmailThatArrivedNamesNoMachine"
        status: pass
    human_judgment: false
  - id: D4
    description: "A real error of the mail package leaves no address and no word of the server in the log file"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/MailpitTests.cs#AServerThatRefusesTheReceiverCostsOneTryAndItsWordsStayOutOfTheLog"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/MailpitTests.cs#ARealErrorOfTheMailPackageLosesTheAddressAndTheWordsOfTheServerInTheLogFile"
        status: pass
    human_judgment: false
  - id: D5
    description: "A slow server is given up and its connection closed, and a taken email is not sent again"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/MailpitTests.cs#TheSenderStopsAndClosesItsConnectionWhenItsTokenIsCancelled"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailRetryTests.cs#AnEmailThatTheServerTookIsMarkedAsSentAlsoWhenTheSenderDoesNotReturnInTime"
        status: pass
    human_judgment: false
  - id: D6
    description: "An email goes over TLS to the real mail host with its sign-in"
    requirement: MAIL-04
    verification: []
    human_judgment: true
    rationale: "Only the real host shows it, in Phase 6 (D-338)"

duration: 34min
completed: 2026-12-31
status: complete
created: "2026-12-31T07:32:08-06:00"
updated: "2026-12-31T07:32:08-06:00"
---

# Phase 4 Plan 15: The real email sender Summary

**The app can now send its emails with MailKit 5.2.1, over TLS or not at all, and has sent them only to the test inbox on this PC.**

## For the owner, in plain words

- **Email works on this PC.** All six emails arrived in the test inbox, in both versions.
- **Nothing leaves without TLS.** When TLS is asked for and the server has none, the send fails and the inbox stays empty.
- **The app still sends nothing by itself.** No page asks for an email yet. That comes with Phase 5.
- **Not seen yet:** a send over TLS that works, and a sign-in to a real mail server. Phase 6 shows both. It is noted in the backlog under "Good to know".
- **Nothing new to decide.**

## Task 1: the owner's answer

The ruling D-431 was already in `.planning/PROJECT.md`, and B-139 was in the answered list. It approves MailKit 5.2.1 and MimeKit.Core 5.2.1 as an urgent fix under D-24. Nothing else was added.

## The lock files

| File | New entries |
|------|-------------|
| `OLMCP.Server/packages.lock.json` | `MailKit` 5.2.1 (Direct, depends on `MimeKit.Core` 5.2.1) and `MimeKit.Core` 5.2.1 (Direct) |
| `OLMCP.Server.Tests/packages.lock.json` | The same two as `CentralTransitive`, and both named under the server project |

`System.Formats.Asn1` did not appear: .NET 10 brings it. No other line of either file changed. The restore audit reported nothing.

Each package has one `age` entry in `tools/gates/package-exceptions.json`, with D-431. Both are 15 days old on 2027-01-12.

## The package's facts, read again in the source of 5.2.1

The table of Pattern 8 in the research still holds: the TLS modes, `StartTls` failing when the server offers none, the 2 minute default time limit, the machine name in the greeting and the message id, the address and the server's words in `SmtpCommandException`, and the certificate check with its online revocation lookup.

Two things the research did not say:

- **The goodbye can throw.** `DisconnectAsync` swallows cancel, protocol, command and connection errors, but not the package's own read timeout.
- **Sending a message is an extension method** in the `MailKit` namespace. The client class itself takes a send request.

## What the tests showed

**Without TLS.** The test inbox offers none.

| Setting | The try failed with | Inbox |
|---------|---------------------|-------|
| `starttls` | `NotSupportedException` | empty |
| `tls` | `SslHandshakeException` | empty |

I then weakened the sender on purpose, to the two modes that can go on without TLS. Both tests failed with "Collection was not empty": the email had arrived unencrypted. The file was put back.

**A false certificate.** With `starttls` the server got only `EHLO` and `STARTTLS`. With `tls` it got no command. Both failed with `SslHandshakeException`. A callback that accepts any certificate does not build: rule CA5359 stops it.

**A slow server.**

- A server that never answers is given up after 8 seconds on the test clock. The row waits for its next try, and the connection is closed.
- Cancelling the sender's token ends the send with `OperationCanceledException` and closes the connection (review IN-05).
- With no cancel, the client's own 5 second limit gives `TimeoutException`.

**A broken goodbye.** The row is marked as sent when the connection breaks right after the server took the email, when the goodbye gets no answer, and when the 8 seconds run out during the goodbye.

**The log file.** It holds the kind of error, and for a refusal also its two numbers. It holds no address, no words of the server and no server address. A real `SmtpCommandException` written to the log directly loses both as well.

## Task Commits

1. **Task 1:** no commit. The ruling was already recorded.
2. **Task 2:** `87cdbcf` (build), `4a0f426` (test), `31186ba` (feat)
3. **Task 3:** `312ea66` (test), `3ef2ac3` (feat), `7f5064f` (fix), `89c07cb` (docs), and the commit of this summary

## Test-first record

| Step | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| Message | 13 of 13 | `RED_EVIDENCE_OK` |
| Sender, against a stand-in that throws | 23 of 24 | `RED_EVIDENCE_OK` |
| A taken email is marked as sent | 2 of 23 | Not run through the tool |

The records are in `.gsd/tdd-evidence/04-15/`, outside git.

- The two line break tests passed against the empty stand-in at first, so they also check the subject and the body now.
- The one sender test that passed from the start guards the log cleaner of plan 04-03.
- The goodbye cut-off test with the real sender passed before the fix in `EmailSending`, because the package happens to finish inside the cancel call. So the two tests with a planted sender were added and seen to fail first.

## Verification

The busy check before the full run showed no listener on our ports and no test or build process. The whole outputs are in `TestResults/04-15-*.log`, outside git.

| Command | Result |
|---------|--------|
| Full server suite with coverage, `--fail-skips on`, run 1 and run 2 | exit 0, total 1226, passed 1226, failed 0, skipped 0, each time |
| `coverage.mjs` | exit 0, lines 2901 of 2936 (98.8%), branches 709 of 750 (94.53%) |
| `MailpitTests`, `EmailMessageTests`, `EmailRetryTests`, five more times | 60 of 60 passed each time |
| `node --test "tools/**/*.test.mjs"` | exit 0, tests 1763, pass 1763, skipped 0 |
| `dotnet format --verify-no-changes --no-restore`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |
| Locked restore, `package-age.mjs`, `nuget-licenses.mjs`, `runtime-packs.mjs` | exit 0. Age: 371 checked, 0 failed, 3 excepted |
| Publish, `notices.mjs`, `package-content.mjs` | exit 0. 55 packages in the notices, both new ones among them. 439 files, 0 findings |

## Requirements

- **MAIL-04 and MAIL-05:** ticked. Each kind of email arrives in the test inbox in both versions, and no test or command reached a mail server on another machine.
- **MAIL-03:** ticked. Plan 04-13 left it for this plan: the page does not wait (`EmailWorkerTests`), tries are limited (`EmailRetryTests`), and the log of a real mail error is now shown to be clean. The plan's frontmatter does not list it. The ready-ids gate found no other plan waiting on it.
- **WEB-09:** ticked, as the plan says (D-397, D-450).

## The threat model

The owner has not approved the file yet. Its approval line and every "accepted" state are untouched.

| Row | Text | Change |
|-----|------|--------|
| 41 | Someone reads or changes an email on its way to the mail server | planned to built |
| 42 | A mail server that hangs, or is hostile, stops the site or the email | planned to built, B-139 replaced by D-431 |
| 45 | A name that someone typed turns into a link or code inside our email | stays planned. The header part is now built |

Also changed: "What exists today", the arrow to the mail server in the diagram, and both check lists.

## Decisions Made

- **`IEmailSender.SendAsync` takes one more part, `accepted`.** The sender calls it as soon as the server has the email.
- **The greeting and the message id use the host of the site.** A sign-in code can go with no `Site:Address`, so then the domain of `Mail:From` is used.
- **The sender signs in whenever a user is set.** The settings allow a connection without TLS only to this PC.

## Deviations from Plan

**1. [Rule 1 - Bug] A taken email could be sent again**
- **Found during:** Task 3
- **Issue:** the 8 second cut-off covers the goodbye too. An email that the server had taken could then count as a failed try.
- **Fix:** the `accepted` signal. `EmailSending` records such a row as sent. Not in the plan's file list: `IEmailSender.cs` and `EmailSending.cs`.
- **Commit:** `3ef2ac3`

**2. [Rule 3 - Blocking] The age gate's own test lists every exception**
- **Issue:** it failed after the two new entries. The plan's checks for Task 2 did not run it, so I found it only with all the script tests.
- **Fix:** the two entries are named in the test.
- **Commit:** `7f5064f`

**3. [Rule 2] A receiver that is not one plain address is refused**
- `EmailMessage` refuses two addresses, a name with an address, and a line break. Commit `31186ba`.

**4. Smaller points**
- The stand-in mail server is a test support file of its own. `EmailTestHost` got a switch that keeps the real sender.
- The two tests of the taken email are in the same commit as the fix, not in a test commit before it.
- A stale comment in `PlantedMailErrors.cs` was set right.
- Row 45 of the threat model and its count of server tests changed too.

**Total deviations:** 4. **Impact on plan:** all truths are met.

## Known limits

- **A send over TLS that works is not tested.** It would need a certificate that this PC trusts.
- **The certificate revocation lookup** of a real certificate was not timed. The pass is still cut off after 8 seconds.
- **Memory** with the two packages was not measured.
- The browser tests and CI were not run: nothing was pushed. So the new tests have not run on Linux.

## Issues Encountered

- D-452 and D-453 were recorded while this plan started. Building D-452 is not part of this plan.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Everything of Phase 4 that builds email is done.
- Phase 5 adds the handlers, and needs a test that each queued kind has one (backlog, "Good to know").
- The phase is not marked complete here.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The five new source and test files are there, and all seven commits are on this branch.
