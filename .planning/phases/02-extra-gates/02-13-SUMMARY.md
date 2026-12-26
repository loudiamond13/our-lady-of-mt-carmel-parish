---
phase: 02-extra-gates
plan: "13"
subsystem: infra
tags: [ci, github-actions, draft, docs-mode, dotnet-format, playwright]
status: complete
created: "2026-12-24T16:21:45-06:00"
updated: "2026-12-24T16:21:45-06:00"

requires:
  - phase: 02-extra-gates
    provides: "`tools/gates/ci-mode.mjs` and `tools/gates/gate-result.mjs` (plan 02-05)"
provides:
  - "`ci.yml` runs a draft, docs or full mode, decided by the job `mode`"
  - "A job `browser` for the browser tests, in full mode only"
  - "A C# format check in `server`, and the template test in `hygiene`"
affects: [02-17, 02-18, 02-19, 02-20, 02-23, 02-24, 02-27]

actuals:
  tokens: 9174
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 5b6442bd6771791325683563e7e5554734c6f4e3
plan_head_after: 4b1a69258921689a0c15d2d39776b714920e598b

tech-stack:
  added: []
  patterns:
    - "Each job names the modes it runs in, so an empty mode runs nothing"
    - "A job that `gate result` must wait for is added to its `needs` list and to the expected content in the test"

key-files:
  created: []
  modified:
    - .github/workflows/ci.yml
    - .github/workflows/hygiene.yml
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "No formatting commit was made: the committed C# files already pass with the LF newline that CI has"
  - "The split-line row of the refused changes now uses the scan loop of hygiene.yml, because ci.yml has no shell loop left"

patterns-established:
  - "CI logic stays in tested scripts. A workflow step only starts them, with event values in `env`"

requirements-completed: []

coverage:
  - id: D1
    description: "`ci.yml` has the job `mode`, a condition on each other job, and a gate that waits for all of them and decides by the mode"
    requirement: "CI-05"
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/gates/workflow-rules.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The browser tests run in a job of their own, and no step of the old web job is lost"
    requirement: "CI-02"
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "C# code that is not formatted fails the server job"
    requirement: "CI-02"
    verification:
      - kind: manual_procedural
        ref: "two added spaces in Program.cs make dotnet format exit 2"
        status: pass
    human_judgment: true
    rationale: "The step has not run on Linux. On this PC the server command also exits 2 on clean files (see Open questions)"
  - id: D4
    description: "GitHub runs the three modes as the workflow says"
    requirement: "CI-05"
    verification: []
    human_judgment: true
    rationale: "Nothing is pushed. Plan 02-24 proves the draft mode and plan 02-27 the docs mode"

duration: 11min
completed: 2026-12-24
---

# Phase 02 Plan 13: CI modes, browser job and format check Summary

**CI now picks a draft, docs or full mode, runs the browser tests in their own job and checks the C# format.**

## Performance

- **Duration:** about 11 minutes
- **Started:** 2026-12-24T22:10:42Z
- **Completed:** 2026-12-24T22:21:45Z
- **Tasks:** 3 of 3
- **Files modified:** 3

## Accomplishments

- The new job `mode` runs `ci-mode.mjs`. `server` and `web` run in `full` and `draft`. `browser` and `published-app` run in `full` only.
- `gate result` keeps its name. It now waits for `mode` too, and runs `gate-result.mjs` with the mode and every result. It has `contents: read`, because it now checks out the code.
- `server` checks the format of both C# projects after the build.
- `hygiene` runs the template test, so a docs run checks it too.

## The old `web` job against the new `web` and `browser`

All 21 steps were compared by script, with the commit before this plan. None is missing and none is new.

| Old step | Now in |
|---|---|
| 1 checkout, 2 setup-dotnet, 3 setup-node | `web` and `browser` |
| 4 get the two scanners, 5 script tests | `web` |
| 6 `licenses.mjs`, 7 `package-age.mjs` | `web` and `browser` |
| 8 `client-layout.mjs` | `web` |
| 9 `npm ci`, 10 `licenses.mjs --installed` | `web` and `browser` |
| 11 `npm audit`, 12 typecheck, 13 lint, 14 format check | `web` |
| 15 install Chromium | `web` and `browser` |
| 16 client tests with coverage | `web` |
| 17 `npm run build` | `web` and `browser` |
| 18 server restore, 19 server build, 20 certificate, 21 `npm run e2e` | `browser` |

Settings:

- `RestoreLockedMode` moved from `web` to `browser`.
- `PLAYWRIGHT_SKIP_BROWSER_GC` is in both.
- `TZ: America/New_York` is new for the browser tests, as the plan says.
- In a draft, the server project is still built and restored in locked mode by `server`, through the test project.

## Task Commits

1. **Task 1: The mode job and the new gate** - `e20bad7` (test), `b92b9ac` (ci)
2. **Task 2: The browser tests get their own job** - `9453d22` (test), `dfeb368` (ci)
3. **Task 3: C# format check and the template test** - `7fa7244` (test), `4b1a692` (ci)

## TDD Gate Compliance

Each task has its failing test commit before the workflow commit. The plan asks for `ci` titles, so no commit is named `feat` or `fix`.

| Task | RED run | Checked by `tdd-red-evidence` | GREEN run |
|---|---|---|---|
| 1 | 36 tests, 6 failed | `RED_EVIDENCE_OK` for one new row | 81 of 81 passed |
| 2 | 36 tests, 2 failed | `RED_EVIDENCE_OK` for one changed row | 102 of 102 passed |
| 3 | 36 tests, 1 failed | not accepted, see below | 51 of 51 passed |

The checker cannot read the report of the main test. Node writes "... Skipped lines" in a long difference, and the checker stops there. It also rejects Node's JUnit layout. So tasks 1 and 2 were checked on a row test. Task 3 has no row test and is not marked as a TDD task. Its report showed the two format lines missing from `server`.

## Checks run

- `node --test "tools/**/*.test.mjs"`: tests 615, pass 615, fail 0, skipped 0.
- `node tools/gates/workflow-rules.mjs`: exit 0.
- `node tools/gates/licenses.mjs`: exit 0.
- `dotnet format OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --verify-no-changes --no-restore`: exit 0.
- `dotnet format OLMCP.Server/OLMCP.Server.csproj --verify-no-changes --no-restore`: **exit 2 on this PC**.
- The same two commands on an LF copy of the committed files, with the newline set to LF as on Linux: exit 0 and exit 0.
- `gate-result.mjs` with made-up results: full with all jobs green and docs with skipped jobs end with 0. Draft, an empty mode and a skipped job in a full run end with 1.
- The commit hook and both secret scans passed on each commit.

## The failed run with two spaces

Two spaces were added before `var builder` in `OLMCP.Server/Program.cs`, then removed. `git status --short` no longer lists the file.

On the working tree, exit 2. The two `SafeSink.cs` lines are the ones that fail on this PC without any change:

```
OLMCP.Server\Program.cs(11,54): error WHITESPACE: Fix whitespace formatting. Replace 4 characters with '\r\n\r\n'.
OLMCP.Server\Shared\Logging\SafeSink.cs(48,27): error WHITESPACE: ...
OLMCP.Server\Shared\Logging\SafeSink.cs(49,74): error WHITESPACE: ...
```

On the LF copy with the LF newline, exit 2, and exit 0 again after the undo:

```
OLMCP.Server\Program.cs(13,1): error WHITESPACE: Fix whitespace formatting. Delete 2 characters.
```

## Deviations from Plan

### 1. No `style` commit, and one check fails on this PC

- **Found during:** Task 3
- **Issue:** `dotnet format` reported `SafeSink.cs` lines 48 and 49. The file is committed with LF endings. Without an `end_of_line` setting, Windows wants CRLF at those two places.
- **What was done:** `dotnet format` put in two CRLF endings. Git stores them as LF, so there was nothing to commit. The file was restored with `git checkout`. No setting was added, because the plan does not ask for one.
- **Effect:** CI runs on Linux, so it should pass. The plan's local check of the server project stays at exit 2.

### 2. One row of the refused changes moved

- **Found during:** Task 1
- **Issue:** "A line split in two" used the old shell loop of `ci.yml`, which is gone.
- **What was done:** The row now splits the scan loop of `hygiene.yml`, so the protection stays.

**Impact:** No rule in `tools/gates/` was loosened. No package was added.

## Open questions for the owner

1. **The format check on this PC.**
   - A (recommended): add an `.editorconfig` that sets LF for C# files and leaves the migrations alone. Tried on a copy: both projects exit 0, also with CRLF migrations.

     ```
     root = true

     [*.cs]
     end_of_line = lf

     [OLMCP.Server/Data/Migrations/*.cs]
     generated_code = true
     end_of_line = unset
     ```

   - B: leave it. Only CI can then be trusted for the server project.
2. **The template in a docs run.** `tools/merge/merge-rules.test.mjs` also reads the pull request template, and compares its seven lines word for word. A docs run does not run it. So a new wording could pass and merge, then turn `main` red, and the merge script would refuse new pull requests.
   - A (recommended): add that file to the same step in `hygiene.yml`, and to its expected content.
   - B: leave it, and accept that it shows after the merge.

## Not proven yet

Nothing is pushed, so only CI can show these:

- The three modes on GitHub, and a red `gate result` on a draft.
- The list of changed files from the merge commit with `fetch-depth: 2`.
- The `browser` job on a clean machine, also with the new time zone.
- The format check on Linux. It was only imitated on this PC.
- `actionlint` and `zizmor` have not read the new shape. They are not on this PC.

## Issues Encountered

None beyond the deviations.

## User Setup Required

None.

## Next Phase Readiness

Later plans add a job by putting it in `ci.yml`, in the `needs` list of `gate result` and in the expected content of the test.

CI-02 and CI-05 stay open, because later plans also cover them.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*

## Self-Check: PASSED

The three files are present, and the six commits are on this branch.
