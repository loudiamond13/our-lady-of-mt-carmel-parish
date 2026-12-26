---
phase: 02-extra-gates
plan: "36"
subsystem: testing
tags: [vitest, console, health-check, sql-error, review-outcomes]
requires:
  - phase: 02-extra-gates
    provides: "The fixes of the reviews and of the first full run (Plans 29 to 35)"
provides:
  - "The console of the client tests is watched from load until the last component is taken away (D-108)"
  - "A test that fails when the shared console check is off"
  - "The health check logs the SQL error number also when the error comes with the answer (D-103)"
  - "A written outcome for all 38 findings"
affects: [02-26, 02-27, phase-3]
actuals:
  tokens: 4300
  tasks: 3
  commits: 7
commits: 7
plan_head_before: d9c725bfc01f6f2441a8439f05b8e6ca20a1fdd4
plan_head_after: b06e8c6d3e628e6c6a758d2456643087b7e15804
tech-stack:
  added: []
  patterns:
    - "One console watch for a whole test file, renewed after each check"
key-files:
  created:
    - olmcp.client/test/setup.test.ts
  modified:
    - olmcp.client/test/setup.ts
    - olmcp.client/test/console-rule.ts
    - olmcp.client/test/console-rule.test.ts
    - OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs
    - OLMCP.Server.Tests/Health/HealthTests.cs
    - OLMCP.Server.Tests/Support/FakeSqlServer.cs
key-decisions:
  - "No new ruling was needed. No console message is allowed by name or by text (D-108)"
  - "setup.ts loads the render library after the watch starts, so what React writes while it loads is seen"
requirements-completed: []
coverage:
  - id: D1
    description: "A console message fails the client tests while a file loads, in a test, between two tests and while the last component is taken away"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "olmcp.client/test/setup.test.ts and olmcp.client/test/console-rule.test.ts"
        status: pass
      - kind: manual_procedural
        ref: "Try by hand: a component that writes while the last one is taken away gives a red run"
        status: pass
    human_judgment: false
  - id: D2
    description: "The log of the health check names SqlException and the number, and nothing else about the error"
    requirement: CI-02
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Health/HealthTests.cs#AnErrorThatComesWithTheAnswerIsLoggedByItsNumber"
        status: pass
    human_judgment: false
  - id: D3
    description: "All 38 findings have a written outcome, and the open question is in STATE.md and ROADMAP.md"
    verification:
      - kind: manual_procedural
        ref: "Table below, checked against the summaries of Plans 29 to 35, the commits and the review reports"
        status: pass
    human_judgment: false
duration: 17min
completed: 2026-12-25
status: complete
created: "2026-12-25T21:19:30-06:00"
updated: "2026-12-25T21:19:30-06:00"
---

# Phase 2 Plan 36: The console check, the health log and the outcome of every finding Summary

**The client tests now fail on a console message from the load of a file to its last clean-up, the health check logs the real SQL error number, and all 38 findings have a written outcome**

## Performance

- **Duration:** about 17 min after the reading
- **Started:** 2026-12-26T03:00:55Z
- **Completed:** 2026-12-26T03:18:47Z
- **Tasks:** 3
- **Code files:** 7

## Accomplishments

- `setup.ts` starts to watch when it loads. A new watch starts after each check, and the last component is taken away while the console is still watched.
- `setup.test.ts` turns red when the shared check is off.
- When the database answers the question with an error, the log says `SqlException, number N`. Before, the error was hidden behind a cancellation or behind "did not answer".
- The test with late questions now counts that all ten were late.

## Task Commits

1. **Task 1: The console is watched from the first line to the last**
   - `890c216` test(02-36): expect the console to be watched outside a test
   - `ef3c8f4` fix(02-36): watch the console while files load and at the end
   - `f3fde36` test(02-36): expect a kept console function to be watched
   - `7568a40` fix(02-36): keep watching a console function that was kept earlier
2. **Task 2: The log names the real database error**
   - `01f2f3f` test(02-36): expect the number of an error that comes with the answer
   - `7ed16d2` fix(02-36): log the real error of the database check
3. **Task 3: Everything runs once, and every finding has an outcome**
   - `b06e8c6` docs(02-36): record the open questions of the review

## TDD Gate Compliance

Each test commit comes before its fix. Each red run was seen before the code, and `tdd-red-evidence` answered `RED_EVIDENCE_OK` for each. The records are outside git.

| Red run | Target test | Why it failed |
|---|---|---|
| Task 1: 4 of 21 failed | a message written while the file loads fails its first test | `Expect test to fail`: nothing watched there |
| Task 1: 1 of 18 failed | a kept console function still reaches the watch that is on | the check passed |
| Task 2: 2 of 26 failed | an error that comes with the answer is logged by its number | no log entry named the number |

The first red commit of Task 1 holds a stand-in for the new helper `keepWatching` that did only what `setup.ts` did before. So its two tests failed on an assertion and not on a missing name.

Both rows of the theory failed before the change:

```
failed ...AnErrorThatComesWithTheAnswerIsLoggedByItsNumber(number: 5120)
  Expected: 2
  Actual:   0
failed ...AnErrorThatComesWithTheAnswerIsLoggedByItsNumber(number: 233)
  Expected: 2
  Actual:   0
```

## Tries by hand

All were undone. `git diff` showed no change of theirs afterwards.

| Try | Result |
|---|---|
| A temporary component writes in the clean-up of an effect, in the last test of a file | Red: `console.log: planted while taken away`, `Test Files 1 failed (1)` |
| The line `setupFiles` taken out | Red: `Tests 3 failed \| 23 passed (26)`, the three expected failures of `setup.test.ts`. The line is back |
| The interceptor of the late questions taken out | Red in both rows: `Expected: 10`, `Actual: 0` |

The two client tries ran again on the final code.

## Five runs of the client tests

On the code of `ef3c8f4`, five in a row: `Test Files 4 passed (4)`, `Tests 22 passed | 3 expected fail (25)`, each time.

On the final code, five in a row: `Test Files 4 passed (4)`, `Tests 23 passed | 3 expected fail (26)`, each time.

No run caught a line of the test runner, and Vite named no new package. One more run without the Vite cache was green too. So `vite.config.ts` did not change.

## Checks

The commands of the plan:

| Command | Last lines |
|---|---|
| `node --test "tools/**/*.test.mjs"` | `tests 1246`, `pass 1246`, `fail 0`, `skipped 0` |
| `workflow-rules.mjs`, `client-layout.mjs`, `hidden-files.mjs --history` | exit 0, no finding. Run again after the last code commit |
| `node tools/server-tests.mjs` | `total: 216`, `failed: 0`, `succeeded: 216`, `skipped: 0` |
| `npm --prefix olmcp.client run test:coverage` | `Tests 23 passed \| 3 expected fail (26)`, lines 100% (6/6), branches 100% (2/2) |
| `grep -c "R3-IN-03"` on STATE.md and ROADMAP.md | 1 in each |

The other commands of the CI jobs `web` and `server` that run on this PC, all with exit 0:

| Command | Result |
|---|---|
| `licenses.mjs`, also with `--installed` | 172 installed packages compared, only the known exception |
| `package-age.mjs` | `checked 361 packages: 0 failed, 1 excepted` |
| `npm audit` | `found 0 vulnerabilities` |
| `typecheck`, `lint`, `format:check` | no warning |
| `client-reports.mjs vitest` | no finding |
| `build`, `build:report`, `size-budgets.mjs` | first load 67.9 KB, limit 150 KB |
| locked restore, `runtime-packs.mjs`, `nuget-licenses.mjs` | `checked 3 runtime packs: 0 findings` |
| Release build of the server tests | `0 Warning(s)`, `0 Error(s)` |
| `dotnet format --verify-no-changes`, both projects | no change needed |
| Server tests with coverage, skips fail | `total: 214`, `succeeded: 214`, `skipped: 0` |
| The report of a left test database | `succeeded: 1` |
| `coverage.mjs` | lines 98.99% (limit 90%), branches 87.09% (limit 85%) |

The client coverage and report commands ran on the final code. The other `web` commands ran before `f3fde36` and `7568a40`, which change only two test files. `typecheck`, `lint` and `format:check` ran again after them.

Not run here: the browser tests, Lighthouse, ZAP, CodeQL and the history scans of `hygiene`. They run on GitHub in Plan 26.

Nothing was pushed. `tools/accepted-findings.json` is still `[]`.

## Outcome of every finding

R1 to R4 are the four review reports. They stay outside git, and so do their details.

| Finding | Ruling | Outcome | Commits |
|---------|--------|---------|---------|
| R1-CR-01 | D-208 | Fixed in Plan 30, Task 1 | `a1d65b4`, `aeeb6d7` |
| R1-WR-01 | D-209 | Fixed in Plan 30, Task 2 | `840c3f1`, `43175b8` |
| R1-WR-02 | D-210 | Fixed in Plan 31, Task 1 | `e44156c`, `2c35df7`, `e14bc5b` |
| R1-IN-01 | None needed | Fixed in Plan 30, Task 3 | `5d66d95`, `24b4d99` |
| R1-IN-02 | D-214, built in Plan 02-31 Task 4 | It would add a new reason to refuse a merge, so the owner decides. The owner said yes on 2026-12-25 (D-214) | `9c64e95`, `d504b74` |
| R1-IN-03 | D-211 | Fixed in Plan 31, Task 2 | `d992ca5`, `6703413`, `929c905` |
| R1-IN-04 | None needed | Fixed in Plan 31, Task 3 | `2a9efb8`, `1e5d3ef` |
| R1-IN-05 | None needed | Fixed in Plan 30, Task 3 | `5d66d95`, `24b4d99` |
| R2-WR-01 | D-205 | Fixed in Plan 32, Task 1 | `dd88d60`, `a944c37` |
| R2-WR-02 | D-205 | Fixed in Plan 33, Tasks 1 and 2, and Plan 32, Task 2 | `faf52a4`, `9bbcd7e`, `32acf48`, `96055a0`, `b47a388`, `6113097` |
| R2-WR-03 | D-206 | Fixed in Plan 32, Task 3 | `fa7b324`, `6ff480f` |
| R2-IN-01 | D-205 | Fixed in Plan 32, Task 2 | `b47a388`, `6113097` |
| R2-IN-02 | D-177 | Prepared in Plan 32, Task 3. Settled in Plan 26 with the first real answer | `fa7b324`, `6ff480f` |
| R2-IN-03 | D-213 | No change: the owner accepted the risk | none |
| R3-CR-01 | D-207 | Fixed in Plan 34, Tasks 1 and 2 | `4b6cb17`, `cbade42`, `f005fe8`, `5d27810` |
| R3-WR-01 | None needed | Fixed in Plan 34, Task 3 | `ef9fa97`, `f915fa2` |
| R3-WR-02 | D-207 | Fixed in Plan 34, Task 2 | `f005fe8`, `5d27810` |
| R3-WR-03 | None needed | Fixed in Plan 35, Tasks 1 and 2 | `19095fd`, `865bcb8`, `cdd906d`, `81e4a16` |
| R3-IN-01 | None needed | Fixed in Plan 35, Task 1 | `19095fd`, `865bcb8` |
| R3-IN-02 | None needed | Fixed in Plan 34, Task 3 | `ef9fa97`, `f915fa2` |
| R3-IN-03 | Open | Deferred to Phase 3, the first one that loads a page on demand. Recorded in STATE.md and in Phase 3 of ROADMAP.md by Task 3 | `b06e8c6` |
| R3-IN-04 | None needed | Fixed in Plan 34, Task 3 | `ef9fa97`, `f915fa2` |
| R4-CR-01 | D-108 | Fixed in Plan 36, Task 1 | `890c216`, `ef3c8f4`, `f3fde36`, `7568a40` |
| R4-WR-01 | D-108 | Fixed in Plan 36, Task 1 | `890c216`, `ef3c8f4` |
| R4-IN-01 | D-103 | Fixed in Plan 36, Task 2 | `01f2f3f`, `7ed16d2` |
| R4-IN-02 | None needed | Fixed in Plan 36, Task 2 | `01f2f3f` |
| CodeQL 1: `tools/gates/licenses.mjs` | D-203 | Fixed in Plan 29, Task 1 | `a5b8092`, `b72718b` |
| CodeQL 2: `tools/gates/notices.mjs` | D-203 | Fixed in Plan 29, Task 1 | `a5b8092`, `b72718b` |
| CodeQL 3: `tools/gates/runtime-packs.mjs` | D-203 | Fixed in Plan 29, Task 1 | `a5b8092`, `b72718b` |
| CodeQL 4: `tools/merge/merge-rules.mjs`, the comments | D-203 | Fixed in Plan 29, Task 2 | `7eb85d0`, `55c838a` |
| CodeQL 5: `tools/merge/merge-rules.mjs`, the end of a comment | D-203 | Fixed in Plan 29, Task 2 | `7eb85d0`, `55c838a` |
| CodeQL 6 and 7: `tools/merge/merge-pull-request.test.mjs` | D-203 | Fixed in Plan 29, Task 2 | `55c838a` |
| CodeQL 8: `tools/hooks/pre-commit.test.mjs` | D-203 | Fixed in Plan 29, Task 3 | `35af2ee` |
| CodeQL 9: `tools/gates/scan-text.test.mjs` | D-203 | Fixed in Plan 29, Task 3 | `35af2ee` |
| CodeQL 10: `tools/gates/package-content.test.mjs` | D-203 | Fixed in Plan 29, Task 3 | `35af2ee` |
| CodeQL 11: `tools/gates/dependency-review.test.mjs` | D-203 | Fixed in Plan 29, Task 3 | `35af2ee` |
| CodeQL 12: `tools/gates/package-age.test.mjs` | D-203 | Fixed in Plan 29, Task 3, without making the test weaker | `35af2ee` |

CodeQL cannot run on the PC. The next full run on GitHub proves these fixes, in Plan 26. If it still reports one, the owner is asked again (D-203).

D-212 and D-213 need no code. They go into the security report of the phase.

## Decisions Made

No ruling was needed. R1-IN-02 already has its ruling (D-214), so STATE.md has no line that waits for the owner on it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A console function kept from earlier lost its messages**
- **Found during:** Task 3, while the table was checked against the report of R4-CR-01
- **Issue:** The watch now covers the load of a file, when code can keep a copy of a console function. A later message through such a copy was dropped.
- **Fix:** Each silent function hands its message to the newest watch.
- **Files modified:** olmcp.client/test/console-rule.ts, olmcp.client/test/console-rule.test.ts
- **Committed in:** `f3fde36`, `7568a40`

**2. [Rule 2 - Missing critical] The render library is loaded after the watch starts**
- **Found during:** Task 1
- **Issue:** A plain import in `setup.ts` loads React before the first line of the file runs, so before the watch.
- **Fix:** `setup.ts` loads `vitest-browser-react` with `await import` after the watch started.
- **Committed in:** `ef3c8f4`

**3. The error of the fake server holds a made-up server name**
- The action asks for an empty server name. The behavior list asks that a made-up server name is nowhere in the log. The packet holds one, so the test can look for it.
- **Committed in:** `01f2f3f`

**4. More checks than the five of the plan**
- The other commands of the CI jobs ran too, because the plan wants the complete checks green before a push.

---

**Total deviations:** 1 bug, 1 missing piece, 2 small choices.
**Impact on plan:** No rule and no test is looser. No package was added or changed.

## Issues Encountered

- No test failed by chance, so no flaky test is recorded.
- The first server build left a compiler server running. It was stopped by its process id. No process of these runs is left.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- The branch is ready for Plan 26, which pushes it.
- The one open question of the reviews is R3-IN-03, for Phase 3.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*

## Self-Check: PASSED

The created and changed files exist, and every commit id of this summary is in the history of HEAD.
