---
phase: 01-core-gates
plan: "13"
subsystem: infra
tags: [security-review, cwe-top-25, supply-chain, secret-scan, first-push, hidden-files]
created: "2026-12-23T23:41:00-06:00"
updated: "2026-12-23T23:41:00-06:00"

requires:
  - phase: 01-core-gates
    provides: "CI workflows, repository settings tool and the history scans (01-01, 01-12)"
provides:
  - "Security review of Phase 1 against the 2026 CWE Top 25"
  - "Package record with checked facts and a ruling for each direct package, tool, action and image"
  - "First push report, with the owner's answers (D-87 to D-93)"
  - "A check that refuses files the secret scans cannot read (D-87)"
affects: [01-14 (trials and the phase pull request), Phase 2 (runtime pack check, D-90), Phase 3 (deploy rules)]

actuals:
  tokens: 12417
  tasks: 3
  commits: 7
plan_head_before: 3ba9986a91f51024716b2de3aac0c6fdb9e3c7d2
plan_head_after: 24544da1e41736c054814bdf345dc64cc73d95e3

tech-stack:
  added: []
  patterns:
    - "Before each push, four history checks run: gitleaks, betterleaks, private details and hidden files"

key-files:
  created:
    - .planning/phases/01-core-gates/01-CWE-REVIEW.md
    - .planning/phases/01-core-gates/01-PACKAGE-RECORD.md
    - .planning/phases/01-core-gates/01-FIRST-PUSH.md
    - tools/gates/hidden-files.mjs
    - tools/gates/hidden-files.test.mjs
  modified:
    - tools/hooks/pre-commit
    - tools/hooks/pre-commit.test.mjs
    - .github/workflows/hygiene.yml
    - .planning/PROJECT.md

key-decisions:
  - "The commit hook and hygiene refuse files that the secret scans cannot read, except png, ico and woff2 (D-87)"
  - "The two package trials use @types/react 19.3.4 and graceful-fs 4.2.12 (D-88)"
  - "The SQL Server image and FFmpeg are license exceptions, for tests only (D-89)"
  - "Phase 2 adds a check for the .NET runtime packs (D-90)"
  - "The owner said yes to each publishing step. The merge stays the owner's (D-91)"
  - "The project keeps SHA-1 commit ids, and no forced push is allowed (D-93)"

requirements-completed: [SUP-04]

coverage:
  - id: D1
    description: "Security review against the 2026 CWE Top 25"
    requirement: SEC-01
    verification:
      - kind: other
        ref: "The plan's CWE count command: 25 ids, exit 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "Package record with a row and a ruling for each direct package and tool"
    requirement: SUP-04
    verification:
      - kind: other
        ref: "licenses.mjs, package-age.mjs, nuget-licenses.mjs and npm audit: exit 0. 38 direct packages and tools have a row"
        status: pass
    human_judgment: false
  - id: D3
    description: "The whole history was scanned before anything was pushed"
    requirement: SAFE-01
    verification:
      - kind: other
        ref: "Four history checks over 153 commits at 24544da: exit 0 (main session)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Files that the scans cannot read are refused"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "node --test \"tools/**/*.test.mjs\": 223 passed, 0 failed, 0 skipped"
        status: pass
      - kind: other
        ref: "node tools/gates/hidden-files.mjs --history: exit 0"
        status: pass
    human_judgment: false
  - id: D5
    description: "The owner answered each publishing step before it was done"
    requirement: SAFE-03
    verification: []
    human_judgment: true
    rationale: "Only the owner can give and confirm a yes. The answers are in 01-FIRST-PUSH.md and D-91 to D-93."

duration: "about 15min for Tasks 1 and 2. Task 3 waited for the owner"
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 13: Records, history scan and the first push Summary

**The security review and package record are written, the whole history passed its scans, the owner answered each publishing step, and `main` is on GitHub with the planned settings and rule.**

## Performance

- **Time:** about 15 minutes for Tasks 1 and 2. Task 3 waited for the owner.
- **Tasks:** 3 of 3
- **Commits:** 7 from `3ba9986` to `24544da`, measured. Two were made by the plan executor for Tasks 1 and 2. Five were made by the main session.

## Accomplishments

- One row for each of the 25 weaknesses, and a proof line for each high threat of the earlier plans.
- A record of each direct package, tool, action and image. No advisory or deprecation touches a version in use.
- Both secret scanners and the private details check passed on the full history before the push.
- One gap in the scans was found, fixed test first and closed (D-87). No private finding is open.
- The owner's answers are recorded as D-87 to D-93. The host's answers are D-85 and D-86.

## Task Commits

1. **Task 1: Security review and package record.** `1e531f9` (docs)
2. **Task 2: Scan everything that will become public.** `491f169` (docs)
3. **Task 3: Owner creates the public repo and answers one table.** `b66f38e`, `f289658`, `24544da` (docs)

Also in this plan:

- `fe80fed` (docs): the host's answers (D-85, D-86)
- `303b976` (ci): refuse files that the secret scans cannot read (D-87)

## What happened on GitHub

The main session did this, with the owner's yes. The plan executor made no call to GitHub that changes anything.

- The first repo held a readme and used SHA-256 ids. The owner deleted it. An empty public SHA-1 repo was made and is `origin`.
- 153 commits at `24544da` were scanned. The four checks ended with exit 0.
- `main` was pushed once at `8e0f113`, without force.
- `repo-settings --apply` ended with 0. `--check` ended with 0 and "All settings are as planned".

## Decisions Made

See `key-decisions` above. The full text is in `.planning/PROJECT.md`.

## Deviations from Plan

### Owner-approved changes

**1. Part of Plan 14 was done here**

- The plan says not to push in this plan.
- With the owner's yes, the main session did the first steps of Plan 14, Task 1: one push of `main`, then the settings and the rule for `main`.
- Plan 14 must not do these steps again. It checks them.

**2. The repo was made twice (D-92, D-93)**

- Git cannot push between SHA-256 and SHA-1. D-92 allowed one forced push over the readme. D-93 replaced it. No forced push was made.

**3. No package fitted the too-new rule of Task 2**

- Each version published in the last 5 days needed a package that the lock file does not hold.
- The owner chose `@types/react` 19.3.4, which is older (D-88). The trial must run by 2026-12-28.

### Auto-fixed Issues

**4. [Rule 2 - Missing critical check] The scans could not read some files**

- **Found during:** Task 1.
- **Issue:** The scans saw no lines in a text file that git treats as binary. It was kept private until fixed (D-45).
- **Fix:** After the owner's ruling (D-87), the main session added `tools/gates/hidden-files.mjs` to the hook and to `hygiene`, test first.
- **Committed in:** `303b976`

**5. [Later ruling] Scan options**

- The scans ran with `--ignore-gitleaks-allow` and the log options of `hygiene.yml` (D-80). The plan's own shorter commands were also run.

## Issues Encountered

- The database was in use by the owner, so the plan executor ran no server test, no end-to-end test and no build. The review says this. Its last full server run is 198 of 198 on 2026-12-23, before `8dcb886`.
- `01-CWE-REVIEW.md` was written before the fix. Its Findings section still says 1 open finding. No finding is open now.

## Requirements

- **Marked:** `SUP-04`.
- **Not marked:** `SAFE-01` needs the scan on GitHub to run. `SEC-01` and `SAFE-03` are shared with Plan 14, which is not done.

## Known Stubs

None.

## User Setup Required

None for this plan. One check of backlog B-20 is still open: the development database. The owner ran F5 and it works.

## Next Phase Readiness

Plan 14 is next. Its notes in `01-14-PLAN.md` hold the changes from D-85, D-87, D-88 and D-91.

## Self-Check: PASSED

The files and commits named above exist.
