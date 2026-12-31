---
phase: 04-roles-data-audit-writer-and-email
plan: "11"
subsystem: infra
tags: [email, retry, concurrency, ef-core, privacy, xunit]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-03: log cleaning. Plan 04-04: WrittenEmail. Plan 04-07: MailSettings and EmailLink. Plan 04-09: WaitingEmail and EmailQueue. Plan 04-10: bulk calls allowed for waiting emails"
provides:
  - EmailSending, one pass that claims, writes, sends and records each due email
  - EmailRules, the tries and waits of each kind in one table
  - IEmailSender and IEmailHandler
  - AddEmail, the one registration of the email parts
  - EmailTestHost, PlantedSender and PlantedHandler for later tests
affects: [04-12, 04-13, 04-15, phase-05-sign-in, phase-06-users-and-roles, phase-07]

actuals:
  tokens: 13532
  tasks: 3
  commits: 6

commits: 6
plan_head_before: 1d84335625e880bca83db0ee3ead70644160526b
plan_head_after: 286cfa9c92eede24d3d2edd7cf270c9d0f535f75

tech-stack:
  added: []
  patterns:
    - "A row is claimed by one conditional ExecuteUpdate. The number of changed rows says who won"
    - "Every later change of the row asks for the same ClaimId"
    - "Only EndAsync sets an ended status, and it erases the old address in the same update"
    - "The log of a failed send gets the type name of the error, never the error"

key-files:
  created:
    - OLMCP.Server/Shared/Email/IEmailSender.cs
    - OLMCP.Server/Shared/Email/IEmailHandler.cs
    - OLMCP.Server/Shared/Email/EmailRules.cs
    - OLMCP.Server/Shared/Email/EmailSending.cs
    - OLMCP.Server/Shared/Email/EmailSetup.cs
    - OLMCP.Server.Tests/Support/EmailTestHost.cs
    - OLMCP.Server.Tests/Support/PlantedSender.cs
    - OLMCP.Server.Tests/Shared/Email/EmailClaimTests.cs
    - OLMCP.Server.Tests/Shared/Email/EmailRetryTests.cs
    - OLMCP.Server.Tests/Shared/Email/EmailEndingTests.cs
  modified:
    - OLMCP.Server/Program.cs

key-decisions:
  - "The 8 seconds cover writing and sending together"
  - "A sender that ignores the cancel signal is left after 8 seconds too"
  - "An email that has gone is recorded as sent also when the app is told to stop"
  - "Provisional (B-147): 'Confirm your new email address' does not go first"

patterns-established:
  - "A feature adds an email by registering one IEmailHandler for its kind"

requirements-completed: []

coverage:
  - id: D1
    description: "Of two copies of the app that read the same row, one sends it"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailClaimTests.cs#OfTwoCopiesThatReadTheSameRowOnlyOneSendsIt"
        status: pass
    human_judgment: false
  - id: D2
    description: "Each kind gets its number of tries at its times, and then fails"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailRetryTests.cs#EachKindIsTriedAtItsTimesAndThenMarkedAsFailed"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every ending erases the old address and the claim, and 'not needed' uses no try"
    requirement: MAIL-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailEndingTests.cs"
        status: pass
    human_judgment: false
  - id: D4
    description: "The log of a failed email holds ids and the type of the error, and nothing private"
    requirement: SEC-10
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/EmailRetryTests.cs#TheLogOfAFailedEmailHoldsIdsAndTheTypeOfTheErrorAndNothingPrivate"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-31
status: complete
created: "2026-12-31T03:07:20-06:00"
updated: "2026-12-31T03:07:20-06:00"
---

# Phase 4 Plan 11: Sending waiting emails Summary

**Due emails are now claimed one by one, so only one copy of the app sends each. A failed one is tried 3 or 5 times and then given up, and every ending erases the old address.**

Nothing runs this pass yet. The app has no sender and no handler, so it sends nothing.

## Performance

- **Duration:** about 8 minutes
- **Started:** 2026-12-31T02:58:39-06:00
- **Completed:** 2026-12-31T03:07:20-06:00
- **Tasks:** 3
- **Files changed:** 11

## Accomplishments

- One conditional update claims a row. A race on a real database, run ten times in one test, gives one send each time.
- A send is stopped after 8 seconds of the app's clock. A claim lasts 2 minutes.
- An app that stops while it sends has used that try. After the last one the row fails and nothing is sent again.
- "Not needed" sends nothing and gives its try back.
- `ExecuteUpdate` empties `OldAddress`, although its setter is private. Plan 04-09 had not tried this.
- No package was added or changed. No migration. The list of types for bulk calls is unchanged.

## What later plans build on

All `internal`, in `OLMCP.Server/Shared/Email`.

```csharp
internal interface IEmailSender
{
    Task SendAsync(string address, WrittenEmail email, CancellationToken cancel);
}

internal sealed class AddressedEmail(string address, WrittenEmail email)
{
    public string Address { get; }
    public WrittenEmail Email { get; }
}

internal interface IEmailHandler
{
    string Kind { get; }  // one of EmailKind
    // Null: no longer needed.
    Task<AddressedEmail?> WriteAsync(WaitingEmail row, CancellationToken cancel);
}

internal sealed record EmailRule(bool GoesFirst, bool NeedsLink, IReadOnlyList<TimeSpan> Waits)
{
    public int Tries { get; }  // Waits.Count + 1
}

internal static class EmailRules
{
    public static IReadOnlyDictionary<string, EmailRule> ByKind { get; }
}

internal sealed partial class EmailSending(
    IServiceScopeFactory scopes, MailSettings settings, EmailLink link, TimeProvider clock,
    ILogger<EmailSending> logger)
{
    public Task RunOnceAsync(CancellationToken cancel);  // works until nothing is due
}

internal static class EmailSetup
{
    public static IServiceCollection AddEmail(this IServiceCollection services);
}
```

`AddEmail` registers `MailSettings`, `EmailLink` and `EmailSending` as singletons and `EmailQueue` as scoped. It needs `TimeProvider`, `AppDbContext`, logging, configuration and the host environment.

Test support, in `OLMCP.Server.Tests/Support`:

```csharp
internal sealed class EmailTestHost : IAsyncDisposable
{
    public const string Site;
    public static readonly DateTimeOffset Noon;
    public EmailTestHost(OwnDatabase database, FakeTimeProvider? clock = null, PlantedSender? sender = null,
        IReadOnlyList<PlantedHandler>? handlers = null, bool withSender = true,
        IReadOnlyDictionary<string, string?>? settings = null, IInterceptor? interceptor = null);
    public FakeTimeProvider Clock { get; }
    public PlantedSender Sender { get; }
    public CapturedLogs Logs { get; }
    public LogFolder LogFiles { get; }
    public PlantedHandler Handler(string kind);
    public Task PassAsync();
    public Task RunOnceAsync(CancellationToken cancel);
}

internal sealed class PlantedSender : IEmailSender
{
    public IReadOnlyList<AddressedEmail> Sends { get; }
    public Func<CancellationToken, Task>? During { get; set; }
}

internal sealed class PlantedHandler(string kind) : IEmailHandler
{
    public IReadOnlyList<WaitingEmail> Asked { get; }
    public Func<WaitingEmail, Task<AddressedEmail?>>? Answer { get; set; }
}

// Also here: ReadMeeting, and on OwnDatabase: ClearEmailsAsync, AddEmailAsync, EmailAsync.
```

### For plan 04-12

- The limit belongs in the loop of `RunOnceAsync`, before `NextAsync`, by narrowing `kinds`. `First` comes from the `GoesFirst` column.
- `RunOnceAsync` returns a plain `Task`. Your plan changes that to the time of the next send.
- A row with no try left goes through the same loop. It fails without a send and keeps its `LastTryAt`.
- A new part is registered in `AddEmail`.

### For plan 04-13

- `EmailSending` is a singleton and makes its own scopes, so the worker needs none.
- `RunOnceAsync` throws `OperationCanceledException` when the app stops. An error of the database also comes out of it. An error of a handler or a sender does not.
- It returns without touching the database when `MaySend` is false, there is no sender, or no kind has a handler. It logs nothing then, so the worker has to say why (`MailSettings.WhyNot`).

### For plan 04-15

- Register the sender as `IEmailSender` in `AddEmail`. Any lifetime works: it is taken from a scope.
- **`EmailTestHost` removes every registered sender.** To test the real one, give it a switch that keeps it.
- **The log gets `error.GetType().Name` only.** The bare error that your plan describes shows its own type name. Numbers in its message never reach the log. To log them, `FailedAsync` has to read them from the error.
- Use the short name. The log cleaner removes a full `MailKit.` or `MimeKit.` type name.

### For the phases that write handlers

- One handler for each kind. Two for the same kind are an error.
- The row you get is a copy from before this try. Do not save it.
- Save the hash of a code or link before you return the content. Those saves go through the audit check.
- Pass the cancel token on. A handler that ignores it is not cut off.
- Your handler is also built at the start of every pass, only to read its `Kind`. Keep the constructor cheap.

## Task Commits

1. **Task 1: one email, one winner:** `527775f` (test), `ae7ef81` (feat)
2. **Task 2: try again, then stop:** `e57c591` (test), `adc1cb1` (feat)
3. **Task 3: every ending cleans up:** `4cd76e5` (test), `286cfa9` (feat)

## Test-first record

| Task | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| 1 | total 13, failed 9. The stand-in sent nothing | `RED_EVIDENCE_OK` |
| 2 | total 18, failed 15. Errors came out of the pass, and a spent row was sent again | `RED_EVIDENCE_OK` |
| 3 | total 14, failed 7. The old address stayed, and "not needed" was not recorded | `RED_EVIDENCE_OK` |

In each, the named test ran and failed on its own assertion. The records are in `.gsd/tdd-evidence/04-11/`, outside git. The tests that passed at once guard behavior that was already there.

**The race test depends on the claim.** For one run the condition was taken off the claim (the update then asked for the id only). The test failed, and the file was put back:

```
OfTwoCopiesThatReadTheSameRowOnlyOneSendsIt
Assert.Equal() Failure: Values differ
Expected: 1
Actual:   2
```

## Verification

| Command | Result |
|---------|--------|
| `server-tests.mjs --filter-class "*EmailClaimTests" --minimum-expected-tests 10` | exit 0, total 13, passed 13 |
| `server-tests.mjs --filter-class "*EmailRetryTests" --minimum-expected-tests 12` | exit 0, total 18, passed 18 |
| `server-tests.mjs --filter-class "*EmailEndingTests" --minimum-expected-tests 8` | exit 0, total 14, passed 14 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 1041, passed 1041, failed 0, skipped 0 |
| `coverage.mjs` on that run | exit 0, lines 2431 of 2453 (99.1%), branches 616 of 650 (94.76%) |
| `dotnet format --verify-no-changes --no-restore`, both projects | exit 0 |
| `dotnet build` of the test project, not incremental | 0 warnings, 0 errors |
| The three new test classes, five more times | 45 of 45 passed each time |

The busy check before the full run showed no listener on our ports and no test or build process. The whole output is in `TestResults/04-11-full.log`, outside git. No test waits a fixed time. The one `Task.Delay` waits for ever until the pass is told to stop.

## Decisions Made

- **The open questions are not settled.** B-147 is built as the plan says, as one value in `EmailRules`. B-143 and B-144 are not touched.
- **Moved `MailSettings` and `EmailLink` too.** `AddEmail` registers all email parts, so a test needs one call.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A sent email is recorded also when the app is told to stop**
- **Found during:** Task 1
- **Issue:** with the stop signal on the last update, an email that had gone stayed claimed and went out again.
- **Fix:** the updates after a send are not cancelled with the pass.
- **Committed in:** `ae7ef81`, `adc1cb1` (test in `e57c591`)

**2. [Rule 2 - Missing critical] A sender that ignores the cancel signal**
- **Found during:** Task 1
- **Issue:** the cancel signal alone does not stop a sender that does not listen. One such send would hold up every email.
- **Fix:** the pass stops waiting after the 8 seconds.
- **Committed in:** `ae7ef81` (test in `e57c591`)

**3. One final log line has no error type**
- **Found during:** Task 2
- **Issue:** when the app stopped during the last try, there is no error to name.
- **Fix:** that line says that the app stopped, with the row, kind, account id and tries.
- **Committed in:** `adc1cb1`

**Total deviations:** 3 (2 missing checks, 1 wording that the plan did not cover).
**Impact on plan:** all truths are met. All within the plan's files.

## Issues Encountered

- The fault of B-150 did not show. The text "log file has been disposed" is not in the output of the full run.

## Not covered

- The race runs two hosts in one process, not two programs. The database decides in both cases.
- The 8 seconds were moved on the test clock. They were not waited for.
- When the database fails right after a send, the row stays claimed and goes out again after 2 minutes. This is "at least once" (B-146). No test forces it.
- **MAIL-03 and SEC-10 stay open and unticked.** Plans 04-12 and 04-13 share MAIL-03. The `ready-ids` check calls SEC-10 ready, because plan 04-15 does not list it in its header. That plan still has to show that a real mail error leaves nothing private in the log, so SEC-10 was not ticked.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plans 04-12 and 04-13 can build on the signatures above.
- Plan 04-15 still waits for the answer to B-139.
- Nothing new was added to the backlog.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The ten new source and test files are there, and all six task commits are on this branch.
