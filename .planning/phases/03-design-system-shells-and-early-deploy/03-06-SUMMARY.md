---
phase: 03-design-system-shells-and-early-deploy
plan: "06"
subsystem: testing
tags: [playwright, preview-lock, with-app, xunit, sideways-scroll]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 01: the home, news and page not found pages"
provides:
  - "The setting Preview:Lock is off in every present run of the app"
  - "with-app.mjs accepts only the real page"
  - "One watcher for all browser tests, in e2e/support/watch.ts"
  - "One list of screen sizes and pages, and a sideways scroll check, in e2e/support/screens.ts"
affects: [03-11, 03-13, 03-19, 03-21, 03-23]
estimate:
  tokens: 40000
actuals:
  tokens: 5135
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 8644c398e5391f5b667c3e381b6eb33f4f71d65f
plan_head_after: 68a33182b8e7e007561b281ee8209061bfe51c19
tech-stack:
  added: []
  patterns:
    - "Browser tests import test and expect from ./support/watch, never from @playwright/test"
    - "A new page is added to the pages list in e2e/support/screens.ts"
    - "A test that needs the lock on, or unset, passes previewLock to AppFactory.WithoutDatabase"
key-files:
  created:
    - olmcp.client/e2e/support/watch.ts
    - olmcp.client/e2e/support/screens.ts
    - OLMCP.Server.Tests/Support/AppFactoryTests.cs
  modified:
    - tools/with-app.mjs
    - tools/with-app.test.mjs
    - olmcp.client/playwright.config.ts
    - olmcp.client/e2e/health.spec.ts
    - olmcp.client/e2e/home.spec.ts
    - olmcp.client/e2e/pages.spec.ts
    - OLMCP.Server.Tests/Support/TestApp.cs
    - OLMCP.Server.Tests/Support/AppFactory.cs
    - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
key-decisions:
  - "No new ruling was needed"
  - "A test names the expected status as well as the address, so another bad status at that address still fails"
  - "The watcher listens to the whole browser context, so a second page in a test is watched too"
  - "with-app.mjs asks for both the start element and a script of the app"
requirements-completed: []
coverage:
  - id: D1
    description: "The lock setting is off in the browser run, in with-app.mjs, in the published app test and in every app under test"
    requirement: DEP-12
    verification:
      - kind: unit
        ref: "node --test tools/with-app.test.mjs"
        status: pass
      - kind: integration
        ref: "OLMCP.Server.Tests/Support/AppFactoryTests.cs"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/health.spec.ts#the config hands no database setting to the report"
        status: pass
    human_judgment: false
  - id: D2
    description: "A page with the parish name but no start element or no app script is refused"
    requirement: DEP-12
    verification:
      - kind: unit
        ref: "tools/with-app.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every present page is checked for sideways scroll at the eleven sizes of the contract"
    requirement: UI-01
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/home.spec.ts#every page fits a screen"
        status: pass
    human_judgment: false
duration: 12min
completed: 2026-12-27
status: complete
created: "2026-12-27T21:08:24-06:00"
updated: "2026-12-27T21:08:24-06:00"
---

# Phase 3 Plan 06: Lock off in every run, one watcher for browser tests Summary

**The "Coming soon" lock is now switched off in every present run before the lock exists, and all browser tests share one watcher, one list of screens and a sideways scroll check that sees hidden overflow**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-27T20:56:17-06:00
- **Completed:** 2026-12-27T21:07:47-06:00
- **Tasks:** 2
- **Files changed:** 12

## Accomplishments

- The browser tests, `with-app.mjs` (Lighthouse and ZAP), the published app test and every app under test set the lock to `off`.
- `with-app.mjs` now refuses a page without the start element and a script of the app. It was also run once against the real published app, and accepted it.
- Browser tests went from 26 to 44. Each present page is checked at all eleven sizes.

## Task Commits

1. **Task 1, failing tests** - `81bde61` (test)
2. **Task 1, the settings and the stricter page check** - `90948ed` (feat)
3. **Task 2, shared watcher and screens** - `4d784fc` (feat)
4. **Task 2, console line required again** - `68a3318` (fix)

## Every place that starts the app as Production

Searched the whole repo, workflows included, for `ASPNETCORE_ENVIRONMENT`, `"Production"` and the program's file names.

| Place | Starts as Production | Sets the lock off |
|---|---|---|
| `tools/with-app.mjs` | line 179 | line 184, `Preview__Lock: 'off'` |
| `olmcp.client/playwright.config.ts` | line 99 | line 103, `Preview__Lock: 'off'` |
| `OLMCP.Server.Tests/Publishing/PublishedAppTests.cs` | line 116 | line 123, `Preview__Lock` = `off` |
| `ErrorResponseTests.cs` (`App("Production")` and its theory rows) | several | `TestApp.cs` line 58 |
| `SaveConflictTests.cs` | lines 22 and 60 | `TestApp.cs` line 58 |
| `LogSafetyTests.cs` | lines 251, 306 and 502 | `TestApp.cs` line 58 |

- Workflows: `ci.yml` (Lighthouse) and `zap.yml` start the app through `with-app.mjs` only. No workflow names an environment.
- `WebApplicationFactory` is found in `TestApp.cs` only.
- The setting is not in `appsettings.json` (T-03-13). The deploy sets nothing.

## TDD record

**RED** (`81bde61`):

- Script tests: 45 passed, 4 failed. The helper accepted the three pages it must refuse (0 instead of 70), and `Preview__Lock` was undefined. The evidence check gave `RED_EVIDENCE_OK` for the "Coming soon" page test. That test ran and failed on its own assertion.
- `AppFactoryTests`: 1 passed, 4 failed (`Expected: "off"`, `Actual: null`). The property was declared and not yet used. "Leave the setting out" passed at this stage, as it must.
- `health.spec.ts`: failed on the missing name `Preview__Lock`.

**GREEN** (`90948ed`): all of them pass.

The published app test has no failing test of its own. Nothing can see the setting until the lock exists. No refactor commit.

## Proofs that the checks can fail

All planted code was removed before the commits.

- A `console.log('planted')` on the home page: the tests that open it failed with `+ "console log: planted"`.
- A 3000 px block on the news page, inside a parent with hidden overflow: each of the eleven size tests failed at `/news`, for example `+ "<div> ends at 3000 px, the screen at 320 px"`. The "page is too wide" line did not show, so only the element check found it. That run ended with 15 failed, 7 passed.
- An expected 404 that does not come: `no answer 404 came from ...`.
- A second missing address: `answer 404: .../another-missing-page`.
- Naming two addresses: `A test may expect the bad status of one address only.`

## Checks and results

| Check | Result |
|---|---|
| `node --test tools/with-app.test.mjs` | 49 passed |
| All script tests | 1425 passed, 0 skipped (run after task 1) |
| `node tools/server-tests.mjs --minimum-expected-tests 45` | 232 passed, 0 skipped |
| Release build of the server tests | 0 warnings, 0 errors |
| `dotnet format --verify-no-changes`, server test project | clean |
| Client build, then `npm run e2e` | 44 passed, none skipped or flaky |
| typecheck, lint, format:check | clean |

Not run: the client unit tests (no file under `src` changed), Firefox and WebKit (GitHub only, D-137) and CI (nothing was pushed).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The shared watcher first dropped one small check**
- **Found during:** Task 2
- **Issue:** The test of the unknown page asked for both the 404 answer and the browser's console line for it. The first watcher allowed the line but did not ask for it.
- **Fix:** The watcher asks for both again.
- **Files modified:** `olmcp.client/e2e/support/watch.ts`
- **Commit:** `68a3318`

**Total deviations:** 1 auto-fixed (bug).
**Impact on plan:** None on scope.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

- DEP-12 and UI-01 stay open. Later plans of this phase finish them.
- The names `Preview:Lock`, `Preview:Code` and `Site:Address` are still the plan's proposal. The owner types them in the host's control panel in Plan 32.
- The sideways scroll check has no exceptions. A later drawing or scroll box that reaches past the edge will be reported, and the plan that adds it must deal with that without loosening the check on its own.

## Self-Check: PASSED

The three new files and the four commits were found.
