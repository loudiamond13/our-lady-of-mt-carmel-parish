---
phase: 04-roles-data-audit-writer-and-email
plan: "03"
subsystem: infra
tags: [serilog, logging, privacy, regex, xunit]
created: "2026-12-31T01:30:24-06:00"
updated: "2026-12-31T01:30:24-06:00"

requires:
  - phase: 01-core-gates
    provides: SafeSink, the log files and their tests
provides:
  - PrivateText, the rules for what is private in a text, in one place
  - SafeSink cleans every value, message text and error of every log entry
  - Mail errors written as type, numbers and stack, known by namespace
affects: [04-11, 04-15, phase-05-sign-in]

actuals:
  tokens: 9096
  tasks: 2
  commits: 7

commits: 7
plan_head_before: f42b952d65c33b0df34037f39ac421bd4d07a64e
plan_head_after: a0b8c9d60a7b14485dfca53a8b2c6d2f0e6e4cb0

tech-stack:
  added: []
  patterns:
    - "Every log entry passes through PrivateText in SafeSink"
    - "Mail library errors are known by namespace as text, so no package is named"
    - "Patterns on text a visitor can choose use RegexOptions.NonBacktracking"

key-files:
  created:
    - OLMCP.Server/Shared/Logging/PrivateText.cs
    - OLMCP.Server.Tests/Unit/Shared/Logging/PrivateTextTests.cs
    - OLMCP.Server.Tests/Support/PlantedMailErrors.cs
  modified:
    - OLMCP.Server/Shared/Logging/SafeSink.cs
    - OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs

key-decisions:
  - "Provisional (B-148): a long token in a request path stays. An email address there is removed"
  - "Only the exact names StatusCode, ErrorCode and ExitCode are let through, so SmtpStatusCode is removed"
  - "The link rule covers any scheme, so otpauth links are covered too"
  - "A mail error keeps its StatusCode and ErrorCode numbers, read by name"
  - "ActionId stays readable, only when it has the shape of an id"

patterns-established:
  - "The cleaning is a safety net. Private values are still never logged"
  - "A log value is built anew only when the cleaning changed something in it"

requirements-completed: []

coverage:
  - id: D1
    description: "Addresses, link tails, long tokens, six-digit texts and private names are found in a text"
    requirement: SEC-10
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Logging/PrivateTextTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "None of the planted private values is in a written log file, and mail errors lose their messages"
    requirement: SEC-10
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A long token in a request path stays in the log"
    requirement: SEC-10
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs#ARequestPathLosesAnAddressAndKeepsALongToken"
        status: pass
    human_judgment: true
    rationale: "This is the provisional answer to B-148. Only the owner can settle it."

duration: 18min
completed: 2026-12-31
status: complete
---

# Phase 4 Plan 03: Log cleaning Summary

**Every log entry now loses email addresses, link tails, long tokens, six-digit texts, private fields and mail error messages before it is written.**

*Created: 2026-12-31T01:30:24-06:00 · Updated: 2026-12-31T01:30:24-06:00*

## Performance

- **Duration:** about 18 min
- **Started:** 2026-12-31T07:12:02Z
- **Completed:** 2026-12-31T07:30:24Z
- **Tasks:** 2 of 2
- **Code files changed:** 5

## Accomplishments

- `PrivateText` holds the rules: `Clean`, `CleanAddresses`, `IsCode`, `IsPrivateName`.
- `SafeSink` applies them to values at every depth (lists, maps, map keys, objects), to the message text and to errors.
- An ordinary error with nothing private in it reaches the log as the same object.
- A mail error is written as type, numbers and stack. No mail package is in the repo.
- A full test run was read for harmless values that got lost. Only `ActionId` was, and it stays now.

## What a cleaned entry looks like

Planted values only. The logged call had an address, a link with a token, a try number and a row id:

```json
{"@mt":"Could not send {Email} with {Link}, try {Tries} of row {RowId}","@l":"Error","@x":"System.InvalidOperationException: Send to [removed] failed.","Email":"[removed]","Link":"[removed]","Tries":2,"RowId":"01234567-89ab-cdef-0123-456789abcdef"}
```

Three harmless lines from the same real file, shortened:

```json
{"@t":"2026-12-31T07:27:20.1077119Z","@mt":"The app started.","SourceContext":"OLMCP.Server.Shared.Hosting.HostReport"}
{"@t":"2026-12-31T07:27:22.7255713Z","@mt":"{Method} {Path} answered {Status} in {ElapsedMs} ms","Method":"GET","Path":"/health","Status":503,"ElapsedMs":2076.9}
{"@t":"2026-12-31T07:27:22.7960103Z","@mt":"{Method} {Path} answered {Status} in {ElapsedMs} ms","Method":"GET","Path":"/api/v1/nothing/[removed]","Status":404,"ElapsedMs":3.7}
```

## Test-first record

| Step | Seen failing | `tdd-red-evidence` |
|---|---|---|
| Task 1 | total 65, failed 32. The stand-in returned every text unchanged | `RED_EVIDENCE_OK` |
| Task 2 | total 28, failed 6. The planted values were written as they were | `RED_EVIDENCE_OK` |
| Mail numbers | total 1, failed 1. The message was written and no number | not run through the classifier |
| Action id | total 1, failed 1. "The id of the action is gone." | not run through the classifier |

In each, the target test ran and failed on its assertion for the planned behavior. The records are in `.gsd/tdd-evidence/04-03/`, outside git. Two new tests passed from the start on purpose, as guards: a clean error stays whole, and numbers, times and typed ids stay.

## Task Commits

1. **Task 1: What is private in a text**
   - `07c923f` test(04-03): expect private parts of a text to be found
   - `0796e2a` feat(04-03): find addresses, links, codes and tokens in a text
2. **Task 2: Every log entry passes through the rules**
   - `f6995c0` test(04-03): expect no address, code, link or token in the log file
   - `d635610` test(04-03): expect a mail error to keep its numbers
   - `a065bb0` fix(04-03): keep addresses, codes, links and tokens out of the logs
   - `f9c15aa` test(04-03): expect the id of an action to stay readable
   - `a0b8c9d` fix(04-03): keep the id of an action readable in the logs

## Verification

| Command | Result |
|---|---|
| `server-tests.mjs --filter-class "*PrivateTextTests" --minimum-expected-tests 20` | exit 0, total 65, passed 65, failed 0, skipped 0 |
| `server-tests.mjs --filter-class "*LogSafetyTests" --filter-class "*PrivateTextTests" --minimum-expected-tests 40` | exit 0, total 95, passed 95, failed 0, skipped 0 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 690, passed 690, failed 0, skipped 0 |
| `tools/gates/coverage.mjs` on that run | exit 0, lines 1180 of 1194 (98.82%), branches 362 of 392 (92.34%) |
| `dotnet format ... --verify-no-changes` for both projects | exit 0 |
| `dotnet build` of the test project | 0 warnings, 0 errors |

The whole output of the full run is in `TestResults/04-03-full.log`, outside git. The busy check before it showed no listener on our ports and no test or build process. `LogSafetyTests.cs` only gained tests and helpers: no older assertion changed.

## Decisions Made

- The pattern generator cannot build a pattern that does not backtrack. As the plan says, the patterns are static read-only `Regex` fields.
- The private-name exceptions are the three exact names, not every name that ends with them. It is the stricter reading.
- A link keeps what stands before its `?` or `#`. The sign itself goes with the rest.
- Keys of a map count as names. Two keys that clean to the same text are numbered, so the entry is not lost.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] One very long row took about 4 seconds to clean**
- **Found during:** Task 1
- **Issue:** a bare single-class loop without backtracking is slow the first time it runs over a million characters. The first timing limit of 5 seconds let it pass.
- **Fix:** the class is grouped, which brings it to under 0.1 seconds. The test limit is now 2 seconds.
- **Committed in:** `0796e2a`

**2. [Rule 2 - Missing] Numbers of a mail error**
- **Found during:** Task 2
- **Issue:** the plan's truths say a mail error keeps its numbers. The task text says type and stack only.
- **Fix:** `StatusCode` and `ErrorCode` are written when they are numbers. They name nobody.
- **Committed in:** `d635610`, `a065bb0`

**3. [Rule 2 - Missing] A mail error logged only as a value kept its message**
- **Found during:** Task 2
- **Issue:** with no error attached to the entry, nothing told the filter that the printed text was a mail error.
- **Fix:** a value that shows the type name of a mail error is removed, as a database error is today.
- **Committed in:** `a065bb0`

**4. [Rule 1 - Bug] The id of the action was removed from entries**
- **Found during:** Task 2, reading a full run
- **Fix:** `ActionId` stays when it has the shape of an id.
- **Committed in:** `f9c15aa`, `a0b8c9d`

**5. One of my new tests was wrong**
- **Found during:** Task 2
- **Issue:** with more than six values, the .NET log generator writes `{@Item}` as text and not as an object.
- **Fix:** the object is logged by its own short call. The limit this shows is B-152.
- **Committed in:** `a065bb0`

---

**Total deviations:** 5 (2 bugs, 2 missing pieces, 1 test correction)
**Impact on plan:** all within the plan's files. No package added, no scope added.

## Not covered

- A private value inside an object that is written as one piece of text is found by its shape only (B-152).
- A short password inside a sentence cannot be seen by its shape, as the plan assumes.
- A mail or database error message passed on as plain text, with no error attached and no type name in it, is cleaned by shape only.
- A long token in a request path stays (provisional, B-148).
- SEC-10 is shared with plans 04-11 and 04-15, so it is not marked complete.

## Issues Encountered

- The fault of B-150 did not show in the two full runs of this plan (689 and 690 tests). The text "log file has been disposed" is in neither output. Nothing new is known about it.
- The first of those runs had a temporary probe in the filter that noted every changed entry. It was taken out before any commit. A throwaway test that wrote one real log file was also deleted.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- The queue (04-11) and the mail sender (04-15) can log errors without an address or a message of the mail library reaching the file.
- New log fields whose names end in password, code, token, secret, link or email are removed. A field such as a permission code needs another name to stay readable.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The three new files exist and the seven commits are in the history.
