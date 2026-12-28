---
phase: 03-design-system-shells-and-early-deploy
plan: "09"
subsystem: infra
tags: [web-deploy, msdeploy, deploy-safety, quiet-logs, offline-page]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 02: no package may hold logs, keep or app_offline.htm"
provides:
  - "A runner for Web Deploy that prints nothing of what the program says"
  - "One tracked list of the folders that a deploy must keep"
  - "A judge of the dry listing that stops a deploy before anything is removed"
  - "The offline page"
affects: [03-14, 03-15, 03-17, 03-27, 03-28, 03-32]
estimate:
  tokens: 50000
actuals:
  tokens: 10147
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 72e1cc7ad5f2b84b020cd888d561280f67ce2115
plan_head_after: f1491359a7f8ad1160b6b683f73a1694a4e67e59
tech-stack:
  added: []
  patterns:
    - "Every Web Deploy call takes the target first: the host with its login, or a folder on the same machine"
    - "Text from Web Deploy stays in memory. Errors hold our own words and a code from a fixed list"
    - "Tests use a stand-in, and a guard ends the test process at any try to start the real program"
key-files:
  created:
    - tools/deploy/web-deploy.mjs
    - tools/deploy/web-deploy.test.mjs
    - tools/deploy/keep-list.json
    - tools/deploy/app_offline.htm
    - tools/deploy/app-offline.test.mjs
  modified: []
key-decisions:
  - "The calls that put or remove the offline page do not skip it, or they would do nothing"
  - "The site name is also the destination path, so it is on the command line of msdeploy. It is never printed. The owner has not ruled on this"
  - "The offline page puts its words in the middle of the screen, like Coming soon. The contract does not say, and the owner has not ruled"
  - "The four login values are named HOST_SERVER, HOST_SITE, HOST_USER and HOST_PASSWORD, as Plan 17 proposes"
requirements-completed: []
coverage:
  - id: D1
    description: "Web Deploy runs without its words reaching the log, after success, a failed login, a failed connection and a certificate error"
    requirement: DEP-09
    verification:
      - kind: unit
        ref: "tools/deploy/web-deploy.test.mjs (no planted name reaches the log)"
        status: pass
    human_judgment: false
  - id: D2
    description: "No call accepts an untrusted certificate"
    requirement: DEP-04
    verification:
      - kind: unit
        ref: "tools/deploy/web-deploy.test.mjs#no call ever allows an untrusted certificate"
        status: pass
    human_judgment: false
  - id: D3
    description: "A dry listing that removes something kept, or too many files, or that cannot be read, stops the deploy"
    requirement: DEP-09
    verification:
      - kind: unit
        ref: "tools/deploy/web-deploy.test.mjs (tests of judgeListing)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The real program accepts these calls, and writes its listing in the lines that the judge reads"
    requirement: DEP-09
    verification: []
    human_judgment: true
    rationale: "The real program was never started. Plan 15 runs it in CI, and Plan 32 on the host"
  - id: D5
    description: "The offline page holds the approved words and colors and loads nothing"
    requirement: WEB-09
    verification:
      - kind: unit
        ref: "tools/deploy/app-offline.test.mjs"
        status: pass
    human_judgment: true
    rationale: "No browser opened the page. Plan 28 does that at every width and runs axe"
duration: 9min
completed: 2026-12-27
status: complete
created: "2026-12-27T21:48:40-06:00"
updated: "2026-12-27T21:48:40-06:00"
---

# Phase 3 Plan 09: The part that talks to the host Summary

**A Web Deploy runner that keeps the login off the log, a judge that stops a deploy before it removes something kept, and a one-file offline page. All of it is tested with a stand-in only.**

## Performance

- **Duration:** about 9 min, counted after the first reading
- **Started:** 2026-12-28T03:40:11Z
- **Completed:** 2026-12-28T03:48:40Z
- **Tasks:** 3
- **Files added:** 5

## Accomplishments

- `webDeploy()` gives `put`, `remove`, `list`, `sync` and `has`. Each takes the target first.
- The login goes into a temporary file with escaped values. The file is removed after success, after a failure, and at once on a stop signal.
- Every call has `-useChecksum` and skips `logs` and `keep`. The names are in `tools/deploy/keep-list.json`.
- `judgeListing()` stops on a kept path, on more removals than half the files of the new package, and on a listing it cannot read in full.
- `app_offline.htm` shows the parish name and the sentence of D-256, in navy, in one file.

## Task Commits

1. **Task 1: the quiet runner** - `bacaedd` (test), `096cd1c` (feat)
2. **Task 2: the judge of the dry listing** - `b668cb5` (test), `f67ee09` (feat)
3. **Task 3: the offline page** - `a2cf4db` (test), `f149135` (feat)

## Failing tests seen first

The evidence check gave `RED_EVIDENCE_OK` for each named test. Semantic assessment for all: the named test ran and failed on the planned assertion, against a stub.

| Task | Named test | Result before the change |
|---|---|---|
| 1 | `a missing login value stops the run before anything starts and names the setting` | 3 passed, 24 failed |
| 2 | `a listing that removes keep/marker.txt stops the deploy` | 27 passed, 9 failed |
| 3 | `one main area holds one heading and one sentence` | 0 passed, 5 failed |

The three that passed in Task 1 cannot fail on an empty stub: two look for things that must be absent from calls, and one holds the package gate of Plan 02.

## Checks run, with their results

All on the owner's PC, with Node 24.21.0.

| Check | Result |
|---|---|
| `node --test "tools/deploy/web-deploy.test.mjs"` and `app-offline.test.mjs` | 41 passed, 0 failed, 0 skipped |
| All script tests, as CI runs them, with the reporter that fails on skips | 1507 passed, 0 failed, 0 skipped |
| The test guard, tried once with a path that does not exist | it ended the process with 97 |
| Prettier, with the client's settings, on the three new `.mjs` files and the JSON | clean |
| Commit hook (both secret scans and the private details check) on every commit | passed at the last try |

## Decisions Made

No new ruling was made. The four points under key-decisions are choices of this run. Two of them wait for the owner, below.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The offline page calls cannot skip the offline page**
- **Found during:** Task 1
- **Issue:** the plan says every call has a skip rule for the offline page. A call that puts or removes that page would then skip it, end with 0 and do nothing.
- **Fix:** those two calls have the folder rules only. Every other call has all the rules. A test holds it.
- **Committed in:** `bacaedd`, `096cd1c`

**2. [Rule 3 - Blocking] The site name is on the command line**
- **Found during:** Task 1
- **Issue:** the plan says login values are never on the command line. Web Deploy needs the destination path, and on the host that path starts with the site name.
- **Fix:** user name, password and server address are in the file only. The site name is in both places. It is never printed. A value with a quote mark or a line break is refused.
- **Committed in:** `096cd1c`

**3. [Rule 3 - Blocking] The secret scan refused the first test file**
- **Found during:** the first commit of Task 1
- **Issue:** clearly fake login values looked like stored logins to the scanner.
- **Fix:** the test now builds those values from the key names. No scanner setting changed and no check was skipped.
- **Committed in:** `bacaedd`

---

**Total deviations:** 3 auto-fixed (1 bug, 2 blocking)
**Impact on plan:** no package, no new file beyond the plan. Deviation 2 waits for the owner's word.

## Issues Encountered

One test of the offline page was wrong at first: it read a part of a quoted value as an attribute. The test was fixed in the same commit as the page.

## What is not proven

The real program was never started. These rest on the research trial or on knowledge of Web Deploy, not on a run here:

- The shape of the login file, taken from the research.
- The lines the judge reads: `Info: Deleting file (path).` and `Total changes: N (A added, D deleted, U updated, ...`. When a removal cannot be matched with the count, the judge stops the deploy.
- That the program lists each file of a removed folder. If it lists only the folder, the limit counts too few. The skip rules still protect the kept folders.
- `has` uses `-verb:dump`, and `has` and `remove` pass `-useChecksum` and the skip rules. The research did not record a try of `dump`.

**For Plan 15:** run `put`, `has` and `remove` with the real program too, and give the real dry listing to `judgeListing`. Its tasks name only the sync and the listing.

## To know for Plan 14

- The target is `{ host: { server, site, user, password } }` or `{ folder }`.
- `list` returns the text of the program. It names paths, so give it only to `judgeListing` and never print it.
- The dry run of DEP-04 is `list(target, pageFile, 'app_offline.htm')`.
- A failure is a `WebDeployError`. Its message is safe to print. A stop signal gives "Web Deploy was stopped by a signal."
- `judgeListing(text, files)` takes the number of files in the `app` folder.

## Known Stubs

None.

## Open for the owner

1. **Where the words of the offline page sit.** The contract says "text centered" and gives no height. They are in the middle of the screen now.
   - Keep the middle (recommended): the same as "Coming soon".
   - Put them near the top, with a gap that you choose.
2. **The site name on the command line.** It is needed as the destination. Nothing prints it, and on GitHub it exists only inside one throwaway machine.
   - Accept it (recommended).
   - Ask a later plan to try hiding it in a manifest file. This is not proven to work and can only be tested with the real program.

## Requirements

DEP-04, DEP-09 and WEB-09 stay open. Later plans of this phase share them.

## Not run

The real Web Deploy. No host was contacted. The page was not opened in a browser. The GitHub jobs, which also run these tests on Linux. Server, client and browser tests, because nothing of the server or client changed. Nothing was pushed.

## User Setup Required

None.

## Next Phase Readiness

Plans 14 and 15 can use the runner. Plan 28 opens the offline page in a browser.

## Self-Check: PASSED

The six commits are in HEAD and the six files exist.
