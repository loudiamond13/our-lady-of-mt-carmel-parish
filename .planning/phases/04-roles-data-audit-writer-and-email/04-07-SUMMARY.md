---
phase: 04-roles-data-audit-writer-and-email
plan: "07"
subsystem: infra
tags: [email, settings, safety, aspnet-core, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-01 (the plan's only dependency). It also uses SiteAddress from Phase 3 (D-309)"
provides:
  - MailSettings, read once at the start, which says whether this run may send and why not
  - A start that stops outside the live site for a mail server on another machine
  - EmailLink, the full link of an email, built from Site:Address
  - SiteAddress.Find, the same check with no log line
affects: [04-08, 04-11, 04-13, 04-15, phase-05-sign-in]

actuals:
  tokens: 5905
  tasks: 3
  commits: 7

commits: 7
plan_head_before: 79bb7ba9a91067ca6885129f4cc6fbb15d1351ed
plan_head_after: ee9697b3e3f14adb2a2706acf179a04d349d1620

tech-stack:
  added: []
  patterns:
    - "The server parts exist only when the run may send, so no caller can connect in doubt"
    - "A reason or a refusal names the setting and never its value"

key-files:
  created:
    - OLMCP.Server/Shared/Email/MailSettings.cs
    - OLMCP.Server/Shared/Email/EmailLink.cs
    - OLMCP.Server.Tests/Unit/Shared/Email/MailSettingsTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Email/EmailLinkTests.cs
    - OLMCP.Server.Tests/Hosting/MailStartTests.cs
  modified:
    - OLMCP.Server/Shared/Pages/SiteAddress.cs
    - OLMCP.Server/Program.cs
    - .planning/BACKLOG.md

key-decisions:
  - "Provisional (B-140): the live site is Production with Mail:LiveSite set to the exact word yes"
  - "Every other environment name is treated like development, so a server on another machine stops the start"
  - "Host, Port, Security and From have no default. A part that is not set makes emails wait"
  - "A user without a password, or a password without a user, makes emails wait"

patterns-established:
  - "Mail code asks MaySend first and takes the parts from Server"

requirements-completed: []

coverage:
  - id: D1
    description: "Outside the live site, a mail server on another machine stops the start"
    requirement: MAIL-04
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Email/MailSettingsTests.cs"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Hosting/MailStartTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "On the live site a missing or wrong setting stops nothing, and another machine needs TLS"
    requirement: MAIL-04
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Email/MailSettingsTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Email links start with Site:Address, with the secret after the hash"
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Email/EmailLinkTests.cs"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-31
status: complete
created: "2026-12-31T02:12:00-06:00"
updated: "2026-12-31T02:12:22-06:00"
---

# Phase 4 Plan 07: Mail settings and email links Summary

**The mail settings are read in one place: outside the live site a mail server on another machine stops the start, on the live site a bad setting only makes emails wait, and email links come from Site:Address with the secret after the hash.**

## Performance

- **Duration:** about 10 minutes
- **Completed:** 2026-12-31
- **Tasks:** 3
- **Code files changed:** 7

## Accomplishments

- `MailSettings` answers "may this run send?" with the server parts, or with one plain reason.
- The app asks for it at the start, beside the time zone. A refusal is in the log as a Fatal entry that names `Mail:Host` and not the host.
- `EmailLink` builds links. It cannot see a request.
- No package was added or changed. No settings file was changed. Nothing sends email yet.

## The provisional rule (B-140 is open)

The question "is this the live site" is one private method, `MailSettings.IsLiveSite`, marked "Provisional: B-140 is open."

- **Another answer C** (every Production run is live): change that method to `environment.IsProduction()`, and its test rows.
- **Another answer B** (no start without the setting): in `MailSettings.Read`, change the one `return Waits(...)` after that check into a `throw`, and its test rows.

Neither is decided. The backlog says that A is built for now.

## What later plans build on

All in `OLMCP.Server/Shared/Email`, all `internal`.

```csharp
internal enum MailSecurity { StartTls, Tls, None }

internal sealed class MailServer
{
    public required string Host { get; init; }
    public required int Port { get; init; }
    public required MailSecurity Security { get; init; }
    public string? User { get; init; }      // null: no sign-in
    public string? Password { get; init; }  // set whenever User is
    public required string From { get; init; }  // the address alone, no name
}

internal sealed class MailSettingsException(string message) : Exception(message);

internal sealed class MailSettings
{
    public MailServer? Server { get; }   // not null exactly when MaySend
    public bool MaySend { get; }         // tells the compiler which of Server and WhyNot is set
    public string? WhyNot { get; }       // null when MaySend
    public static MailSettings Read(IConfiguration configuration, IHostEnvironment environment);
}

internal sealed class EmailLink(IConfiguration configuration)
{
    public bool Ready { get; }
    public string For(string path, string token);  // site + path + "#" + encoded token
    public string To(string path);                 // site + path
}

// OLMCP.Server/Shared/Pages
public static string? SiteAddress.Find(IConfiguration configuration);  // "https://host" or null
```

`MailSettings` and `EmailLink` are singletons, registered in `Program.cs`.

Settings: `Mail:Host`, `Mail:Port`, `Mail:Security` (`starttls`, `tls` or `none`), `Mail:User`, `Mail:Password`, `Mail:From`, `Mail:LiveSite`.

`WhyNot` is one of these:

- `Mail:LiveSite does not mark this run as the live site, so no email is sent.`
- `{setting} is missing or wrong, so emails wait.`

Things to know:

- **For the test inbox (04-08, 04-15) and the dev command (B-141):** set `Mail:Host`, `Mail:Port`, `Mail:Security` and `Mail:From`. Nothing has a default.
- **A run as Production** (the end-to-end run is one) also needs `Mail:LiveSite` set to `yes`, also for a server on the same machine.
- **For 04-11:** a small test host can call `MailSettings.Read` with its own settings and the environment name `Testing`.
- **For 04-13:** `WhyNot` is not logged yet. When `EmailLink.Ready` is false, the reason has to be written there.
- **For 04-15:** the host name of the site, for the greeting and the message id, comes from `SiteAddress.Find`. `[::1]` is passed on with its brackets. I did not try that with a mail library.
- A path for `EmailLink` starts with one `/` and holds no `#`. It may hold a `?`.

## Task Commits

1. **Task 1: may the app send, and with what**: `e723cb6` (test), `98e996e` (feat)
2. **Task 2: the check at the start**: `8120960` (test), `a88afc9` (feat)
3. **Task 3: the link of an email**: `3c852e8` (test), `242434a` (feat)

Afterwards: `ee9697b` (test), two more rows for an empty port and an empty sender.

## Test-first record

| Task | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| 1 | total 71, failed 71. The stand-in gave no server, no reason and no refusal | `RED_EVIDENCE_OK` |
| 2 | total 7, failed 7. No settings were registered, and the start did not stop | `RED_EVIDENCE_OK` |
| 3 | total 20, failed 20. The stand-in joined path and token and refused nothing | `RED_EVIDENCE_OK` |

In each, the named test ran and failed on its own assertion. The records are in `.gsd/tdd-evidence/04-07/`, outside git.

The first build of the stand-in for task 3 failed on two analyzer errors, and the run after it found 0 tests. I fixed the stand-in before the record above.

The two rows of `ee9697b` passed from the start. They guard that an empty value throws nothing.

## Verification

| Command | Result |
|---------|--------|
| `server-tests.mjs --filter-class "*MailSettingsTests" --minimum-expected-tests 20` | exit 0, total 73, passed 73 |
| `server-tests.mjs --filter-class "*MailStartTests" --minimum-expected-tests 6` | exit 0, total 7, passed 7 |
| `server-tests.mjs --filter-class "*EmailLinkTests" --minimum-expected-tests 6` | exit 0, total 20, passed 20 |
| `LogSafetyTests` and `HostReportTests`, unchanged | exit 0, total 58, passed 58 |
| `SiteAddressTests`, `PageHeadTests` and `ComingSoonTests`, unchanged | exit 0, total 67, passed 67 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 902, passed 902, failed 0, skipped 0 |
| `coverage.mjs` on that run | exit 0, lines 1883 of 1901 (99.05%), branches 545 of 578 (94.29%) |
| `dotnet format --verify-no-changes`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |

The busy check before the full run showed no listener on our ports and no test or build process. The whole output is in `TestResults/04-07-full.log`, outside git.

## Decisions Made

These fill gaps that the plan left. Each one sends nothing when in doubt.

- Another environment name, such as a made-up `Staging`, is treated like development.
- No part of the server has a default.
- A password without a user is wrong, like a user without a password.
- `localhost` is compared exactly, in small letters. `127.` addresses must be four plain numbers.
- On the live site, a host with a scheme, a port or a space in it is wrong.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A path with a hash is refused**
- **Found during:** Task 3
- **Issue:** a `#` in the path would move the start of the secret part.
- **Fix:** `For` and `To` refuse it, and `For` also refuses an empty token.
- **Committed in:** `242434a` (tests in `3c852e8`)

**Total deviations:** 1 auto-fixed (missing check).
**Impact on plan:** none beyond the plan's files. The backlog line under B-140 was added as the owner rules ask.

## Issues Encountered

- The fault of B-150 did not show. The text "log file has been disposed" is not in the output of the full run.

## Not covered

- Nothing sends yet. That TLS never falls back is shown in plan 04-15.
- That no name is looked up is read from the code. No test watches the network.
- MAIL-04 stays open: plans 04-08, 04-13 and 04-15 share it.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plans 04-08 and 04-11 can build on the signatures above.
- B-139, B-140, B-141 and B-142 are still open. This plan settles none of them.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The five new source and test files are there, and all seven task commits are on this branch.
