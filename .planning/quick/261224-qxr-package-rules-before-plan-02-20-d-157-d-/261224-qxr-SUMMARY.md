---
phase: quick-261224-qxr
plan: "01"
subsystem: infra
tags: [package, notices, licenses, publish, ci-gates]
status: complete
created: "2026-12-24T19:40:53-06:00"
updated: "2026-12-24T19:41:21-06:00"

requires:
  - phase: 02-extra-gates
    provides: "package-content.mjs and notices.mjs from plans 02-09 and 02-18"
provides:
  - "D-157: no publish holds appsettings.Development.json"
  - "D-158: the notices name Tailwind CSS and Vite with their MIT text"
  - "D-159: stricter rules for the database folder, the page folder and the .NET runtime"
affects: [02-20, 02-27]

actuals:
  tokens: 4953
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 38ea04d853cbde75079ee8fbb72ce1a079c0003d
plan_head_after: d67a00d35f10dcadb99c040e83d4303ea3a745d7

tech-stack:
  added: []
  patterns:
    - "A short fixed list, held by a test, for shipped packages that the build list does not name"

key-files:
  created: []
  modified:
    - tools/gates/package-content.mjs
    - tools/gates/package-content.test.mjs
    - tools/gates/notices.mjs
    - tools/gates/notices.test.mjs
    - OLMCP.Server/OLMCP.Server.csproj
    - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs

key-decisions:
  - "A Vite license file with no end line is a finding. No notices file is written then."
  - "The notices command keeps its three arguments, so plan 02-20 needs no change."

requirements-completed: [CI-03, CI-02]

coverage:
  - id: D1
    description: "Only migrations.sql may be in database, and licenses.json is refused in app/wwwroot (D-159 a and b)"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "node --test tools/gates/package-content.test.mjs (62 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The notices name Tailwind CSS and Vite, and fail without the .NET runtime pack (D-158, D-159 c)"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "node --test tools/gates/notices.test.mjs (63 pass, 0 fail, 0 skipped)"
        status: pass
    human_judgment: false
  - id: D3
    description: "No publish holds the development settings, and the build output keeps them (D-157)"
    requirement: CI-03
    verification:
      - kind: integration
        ref: "dotnet test, trait Category=Published (1 passed, 0 failed, 0 skipped)"
        status: pass
    human_judgment: false

duration: 11min
completed: 2026-12-24
---

# Quick task 261224-qxr: Package rules before plan 02-20 Summary

**The package checks now refuse extra files in `database` and a license list in the page folder, the notices name Tailwind CSS, Vite and the .NET runtime, and a publish leaves the development settings out.**

## Performance

- **Duration:** about 11 min
- **Started:** 2026-12-24T19:30:44-06:00
- **Completed:** 2026-12-24T19:40:53-06:00
- **Tasks:** 3
- **Files modified:** 6

## Task Commits

1. **Task 1: Two more rules for the content of the package**
   - `418b2aa` test(261224-qxr): expect only the script in database and no license list in the page folder
   - `32a9a82` feat(261224-qxr): refuse other files in database and the license list in the page folder
2. **Task 2: Tailwind CSS, Vite and the .NET runtime in the notices**
   - `0686042` test(261224-qxr): expect Tailwind, Vite and the .NET runtime in the notices
   - `cbdf4da` feat(261224-qxr): name Tailwind, Vite and the .NET runtime in the notices
3. **Task 3: No development settings in a publish**
   - `acd98a7` test(261224-qxr): expect no development settings in a publish
   - `d67a00d` build(261224-qxr): keep the development settings out of every publish

None is pushed. No package or version changed, and nothing in `.github` changed.

## TDD evidence

Each RED record returned `RED_EVIDENCE_OK`, and the named test failed on the planned assertion.

| Task | RED | Why it failed | GREEN |
|------|-----|---------------|-------|
| 1 | 6 fail, 56 pass | The check gave 0 findings for each new case | 62 pass |
| 2 | 18 fail, 45 pass | 15 new cases, the two package counts, and the server list test with its two new bad lists | 63 pass |
| 3 | 1 fail | The published folder held the development file (failed before the database) | 1 pass |

No refactor commit was needed. For Task 3 the classifier needed the JUnit report of the test program and the full test name.

## Verification

- All script tests with the skip check: exit 0, `tests 818`, `pass 818`, `fail 0`, `skipped 0`, `todo 0`.
- `node tools/gates/workflow-rules.mjs`: exit 0.
- `node tools/gates/licenses.mjs --installed`: exit 0, `checked 182 npm packages: 0 failed, 14 excepted`.
- Published app test: exit 0, `total: 1`, `succeeded: 1`, `skipped: 0`.
- Real packages, tried once: `notices: 6 packages, 0 findings`. The parts of `tailwindcss 4.3.5` and `vite 8.4.1` hold the full MIT text, and none of Vite's build tools. The trial folder is removed.
- `git status --short`: only `.planning/quick/` and `.planning/state.json`.
- Extra, not in the plan: `dotnet format --verify-no-changes` passes for the test project and fails for the server project (see Issues).

## Deviations from Plan

None that changes behavior. Two small points:

- In the server list test, the three unsafe names now come with a runtime pack. Without it, the new runtime rule would refuse them by itself and hide a broken name rule. The expected results did not change.
- A compiler server (`VBCSCompiler`) that my test build started was still idle at the end. No other build was running, and I stopped it by its id.

## Issues Encountered

- The server format check fails on this PC with two `WHITESPACE` errors in `OLMCP.Server/Shared/Logging/SafeSink.cs`, lines 48 and 49: it asks for CRLF. This task did not touch that file. D-168 rules the `.editorconfig` that fixes this kind of failure.
- The working copy of `OLMCP.Server.csproj` already had one CRLF line, line 23. Git stores the file with LF, so the commit is clean.

## Limits

- A publish by hand into an older folder does not remove a file that is already there. Plan 02-20 removes the older folder first.
- The first full run on a real published app is Task 1 of plan 02-20.
- The real-package try used a made-up server list with only the .NET runtime pack, and the client list of an earlier build of the same day. No server package was read there.
- The package check did not run on a real package.
- CI has not run these commits. Of the server tests, only the published app test ran.

## Open question for the owner (not decided here, and it does not stop this plan)

**Two more small pieces of other people's work are in the shipped script, and D-158 does not name them.** Seen in the build of 2026-12-24 and in the source of Rolldown 1.3.4:

- **Rolldown** (MIT), the bundler inside Vite, puts a one line wrapper of its own at the start of the script.
- **es-module-shims** (MIT, Guy Bedford). Vite's small preload helper is based on it. Its notice is only in Rolldown's source on GitHub. No installed license file holds it, so no script can read it from `node_modules`.

Options:
- **A (recommended):** add `rolldown` to the fixed list, and keep the short es-module-shims notice as a text file in `tools/gates/license-texts` that the script adds. This names everything that ships.
- **B:** add `rolldown` and switch the preload helper off in `vite.config.ts`. Then no es-module-shims code ships. Older browsers may load later pages a little slower.
- **C:** leave the list at two. The notices then miss these two small pieces.

The answer is needed before the first package is uploaded, which is after the merge (plan 02-27). Plan 02-20 can run without it.

## User Setup Required

None.

## Next Phase Readiness

Plan 02-20 can start. Its commands need no change.

## Self-Check: PASSED

The six changed files and the summary exist. All six commits are in the history of the branch. Nothing is staged.
