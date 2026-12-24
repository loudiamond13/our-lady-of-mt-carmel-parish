---
phase: 02-extra-gates
plan: "07"
subsystem: testing
tags: [ci, gate, performance, size-budgets, lighthouse]
created: "2026-12-24T15:06:00-06:00"
updated: "2026-12-24T15:06:00-06:00"

requires: []
provides:
  - "`size-budgets.mjs` fails a first load over 150 KB public or 250 KB admin, compressed (TEST-07, D-151)"
  - "`lighthouse-scores.mjs` judges five Lighthouse reports (TEST-07, D-120, D-150)"
affects: [02-18, 02-23]

actuals:
  tokens: 7246
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 16078f8f4846ba9e2b8eaa7162b866e9bf6fb76b
plan_head_after: 9b7c60862a36bb662a2cdd4e7c4d852202434cf6

tech-stack:
  added: []
  patterns:
    - "A size is printed rounded up and a score rounded down, so a miss never prints as the limit"

key-files:
  created:
    - tools/gates/size-budgets.mjs
    - tools/gates/size-budgets.test.mjs
    - tools/gates/lighthouse-scores.mjs
    - tools/gates/lighthouse-scores.test.mjs
  modified: []

key-decisions:
  - "TEST-07: a named admin entry that is not in the manifest, or a manifest of an unknown shape, ends the size check with 2"
  - "TEST-07: every .json file in the report folder counts as a report, in any letter case, and any runtimeError ends the score check with 2"

patterns-established:
  - "A test that runs a gate passes its own environment, so it never writes to the real run page in CI"

requirements-completed: []

coverage:
  - id: D1
    description: "A first load over 150000 bytes public or 250000 bytes admin fails, and a missing part is never a pass"
    requirement: TEST-07
    verification:
      - kind: unit
        ref: "tools/gates/size-budgets.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The middle performance score under 90, or any other score under its limit in one run, fails, and a missing, broken or extra report is never a pass"
    requirement: TEST-07
    verification:
      - kind: unit
        ref: "tools/gates/lighthouse-scores.test.mjs"
        status: pass
    human_judgment: false

duration: 5min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 07: Size budgets and Lighthouse scores Summary

**Two new gates hold the performance limits of TEST-07: the compressed first-load JavaScript from the built web folder, and the scores of five Lighthouse reports. No workflow runs them yet.**

## Performance

- **Duration:** about 5 min
- **Started:** 2026-12-24T15:00:03-06:00
- **Completed:** 2026-12-24T15:05:15-06:00
- **Tasks:** 2
- **Files:** 4 new

## Accomplishments

- The size check takes the list of files from the report build and their bytes from the web folder.
- A part shared by two others counts once, parts that import each other do not loop, and parts that load later do not count.
- An admin page with no named entry, and any entry that is not named, is a finding.
- The score check takes the middle of five runs for performance, and holds the other scores in every run.
- The score table also goes to the run page. No other part of a report is printed.

## Task Commits

1. **Task 1: Size of the first load** - `767a1c2` (test), `55af3ca` (feat)
2. **Task 2: Five Lighthouse reports** - `73e9e89` (test), `9b7c608` (feat)

## TDD Gate Compliance

Each `test` commit comes before its `feat` commit. Each test commit holds empty exports, so the tests fail on their assertions and not on a missing file.

| Task | RED | Evidence check | GREEN |
|---|---|---|---|
| 1 | 22 tests, 21 failed. The one that passed checks that no admin entry is named | `RED_EVIDENCE_OK` | 22 of 22 passed |
| 2 | 15 tests, 15 failed | `RED_EVIDENCE_OK` | 16 of 16 passed |

The 16th test of Task 2 came with the `feat` commit. It was seen to fail with its guard taken out, then pass with it back.

No refactor commit was needed.

## Checks

| Check | Result |
|---|---|
| `node --test "tools/gates/size-budgets.test.mjs"` | 22 tests, 22 passed, 0 skipped |
| `node --test "tools/gates/lighthouse-scores.test.mjs"` | 16 tests, 16 passed, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | 417 tests, 417 passed, 0 failed, 0 skipped |
| Prettier check of the four files (width 120, single quotes) | All use the code style |

The size check was also run once on a real build. Both builds went to a temporary folder outside the repo, the second one with `--manifest`, and no config file was changed.

```
public (index.html): 67.9 KB of first-load JavaScript, limit 150 KB, files: 1
```

Vite's own line for the same file says 68.54 kB compressed. The gate uses the gzip of Node at its default level.

The score check was tried on sample reports only. Lighthouse is not installed yet.

## Decisions Made

- **An unknown shape is never a pass.** The plan lists the exit 2 cases of the size check. A manifest of an unknown shape and a named admin entry that is missing also end with 2.
- **Report files.** A file ending in `.JSON` counts too, so an extra report cannot hide behind capital letters.
- **Run page errors.** If the score table cannot be written, the check ends with 2 and prints the error code only, because the message holds the full path.

The owner has not ruled on any of these. None changes a limit of TEST-07.

## Deviations from Plan

None - plan executed as written.

## Not covered

These are stricter rules that were not built. Each needs a yes before it is added.

- A script that the shipped `index.html` loads by itself, such as one placed in `public`, is not in the manifest and is not counted. A later rule could compare the script tags with the counted files.
- The score check does not read whether a run was a mobile run. TEST-07 says mobile, and Lighthouse uses mobile by default.

For the phase that builds the admin portal: if the portal becomes a part that loads later inside the public app, and not its own page, naming it as `adminEntry` may not count the shared public files. Check this then.

## Issues Encountered

None.

## Known Stubs

None. `adminEntry` is null on purpose, because there is no admin page yet.

## User Setup Required

None.

## Next Phase Readiness

- Plan 18 adds the report build and puts the size check into CI.
- Plan 23 installs Lighthouse, runs it five times and puts the score check into CI.
- TEST-07 stays open in `REQUIREMENTS.md`. Plans 18 and 23 also cover it.

## Self-Check: PASSED
