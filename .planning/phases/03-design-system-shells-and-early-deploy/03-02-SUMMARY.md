---
phase: 03-design-system-shells-and-early-deploy
plan: "02"
subsystem: infra
tags: [dotnet-gc, web-config, iis-request-filtering, package-gate, license-exceptions]
requires:
  - phase: 02-extra-gates
    provides: "The package content gate, the license gates and the published app test"
provides:
  - "The app runs with the workstation collector, not concurrent"
  - "A tracked web.config that hides the folders logs and keep on IIS"
  - "The package gate needs web.config and refuses logs, keep and app_offline.htm"
  - "License exceptions for the two font packages at 5.3.1"
affects: [03-08, 03-27, 03-32]
estimate:
  tokens: 40000
actuals:
  tokens: 1721
  tasks: 3
  commits: 6
commits: 6
plan_head_before: b78386e22fae732019cd3e27f997d9b7ee826a9d
plan_head_after: 22f27c6f252c854a292681e750b9462ceb8ef1aa
tech-stack:
  added: []
  patterns:
    - "The tracked web.config holds only our own settings, and the publish step adds the module"
    - "No page or API address may use logs or keep as one of its parts, because IIS refuses it"
key-files:
  created:
    - OLMCP.Server/web.config
  modified:
    - OLMCP.Server/OLMCP.Server.csproj
    - tools/gates/package-content.mjs
    - tools/gates/package-content.test.mjs
    - tools/gates/package-exceptions.json
    - tools/gates/project-settings.test.mjs
    - tools/gates/licenses.test.mjs
    - tools/gates/package-age.test.mjs
    - tools/gates/workflow-content.test.mjs
    - .github/workflows/hygiene.yml
key-decisions:
  - "No new ruling was needed"
  - "The two font names are also on GitHub's dependency review list, because D-94 keeps that list in step with the exceptions file"
  - "Every web.config in the package is checked, not only app/web.config"
requirements-completed: []
coverage:
  - id: D1
    description: "The shipped app uses the smaller .NET memory mode"
    requirement: DEP-06
    verification:
      - kind: unit
        ref: "tools/gates/project-settings.test.mjs#the app runs with the smaller memory mode"
        status: pass
    human_judgment: false
  - id: D2
    description: "The package is refused without web.config, with a logs or keep folder, with the offline page, or when web.config does not hide both folders"
    requirement: DEP-09
    verification:
      - kind: unit
        ref: "tools/gates/package-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The host's web server refuses every request for logs and keep"
    requirement: DEP-09
    verification: []
    human_judgment: true
    rationale: "IIS does this, and no test on the PC runs IIS. Plan 32 tries it on the host"
  - id: D4
    description: "Both font packages are allowed at version 5.3.1 only"
    requirement: WEB-08
    verification:
      - kind: unit
        ref: "tools/gates/licenses.test.mjs#each font is allowed at its one approved version only"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-12-27
status: complete
created: "2026-12-27T18:55:54-06:00"
updated: "2026-12-27T18:55:54-06:00"
---

# Phase 3 Plan 02: The package is ready for the host Summary

**The app now uses the smaller .NET memory mode, the package carries a `web.config` that hides `logs` and `keep`, and the gates refuse private folders and allow the two fonts at 5.3.1 only.**

## Performance

- **Duration:** about 9 min of work, counted after the first reading
- **Started:** 2026-12-28T00:47:18Z
- **Completed:** 2026-12-28T00:55:54Z
- **Tasks:** 3
- **Files changed:** 10

## Accomplishments

- The published `OLMCP.Server.runtimeconfig.json` holds `"System.GC.Concurrent": false` and `"System.GC.Server": false` (D-299).
- A tracked `OLMCP.Server/web.config` names `logs` and `keep` as hidden segments (D-259, D-304). The finished file from a publish keeps that section and gets the start of `.\OLMCP.Server.exe`, `hostingModel="inprocess"` and `stdoutLogEnabled="false"`.
- The package gate now needs `app/web.config`. It refuses `keep` as it refuses `logs`, and `app_offline.htm` at any depth and in any letter case.
- The two font packages have their D-05 exception. They are not installed here.

## Task Commits

1. **Task 1: the smaller memory mode** - `8d81559` (test), `b326a71` (feat)
2. **Task 2: web.config that hides the private folders** - `4f34be4` (test), `9169c4d` (feat)
3. **Task 3: the two font exceptions** - `e7125c9` (test), `22f27c6` (build)

## Failing tests seen first

The evidence check gave `RED_EVIDENCE_OK` for each named test. Semantic assessment for all: the named test ran and failed on the planned assertion.

| Task | Named test | Result before the change |
|---|---|---|
| 1 | `the app runs with the smaller memory mode` | 15 passed, 1 failed |
| 2 | `a web.config that hides only logs is refused` | 121 passed, 15 failed |
| 2 | `app/wwwroot/APP_OFFLINE.HTM has no place in a package` | the same run |
| 2 | `app/Keep/marker.txt is refused` | the same run |
| 3 | `each font is allowed at its one approved version only` | 166 passed, 3 failed |

One of the 15 failures of Task 2, `the tracked web.config hides both folders`, failed only because the file did not exist yet.

## Checks run, with their results

All on the owner's PC.

| Check | Result |
|---|---|
| `node --test "tools/**/*.test.mjs"` (after the last change) | 1382 passed, 0 failed, 0 skipped |
| `node tools/server-tests.mjs`, full (after the last commit) | 227 passed, 0 failed, 0 skipped |
| `PublishedAppTests` (after Task 2): the published app answers `/health` and `/` | 1 passed |
| `dotnet build` of the test project, Release, not incremental | 0 warnings, 0 errors |
| `dotnet format --verify-no-changes`, server project | exit 0 |
| `licenses.mjs` | 253 npm packages, 0 failed, exit 0 |
| `workflow-rules.mjs` | exit 0 |
| `npm run build` in the client | exit 0 |
| Publish for `win-x64`, self-contained | exit 0, 0 warnings |
| `package-content.mjs` on that publish | 414 files, 0 findings |

The package check on the real publish used a stand-in database script and a stand-in notices file. The scratch folders were removed.

## Decisions Made

- Every `web.config` in the package is checked. A second one further down could otherwise slip in unread.
- The GitHub dependency review list got the two font names. See the first deviation.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The font exceptions also needed GitHub's review list**
- **Found during:** Task 3
- **Issue:** the plan listed only `package-exceptions.json`. A test of D-94 fails unless GitHub's dependency review names the same packages, and two more tests hold the exact lists.
- **Fix:** two lines in `.github/workflows/hygiene.yml`, and the matching lines in `workflow-content.test.mjs` and `package-age.test.mjs`. This follows D-05 and D-94. GitHub's list goes by name only. Our own check still allows only 5.3.1.
- **Committed in:** `e7125c9`, `22f27c6`

**2. [Rule 2 - Missing test] A test for "any other version is refused"**
- **Found during:** Task 3
- **Issue:** no test held that promise for the fonts.
- **Fix:** one test in `licenses.test.mjs` that reads the real exception file.
- **Committed in:** `e7125c9`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing test)
**Impact on plan:** no package added, no new rule. One CI setting grew by two names.

The plan said to leave Task 3 out if the gate refuses an exception with no package. It does not: the license checks only look an entry up. So the task was done.

## Issues Encountered

None.

## Known Stubs

None.

## To know for later plans

- IIS refuses a hidden segment anywhere in an address, not only at the start. So a page or API address with a part named `logs` or `keep`, such as `/admin/logs`, would work on the PC and fail on the host. This comes from how IIS request filtering works and was not tried here.
- Whether the host allows this section of `web.config` is still unknown (research A3). Plan 32 tests it.

## Requirements

DEP-06, DEP-09 and WEB-08 stay open. Later plans of this phase share them.

## Not run

IIS itself, so the refusal of `logs` and `keep` was not seen. The GitHub jobs, with the dependency review, actionlint and zizmor. Client tests and browser tests, because no client code changed. The server coverage gate. Nothing was pushed.

## User Setup Required

None.

## Next Phase Readiness

The fonts can be installed in Plan 08. The deploy plans can keep `logs`, `keep` and the offline page by name, because no package may hold them.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-27*

## Self-Check: PASSED

All six commits are in the history of the branch, and the files named above exist.
