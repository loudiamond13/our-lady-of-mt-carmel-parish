---
phase: 02-extra-gates
plan: "17"
subsystem: testing
tags: [ci, skipped-tests, playwright, vitest, node-test, flaky]
status: complete
created: "2026-12-24T16:59:28-06:00"
updated: "2026-12-24T16:59:28-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The jobs `web` and `browser` in `ci.yml` (plan 02-13) and the script test set (plan 02-04)"
provides:
  - "A second reporter that fails the script tests on a skipped or still-to-do test, or when no test ran"
  - "A check of the Vitest and Playwright reports"
  - "One second try for a browser test in CI, named on the run page"
affects: [02-18, 02-24]

actuals:
  tokens: 4845
  tasks: 3
  commits: 8
commits: 8
plan_head_before: 477a0c1823271af02b5d7094840dc3bd8859c138
plan_head_after: 0b0bdb39bfdd5dc2f9ecd1f2d94a28cf89b3a387

tech-stack:
  added: []
  patterns:
    - "A test set is judged by its own report, so a green exit code alone is not enough"

key-files:
  created:
    - tools/gates/no-skips.mjs
    - tools/gates/no-skips.test.mjs
    - tools/gates/client-reports.mjs
    - tools/gates/client-reports.test.mjs
  modified:
    - .github/workflows/ci.yml
    - olmcp.client/playwright.config.ts
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The reporter does not count the entry that Node adds for a file with no test, so such a run has no test"
  - "A browser test passed its second try only when the last try passed. A skip on the second try is a finding, though Playwright calls it flaky"

patterns-established:
  - "Prove a report check on a real report too, not only on a made-up one"

requirements-completed: []

coverage:
  - id: D1
    description: "A skipped or still-to-do script test fails the run, and so does a run with no test"
    requirement: "CI-02"
    verification:
      - kind: unit
        ref: "node --test tools/gates/no-skips.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "A skipped or still-to-do client or browser test fails the check of its report"
    requirement: "CI-02"
    verification:
      - kind: unit
        ref: "node --test tools/gates/client-reports.test.mjs"
        status: pass
      - kind: manual_procedural
        ref: "real Vitest and Playwright runs with a temporary skipped test end the check with 1"
        status: pass
    human_judgment: false
  - id: D3
    description: "In CI a failed browser test is tried once more and, when it passes, is named. On the PC it fails at once"
    requirement: "CI-02"
    verification:
      - kind: manual_procedural
        ref: "proof runs on the PC with CI=true and without it"
        status: pass
    human_judgment: false
  - id: D4
    description: "CI on GitHub runs the new steps and shows the list on the run page"
    requirement: "CI-02"
    verification: []
    human_judgment: true
    rationale: "Nothing is pushed, so only a later CI run can show this"

duration: 15min
completed: 2026-12-24
---

# Phase 02 Plan 17: No skipped tests, and one second try Summary

**A skipped or still-to-do test now fails each test set, and a browser test that passes only on its second try in CI is named on the run page.**

## Performance

- **Duration:** about 15 minutes
- **Completed:** 2026-12-24T22:59:28Z
- **Tasks:** 3 of 3
- **Files:** 4 new, 3 changed

## Accomplishments

- `no-skips.mjs` is the second reporter of the script tests. It names each test or group that did not run, and fails when no test ran.
- `client-reports.mjs` reads the Vitest report in `web` and the Playwright report in `browser`.
- `playwright.config.ts` tries a failed test once more when `CI` is set, and writes `TestResults/playwright.json`. `forbidOnly` stays. `failOnFlakyTests` is not set (D-131).
- The server tests already failed on a skip, so all four test sets now do (threat T-02-46).
- Titles on the run page are quoted and in a code span that they cannot leave (threat T-02-47).

## Task Commits

1. **Task 1: A skipped script test fails** - `0abb8da` (test), `36444b4` (feat)
2. **Task 2: Read the client and browser reports** - `068b3fe` (test), `3a927bc` (feat)
3. **Task 3: Second try in CI, and both checks** - `2ac2486` (test), `a73cb1e` (test), `a46083b` (fix), `0b0bdb3` (ci)

## TDD Gate Compliance

Each failing test commit comes before its code commit.

| Step | RED run | `tdd-red-evidence` | GREEN run |
|---|---|---|---|
| Task 1 | 16 tests, 13 failed | `RED_EVIDENCE_OK` | 16 of 16 |
| Task 2 | 27 tests, 25 failed | `RED_EVIDENCE_OK` | 27 of 27 |
| Task 3 | 39 tests, 4 failed | `RED_EVIDENCE_OK` for the target run alone | 39 of 39 |
| Fix | 27 tests, 1 failed | `RED_EVIDENCE_OK` | 27 of 27 |

- For tasks 1 and 2 the red run used a stub that does nothing, so the tests failed on their assertions and not on a missing file. The stubs were not committed.
- For task 3 the checker refused the report of the whole file (`invalid_record`), because of a "Skipped lines" line in a long difference. The target test was run alone and that record passed.
- The `ci` commit is not named `feat`, as the plan asks.
- No unit test covers the `retries` and `reporter` settings. The proof runs cover them.

## Proof runs

Each used a temporary browser test in `olmcp.client/e2e`, with `CI=true` set only on that command. The test is gone, and `git status --short olmcp.client/e2e` is empty.

| Run | Temporary test | Browser run | Check | Seen |
|---|---|---|---|---|
| A | fails once, then passes | exit 0, 14 passed, 2 flaky | exit 0 | both projects named, also in the run page file |
| B | `test.skip` | exit 0, 14 passed, 2 skipped | exit 1 | `skipped browser tests: 2` |
| C | fails, then skips itself | exit 0, 2 flaky | exit 1 | `did not pass on its second try` |
| D | fails both times | exit 1 | exit 1 | `failed browser tests: 2` |
| E | as A, but without `CI` | exit 1, no second try | exit 1 | `failed browser tests: 2` |

The run page file of run A:

```
Browser tests that passed only on the second try:

- project `"desktop"`, title `"temporary proof of the second try"`
- project `"phone"`, title `"temporary proof of the second try"`

Add each one to the backlog.
```

A temporary client test file was also run through Vitest and then removed. `test.skip`, `context.skip()`, `test.todo` and `describe.skip` each ended the check with 1. An empty `describe.todo` group ended it with 0 (see Open questions).

## Checks run

On the committed code:

- `node --test` on `tools/**/*.test.mjs` with both reporters: exit 0, tests 793, pass 793, skipped 0, nothing on the error output.
- `node --test tools/gates/no-skips.test.mjs`: 16 of 16. `client-reports.test.mjs`: 27 of 27.
- `node --test tools/gates/workflow-content.test.mjs && node tools/gates/workflow-rules.mjs`: 39 of 39, exit 0.
- `npm --prefix olmcp.client run e2e && node tools/gates/client-reports.mjs playwright TestResults/playwright.json`: 14 passed, exit 0.
- `npm --prefix olmcp.client run typecheck`, `lint` and `format:check`: exit 0.
- The new client test command of `ci.yml`: 19 passed, and the check of its report ended with 0.
- `client-layout.mjs` and `licenses.mjs`: exit 0.
- The commit hook and both secret scans passed on each commit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A browser test that failed and then skipped itself passed the check**
- **Found during:** Task 3, extra proof run
- **Issue:** `test.skip()` on the second try also makes "skipped" the expected result, so the last try matched it. The unit test used a shape that Playwright does not write.
- **Fix:** A skip is never a pass. The unit test now has the real shape.
- **Files modified:** `tools/gates/client-reports.mjs`, `tools/gates/client-reports.test.mjs`
- **Commits:** `a73cb1e`, `a46083b`

**Total:** 1 fixed. No package was added and no rule was loosened.

## Wording added

The plan gives the line "Add each one to the backlog." Two other texts are new: the heading "Browser tests that passed only on the second try:" and the short finding messages of the check.

## Open questions for the owner

1. **A flaky test in a run that also has a failed test.** The check step does not run after a failed browser step, so the flaky test shows in the log only, not on the run page. The run is red, so nothing can merge.
   - A (recommended): add `if: ${{ !cancelled() }}` to the browser check step, so the run page always names it.
   - B: leave it.
2. **An empty `describe.todo` group in the client tests passes.** The plan's rule reads three test counts, and this group has no test.
   - A (recommended): also fail on a pending group (`numPendingTestSuites` over 0).
   - B: leave it.
3. **A script test file with no test, or one that stops early, is not noticed** while other files run tests.
   - A (recommended): the reporter fails and names such a file.
   - B: leave it. Only a run with no test at all fails, as the plan says.

## Notes

- `hygiene.yml` runs `project-settings.test.mjs` without the reporter and was not changed. A skip in it would still be seen: it takes a change to a `.mjs` file, which is never a docs run, and `web` then runs that file with the reporter. The file has no skip today.
- `test.fail()` and `test.fails` (a test that is expected to fail) count as tests that ran. D-84 does not name them.
- Nothing stops a later change from setting `retries` to 2.
- A flaky test must still be copied into the backlog by hand (D-131).

## Not proven yet

Nothing is pushed, so only CI can show these:

- The new steps of `web` and `browser` on Linux, with Node 24.24.0.
- The list on the run page of GitHub.
- `actionlint` and `zizmor` have not read the changed workflow. They are not on this PC.

## Issues Encountered

None beyond the deviation.

## User Setup Required

None.

## Next Phase Readiness

A new test set must also fail on a skip. CI-02 stays open, because later plans also cover it.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*

## Self-Check: PASSED

The four new files are present, and the eight commits are on this branch.
