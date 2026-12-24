---
phase: 01-core-gates
plan: "03"
subsystem: infra
tags: [supply-chain, package-age, licenses, nuget-license, npm, dotnet-tools, node-test]

requires:
  - phase: 01-core-gates
    provides: "Locked NuGet restore with central versions (01-02); commit hook (01-01)"
provides:
  - "tools/gates/package-age.mjs: 15 day age gate for both NuGet lock files, the client lock file and the .NET tool list"
  - "tools/gates/licenses.mjs: client package license gate and the D-60 rule for the client project SDK"
  - "tools/gates/nuget-licenses.mjs: NuGet license gate with the approved nuget-license tool"
  - "tools/gates/package-exceptions.json: the one list of approved exceptions"
  - ".config/dotnet-tools.json: dotnet-ef 10.0.16 and nuget-license 4.0.20 as local tools"
affects: [01-05 (runs both NuGet gates), 01-09 (client lock file and lightningcss exceptions), 01-12 (CI calls the three gates), 01-13 (package record)]

actuals:
  tokens: 15148
  tasks: 3
  commits: 6
plan_head_before: 05b5c47456f5b83cf340783afbeb33af738d5e20
plan_head_after: df18b4b7cec9b3923c1923b674c0f3b905bae41f

tech-stack:
  added: ["dotnet-ef 10.0.16 (D-39), local tool", "nuget-license 4.0.20 (D-56), local tool, Apache-2.0"]
  patterns:
    - "One exception list, matched by system, exact name, exact version and kind"
    - "Gates take their clock, registry and tool as inputs, so no test uses the network"
    - "A gate that cannot check exits 2"

key-files:
  created:
    - .config/dotnet-tools.json
    - tools/gates/package-exceptions.json
    - tools/gates/package-age.mjs
    - tools/gates/package-age.test.mjs
    - tools/gates/licenses.mjs
    - tools/gates/licenses.test.mjs
    - tools/gates/nuget-licenses.mjs
    - tools/gates/nuget-licenses.test.mjs
  modified: []

key-decisions:
  - "Age is 15 full days to the second, as the plan says. How to count days is still open (B-4)."
  - "The age gate also fails a client package that npm would download from another address. The owner has not ruled on this."
  - "A workflow dotnet build, restore, test or publish line with no .csproj fails, because it would pick up the solution file. The owner has not ruled on this."
  - "The NuGet gate judges each license again and fails when a locked package was not looked at. The owner has not ruled on this."

patterns-established:
  - "An override for a license file is marked LicenseRef-D-nn, never given a real license name"

requirements-completed: []

coverage:
  - id: D1
    description: "A locked package or .NET tool under 15 days old, or with no publish date, fails unless an exact exception covers it"
    requirement: "SUP-07"
    verification:
      - kind: integration
        ref: "tools/gates/package-age.test.mjs (25 pass, 0 fail, 0 skipped)"
        status: pass
      - kind: other
        ref: "node tools/gates/package-age.mjs on the real files (exit 1: 10.0.16 packages under 15 days until 2026-12-23T17:57:48Z)"
        status: fail
    human_judgment: false
  - id: D2
    description: "A client license that is not allowed fails, and the client project SDK stays inside Visual Studio"
    requirement: "SUP-05"
    verification:
      - kind: integration
        ref: "tools/gates/licenses.test.mjs (18 pass, 0 fail, 0 skipped)"
        status: pass
      - kind: other
        ref: "node tools/gates/licenses.mjs (exit 0; there is no client lock file yet)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every locked NuGet package has an allowed license or an exact exception"
    requirement: "SUP-05"
    verification:
      - kind: integration
        ref: "tools/gates/nuget-licenses.test.mjs (9 pass, 0 fail, 0 skipped)"
        status: pass
      - kind: other
        ref: "node tools/gates/nuget-licenses.mjs (exit 0; 50 and 79 packages)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Neither project has a vulnerable or deprecated NuGet package"
    requirement: "SUP-06"
    verification:
      - kind: other
        ref: "dotnet list package --vulnerable and --deprecated, --include-transitive, both projects"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-23
status: complete
created: "2026-12-23T04:07:04-06:00"
updated: "2026-12-23T19:29:08-06:00"
---

# Phase 1 Plan 03: Age and license gates Summary

**Three dependency-free Node gates, written test first, check the age and license of every locked package. The real age run still fails for the 10.0.16 packages and must be re-run after 2026-12-23T17:57:48Z.**

## One check still to be re-run

`node tools/gates/package-age.mjs` must be run again **after 2026-12-23T17:57:48Z** (11:57:48 at offset -06:00). It should then exit 0.

- It exits 1 today: `checked 100 packages: 42 failed, 1 excepted`.
- All 42 failures are version 10.0.16: 41 NuGet packages and `dotnet-ef`. No other package fails.
- The latest publish time among them is `2026-12-08T17:57:48Z` (`dotnet-ef`).
- No exception was added, the limit was not changed and the clock was not faked.
- SUP-07 is not marked complete.

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-23T09:58:51Z
- **Completed:** 2026-12-23T10:07:04Z
- **Tasks:** 3 of 3
- **Files:** 8 created

## Accomplishments

- Each gate has tests that failed before its code was written, and each fails on bad samples.
- The NuGet license gate passes on the real projects. Only the two D-38 packages need their exception.
- The age gate reads the real publish dates from the registries.
- Both projects have no vulnerable and no deprecated package.

## Task Commits

1. **Task 1: age gate:** `6d31707` (test), `e1e98ad` (feat)
2. **Task 2: license gate:** `be3fc6f` (test), `79727f7` (feat)
3. **Task 3: NuGet licenses:** `b75fd74` (test), `df18b4b` (feat)

## TDD Gate Compliance

Each `feat` commit follows its `test` commit. Each failing run was made against a stand-in that judged nothing, and the classifier returned `RED_EVIDENCE_OK`.

| Tests | Before the code | Target that failed | After |
|---|---|---|---|
| Package age | 23 fail, 2 pass | a version one second younger than 15 days fails | 25 pass |
| Licenses | 16 fail, 2 pass | BlueOak-1.0.0 fails | 18 pass |
| NuGet licenses | 9 fail | the override list holds exactly the two D-38 packages with their versions | 9 pass |

Semantic assessment: each target ran and failed on its own assertion, because the stand-in reported nothing. None failed on loading or setup. The passes before the code were cases that expect no finding.

## Verification

```
$ node --test "tools/**/*.test.mjs"
tests 155, pass 155, fail 0, skipped 0   (exit 0)

$ node tools/gates/package-age.mjs
OLMCP.Server/packages.lock.json: 50 packages
OLMCP.Server.Tests/packages.lock.json: 79 packages
olmcp.client/package-lock.json: not on disk, not checked
.config/dotnet-tools.json: 2 packages
exception: dotnet-tool nuget-license 4.0.20: published 2026-12-11T10:20:19Z, ... (D-56)
checked 100 packages: 42 failed, 1 excepted   (exit 1, expected today)

$ node tools/gates/licenses.mjs
olmcp.client/package-lock.json: not on disk or in git, npm was not checked
exception: olmcp.client/olmcp.client.esproj: Microsoft.VisualStudio.JavaScript.Sdk 1.0.6165494 (D-60)
checked the client project rule in project files and 0 workflow files   (exit 0)

$ dotnet tool restore && node --test "tools/gates/nuget-licenses.test.mjs" && node tools/gates/nuget-licenses.mjs
tests 9, pass 9, fail 0, skipped 0
OLMCP.Server/OLMCP.Server.csproj: 50 packages, 0 failed, 2 excepted
exception: nuget Microsoft.Data.SqlClient.SNI.runtime 6.0.3 (D-38)
exception: nuget Microsoft.Identity.Client.NativeInterop 0.20.6 (D-38)
OLMCP.Server.Tests/OLMCP.Server.Tests.csproj: 79 packages, 0 failed, 2 excepted
exception: nuget Microsoft.Data.SqlClient.SNI.runtime 6.0.3 (D-38)
exception: nuget Microsoft.Identity.Client.NativeInterop 0.20.6 (D-38)   (exit 0)

$ dotnet list <project> package --vulnerable --include-transitive   (both projects)
has no vulnerable packages given the current sources
$ dotnet list <project> package --deprecated --include-transitive   (both projects)
has no deprecated packages given the current sources
```

The busy check ran before the full script run. Only an idle editor helper was running.

## Decisions Made

See `key-decisions` above. No new owner ruling was made. No package was added beyond the two approved tools.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] The age gate could judge one package while npm installs another**
- **Found during:** Task 1
- **Fix:** A client entry whose download address is not the registry address for its name and version fails.
- **Commit:** `e1e98ad`

**2. [Rule 2 - Missing Critical] The D-60 rule could be passed around**
- **Found during:** Task 2
- **Issue:** A `dotnet build` with no project file builds the solution file, which holds the client project.
- **Fix:** Such workflow lines fail. The rule also reads `.props` and `.targets` files, and every `.csproj`, not only the two of today.
- **Commit:** `79727f7`

**3. [Rule 2 - Missing Critical] The NuGet gate could pass without checking**
- **Found during:** Task 3
- **Issue:** The real tool leaves out its error list when it is empty, so a changed format could hide errors. It also reads the last restore, not the lock file.
- **Fix:** The gate judges each license again, fails a tool run that errors with nothing failed, and fails when a locked package is not in the answer.
- **Commit:** `df18b4b`

### Template

`requirements-completed` is empty, although the template asks for the plan's IDs. SUP-04 to SUP-07 are shared with later plans, and SUP-07 also waits for the age run.

---

**Total deviations:** 3 auto-fixed (all missing checks), 1 template point
**Impact on plan:** Stricter than the plan in the points above. No file beyond the eight planned.

## Issues Encountered

- The real tool output differs from its documentation: an empty error list is left out. The samples in the tests follow the real output.

## Open findings

3 new open findings, tracked privately (D-45). The owner has not ruled on them.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- **Plan 05 and 09:** their age gate step fails until 2026-12-23T17:57:48Z.
- **Plan 09:** client packages must come from the npm registry. Add the `lightningcss` exceptions at the exact locked versions.
- **Plan 12:** run `dotnet tool restore` and a package restore before `nuget-licenses.mjs`. Every `dotnet` build, restore, test or publish line in a workflow must name its `.csproj`.
- **For later:** `nuget-license` 4.0.21 exists. It was not looked at or installed.

## Self-Check: PASSED

The 8 files exist, and the 6 commits are ancestors of HEAD. One check is still to be re-run: see the top of this file.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*
