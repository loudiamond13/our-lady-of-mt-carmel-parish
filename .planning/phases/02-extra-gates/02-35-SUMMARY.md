---
phase: 02-extra-gates
plan: "35"
subsystem: testing
tags: [node, signals, lighthouse, runner-scripts, node-test]
created: "2026-12-25T20:15:00-06:00"
updated: "2026-12-25T20:15:00-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The helper that runs a scan while the published app is up, and the Lighthouse script"
provides:
  - "`with-app.mjs` stops its app at SIGINT, SIGTERM or SIGHUP and ends with 70"
  - "`with-app.mjs` asks the address a second time right before it starts the app"
  - "`run-lighthouse.mjs` stops its running measurement at the same signals and ends with 2"
affects: ["02-26", "02-27"]

actuals:
  tokens: 5521
  tasks: 2
  commits: 4

commits: 4
plan_head_before: bf0954dcafe089571a496bc407bd4a7f91befe8b
plan_head_after: 81e4a16a57db101e3a1f4ae397fe03a530dff759

tech-stack:
  added: []
  patterns:
    - "A runner script takes its stop signals as a part, so tests send them through an event emitter on every system"

key-files:
  created: []
  modified:
    - tools/with-app.mjs
    - tools/with-app.test.mjs
    - tools/run-lighthouse.mjs
    - tools/run-lighthouse.test.mjs

key-decisions:
  - "After a stop signal the helper names only the signal, not what failed because of it"
  - "The measurement is asked to stop, never forced. The browser launcher uses that ask to end its browser"

requirements-completed: []

coverage:
  - id: D1
    description: "A stopped helper stops its app, removes its folder and ends with 70. A running command ends by itself (D-189)"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "node --test tools/with-app.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The address is asked again right before the start, and a taken address starts nothing"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "node --test tools/with-app.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A stopped Lighthouse script stops its measurement, starts no further one and ends with 2"
    requirement: "TEST-07"
    verification:
      - kind: unit
        ref: "node --test tools/run-lighthouse.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "On Windows the browser ends with a stopped measurement"
    requirement: "TEST-07"
    verification:
      - kind: manual_procedural
        ref: "One-off run of the real Lighthouse through runNode: 13 browser processes while running, 0 ten seconds after"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-25
status: complete
---

# Phase 2 Plan 35: The runner scripts stop what they started Summary

**At a stop signal the helper stops its app and the Lighthouse script stops its measurement, neither one ends with 0, and the address is checked again right before the start**

## Performance

- **Duration:** about 8 min after the reading
- **Started:** 2026-12-26T02:07:18Z
- **Completed:** 2026-12-26T02:14:38Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- `tools/with-app.mjs` listens to SIGINT, SIGTERM and SIGHUP from its start. It stops the app once, removes its temporary folder, closes the log and ends with 70. It prints `with-app: stopped by <signal>`.
- A signal before the start means no app. A signal while it waits for the page means no command. A command that already runs ends by itself (D-189).
- A signal that arrives while the app is being stopped after a good command also ends with 70.
- The address is asked twice: first of all, and again after the certificate, right before the start.
- `runNode` in `tools/run-lighthouse.mjs` stops its own program at the same signals and answers null, also when the program ends with 0. The script then says `run N ended with a signal` and ends with 2.

## Task Commits

1. **Task 1: The app stops with the helper, and the address is checked at the last moment** - `19095fd` (test), `865bcb8` (fix)
2. **Task 2: A stopped Lighthouse script leaves no measurement behind** - `cdd906d` (test), `81e4a16` (fix)

## TDD Gate Compliance

Each test commit comes before its fix commit. Both red runs were real assertion failures, checked with `tdd-red-evidence`.

| Task | Red run | Target test | Why it failed | Verdict |
|---|---|---|---|---|
| 1 | 17 of 46 failed | SIGINT while the command runs stops the app once, lets the command end, and ends with 70 | it ended with 0 | `RED_EVIDENCE_OK` |
| 2 | 6 of 25 failed | SIGTERM ends a running program, and the answer is null | the program ran to its end and answered 0 | `RED_EVIDENCE_OK` |

One more check for Task 2: with the forced null taken out for a moment, the test "also when the program ends with 0" failed with 0. So it really tests that case.

## Checks

- `node --test "tools/with-app.test.mjs"`: 46 pass, 0 fail, 0 skipped.
- `node --test "tools/run-lighthouse.test.mjs" "tools/with-app.test.mjs"`: 71 pass, 0 fail, 0 skipped.
- All tool tests as CI runs them, `"tools/**/*.test.mjs"`: 1117 pass, 0 fail, 0 skipped.
- `node tools/gates/workflow-rules.mjs`: exit 0.
- The commit hook found no leak and no secret in each commit.

**Nothing left running.** After the last test run I counted node, browser and .NET processes whose command line names a test or check folder or one of the two scripts: 0. After the check by hand there was also no listener on port 7218 or 7219.

## Check by hand: the browser on Windows

The busy check ran first: no listener on the project ports, and only idle editor helpers.

A script in the scratch folder served one plain page on a port that the system picked. It ran the real Lighthouse with the installed Chromium through `runNode`, with its own temp folder set only for the started process. It sent SIGTERM through its own emitter once the browser ran and had asked for the page.

| Moment | Result |
|---|---|
| While the measurement ran | 13 browser processes of this run found by their temp folder |
| Answer of `runNode` | null |
| Exit code the script would give | 2 |
| Ten seconds after the end | 0 processes of this run left |

**The browser ended with the measurement.** Nothing had to be stopped by hand. The script and its folder are deleted.

One thing did stay: the profile folder of the browser (about 1.4 MB) in the temp folder of that run.

## Decisions Made

- After a stop signal only the signal is named. A message such as "the app ended early" would be wrong, because the helper stopped it itself.
- The measurement is asked to stop and is not forced after a wait. On Linux the browser runs apart from the script, and the ask is what lets the launcher end it.

## Deviations from Plan

The plan said to check for a signal after the command on the same path as "the app ended before the command did". The last check now sits around the whole run instead. So it also covers a signal that arrives while the app is being stopped at the end. There is one more check after the wait for the page.

One test more than the behavior list for each script: without a stand-in, each script listens to its own process.

## Known Stubs

None.

## Issues Encountered

None.

## Limits

- The tests send the signals through an event emitter. No real Ctrl+C and no real `kill` was sent to either script.
- A process that is ended by force gets no signal, so it can clean up nothing.

## Open Points for the Owner

Both are in `deferred-items.md`.

- **The browser folder that stays.** It happens only when a Lighthouse run is stopped. Options: (a) leave it, recommended, because it is small, sits in the temp folder and no program stays behind; (b) let the script give Lighthouse its own temp folder and remove it at the end.
- **Closing a terminal on Linux** might leave the browser running. This comes from reading the launcher code and was not tried. Options: (a) leave it, recommended, because CI machines are thrown away; (b) plan a fix and a check on Linux.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 30 is next.
- No package was added or changed. Nothing was pushed.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*

## Self-Check: PASSED

The summary, the four changed files and the four commits were found.
