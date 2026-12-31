---
phase: 03-design-system-shells-and-early-deploy
plan: "04"
subsystem: infra
tags: [deploy, github-api, gh-cli, sha256, zip, powershell]

requires:
  - phase: 02
    provides: the CI package named olmcp-<commit>, ghClient, and package-content.mjs
provides:
  - "findPackage: from a commit id of main to one package entry, or a plain stop"
  - "download-package.mjs: download, digest check, zip path check, unpack and content check"
affects: [03-17 deploy workflow, 03-14 deploy script, 03-32 first deploy]

actuals:
  tokens: 8779
  tasks: 2
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Deploy scripts: the commit id comes from DEPLOY_COMMIT, exit codes 0, 1 refused, 2 could not run"
    - "A stop is a Refused error whose message is one plain sentence"

key-files:
  created:
    - tools/deploy/find-package.mjs
    - tools/deploy/find-package.test.mjs
    - tools/deploy/download-package.mjs
    - tools/deploy/download-package.test.mjs
  modified: []

key-decisions:
  - "Unpacking uses PowerShell Expand-Archive: powershell.exe on Windows, pwsh on Linux, so one test set runs on both"
  - "The zip's file list is checked before unpacking, so no entry can leave the folder"
  - "gh's error text is never printed, only its HTTP number, because it can hold a signed address"
  - "The newest run by start time decides, so a re-run counts"

patterns-established:
  - "The target folder must be new or empty, and it is removed when any check fails"

requirements-completed: []

coverage:
  - id: D1
    description: "A full commit id of main leads to one trusted package entry, or to a clear stop"
    requirement: DEP-02
    verification:
      - kind: unit
        ref: "node --test tools/deploy/find-package.test.mjs (20 of 20)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The package is downloaded, proven unchanged, unpacked and checked again"
    requirement: DEP-02
    verification:
      - kind: integration
        ref: "node --test tools/deploy/download-package.test.mjs (13 of 13)"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-27
status: complete
commits: 4
plan_head_before: 17f3ff8b8bc1c543115ea2aca6c2d40160b28c93
plan_head_after: 95481c90d4cd87f4a75e4e62c819bf78dbf1a1c6
created: "2026-12-27T20:40:51-06:00"
updated: "2026-12-27T20:40:51-06:00"
---

# Phase 3 Plan 04: Find, download and check the package Summary

**Two scripts that turn a commit id of `main` into its unchanged, unpacked and re-checked CI package, or stop with one plain sentence**

## Performance

- **Duration:** about 6 min from the first test to this summary
- **Started:** 2026-12-28T02:35:01Z
- **Completed:** 2026-12-28T02:40:50Z
- **Tasks:** 2
- **Files:** 4 new

## Accomplishments

- `find-package.mjs` needs a passed `ci` and `codeql` run for the exact commit on `main`, then exactly one live package with a full SHA-256 digest.
- `download-package.mjs` downloads with `gh api` straight into a file, checks the digest, checks the zip's file list, unpacks, and runs the content check.
- No new package, action or tool.

## Task Commits

1. **Task 1: From a commit id to one package** - `bf8841f` (test), `cccc632` (feat)
2. **Task 2: Download, check and unpack** - `e3f704c` (test), `95481c9` (feat)

## TDD Record

- **RED, task 1:** 20 of 20 tests failed on their assertions against an empty stand-in module. `check tdd-red-evidence` gave `RED_EVIDENCE_OK`. The target test failed because no package entry came back, which is the planned reason. The stand-in was never committed.
- **RED, task 2:** 13 of 13 failed the same way, `RED_EVIDENCE_OK`. The target test failed because no result came back.
- **GREEN:** all passed at the first run.
- **REFACTOR:** none.

## Checks run

| Check | Result |
|-------|--------|
| `node --test tools/deploy/find-package.test.mjs` | 20 pass, 0 fail, 0 skipped |
| `node --test tools/deploy/download-package.test.mjs` | 13 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` with the no-skips reporter | 1416 pass, 0 fail, 0 skipped, exit 0 |
| Commit hook on all four commits | passed |

No test reached the real GitHub: a guard ends the test process when anything starts `gh`.

**One extra run against the real GitHub, read only.** The new script fetched the package of the current `main` commit. The download matched its digest, the zip was read and unpacked, and the content check then refused it with two findings: `app/web.config` does not hide the folders `logs` and `keep`. Those two rules are new on this branch, so this is expected. Nothing was left on disk.

**Not run:** the tests on Linux (`pwsh`). The CI `web` job runs them after a push.

## Decisions Made

See `key-decisions` above. None changes a ruling.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Checks the plan did not name**
- **Found during:** both tasks
- **Added:** a run or package of another commit, branch or event is never used. A target folder that already holds something is refused, because old files would be sent along. An unreadable zip list is refused. The module path setting of a newer PowerShell is not passed on to Windows PowerShell.
- **Files:** `tools/deploy/find-package.mjs`, `tools/deploy/download-package.mjs`
- **Committed in:** `cccc632`, `95481c9`

---

**Total deviations:** 1 auto-fixed (missing critical). No scope change.

## Notes for later plans

- Plan 17: set `DEPLOY_COMMIT` and `GH_TOKEN` for the step, then run `node tools/deploy/download-package.mjs <new folder>` in a checkout of `main`.
- The folder then holds `app/`, `database/` and `THIRD-PARTY-NOTICES.txt`. Only `app` is sent.
- The content check needs both scanners in `tools/bin`. See the first open point below.

## Open for the owner

**1. The Windows deploy job cannot run the content check yet.** `tools/get-tools.sh` installs gitleaks for Linux only. Plan 17 runs the download and check again on a Windows machine, where it would stop with "gitleaks is missing".
- **A (recommended):** add the Windows build of the same approved gitleaks 8.30.1, with its checksum, to `get-tools.sh`. The check stays the same everywhere. It is a new download, so it needs a yes.
- **B:** on the Windows job, check with betterleaks only. CI already ran both on the same bytes.

**2. An earlier package can be refused.** The second content check uses the rules and settings file of `main` as it is now. After a later change to either, going back to an older package would stop. D-255 counts on going back.
- **A (recommended):** check the chosen package against the rules and settings of its own commit.
- **B:** keep it as built, and fix forward with a new commit instead of going back.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

Ready for the next plan. DEP-02 stays open: Plans 17 and 32 also carry it.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-27*

## Self-Check: PASSED

The four files and the four commits were found.
