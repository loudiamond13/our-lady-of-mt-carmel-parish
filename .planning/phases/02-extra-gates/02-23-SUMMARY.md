---
phase: 02-extra-gates
plan: "23"
subsystem: testing
tags: [lighthouse, performance, accessibility, seo, robots, ci]
status: complete
created: "2026-12-24T21:57:52-06:00"
updated: "2026-12-24T21:57:52-06:00"

requires:
  - phase: 02-extra-gates
    provides: "`lighthouse-scores.mjs` (plan 02-07, quick task 261224-t2q), `with-app.mjs` (plan 02-21) and the approval D-172"
provides:
  - "`lighthouse` 13.8.0 as a development package"
  - "`tools/run-lighthouse.mjs`: five measured runs of one page with Playwright's Chromium"
  - "The job `lighthouse` in `ci.yml`; `package` and `gate result` wait for it"
  - "The site description of D-145 and a `robots.txt` that allows everything"
affects: [02-24, 02-25, 02-27, phase 3]

actuals:
  tokens: 15323
  tasks: 2
  commits: 6
commits: 6
plan_head_before: 313c1d366d0c78b340606bba4bb632df2de18d12
plan_head_after: 6c15f6ff1d710c8da37db5fb8e9055f56c773fc6

tech-stack:
  added: ["lighthouse 13.8.0 (development only)"]
  patterns:
    - "A measured page is started with `tools/with-app.mjs`, and the reports go to a new folder that is never uploaded"

key-files:
  created:
    - tools/run-lighthouse.mjs
    - tools/run-lighthouse.test.mjs
    - olmcp.client/public/robots.txt
  modified:
    - olmcp.client/package.json
    - olmcp.client/package-lock.json
    - olmcp.client/index.html
    - olmcp.client/e2e/home.spec.ts
    - .github/workflows/ci.yml
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The report folder must be empty, so a folder that holds anything, a subfolder too, ends with 2"
  - "The script takes exactly two arguments"
  - "The job sets `PLAYWRIGHT_SKIP_BROWSER_GC` only, and passes the locked restore to publish as `zap.yml` does"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "Five runs are made one after the other into an empty folder, and any failed run ends with 2"
    requirement: TEST-07
    verification:
      - kind: unit
        ref: "node --test tools/run-lighthouse.test.mjs (19 pass, 0 fail, 0 skipped)"
        status: pass
      - kind: manual_procedural
        ref: "with-app.mjs with run-lighthouse.mjs on the published app, exit 0, five reports"
        status: pass
    human_judgment: false
  - id: D2
    description: "The published page meets every score limit on this PC"
    requirement: TEST-07
    verification:
      - kind: manual_procedural
        ref: "node tools/gates/lighthouse-scores.mjs TestResults/lighthouse https://127.0.0.1:7218/ (exit 0)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The page has the description of D-145, and /robots.txt is plain text that allows everything"
    requirement: TEST-07
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/home.spec.ts#the page has one description, in the words of the parish"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/home.spec.ts#the robots file is plain text and allows everything"
        status: pass
    human_judgment: false
  - id: D4
    description: "`ci.yml` holds the job `lighthouse`, and the package and the gate wait for it"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs (78 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The job passes on GitHub's runner"
    requirement: CI-02
    verification: []
    human_judgment: true
    rationale: "Nothing was pushed. The job runs first in plan 02-24."

duration: 12min
completed: 2026-12-24
---

# Phase 2 Plan 23: Lighthouse Summary

**Every full run now measures the published page five times as a phone with `lighthouse` 13.8.0. On this PC all five performance scores were 100, and so were the other three scores in each run.**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-24T21:45:30-06:00
- **Completed:** 2026-12-24T21:57:52-06:00
- **Tasks:** 2 (Task 1, the owner's check, was answered before this run: D-172)
- **Files changed:** 9

## The scores

One chain was run on this PC. It was not run again.

| Lighthouse score | Result | Limit |
| --- | --- | --- |
| Performance, five runs | 100, 100, 100, 100, 100 | |
| Performance, middle | 100 | 90 |
| Accessibility, lowest | 100 | 100 |
| Best practices, lowest | 100 | 95 |
| SEO, lowest | 100 | 95 |

- All five real reports have `configSettings.formFactor` set to `mobile`, so the new check of D-164 accepts them.
- None had a runtime error or a run warning.
- The largest contentful paint was 914 to 930 ms, the same as the first paint. The known bug 17622 (text paint measured about 2 s too slow) did not show.
- Port 7218 was free after the run.

## The package

- `npm install --save-dev --save-exact lighthouse@13.8.0` ran as it stands. npm did not refuse, so `--allow-remote=all` was not used and `.npmrc` is unchanged.
- The lock file got **68 new entries** (63 new package versions). None changed and none was removed, as in the check that the owner saw.
- Licenses of the new entries: 47 MIT, 10 Apache-2.0, 5 BSD-3-Clause, 4 ISC, 1 BSD-2-Clause, 1 `(MIT OR CC0-1.0)`. All are for development only. None has an install script or is deprecated.
- `graceful-fs` is still 4.2.11, and the override is still there.
- The install commit changes only `package.json` and `package-lock.json`.

## Task commits

1. **Task 2: install lighthouse, and run it five times**
   - `2c9c794` build(02-23): add lighthouse 13.8.0
   - `9d5622d` test(02-23): expect five Lighthouse runs
   - `57baa23` feat(02-23): measure the page five times
2. **Task 3: the description, the robots file and the job**
   - `46fc117` test(02-23): expect the description, the robots file and the Lighthouse job
   - `3377bc4` feat(02-23): add the site description and a robots file
   - `6c15f6f` ci(02-23): measure the page with Lighthouse

## Test first

| Tests | Red | Green |
| --- | --- | --- |
| `run-lighthouse.test.mjs` | 19 of 19 fail, each on an assertion | 19 pass |
| `workflow-content.test.mjs` | 7 of 78 fail | 78 pass |
| Browser tests | 4 fail (the 2 new ones on both screens), 18 pass | 22 pass |

The script's test commit also holds an empty stand-in for the script, as in plan 02-21, so the tests fail on what they check and not on a missing file. The `tdd-red-evidence` classifier was not run. The failures were read by hand.

## Checks

| Check | Result |
| --- | --- |
| `licenses.mjs` | exit 0, 250 npm packages, 0 failed, 14 excepted |
| `package-age.mjs` | exit 0, 361 packages, 0 failed, 1 excepted (D-56) |
| `licenses.mjs --installed` | exit 0 |
| `npm ci` and `npm audit` | exit 0, 0 vulnerabilities |
| All script tests with the skip reporter | 953 pass, 0 fail, 0 skipped |
| `npm run test:coverage` | 19 pass, 100% of statements; the report check exits 0 |
| `npm run build` and `npm run e2e` | 22 passed |
| `typecheck`, `lint`, `format:check` | clean |
| `workflow-rules.mjs`, `client-layout.mjs` | exit 0 |
| `size-budgets.mjs` | exit 0, public first load 67.9 KB, limit 150 KB |
| `runtime-packs.mjs` | exit 0, 3 packs, 0 findings |
| `notices.mjs` on a self-contained publish | exit 0, 44 packages, 0 findings |
| `package-content.mjs` on that package | exit 0, 405 files, 0 findings |

No file of the built package holds the word `lighthouse`, so the development package does not ship.

## Deviations from Plan

None that changes what was asked for.

- The plan says that `/robots.txt` answered with the page itself before this plan. It answered 404. The new test and file are as planned.
- My database script step left three idle build processes (MSBuild node reuse). I checked their start times and stopped them by id.

## Choices that are stricter than the plan

These are proposals. The owner has not ruled on them.

- The report folder must be empty. The plan says a folder that holds a file ends with 2; a folder that holds only a subfolder ends with 2 too.
- The script ends with 2 on more than two arguments.

## Not proven

- The job has not run on GitHub. Nothing was pushed. Plan 02-24 runs it first.
- On the runner the browser runs with `--no-sandbox`. Research A3 asks to try without it in plan 02-24.
- Scores on a shared runner can be lower than on this PC.
- The dependency review of `hygiene.yml` has not seen the new packages. It runs on the pull request.
- `actionlint` and `zizmor` are not on this PC.
- The server tests were not run, as no server code changed.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 02-24 can now show this gate at work.
- From Phase 3 on, hiding the site until launch (D-36) can push the SEO score under 95. The owner is asked then, and the limit is not lowered silently.
- TEST-07 and CI-02 stay open, because later plans share them.
- New folders in `TestResults` hold what this plan made: `lighthouse`, `app-0223`, `package-0223` and `client-report-0223`. Git ignores them.

## Self-Check: PASSED

The new files and all six commits are there.
