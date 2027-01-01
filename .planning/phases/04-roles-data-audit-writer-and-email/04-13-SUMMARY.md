---
phase: 04-roles-data-audit-writer-and-email
plan: "13"
subsystem: infra
tags: [email, background-service, wake-up, fake-clock, ef-core, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-07: MailSettings and EmailLink. Plan 04-09: EmailQueue. Plan 04-11: EmailSending, IEmailSender and IEmailHandler. Plan 04-12: EmailLimit and EmailCleanUp"
provides:
  - EmailWorker, which sends waiting emails and removes old ones in the background
  - EmailWakeUp, the signal from a save to the worker
  - A pass that returns the earliest time at which another pass can send
  - One log line that says why emails cannot go
  - TestApp.RunEmailWorker and AppFactory.ExtraServices
affects: [04-15, phase-05-sign-in, phase-06-users-and-roles]

actuals:
  tokens: 10707
  tasks: 3
  commits: 7

commits: 7
plan_head_before: a640dd0f54dbf9ec8709917821b518aa83700d68
plan_head_after: 9101ce670e869d3a0be5552897af75b4619b8f51

tech-stack:
  added: []
  patterns:
    - "Every wait of the worker goes through the app's TimeProvider, so a test moves the clock and waits for the next sleep"
    - "The worker is off in every test app unless the test turns it on"
    - "EF Core's SavedChanges event gives the signal, so only a save that worked wakes the worker"

key-files:
  created:
    - OLMCP.Server/Shared/Email/EmailWorker.cs
    - OLMCP.Server/Shared/Email/EmailWakeUp.cs
    - OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs
    - OLMCP.Server.Tests/Shared/Email/EmailNextTimeTests.cs
    - OLMCP.Server.Tests/Support/PlantedEmails.cs
  modified:
    - OLMCP.Server/Shared/Email/EmailSending.cs
    - OLMCP.Server/Shared/Email/EmailQueue.cs
    - OLMCP.Server/Shared/Email/EmailSetup.cs
    - OLMCP.Server.Tests/Support/TestApp.cs
    - OLMCP.Server.Tests/Support/AppFactory.cs
    - OLMCP.Server.Tests/Support/AppFactoryTests.cs
    - OLMCP.Server.Tests/Shared/Email/EmailLimitTests.cs
    - OLMCP.Server.Tests/Health/HealthTests.cs
    - .planning/BACKLOG.md

key-decisions:
  - "A stop waits 5 seconds at most for a pass, so a silent database cannot hold up the end of the app"
  - "The worker never sleeps less than 1 second, so nothing can make it spin"
  - "A save does not cut short the pause after a failed pass (B-156)"

requirements-completed: []

coverage:
  - id: D1
    description: "A page answers while the mail server hangs, and the email goes right after the save"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs#APageAnswersWhileTheMailServerHangsAndTheEmailGoesWithoutTheClockMoving"
        status: pass
    human_judgment: false
  - id: D2
    description: "A failed pass is logged, the app runs on, and the pauses grow from 1 to 15 minutes"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs#PassesThatKeepFailingPauseLongerEachTimeUpToFifteenMinutes"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs#WithADatabaseThatCannotBeReachedTheAppRunsOnAndTheWorkerWaits"
        status: pass
    human_judgment: false
  - id: D3
    description: "An email that waits for its next try goes at that time, and one that cannot go does not keep the worker busy"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs#AnEmailThatWaitsForItsNextTryGoesAtThatTimeAndNotBefore"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs#EmailsThatCannotGoNowDoNotKeepTheWorkerBusy"
        status: pass
    human_judgment: false
  - id: D4
    description: "The log says once why emails cannot go, and names settings only"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailWorkerTests.cs#EmailsThatCannotGoGetOneLineThatSaysWhyAndNoValue"
        status: pass
    human_judgment: false
  - id: D5
    description: "No app under test has the worker or reads the owner's secrets"
    requirement: MAIL-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Support/AppFactoryTests.cs#NoAppUnderTestHasTheEmailWorker"
        status: pass
    human_judgment: false
  - id: D6
    description: "On a host that stops idle apps, a waiting invitation is retried on a best-effort basis only"
    requirement: MAIL-03
    verification: []
    human_judgment: true
    rationale: "Only the real host shows when it stops an idle app"

duration: 34min
completed: 2026-12-31
status: complete
created: "2026-12-31T03:59:50-06:00"
updated: "2026-12-31T03:59:50-06:00"
---

# Phase 4 Plan 13: The email worker Summary

**Waiting emails are now sent in the background: right after a save, at the time of each retry, and never while a page waits.**

No email has left the app. It has no real sender yet, and that waits for your answer to B-139.

## For the owner, in plain words

- **"About a day" for an invitation is best effort.** The host can stop an app that nobody uses. A waiting invitation then goes out when the next visitor opens the site. Sign-in codes are not affected, because the person who asks for one is using the site.
- **When you run the app on your PC (F5)**, expect one warning: `Mail:Host is missing or wrong, so emails wait.` The worker also removes old email rows from your development database. If that database does not have the newest changes (migrations), the worker logs errors and waits longer each time. I did not touch your database.
- **One choice is yours: B-156.** After a long database fault, a sign-in code can wait up to 15 minutes.

## Performance

- **Duration:** about 34 minutes
- **Started:** 2026-12-31T03:26:12-06:00
- **Completed:** 2026-12-31T03:59:50-06:00
- **Tasks:** 3 of 3
- **Files changed:** 14, and this summary

## Accomplishments

- A page answers while the sender is held, and the email goes without the clock moving.
- An email due in 150 seconds goes at 150 seconds, not at the next full minute. This closes the gap that plan 04-12 named.
- A row that another copy of the app added is found within 1 minute.
- A failed pass is logged and the pauses are 1, 2, 4, 8, 15 and 15 minutes. After one that works they start at 1 again.
- A stop during a pause or a send ends the worker with no error.
- Ended rows are removed at the start and once a day.
- Every test app now runs without the worker and without your secrets file.

## The reason lines in the log

One warning, written once, and again only when the reason changes. The log file shows each with quote marks around it.

- `The app has no part that sends email, so emails wait.`
- `Mail:Port is missing or wrong, so emails wait.` (the same for `Mail:Host`, `Mail:Security`, `Mail:From`, `Mail:User` and `Mail:Password`)
- `Mail:LiveSite does not mark this run as the live site, so no email is sent.`
- `Site:Address is missing or wrong, so emails with a link wait.`
- `ConnectionStrings:AppDb is missing, so emails wait.`

A failed pass writes `A pass of the email worker failed.` with the error. The log cleaner removes database names from it, as for every other error.

## What plan 04-15 needs

All `internal`, in `OLMCP.Server/Shared/Email`.

```csharp
// Unchanged. Register the real one in AddEmail, in EmailSetup.cs.
internal interface IEmailSender
{
    Task SendAsync(string address, WrittenEmail email, CancellationToken cancel);
}

internal static class EmailSetup
{
    public static IServiceCollection AddEmail(this IServiceCollection services);
}

// Unchanged, from plan 04-07.
internal sealed class MailServer
{
    public required string Host { get; init; }
    public required int Port { get; init; }
    public required MailSecurity Security { get; init; }  // StartTls, Tls, None
    public string? User { get; init; }
    public string? Password { get; init; }
    public required string From { get; init; }
}

internal sealed class MailSettings
{
    public MailServer? Server { get; }
    public bool MaySend { get; }
    public string? WhyNot { get; }
}

internal sealed partial class EmailSending
{
    public Task<string?> WhyHeldAsync();  // new
    public Task<DateTimeOffset?> RunOnceAsync(CancellationToken cancel);
}

internal sealed class EmailQueue(AppDbContext db, TimeProvider clock, EmailWakeUp? wakeUp = null);

internal sealed class EmailWakeUp
{
    public void Call();
    public Task<bool> WaitAsync(TimeSpan most, TimeProvider clock, CancellationToken cancel);
}

internal sealed partial class EmailWorker : BackgroundService;
```

Test support:

```csharp
public class TestApp
{
    public bool RunEmailWorker { get; init; }  // false
}

public sealed class AppFactory : TestApp
{
    public Action<IServiceCollection>? ExtraServices { get; init; }  // runs after the app's services
    public static AppFactory WithoutDatabase(..., bool emailWorker = false);
}
```

Things to know:

- The sender is looked for twice in each pass, only to see that there is one. Keep its constructor cheap.
- **`EmailTestHost` still removes every registered sender.** To test the real one, give it a switch that keeps it.
- The worker tests remove every registered sender too, so the real one does not change them.
- `AppFactoryTests` turns the worker on with no mail settings, so a real sender is never called there.
- With the real sender, the line "The app has no part that sends email" no longer shows in the app. Its test stays valid.

## Task Commits

1. **Task 1: a worker that survives its errors:** `bceb07c` (test), `0fd1bc5` (feat)
2. **Task 2: the time of the next retry:** `3a474a3` (test), `d7275fe` (feat)
3. **Task 2: wake up and say why:** `57586e6` (test), `6b38e8d` (feat)
4. **Task 3: the checks:** `9101ce6` (fix), and the commit of this summary

## Test-first record

| Step | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| Worker | total 20, failed 12 | `RED_EVIDENCE_OK` |
| Next retry | total 10, failed 4. The pass returned nothing, or only the new room | `RED_EVIDENCE_OK` |
| Wake-up and reasons | total 19, failed 9. No wake, no exact time, no line | `RED_EVIDENCE_OK` |

The records are in `.gsd/tdd-evidence/04-13/`, outside git.

- The spin test passed against the stand-in too, so I broke the code on purpose. With every kind and past times returned, the worker slept 1 second and not 1 minute. With the 1 second floor removed as well, it spun and the test timed out. The files were put back.
- `WithADatabaseThatCannotBeReached...` was added after the code and passed at once. It guards behavior that was there.

## Verification

The busy check before the full runs showed no listener on our ports and no test or build process. The whole outputs are in `TestResults/04-13-*.log`, outside git.

| Command | Result |
|---------|--------|
| `server-tests.mjs --filter-class "*EmailWorkerTests" --filter-class "*AppFactoryTests" --minimum-expected-tests 14` | Task 1: exit 0, total 20, passed 20 |
| `server-tests.mjs --filter-class "*EmailWorkerTests" --filter-class "*EndpointPolicyTests" --minimum-expected-tests 25` | Task 2: exit 0, total 36, passed 36 |
| `LogSafetyTests` and `HostReportTests`, unchanged | exit 0, total 58, passed 58 |
| Full suite with coverage, first run | **exit 2, total 1123, failed 1** (my change, see deviation 3) |
| Full suite with coverage, after the fix, run 1 of 2 | exit 0, total 1123, passed 1123, skipped 0 |
| Full suite with coverage, after the fix, run 2 of 2 | exit 0, total 1123, passed 1123, skipped 0 |
| `coverage.mjs` on both runs | exit 0, lines 2623 of 2646 (99.13%), branches 664 of 700 (94.85%) |
| Full suite from the built test program, three times | 1123 passed, 1123 passed, **1 failed** (B-155) |
| `EmailWorkerTests` and `EmailNextTimeTests`, five more times | 30 of 30 passed each time |
| `dotnet format --verify-no-changes --no-restore`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |
| `migration-script.mjs full` | exit 0, the script holds 4 migrations |
| `node --test "tools/**/*.test.mjs"` | exit 0, tests 1739, pass 1739, skipped 0 |

The full runs used `--fail-skips on`.

**The one failure left (B-155):** `LogSafetyTests.ARefusedLoginIsLoggedWithoutTheNames`, message "The database is not named: number 233." The database server closed the connection before it answered. It passed three times alone. That test does not run the worker.

**B-150:** "The log file has been disposed" comes in every full run, also in green ones. The usual command hides it when all pass. It also comes with the worker tests left out. The health tests alone bring it out. I added this to B-150.

## Decisions Made

- **B-139, B-140, B-141 and B-147 are not settled.** No package was added or changed. No migration.
- **The stop limit is 5 seconds.** The host gives an app about 10.
- **The shortest sleep is 1 second.** A retry can be up to 1 second late if its time passed during a pass.

## Deviations from Plan

**1. [Asked for in the task] `EmailSending` gives the time of the next retry**
- It now returns the earliest of a next try, the end of another copy's claim and new room. It is not in the plan's file list.
- New tests in `EmailNextTimeTests.cs`. Committed in `d7275fe`.

**2. [Rule 1] One older limit test expected no time**
- It had a full hour and two emails not yet due. The pass now gives their time. The test still shows that the limit holds nothing there.
- New name: `AnEmailThatIsNotDueYetGivesItsOwnTimeAlsoWhenTheHourIsFull`. Committed in `d7275fe`.

**3. [Rule 2 - Missing critical] No test app reads your secrets file**
- **Issue:** a test app started as a plain `TestApp` in Development read your secrets file, which names your development database. With the worker on, it would have worked on that database.
- **Fix:** the removal moved from `AppFactory` to `TestApp`.
- **Then:** one older health test removed the file itself and failed, because it was already gone. I took its own step out. What it checks is unchanged. Committed in `0fd1bc5` and `9101ce6`.

**4. [Rule 2 - Missing critical] A stop does not wait for ever**
- A call to a silent database can ignore the cancel signal. The worker waits 5 seconds, then ends. Committed in `0fd1bc5`.

**5. [Rule 1] The sleep is rounded up to whole milliseconds**
- A timer cuts off parts of a millisecond and would fire just before the email is due. Committed in `6b38e8d`.

**6. Smaller points**
- The worker takes no scope of its own. `EmailSending` and `EmailCleanUp` already make theirs.
- `EmailQueue` takes the signal as an optional third part, so older tests did not change.
- `AppFactory.WithoutDatabase` got an `emailWorker` switch.

**Total deviations:** 6. **Impact on plan:** all truths are met.

## Known limits

- **A save inside a transaction that the caller opens itself** gives the signal before the commit. The email then goes within 1 minute. No code does this today.
- **A kind with no handler waits with no log line.** No handler exists yet. Nothing in the app asks for an email yet either.
- The "Site:Address" line shows when a handler writes a link email, also when none is waiting.
- A pass that the stop limit cuts off leaves its row claimed. It is taken again after 2 minutes.
- **Memory:** there is no automated check of the 200 MB limit, and I did not measure it.
- The browser tests were not run here. The published app is started by one server test, with the worker on.

## Not proven yet

- No email has left the app. The sender waits for B-139.
- When the real host stops an idle app.

## Requirements

**MAIL-03 and MAIL-04 stay unticked.** MAIL-04 is shared with plan 04-15. No other plan still lists MAIL-03, so the tool would tick it. I left it open: no email can be sent yet, and the log of a real mail error is not shown until plan 04-15. The check at the end of the phase, or plan 04-15, should tick it.

## Issues Encountered

- B-155 and B-156 are new in the backlog. B-150 has a new note.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Everything in Phase 4 that needs no mail package is built for email.
- Plan 04-15 waits for the answer to B-139.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The five new source and test files are there, and all seven commits are on this branch.
