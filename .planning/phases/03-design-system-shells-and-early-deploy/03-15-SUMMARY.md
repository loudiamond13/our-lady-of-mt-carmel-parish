---
phase: 03-design-system-shells-and-early-deploy
plan: "15"
subsystem: infra
tags: [deploy, web-deploy, msdeploy, keep-rules, ci, windows]

requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 09: web-deploy.mjs, the keep list and the judge. Plan 14: the steps that call them"
provides:
  - "keep-rules.check.mjs: the keep rules proven with the real Web Deploy between temporary folders"
  - "A step in the CI job published-app that runs it on every full run"
  - "put and remove count one file for one file"
affects: [03-17, 03-27, 03-32, 03-33, 03-35]

estimate:
  tokens: 30000
actuals:
  tokens: 4056
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 9de176cffdd655f78a60e4d6ed4c23ab72910185
plan_head_after: c3559f579a220a56b878755e1840fc34c9280cae

tech-stack:
  added: []
  patterns:
    - "The real program starts only through a guard that allows paths inside folders the check made"
    - "A proof of a safety rule also runs with the rule taken away, and must then fail"

key-files:
  created:
    - tools/deploy/keep-rules.check.mjs
  modified:
    - tools/deploy/web-deploy.mjs
    - tools/deploy/web-deploy.test.mjs
    - tools/gates/workflow-content.test.mjs
    - .github/workflows/ci.yml

key-decisions:
  - "The CI step uses the skip reporter, as D-84 asks and as the other check file does"
  - "Only the three kinds of line seen for a path itself are not counted as files. An unknown kind still counts toward the removal limit"

requirements-completed: []

coverage:
  - id: D1
    description: "With the real Web Deploy a sync removes old files and keeps logs, keep with its marker, and the offline page"
    requirement: DEP-09
    verification:
      - kind: integration
        ref: "node --test tools/deploy/keep-rules.check.mjs (13 of 13, on the owner's PC)"
        status: pass
    human_judgment: false
  - id: D2
    description: "put, has, remove and the judge of the dry listing work with what the real program writes"
    requirement: DEP-04
    verification:
      - kind: integration
        ref: "node --test tools/deploy/keep-rules.check.mjs"
        status: pass
      - kind: unit
        ref: "tools/deploy/web-deploy.test.mjs#the lines about the path of one file are not counted as files"
        status: pass
    human_judgment: false
  - id: D3
    description: "CI runs the check on Windows on every full run"
    requirement: DEP-09
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs (121 of 121)"
        status: pass
    human_judgment: true
    rationale: "CI has not run this step yet. Whether the build machine has Web Deploy is unknown"
  - id: D4
    description: "The host handles the rules like a folder of this PC"
    requirement: DEP-09
    verification: []
    human_judgment: true
    rationale: "No host was contacted. Plan 33 proves it with the marker"

duration: 12min
completed: 2026-12-27
status: complete
created: "2026-12-27T23:30:00-06:00"
updated: "2026-12-27T23:30:00-06:00"
---

# Phase 3 Plan 15: The keep rules with the real Web Deploy Summary

**The real Web Deploy keeps logs, keep and the offline page when it syncs between folders, and CI will check that on every full run. It also showed one fault: put and remove counted three files for one.**

**CI has not run this step yet.** Nothing was pushed. Plan 35 asks the owner for the push that starts it (D-318), and Plan 32 is the latest point.

## Performance

- **Duration:** about 12 min, counted after the first reading
- **Started:** 2026-12-28T05:18:25Z
- **Completed:** 2026-12-28T05:30:00Z
- **Tasks:** 2
- **Files:** 1 new, 4 changed

## Where the real program behaved differently

For a call on one file, the program also lists lines about the path itself: `contentPath`, `MSDeploy.contentPath` and `virtual path`. The code of Plan 09 counted them as files. `put` said 3 added for 1 file, and `remove` said 3 removed for 1 file.

- **Effect so far:** none in a log. The deploy script prints no counts of these two calls.
- **The copy and the dry listing of a folder were right**, so the removal limit was not affected.
- **Fixed** with a failing test first. A kind of line that is not named still counts as a file.

## What the real program confirmed

These were assumptions of Plans 09 and 14.

| Point | Result |
|---|---|
| The sync keeps `logs`, `keep` and the offline page | yes |
| The same content with another time | not sent again |
| Dry listing | names each removal, changes nothing |
| Removed folder with files in it | each file and each folder has its own line |
| Line of totals | read as expected. It counts files and folders, the limit counts files only |
| `has` for a file inside `keep` | yes when there, no when not there |
| `has` for a file that is not there, also with its folder missing or the site folder empty | no |
| `remove` of the offline page, and again when it is gone, also in an empty folder | success both times |
| `put` of the offline page, the same again, and a changed one | 1 added, nothing, 1 changed |
| Dry listing of the offline page alone (the dry run) | accepted, writes nothing |

The program on this PC has version 7.1.9419.0650.

## The check and its results

The check makes its own temporary folders and removes only those. A guard lets the program start only with paths inside them, and never with a host, a login or a settings file. A test holds the guard without starting anything.

With the real program, after the last commit:

```
ℹ tests 13
ℹ pass 13
ℹ fail 0
ℹ skipped 0
```

**One keep rule taken away.** This is part of the check, once for `logs`, once for `keep` and once for the offline page. Each time the sync loses the file (`logs/a.log was not kept`, `keep/marker.txt was not kept`, `app_offline.htm was not kept`), and the judge refuses the dry listing.

**One kept folder taken off the deploy's own list.** Run once by hand: `keep` was removed from `keep-list.json`, the check ran, and the file was restored. It ended with exit 1, 9 passed and 3 failed, with `keep/marker.txt was not kept`.

**Program not found.** Run once with the program's folder pointed elsewhere, inside that one process. It ended with exit 1 and `Error: Web Deploy is not on this machine.`

## Task Commits

1. **Task 1: two folders and the real program** - `4f1b6b7` (test), `9a7c354` (fix)
2. **Task 2: the step in CI** - `38908eb` (test), `c3559f5` (ci)

## Failing tests seen first

| Task | Named test | Result before the change | Evidence check |
|---|---|---|---|
| 1 | `the lines about the path of one file are not counted as files` | removed 3, expected 1 (37 passed, 1 failed) | `RED_EVIDENCE_OK` |
| 1 | `put sends one file, and counts one file` | added 3, expected 1 (11 passed, 2 failed) | `RED_EVIDENCE_OK` |
| 2 | `ci.yml with no keep rules check is refused` | the sample matched nothing, as the step was not there | `RED_EVIDENCE_OK` |

Semantic assessment: each named test ran and failed on its planned assertion.

For Task 2 the main failing test is `every workflow holds exactly the settings and steps on its list`. It failed (117 passed, 4 failed), but the evidence tool cannot read a report with its long diff and answered `invalid_record`. The report was not edited. A row test that fails for the same missing step stands in.

The keep rules themselves were already right, so no test of them could fail first. The runs with a rule taken away show that the check can fail.

## Checks run, with their results

All on the owner's PC, with Node 24.21.0.

| Check | Result |
|---|---|
| `node --test "tools/deploy/keep-rules.check.mjs"` | 13 passed, 0 failed, 0 skipped |
| The same, started as the CI step starts it | 13 passed, 0 failed, 0 skipped, exit 0 |
| `node --test "tools/gates/workflow-content.test.mjs"` | 121 passed, 0 failed, 0 skipped |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| All script tests with the no-skips reporter, as CI runs them | 1585 passed, 0 failed, 0 skipped, exit 0 |
| Prettier, with the client's settings, on the three deploy files | clean |
| Commit hook on all four commits | passed |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] One file counted as three**
- **Found during:** Task 1
- **Fix:** in `web-deploy.mjs`, with a failing test in `web-deploy.test.mjs`. Neither file was in the plan's list.
- **Commits:** `4f1b6b7`, `9a7c354`

**2. [Rule 2 - Missing critical] The CI step uses the skip reporter**
- **Found during:** Task 2
- **Issue:** the plan names `node --test tools/deploy/keep-rules.check.mjs`. With that command alone, a skipped test would pass CI, against D-84.
- **Fix:** the same step runs that file with `tools/gates/no-skips.mjs`, as the lint rule check does. One more row of planted mistakes holds it. No action and no other step was added.
- **Commits:** `38908eb`, `c3559f5`

**Total deviations:** 2 auto-fixed. No package and no program was installed.

## How it was done

- Before the check was written, a throwaway script in the session's scratch folder started the program too, to read its real lines. It used `web-deploy.mjs` with folder targets only, in temporary folders of its own, with the same guard, and removed them.
- The check holds more cases than the plan's list: the dry listing judged, `put`, `has`, `remove` and each rule taken away.

## What is not proven

- **CI.** The step has not run. Whether the build machine of GitHub has Web Deploy is still open (research A1). If it says the program is missing, that plan stops and asks the owner.
- **Another version of Web Deploy** may write other lines. The check would then fail in CI and not on the host.
- **The host.** Its handling of the rules (research A2), the lines of its listing, the login file and the certificate were not tried. Plans 32 and 33 do that.
- **A stop signal** with the real program.

## Open for the owner

Nothing new.

## Known Stubs

None.

## Requirements

DEP-04 and DEP-09 stay open. Later plans of this phase share them.

## User Setup Required

None.

## Next Phase Readiness

A change that would delete a kept folder now turns the job `published-app` red, once CI has run it. Plan 17 can build the deploy workflow on the same calls.

## Self-Check: PASSED

The new file and the four commits were found.
