---
phase: quick-261224-t2q
plan: "01"
subsystem: infra
tags: [ci-gates, migrations, size-budget, lighthouse, vitest, node-test, playwright, secrets]
created: "2026-12-24T21:21:59-06:00"
updated: "2026-12-24T21:22:37-06:00"

requires:
  - phase: 02-extra-gates
    provides: the migration, size, score, client report and script test gates, and the browser test job
provides:
  - an applied list that differs from the migration folder ends with 1 and names each difference
  - scripts that index.html loads by itself count in the public first load
  - a Lighthouse report that is not a mobile run ends with 2
  - an empty describe.todo group and a test file with no test are findings
  - the browser report is read after a failed test too
  - the database password is no longer in the browser test report
affects: [02-extra-gates, "plan 02-23", "plan 02-24"]

actuals:
  tokens: 9932
  tasks: 3
  commits: 10
commits: 10
plan_head_before: 0ec5857f352de126e32bbe5d19e111919f820697
plan_head_after: c5fb05d7d94d190b0974d89771abc036f6dcc9d5

tech-stack:
  added: []
  patterns:
    - "A gate that is not sure what it reads ends with 2"

key-files:
  created: []
  modified:
    - tools/gates/apply-migrations.mjs
    - tools/gates/apply-migrations.test.mjs
    - tools/gates/migration-script.mjs
    - tools/gates/size-budgets.mjs
    - tools/gates/size-budgets.test.mjs
    - tools/gates/lighthouse-scores.mjs
    - tools/gates/lighthouse-scores.test.mjs
    - tools/gates/client-reports.mjs
    - tools/gates/client-reports.test.mjs
    - tools/gates/no-skips.mjs
    - tools/gates/no-skips.test.mjs
    - tools/gates/workflow-content.test.mjs
    - .github/workflows/ci.yml
    - olmcp.client/e2e/health.spec.ts
    - olmcp.client/playwright.config.ts

key-decisions: []

requirements-completed: [CI-02, CI-03, TEST-06, TEST-07]

coverage:
  - id: D1
    description: "A migration missing on either side ends with 1 and is named (D-163)"
    requirement: "CI-03"
    verification:
      - kind: unit
        ref: "tools/gates/apply-migrations.test.mjs#a migration of the folder that is not applied, or the reverse, ends with 1 and is named"
        status: pass
    human_judgment: true
    rationale: "Proven with stand-in answers only. A real SQL Server is used first in plan 02-24."
  - id: D2
    description: "Scripts of index.html count once in the public first load (D-164)"
    requirement: "TEST-07"
    verification:
      - kind: unit
        ref: "tools/gates/size-budgets.test.mjs#every way to load a script by itself counts"
        status: pass
      - kind: other
        ref: "node tools/gates/size-budgets.mjs TestResults/client-report OLMCP.Server/wwwroot"
        status: pass
    human_judgment: false
  - id: D3
    description: "A report that is not a mobile run ends with 2 (D-164)"
    requirement: "TEST-07"
    verification:
      - kind: unit
        ref: "tools/gates/lighthouse-scores.test.mjs#a report that is not a mobile run cannot be judged, and its value is not printed"
        status: pass
    human_judgment: true
    rationale: "Lighthouse is not installed here. A real report is first read with plan 02-23."
  - id: D4
    description: "Empty test groups and empty test files are found (D-167)"
    requirement: "TEST-06"
    verification:
      - kind: unit
        ref: "tools/gates/client-reports.test.mjs#a client test group still to do is a finding"
        status: pass
      - kind: unit
        ref: "tools/gates/no-skips.test.mjs#each file with no test is named"
        status: pass
    human_judgment: false
  - id: D5
    description: "Flaky browser tests are named also after a failed test (D-167)"
    requirement: "CI-02"
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs#every workflow holds exactly the settings and steps on its list"
        status: pass
    human_judgment: true
    rationale: "That GitHub runs the step after a failed test shows only in a run on GitHub."
  - id: D6
    description: "The database password stays out of the browser test report (D-169)"
    requirement: "CI-02"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/health.spec.ts#the config hands no database setting to the report"
        status: pass
      - kind: other
        ref: "proof run with a fake password against a listener that is no database"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-24
status: complete
---

# Quick task 261224-t2q: stricter database, size, score and test checks Summary

**Four checks now refuse what they missed before, the browser report is read after a failed test, and the database password is out of the browser test report.**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-24T21:10:22-06:00
- **Completed:** 2026-12-24T21:21:59-06:00
- **Tasks:** 3 of 3
- **Files modified:** 15
- **Commits:** 10, none pushed

## Accomplishments

- D-163: the applied list is compared with the migration folder. The two SQL lines of D-144 are unchanged, and none was added.
- D-164: scripts that `index.html` loads by itself count in the public first load. A report that is not a mobile run ends with 2.
- D-167: an empty `describe.todo` group fails. A test file with no test fails and is named. The last step of the browser job runs after a failed step too.
- D-169: the connection string goes to the app through `process.env`, not through `webServer.env`.

## Task Commits

1. **Task 1: database, size and score checks**
   - `5360046` test: expect applied migrations to match the project folder
   - `df10df2` feat: compare applied migrations with the project folder
   - `efadf27` test: expect page scripts to count and other form factors to be refused
   - `34724f5` feat: count page scripts and refuse runs that are not mobile
2. **Task 2: no test drops out unseen**
   - `632790f` test: expect empty groups and empty test files to be found
   - `99e98d3` feat: find empty groups and name empty test files
   - `50d969b` test: expect the browser report to be read after a failed test
   - `096c9e7` ci: name flaky browser tests also after a failure
3. **Task 3: password out of the report**
   - `376217d` test: expect no connection string in the browser test config
   - `c5fb05d` fix: keep the database password out of the browser test report

## Proof of D-169

A fake password, a fake login and a fake database name. The server address was a listener on this PC that is no database. The script stayed in the scratch folder and printed numbers only.

| What was counted | Old config | New config |
| --- | --- | --- |
| Connections to the listener | 1 | 1 |
| Exit code of the run | 1 | 1 |
| Tests passed and failed | 14 and 4 | 16 and 2 |
| Fake password in the report | 1 | 0 |
| Fake password in the output | 0 | 0 |
| `ConnectionStrings` in the report | 7 | 0 |
| `ConnectionStrings` in the output | 2 | 0 |
| Traces unpacked, files searched | 4, 29 | 2, 19 |
| Fake password in traces and test results | 0 | 0 |
| `ConnectionStrings` in traces and test results | 10 | 0 |

- With the old config the 4 failures were the health test and the new test, each on both screen sizes. The traces held the setting name from the failure text of the new test.
- With the new config only the health test failed, once for each screen size.
- `TestResults/playwright.json` was not written by the proof.
- A missing database name, a value with `;` and `CI` without a database still stop the run. Each message names the setting and shows no value.

## Checks

| Check | Result |
| --- | --- |
| Task 1 command, four script test files | 85 tests, 85 pass, 0 fail, 0 skipped |
| Size check on the build in the repo | `public (index.html): 67.9 KB of first-load JavaScript, limit 150 KB, files: 1` |
| Task 2 command, five script test files | 202 tests, 202 pass, 0 fail, 0 skipped. Workflow rules and client report check ended with 0 |
| Task 3 command on `c5fb05d` | exit 0, typecheck, lint and format clean, `18 passed (14.2s)` |
| All script tests with the skip check | 932 tests, 932 pass, 0 fail, 0 skipped, nothing on stderr |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node tools/gates/licenses.mjs` | exit 0 |
| Commit hook and secret scan | passed on all ten commits |

The one new report file in `TestResults` was deleted. The busy check after the runs showed no listener and no process of these runs.

## TDD Gate Compliance

- Each of the five rounds has its test commit before its code commit.
- Each round has a `RED_EVIDENCE_OK` record in `.gsd/tdd-evidence/quick-261224-t2q/`, which git ignores.
- For the workflow round, the checker could not read the TAP or XML report of Node. The record was made again with a small TAP reporter in the scratch folder. It writes the real result of the run, with the error text as comment lines.

## Decisions Made

None beyond D-163, D-164, D-167 and D-169.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Security] A migration folder that cannot be read prints no full path**
- **Found during:** Task 1
- **Issue:** An error of the file system holds the full path, and the gate printed the message of any error. T-t2q-09 asks for fixed texts.
- **Fix:** The gate prints `the migration folder cannot be read (<code>)`. One test was added for it.
- **Files modified:** `tools/gates/apply-migrations.mjs`, `tools/gates/apply-migrations.test.mjs`
- **Committed in:** `5360046`, `df10df2`

**Total deviations:** 1 auto-fixed.

## Issues Encountered

- The first two proof runs stopped at the unpack step, because of a fault in the scratch script. It was fixed and the proof was run again. No tracked file was involved.
- No flaky test was seen.

## Limits

- **Migrations:** the tests use stand-in answers. The compare with a real SQL Server is not proven until plan 02-24.
- **Size:** JavaScript written inside the page and scripts that another script loads are not counted. Only `index.html` is read. The phase that builds the admin portal must name its entry and its page. A script in a comment counts, although a browser does not load it.
- **Score:** a mobile run can still have weaker slow-down settings. The script of plan 02-23 sets none, so the defaults of Lighthouse hold. A real report is not proven until then.
- **Client tests:** a group left out with `describe.skip` and no test in it does not show in the report of Vitest.
- **Script tests:** proven with the Node version on this PC. CI uses a newer one, so its events are not proven until plan 02-24.
- **Workflow:** that the step runs after a failed test is not proven until a run on GitHub. A cancelled run and a job over its time limit still skip it. `actionlint` and `zizmor` are not on this PC.
- **Where the database password can still be, after D-169:**
  - In the environment of the Playwright process, its workers, the browsers, the publish step and the app. The password was there before too, in `TestSql__Password`.
  - In the public log on GitHub: GitHub shows the `env` part of a step, so `TestSql__Password` can stand above the browser tests and the two server test steps. The settings of the database container can show there too. The value is made from the run number, new on each run, and the workflow file shows how. What the log really shows is checked in plan 02-24.
  - In the log files of the app only if it wrote it, and it logs no connection string. They are in the temp folder and are removed at the end of the run. A run that is killed can leave them there.
  - In a trace only if a page or an answer showed it. None does. The proof in Task 3 searches the traces.

## Open question for the owner

**1. A script test file that stops halfway.** D-167 covers a file with no test. While planning, a sample file stopped by itself after its first test was reported. Node then showed one passed test, no error and exit code 0. The two tests after it were gone, and nothing said so. This plan does not change that.

Options:
- **A (recommended):** also fail and name a test file that did not come to its end. Node writes a summary for each file that did, so a missing one shows it. It is a small addition to the same check.
- **B:** leave it as it is. Today no script test stops its own process, as far as the 901 tests show.

## Stricter rules thought of, not built

Both are only proposals.
- The size check does not decode `&` codes in `rel` or `as`. It could end with 2 on them, as it does for an address.
- The size check does not count a `script` with only `href`, as inline SVG can have. It could end with 2 on one.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 02-23 gives the first real Lighthouse report. Plan 02-24 proves the migration compare, the script test events on the newer Node and the browser job step on GitHub.

---
*Quick task: 261224-t2q*
*Created: 2026-12-24T21:21:59-06:00 · Updated: 2026-12-24T21:22:37-06:00*

## Self-Check: PASSED

- All 15 files named above exist and are in `git diff --name-only 0ec5857 HEAD`, which names exactly these 15.
- All ten commit ids are ancestors of `HEAD`.
- `git status --short` shows only `.planning/state.json` and the folder of this quick task.
