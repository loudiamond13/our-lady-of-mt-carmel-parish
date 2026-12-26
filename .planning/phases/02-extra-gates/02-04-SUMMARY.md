---
phase: 02-extra-gates
plan: "04"
subsystem: testing
tags: [vitest, browser-mode, console, layout-gate, stylesheet]
created: "2026-12-24T14:33:17-06:00"
updated: "2026-12-24T14:33:17-06:00"

requires:
  - phase: 01-core-gates
    provides: The client tests in a real browser and the client layout gate
provides:
  - A client test that writes to the console fails, with no setup in the test file
  - A style file outside `olmcp.client/src` is refused
affects: [client tests, ci, later client screens]

actuals:
  tokens: 3312
  tasks: 3
  commits: 5
commits: 5
plan_head_before: ae61ce281c4a038b2d140f5b49603d7bb37555fc
plan_head_after: d5db285dd34dd1e8f778cbe28533ae71c032c2f2

tech-stack:
  added: []
  patterns:
    - "One Vitest setup file holds a rule for every client test"
    - "Shared test helpers live in olmcp.client/test, with their own tests beside them"

key-files:
  created:
    - olmcp.client/test/console-rule.ts
    - olmcp.client/test/console-rule.test.ts
    - olmcp.client/test/setup.ts
  modified:
    - olmcp.client/vite.config.ts
    - olmcp.client/tsconfig.json
    - olmcp.client/src/App.test.tsx
    - olmcp.client/src/main.test.tsx
    - tools/gates/client-layout.mjs
    - tools/gates/client-layout.test.mjs

key-decisions:
  - "D-108: console.createTask and console.timeStamp are not watched, because they put nothing in the console. There is no list of allowed messages"
  - "D-108: the rule swaps the console functions itself, so vi.restoreAllMocks cannot switch it off"

patterns-established:
  - "A client test file sets up no console spy of its own"

requirements-completed: [CI-02]

coverage:
  - id: D1
    description: "A client test that writes a console message fails, and the error names the method and the text"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "olmcp.client/test/console-rule.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "A style file outside olmcp.client/src is refused"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "tools/gates/client-layout.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/gates/client-layout.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Two console functions that write nothing are left unwatched"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "olmcp.client/test/console-rule.test.ts#console.timeStamp and console.createTask write no message, so they are left alone"
        status: pass
    human_judgment: true
    rationale: "The plan says every console function. The owner may want to confirm this reading of D-108"

duration: 8min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 04: Quiet console and one stylesheet folder Summary

**Any console message now fails a client test through one shared setup file, and the layout gate refuses a style file anywhere outside `src`.**

## Performance

- **Duration:** about 8 min
- **Started:** 2026-12-24T14:25:00-06:00
- **Completed:** 2026-12-24T14:33:17-06:00
- **Tasks:** 3
- **Files:** 3 new, 6 changed

## Accomplishments

- The client console part of D-108 is closed. Before, two test files watched `error` and `warn`. Now every client test is watched.
- The style file part of D-108 is closed. The gate reads the whole client folder.

## Task Commits

1. **Task 1: One console rule for every client test** - `256fc1d` (test), `207c5fe` (feat)
2. **Task 2: Use the shared rule in the two test files** - `877c68c` (test)
3. **Task 3: No style file outside src** - `6da98ce` (test), `d5db285` (feat)

## TDD Gate Compliance

Both test-first tasks have a `test` commit before their `feat` commit.

| Task | RED | Evidence check | GREEN |
|---|---|---|---|
| 1 | 18 tests, 6 passed, 12 failed against an empty `watchConsole()` | `RED_EVIDENCE_OK` | 19 of 19 passed |
| 3 | 19 tests, 16 passed, 3 failed: no finding outside `src` | `RED_EVIDENCE_OK` | 19 of 19 passed |

In both, the target test ran and failed on its planned check, not on a load or type error. The 6 that passed in Task 1 were the 4 old client tests and the 2 "writes nothing" cases.

The test for the two unwatched functions came after the RED commit. It was seen to fail with both functions watched, and it is in `207c5fe`.

## Planted failures

All were temporary, and none was staged.

| Planted | Result |
|---|---|
| `console.info('planted info')` in `src/App.tsx` | Both tests of `App.test.tsx` failed: `console.info: planted info` |
| New `src/planted.test.tsx` that only logs | Failed: `console.log: planted log` |
| New `src/planted.test.tsx` that renders a list without keys | Failed: `console.error: Each child in a list should have a unique "key" prop.` |

`git status --short` afterwards showed neither `src/App.tsx` nor `src/planted.test.tsx`.

## Checks

| Check | Result |
|---|---|
| `npm --prefix olmcp.client run test:coverage` | 3 files, 19 tests passed. Lines 100% (6/6), branches 100% (2/2). Nothing from `test/` is counted |
| `typecheck`, `lint`, `format:check` | Exit 0, no warning |
| `node --test "tools/gates/client-layout.test.mjs"` | 19 tests, 19 passed, 0 skipped |
| `node tools/gates/client-layout.mjs` | Exit 0, also with the `coverage` folder present |
| `node --test "tools/**/*.test.mjs"` | 321 tests, 321 passed, 0 failed, 0 skipped |

The end-to-end tests and the server tests were not run. This plan changes nothing they read.

## Decisions Made

- `console.createTask` and `console.timeStamp` stay as they are. React's development build calls both while it renders. A probe in the test browser showed that neither puts anything in the console, while `console.log` does.
- The rule puts plain silent functions on `console` instead of `vi.spyOn`, so `vi.restoreAllMocks()` in a test cannot remove it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Watching every console function failed tests that wrote nothing**
- **Found during:** Task 1
- **Issue:** The plan says to watch each function of `console`. Done that way, 3 of the 4 client tests failed on React's `timeStamp` and `createTask` calls.
- **Fix:** Those two names are skipped. Every other function is still taken from the console itself.
- **Files:** `olmcp.client/test/console-rule.ts`, `olmcp.client/test/console-rule.test.ts`
- **Commit:** `207c5fe`

### Smaller differences

- The RED commit of Task 1 also holds an empty `watchConsole()`. Without it the tests would fail on a missing file, which proves nothing.
- `console.assert` counts for any first value that does not hold, such as `undefined`, not only `false`. The browser writes a message for all of them.

## What the rule does not see

- A message written while a test file loads, in `beforeAll` or `afterAll`, or after its test has ended.
- A message the browser writes by itself, without a `console` call from the page.
- A test that replaces a console function with its own silent one.

The end-to-end tests watch the real page.

## Issues Encountered

None open.

## User Setup Required

None.

## Next Phase Readiness

- CI-02 stays open in `REQUIREMENTS.md`. Later plans of this phase share it.
- One thing for the owner to confirm: the two unwatched console functions.

## Self-Check: PASSED

The new files and the summary exist. The five commits are on the branch. The planted files and lines are gone.
