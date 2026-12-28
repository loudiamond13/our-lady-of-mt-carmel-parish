---
phase: 03-design-system-shells-and-early-deploy
plan: "14"
subsystem: infra
tags: [deploy, web-deploy, health-check, offline-page, signals, quiet-logs]

requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 09: web-deploy.mjs and the offline page. Plan 04: the downloaded package folder"
provides:
  - "deploy.mjs with the actions dry-run, deploy, offline and online"
  - "wait-for-health.mjs: the wait for the app to stop and for a healthy answer"
affects: [03-15, 03-17, 03-27, 03-32, 03-33]

estimate:
  tokens: 45000
actuals:
  tokens: 11762
  tasks: 2
  commits: 4
commits: 4
plan_head_before: ed2f417f223507445f206988802a9f5900a4c1f5
plan_head_after: 63d2850fbd2ae109f59ac161c05c7aa7e503ea0b

tech-stack:
  added: []
  patterns:
    - "Every step of a deploy is a function given from outside, so tests hold the exact order of calls"
    - "A wait gives one of a few fixed words, never an address or an error text"

key-files:
  created:
    - tools/deploy/deploy.mjs
    - tools/deploy/deploy.test.mjs
    - tools/deploy/wait-for-health.mjs
    - tools/deploy/wait-for-health.test.mjs
  modified:
    - tools/deploy/web-deploy.mjs
    - tools/deploy/web-deploy.test.mjs

key-decisions:
  - "A 503 that is the app's own health answer does not count as stopped, because the app still runs then"
  - "The website address and the package folder are checked before the offline page goes up"
  - "A stop signal after the offline page was removed puts it up again"
  - "After a failed first upload of the offline page the script looks at the host, so the closing line stays true"

requirements-completed: []

coverage:
  - id: D1
    description: "The wait accepts only the exact healthy answer within 2 minutes, and names a failure with a fixed word"
    requirement: DEP-03
    verification:
      - kind: unit
        ref: "node --test tools/deploy/wait-for-health.test.mjs (21 of 21)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A deploy runs the steps in order, and each failed step ends with the site unchanged or offline"
    requirement: DEP-09
    verification:
      - kind: unit
        ref: "node --test tools/deploy/deploy.test.mjs (40 of 40)"
        status: pass
    human_judgment: false
  - id: D3
    description: "dry-run, offline and online need only the login, and dry-run is one what-if call"
    requirement: DEP-04
    verification:
      - kind: unit
        ref: "tools/deploy/deploy.test.mjs#dry-run writes nothing: its one call to the program is a what-if of the offline page"
        status: pass
    human_judgment: false
  - id: D4
    description: "The steps work against the real host, above all on the first deploy to an empty site folder"
    requirement: DEP-03
    verification: []
    human_judgment: true
    rationale: "No real host and no real Web Deploy were used. See the first open point"

duration: 11min
completed: 2026-12-27
status: complete
created: "2026-12-27T23:16:05-06:00"
updated: "2026-12-27T23:16:05-06:00"
---

# Phase 3 Plan 14: The steps of a deploy Summary

**One script for dry run, deploy, offline and online, with a wait for the exact healthy answer. A failure leaves the site unchanged or behind the offline page. All of it is tested with stand-ins only.**

## Performance

- **Duration:** about 11 min
- **Started:** 2026-12-28T05:05:24Z
- **Completed:** 2026-12-28T05:16:05Z
- **Tasks:** 2
- **Files:** 4 new, 2 changed

## Task Commits

1. **Task 1: wait for a healthy answer** - `2a62a18` (test), `631f09f` (feat)
2. **Task 2: the four actions** - `909d036` (test), `63d2850` (feat)

## What the site looks like after each failed step

| Step that fails | Offline page | App files | Closing line |
|---|---|---|---|
| Tick, Web Deploy, website address, package folder | down | old | not changed |
| Look for the marker, dry listing, its judge | down | old | not changed |
| Upload of the offline page (3 tries), page not on the host | down | old | not changed |
| The same, but the page arrived | up | old | offline |
| The same, and the host cannot be asked | unknown | old | may be up |
| Wait for the app to stop | up | old | offline |
| Copy (3 tries) | up | partly new | offline |
| Marker gone, or cannot be looked for | up | new | offline |
| Removal of the offline page (3 tries) | up again | new | offline |
| Health check | up again | new | offline |
| The page cannot go up again | down | new | plain warning |

"Not changed" is "The website was not changed." "Offline" is "The website is offline. Deploy an earlier package."

## For later plans

- **Plan 17:** call `node tools/deploy/deploy.mjs <package folder>` with `DEPLOY_ACTION`, `HOST_SERVER`, `HOST_SITE`, `HOST_USER`, `HOST_PASSWORD`. A deploy also needs `SITE_ADDRESS` and `DEPLOY_DATABASE_SCRIPT`, which must be exactly `true`. Exit codes: 0 done, 1 stopped or failed, 2 wrong use.
- **Plan 17:** give the job a generous time limit, at least 30 minutes. A job that is killed during the health check can leave the new version online unchecked.
- **Plan 15:** run `has` with a file inside `keep` against the real program. It passes the skip rule for that folder, and this was never tried. This PC seems to have Web Deploy installed, so the check can likely run here too.

## TDD Record

- **RED, task 1:** 21 of 21 failed against an empty stand-in. `check tdd-red-evidence` gave `RED_EVIDENCE_OK`. The named test failed because no word came back, which is the planned reason.
- **RED, task 2:** 40 of 40 failed the same way, `RED_EVIDENCE_OK`. The new `installed` test of `web-deploy.test.mjs` also failed (36 passed, 1 failed).
- **GREEN:** task 1 passed at the first run. Task 2 passed 39 of 40. The last one was a fault in the test (deviation 6).
- **REFACTOR:** none.

## Checks run, with their results

All on the owner's PC, with Node 24.21.0.

| Check | Result |
|---|---|
| `node --test "tools/deploy/wait-for-health.test.mjs"` | 21 passed, 0 failed, 0 skipped |
| `node --test "tools/deploy/deploy.test.mjs"` | 40 passed, 0 failed, 0 skipped |
| All script tests with the no-skips reporter, as CI runs them | 1581 passed, 0 failed, 0 skipped, exit 0 |
| The real clock and request against a closed port on this PC | `no answer` after 30 s |
| Prettier, with the client's settings, on the six files of this plan | clean |
| Commit hook on all four commits | passed |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The app's own 503 is not "stopped"**
- **Issue:** the app answers 503 when only its database is down. The plan says "stopped is status 503", so files could be copied under a running app.
- **Fix:** a 503 with the app's health answer does not count. **Commit:** `631f09f`

**2. [Rule 2 - Missing critical] Checks before the offline page**
- A missing or non-https `SITE_ADDRESS`, or an empty package folder, stops the run while the site is still online. **Commit:** `63d2850`

**3. [Rule 2 - Missing critical] Stop signals**
- A cancelled run starts no further step. If the offline page was already removed, it goes up again. GitHub kills a cancelled run after a few seconds, so this is best effort. **Commit:** `63d2850`

**4. [Rule 2 - Missing critical] More tries, and one more look**
- The plan asks for tries at the copy. The upload and removal of the offline page and the second look for the marker are tried three times too.
- After a failed first upload the script looks whether the page is on the host, so the closing line is true. **Commit:** `63d2850`

**5. [Rule 3 - Blocking] One method added to `web-deploy.mjs`**
- `installed()`, so "Web Deploy is there" can be its own step. The file was not in the plan's list. **Commit:** `63d2850`

**6. [Rule 1 - Bug] A test of mine tried to reach the program**
- **Issue:** the script test changed the program folder to hide Web Deploy. Windows does not allow that for a child process.
- **What happened:** in two test runs the script went on to start Web Deploy, with fake login values. The guard in the test ended the process before the start. The real program was never started and no host was contacted.
- **Fix:** the test now uses only runs that stop before Web Deploy. The guard stays. **Commit:** `63d2850`

**Total deviations:** 6 auto-fixed. No package, nothing built beyond the two scripts.

## Open for the owner

**1. The first deploy will likely stop at "wait for the app to stop". Not proven, no host was used.**
The host shows the offline page with status 503 only when the site folder already holds the app's `web.config`. On an empty folder `/health` would likely answer 404. The run would then stop with the offline page up, the app would never be copied, and each new try would stop the same way. It is built as the plan says, which is the safer side. It needs an answer before Plan 32.
- **A (recommended):** before the offline page, look whether the site folder has `web.config` (read only). Without it there is no app to stop, so the wait is left out.
- **B:** keep it as built. If the first deploy stops there, the fix then needs both reviews and a merge.
- **C:** go on even when the app does not stop. Files could be copied under a running app.

**2. The closing line can read wrong when no file was copied.**
When the app does not stop, the log says "The website is offline. Deploy an earlier package.", as the plan words it. The site may then still show the old version, and `online` is enough to undo. The line above it says "No app file was copied."
- **A (recommended):** for this one stop, say instead "The offline page is up. No app file was changed. Look at the website, or run the action online."
- **B:** keep one sentence for every failure after the offline page.

**3. New sentences in the deploy log that no ruling words.**
"The offline page could not be put up again. The website may be online with a version that does not work. Run the action offline, or put app_offline.htm into the site folder by hand." / "The app was not changed, but the offline page may be up. Look at the website." / "The offline page may not be up. Look at the website." / "The offline page may still be up. Look at the website." / "Dry run: the login, the port and the certificate are fine. Nothing was written."
- **A (recommended):** keep them.
- **B:** give other words.

## Issues Encountered

- Prettier, run on all of `tools/deploy`, names three files of Plan 04: `download-package.test.mjs`, `find-package.mjs`, `find-package.test.mjs`. CI does not format-check `tools`. They were not changed here. Put off to a later tidy-up.

## Known Stubs

None.

## Requirements

DEP-03, DEP-04, DEP-07 and DEP-09 stay open. `requirements.ready-ids` blocks all four, because later plans share them.

## Not run

The real Web Deploy. No host. The script on Linux, where CI also runs these tests. Server, client and browser tests, because nothing of the server or client changed. Nothing was pushed.

## User Setup Required

None.

## Next Phase Readiness

Plan 15 and Plan 17 can use the script. Plan 32 waits for the answer to open point 1.

## Self-Check: PASSED

The four new files and the four commits were found.
