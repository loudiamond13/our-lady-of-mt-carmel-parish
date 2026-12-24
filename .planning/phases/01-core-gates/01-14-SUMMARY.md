---
phase: 01-core-gates
plan: "14"
subsystem: infra
tags: [github-actions, branch-rule, merge-gate, dependency-review, trial-pull-requests, proof]
created: "2026-12-24T00:16:00-06:00"
updated: "2026-12-24T00:20:21-06:00"

requires:
  - phase: 01-core-gates
    provides: "CI workflows and settings tool (01-12), `main` on GitHub with the planned settings and rule (01-13)"
provides:
  - "A green phase pull request that waits for the owner"
  - "Proof on GitHub that each check fails when it should, from six closed trial pull requests"
  - "A test that keeps the dependency review list in step with the license exceptions (D-94)"
affects: [every later pull request, Phase 2 (runtime pack check D-90, skipped client tests D-84)]

actuals:
  tokens: 5441
  tasks: 3
  commits: 6
plan_head_before: 289046ffef11b46d997a038319e57f23936adfbf
plan_head_after: 9d71312d10711cc557d0cbfa2af57b939e65e11a

tech-stack:
  added: []
  patterns:
    - "Four history checks run right before every push, with the scanned commit on record"

key-files:
  created:
    - tools/gates/dependency-review.test.mjs
    - .planning/phases/01-core-gates/01-GITHUB-PROOF.md
  modified:
    - .github/workflows/hygiene.yml
    - .planning/phases/01-core-gates/01-VALIDATION.md

key-decisions:
  - "GitHub's dependency review also allows Microsoft.Identity.Client.NativeInterop, and a test keeps its list in step with the license exceptions (D-94)"
  - "The four low OpenSSF scores are accepted and the warnings stay on (D-95)"

requirements-completed: [GATE-01, GATE-06, REPO-01, REPO-02, REPO-03, REPO-04, REPO-05, CI-04, CI-06, SUP-01, SUP-02, SUP-05, SUP-06, SUP-07, SAFE-03, SEC-01, TEST-06, CODE-01, HOST-01]

coverage:
  - id: D1
    description: "GitHub refuses a merge while gate result or hygiene is missing or failing"
    requirement: GATE-01
    verification:
      - kind: other
        ref: "Merge state BLOCKED on the phase pull request while ci ran, and on trial 6 set to ready. repo-settings --check exit 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "Each of six checks fails at the step it was made for"
    requirement: TEST-06
    verification:
      - kind: integration
        ref: "Trial pull requests 2 to 7, table in 01-GITHUB-PROOF.md"
        status: pass
    human_judgment: false
  - id: D3
    description: "The dependency review list matches the license exceptions that it can see"
    requirement: SUP-05
    verification:
      - kind: unit
        ref: "tools/gates/dependency-review.test.mjs, seen to fail first. 224 of 224 script tests"
        status: pass
    human_judgment: false
  - id: D4
    description: "The phase pull request is green"
    requirement: CI-04
    verification:
      - kind: other
        ref: "gh pr checks --required: gate result and hygiene pass at c87bf40. Checked again after the last push"
        status: pass
    human_judgment: false
  - id: D5
    description: "The merge is the owner's"
    requirement: SAFE-03
    verification: []
    human_judgment: true
    rationale: "Only the owner merges. Nothing was merged and auto-merge is off."

duration: "about 35min of agent time, not counting the wait for the owner"
completed: 2026-12-24
status: complete
---

# Phase 1 Plan 14: Proof on GitHub Summary

**The phase pull request is green, GitHub refused the merge while a check was missing or failing, and six trial pull requests each failed at the step they were made for.**

Phase pull request: https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/1. It waits for the owner. Links, job times, scans and settings are in `01-GITHUB-PROOF.md`.

## Performance

- **Time:** about 35 minutes of agent time, not counting the wait for the owner.
- **Tasks:** 3 of 3
- **Commits:** 6 from `289046f` to `9d71312`, measured. One of them (`96925f9`, the rulings) was made by the main session. The closing commit of this plan comes after.

## Accomplishments

- `ci` passed on its first run, with the SQL Server container on Linux and LocalDB on Windows.
- The LocalDB engine on GitHub is 17.0.4025.3, which is SQL Server 2025 (D-55).
- One failure on the first run was fixed test first (D-94).
- A newer push cancelled an older run (CI-07), and a title edit ran `hygiene` again (D-83).
- All six trials failed as expected, and all were closed without a merge.

## Task Commits

1. **Task 1: Publish and get the phase pull request green.** `05a88ac` (docs), `96925f9` (rulings), `098369a` (ci, the fix), `c87bf40` (docs)
2. **Task 2: Trial pull requests.** `12660c6` (docs)
3. **Task 3: Host answers and validation.** `9d71312` (docs)

Trial commits live only in their closed pull requests.

## Trials

| Trial | Pull request | Failed at |
|---|---|---|
| Fake secret | 7 | `hygiene`: secret scan |
| License | 2 | `web` and `published-app`: license check. `hygiene`: dependency review |
| Too new | 3 | `web`, `server`, `published-app`: age check |
| Warning | 4 | `server`, `web`, `published-app`: build |
| Coverage | 5 | `server`: coverage check |
| Skipped job | 6 | `gate result` |

## The four suppressed `zizmor` findings

All four are `anonymous-definition`, level informational: the jobs `server`, `web`, `published-app` and `hygiene` have no `name`. They are harmless. The check names that the branch rule asks for stay the job ids.

## Deviations from Plan

### Owner-approved changes

**1. Task 1 started at the push of the phase branch**

- `main` was pushed and set up in Plan 13 (D-93). It was not pushed again.

**2. Task 3 was not asked again**

- The host's answers were already recorded (D-85). `01-HOST-QUESTIONS.md` was read, is complete and was not changed.

### Auto-fixed Issues

**3. [Rule 3 - Blocking] Dependency review refused an approved package**

- **Found during:** Task 1, first `hygiene` run.
- **Issue:** GitHub could not read the license of `Microsoft.Identity.Client.NativeInterop`.
- **Fix:** It needed a looser rule, so the owner was asked first (D-94). The test failed first.
- **Committed in:** `098369a`

### Other

**4. `zizmor` was run once on the PC**

- **Why:** the GitHub log gives only a count of suppressed findings, and the repo downloads only the Linux build.
- **What:** the Windows build of the approved version 1.33.1, from the official release, in a temporary folder. Its checksum and build attestation were checked. It ran offline on the workflow files and was then deleted. Nothing was installed or added to the repo.

## Issues Encountered

- One finding about the checks is open. It was found during this plan and told to the main session only (D-45). The owner is away, so it is parked as B-24, with no detail.

## Requirements

- **Marked:** see `requirements-completed`.
- **Not marked:** `CI-01`, `CI-07` and `CI-08` also speak about pushes to `main`. That part is in the workflow files but first runs when the owner merges. `SAFE-01` waits for the owner.

## Known Stubs

None.

## User Setup Required

- The merge of the phase pull request is the owner's step (B-23).

## Next Phase Readiness

- After the merge, check that `ci` and `hygiene` pass on `main`, then mark `CI-01`, `CI-07` and `CI-08`.
- One manual check is open in `01-VALIDATION.md`: the owner reads the package and security records (B-25).

## Self-Check: PASSED

The files and commits named above exist. Script tests 224 of 224 and the workflow rules passed.
