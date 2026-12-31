---
phase: 04-roles-data-audit-writer-and-email
plan: "08"
subsystem: testing
tags: [mailpit, email, test-support, xunit, shared-pc]
status: complete
created: "2026-12-31T02:28:10-06:00"
updated: "2026-12-31T02:29:11-06:00"

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plan 04-05: Mailpit 1.35.1 in the ignored tools/bin folder, and the CI step that installs it"
provides:
  - TestInbox, a fake mail server for one test class, which starts empty and stops again
  - Reading of a received email (subject, sender, receiver, plain text, HTML) and emptying the inbox
affects: [04-15]

actuals:
  tokens: 5960
  tasks: 2
  commits: 4

commits: 4
plan_head_before: 447a4aacc2ffe25dbde2e2acd8632408c96e52a8
plan_head_after: 993180fab285c3d39cb2b0ceca47f587e4e45e43

tech-stack:
  added: []
  patterns:
    - "A test program is used only after it repeats something that only this start gave it"
    - "On Windows a started program is put in a job, so it ends with the test run"

key-files:
  created:
    - OLMCP.Server.Tests/Support/TestInbox.cs
    - OLMCP.Server.Tests/Shared/Email/TestInboxTests.cs
  modified: []

key-decisions:
  - "Each start gives Mailpit a random label and size limit, and both ports must repeat them"
  - "A Windows job ends Mailpit when the test run is ended by force"
  - "The test namespace is OLMCP.Server.Tests.Email, like the other folders under Shared"

patterns-established:
  - "Later mail tests use IClassFixture<TestInbox> and call ClearAsync first"

requirements-completed: []

coverage:
  - id: D1
    description: "A test starts a fake mail server on this machine only, sends to it, reads the email back and empties it"
    requirement: MAIL-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/TestInboxTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only the program that the test started is used and stopped, also when a port is taken or the test fails"
    requirement: MAIL-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/TestInboxTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A missing or broken inbox is a clear failure, and no test is skipped"
    requirement: MAIL-04
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Email/TestInboxTests.cs"
        status: pass
    human_judgment: false
  - id: D4
    description: "The inbox tests pass on the Linux machine of CI"
    requirement: MAIL-04
    verification: []
    human_judgment: true
    rationale: "CI runs only after a push, and nobody pushes while the owner is away (D-430)."

duration: 10min
completed: 2026-12-31
---

# Phase 4 Plan 08: A test inbox for the tests Summary

**Tests can now start a fake mail server of their own, read what was sent to it and stop it again, and nothing is left running, also after a failed or forced stop.**

*Created: 2026-12-31T02:28:10-06:00 · Updated: 2026-12-31T02:29:11-06:00*

## Performance

- **Duration:** about 10 minutes
- **Tasks:** 2 of 2
- **Files:** 2 new, both in the test project. Nothing in `OLMCP.Server` changed

## Accomplishments

- `TestInbox` starts the Mailpit from `tools/bin` on two free ports of this machine only. It never uses a fixed port.
- Each start has an empty inbox, kept in a temporary folder of its own that is deleted at the end.
- No Mailpit setting of the machine reaches the program. Such a setting could pass email on.
- A port that another program holds is left alone, and other ports are tried, three times at most.
- A missing program says `bash tools/get-tools.sh mailpit`. The test fails. It is not skipped.

## What later plans use

In `OLMCP.Server.Tests/Support`, namespace `OLMCP.Server.Tests.Support`:

```csharp
public sealed record InboxAddress(string Name, string Address);
public sealed record InboxSummary(string Id, string Subject);
public sealed record InboxEmail(
    string MessageId, InboxAddress From, IReadOnlyList<InboxAddress> To, string Subject, string Text, string Html);

public sealed class TestInbox : IAsyncLifetime
{
    public const string Host = "127.0.0.1";
    public int Port { get; }                                  // the mail port
    public Task<IReadOnlyList<InboxSummary>> MessagesAsync();
    public Task<InboxEmail> MessageAsync(string id);
    public Task ClearAsync();
    public ValueTask InitializeAsync();
    public ValueTask DisposeAsync();

    // For its own tests
    internal int WebPort { get; }
    internal int ProcessId { get; }
    internal long SizeLimit { get; }
    internal string Folder { get; }
    internal bool EndsWithTheTestRun { get; }
    internal Func<int> PickPort { get; init; }
    internal string ProgramPath { get; init; }
    internal IReadOnlyDictionary<string, string> Variables { get; init; }
    internal static int FreePort();
    internal static Task<bool> AnnouncesAsync(int port, long sizeLimit);
}
```

How to use it:

- For a class: `IClassFixture<TestInbox>`. The tests of one class share it, so call `ClearAsync` first.
- For one test: `await using var inbox = new TestInbox(); await inbox.InitializeAsync();`
- Mail settings: `Mail:Host` = `TestInbox.Host`, `Mail:Port` = `inbox.Port`, `Mail:Security` = `none`, and a `Mail:From` under `example.test`. A run as Production also needs `Mail:LiveSite` = `yes`.
- The inbox offers no TLS and asks for no sign-in.
- `Text` and `Html` come back with two-character line ends.
- Email headers are not read yet. Plan 04-15 can add a call for them if it needs one. It must not print them, because they hold the name of the machine.

## Task Commits

1. **Task 1: Start, read and stop the inbox**: `2413d81` (test), `8263e35` (feat)
2. **Task 2: What can go wrong with it**: `eb6dace` (test), `993180f` (fix)

## Verification

| Command | Result |
|---------|--------|
| `get-tools.sh mailpit` and then `server-tests.mjs --filter-class "*TestInboxTests" --minimum-expected-tests 5` | exit 0, total 15, failed 0 |
| `server-tests.mjs --filter-class "*TestInboxTests" --minimum-expected-tests 8` | exit 0, total 15, failed 0 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 917, passed 917, failed 0, skipped 0 |
| `coverage.mjs` on that run | exit 0, lines 1883 of 1901 (99.05%), branches 545 of 578 (94.29%) |
| `dotnet format --verify-no-changes`, test project | exit 0 |
| `dotnet build -c Release` of the test project, not incremental | 0 warnings, 0 errors |
| Commit hook on every commit | passed |

The busy check before the full run listed nothing. The whole output is in `TestResults/04-08-full.log`, outside git.

## Nothing is left behind

After each of these, no Mailpit process was left:

| Case | How it was seen |
|------|-----------------|
| Passing runs, also the full suite | Process count 0, and no `olmcp-inbox-` folder in the temporary folder |
| Failing runs: 2, 1 and 4 failed tests | Process count 0 |
| A test that fails while it uses the inbox | A test holds the process and checks that it has ended and that the folder is gone |
| A run ended by force, with 1 and with 2 inboxes running | Only the test program was ended, by its id. Both times, 0 of its Mailpit processes were still running |

The forced stop was done by hand with a script outside git. **Before the fix, 1 of 1 stayed alive.** I ended it by its handle.

No Mailpit process was running before this plan began.

A forced stop still leaves the `olmcp-inbox-` folder in the temporary folder, with made-up test email in it. I removed the three that my runs left.

## Test-first record

| Task | Seen failing | `tdd-red-evidence` |
|------|--------------|--------------------|
| 1 | total 10, failed 10. The stand-in started no program | `RED_EVIDENCE_OK` |
| 2 | total 15, failed 4, the four new ones | `RED_EVIDENCE_OK` |

The records are in `.gsd/tdd-evidence/04-08/`, outside git.

The stand-in of task 1 fails for a plain reason: nothing listens. So two checks of the guard were also removed on purpose and put back:

| Removed | Result |
|---------|--------|
| The whole check that both ports are its own | 2 of 10 failed: the taken web port, and the three tries |
| Only the check of the mail port | 1 of 11 failed: the test of that check |

The taken mail port test passed without the check, because Mailpit usually ends before the helper hears from it. The check guards a gap of a few milliseconds, so it has its own test.

The test for a stray setting uses one that moves the web address. The helper of task 1 already removed such settings, so the stand-in of task 2 added the given variables after that step. It failed on that, and the fix moves them before it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A taken port could hand the test another program's inbox**
- **Found during:** Task 1
- **Issue:** `/readyz` is answered by whatever program holds the web port. The helper could then read and empty an inbox that it did not start, which the plan forbids.
- **Fix:** each start passes `--label` and `--max-message-size` with random values. The web port must repeat the label, and the mail port must announce the size. Only the greeting is sent to find out.
- **Committed in:** `8263e35`

**2. [Rule 2 - Missing critical] A run ended by force left Mailpit running**
- **Found during:** Task 2
- **Issue:** no clean up code runs then. The shared PC must not keep programs of this project.
- **Fix:** on Windows the program is put in a job that Windows ends with the test run. It uses four calls of Windows and no package. CI runs Linux, where the machine is thrown away after the run.
- **Committed in:** `993180f` (test in `eb6dace`)

**3. [Rule 3 - Blocking] The namespace in the plan's folder does not build**
- **Issue:** `...Tests.Shared.Email` fails the analyzer rule CA1716.
- **Fix:** `OLMCP.Server.Tests.Email`. The folder is as planned.

**Total deviations:** 3 auto-fixed. **More tests than listed:** 15 instead of 8.

## Issues Encountered

- A probe script of mine, outside the project, waited forever on its first run. I ended it and its one Mailpit by their ids.
- A safety check of the tool refused one clean up command for scratch files. It was not needed, so it was not run.
- The fault of B-150 did not show. The text "disposed" is not in the output of the full run.

## Not proven

- **CI has not run these tests.** Nobody pushes while the owner is away (D-430). The Linux side of the helper has never run.
- That the program looks nothing up on the network rests on its options. No test watches the network.
- MAIL-04 stays open: plans 04-13 and 04-15 share it.

## Backlog

No new number. B-141 (the dev command) is still open, and nothing here settles it. B-139 (MailKit) is still open, and no package was added.

## Known Stubs

None.

## Threat Flags

None. The helper is test code only and listens on this machine only.

## TDD Gate Compliance

Each task has its `test(04-08)` commit before its `feat` or `fix` commit.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The three files exist, and all four task commits are on this branch.
