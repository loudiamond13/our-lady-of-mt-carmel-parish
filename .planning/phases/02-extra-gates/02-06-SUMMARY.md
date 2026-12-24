---
phase: 02-extra-gates
plan: "06"
subsystem: testing
tags: [ci, gate, nuget, runtime-packs, advisories, licenses]
created: "2026-12-24T14:57:30-06:00"
updated: "2026-12-24T14:57:30-06:00"

requires:
  - phase: 01-core-gates
    provides: The age and license gates and the exception list in tools/gates
provides:
  - "`runtime-packs.mjs` checks the license, age and advisories of the .NET runtime packs (D-90)"
  - "An exception can name a ruling with two or three digits, such as D-133"
  - "`readRegistry`, the read with three tries that gates can share"
affects: [02-18]

actuals:
  tokens: 8277
  tasks: 2
  commits: 4
commits: 4
plan_head_before: b748066988ad3a704c2cefa97c2c4ff49d8ed324
plan_head_after: 0dbf761a04f6b58be6ad0864b922a0558523d7e7

tech-stack:
  added: []
  patterns:
    - "A gate that reads an outside list treats an unknown shape or form as 'could not run', never as clean"

key-files:
  created:
    - tools/gates/runtime-packs.mjs
    - tools/gates/runtime-packs.test.mjs
  modified:
    - tools/gates/package-age.mjs
    - tools/gates/package-age.test.mjs

key-decisions:
  - "D-90: a preview end of an advisory range sorts below the release with the same numbers. A checked version with a preview label is still an error"
  - "D-90: the gate also ends with 2 for an empty advisory list, a page outside api.nuget.org and a range written backwards. This is stricter than the plan"

patterns-established:
  - "An error from the file system is never printed as it is, because it holds the full path"

requirements-completed: []

coverage:
  - id: D1
    description: "An exception can name a ruling with two or three digits, and the age gate still passes on the repo"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "tools/gates/package-age.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/gates/package-age.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "A runtime pack with a license that is not allowed, under 15 days or with a listed hole fails the gate, and an empty list or an unreadable source is never a pass"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "tools/gates/runtime-packs.test.mjs"
        status: pass
      - kind: integration
        ref: "dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode && node tools/gates/runtime-packs.mjs"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 06: Check of the .NET runtime packs Summary

**A new gate checks the license, age and advisories of the three .NET runtime packs that no lock file lists. All three pass today. No workflow runs it yet.**

## Performance

- **Duration:** about 6 min
- **Started:** 2026-12-24T14:50:36-06:00
- **Completed:** 2026-12-24T14:56:55-06:00
- **Tasks:** 2
- **Files:** 2 new, 2 changed

## Accomplishments

- The gate reads the packs from the restore file, and each license from the pack's nuspec.
- The date comes from the same code as the age gate, and the exceptions from the same list.
- A pack on NuGet's list of known holes is a finding. No exception can cover it.
- No package folder is printed. Its path holds a user name on a PC.
- A ruling such as D-133 can now be named in the exception list.

## Task Commits

1. **Task 1: Three-digit rulings and one shared read** - `8a9ed93` (test), `a52c5cc` (feat)
2. **Task 2: Runtime packs: license, age and advisories** - `630b5b0` (test), `0dbf761` (feat)

## TDD Gate Compliance

Each `test` commit comes before its `feat` commit. Each test commit holds empty exports, so the tests fail on their assertions and not on a missing file.

| Task | RED | Evidence check | GREEN |
|---|---|---|---|
| 1 | 30 tests, 4 failed (the new and changed ones) | `RED_EVIDENCE_OK` | 30 of 30 passed |
| 2 | 21 tests, 21 failed | `RED_EVIDENCE_OK` | 21 of 21 passed |

No refactor commit was needed.

## Checks

| Check | Result |
|---|---|
| `node --test "tools/gates/package-age.test.mjs"` | 30 tests, 30 passed, 0 skipped |
| `node tools/gates/package-age.mjs` | Exit 0, `checked 298 packages: 0 failed, 1 excepted` |
| `node --test "tools/gates/runtime-packs.test.mjs"` | 21 tests, 21 passed, 0 skipped |
| Locked restore, then `node tools/gates/runtime-packs.mjs` | Exit 0, output below |
| `node --test "tools/**/*.test.mjs"` | 379 tests, 379 passed, 0 failed, 0 skipped |
| `node tools/gates/licenses.mjs` | Exit 0 |

The real run:

```
nuget Microsoft.AspNetCore.App.Runtime.win-x64 10.0.16: license MIT, published 2026-12-08
nuget Microsoft.NETCore.App.Runtime.win-x64 10.0.16: license MIT, published 2026-12-08
nuget Microsoft.WindowsDesktop.App.Runtime.win-x64 10.0.16: license MIT, published 2026-12-08
checked 3 runtime packs: 0 findings, 0 excepted
```

Two more checks against the live advisory list, with throwaway scripts outside the repo:

| Check | Result |
|---|---|
| A scratch project that names the three packs at 10.0.15, which has known holes (D-39) | Exit 1, 4 findings, for the ASP.NET and .NET packs |
| `inRange` on every range of the whole list | 8398 ranges, none refused |

## Decisions Made

- **Preview range ends are compared.** The live list has ranges such as `[10.0.0-preview.1.25120.3, 10.0.14]` for all three packs. If such an end were an error, the gate could never pass. The plan's error for a preview label applies to the version that is checked. A preview end sorts below the release with the same numbers, which is the usual version order.
- **Stricter than the plan.** The gate ends with 2 for an advisory list with no packages, a page address outside `api.nuget.org` and a range whose start is above its end. It also refuses a pack name that could leave the package folder. The owner has not ruled on these.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The same finding was printed several times**
- **Found during:** Task 2, the check with 10.0.15
- **Issue:** Several advisories give the same range, so the output repeated one line up to five times.
- **Fix:** Each pack and range is printed once. A case in the tests was seen to fail first.
- **Files:** `tools/gates/runtime-packs.mjs`, `tools/gates/runtime-packs.test.mjs`
- **Commit:** `0dbf761`

### Smaller differences

- The test of the real exception list now uses `rulingForm` too. It had its own two-digit form.
- The `feat` commit of Task 2 also changes two expected messages in the tests.
- A finding for a known hole names the pack and the range, not the advisory's address, because the plan says names and versions only.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 18 puts the gate into CI, after the restore.
- The Windows desktop pack is checked too, although the app may not ship it (flagged in the plan).
- CI-02 stays open in `REQUIREMENTS.md`. Later plans also cover it.

## Self-Check: PASSED

The files exist and the four commits are on the branch.
