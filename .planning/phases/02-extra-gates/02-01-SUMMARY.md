---
phase: 02-extra-gates
plan: "01"
subsystem: infra
tags: [dependabot, license, readme, repo-settings, github]
created: "2026-12-24T14:39:16-06:00"
updated: "2026-12-24T14:39:16-06:00"

requires:
  - phase: 01-core-gates
    provides: The GitHub settings tool and the settings tests
provides:
  - The setting of D-130 in the planned list, not yet sent
  - Dependabot settings for npm, NuGet and GitHub Actions
  - The MIT license and a readme, approved by the owner
affects: [02-12, early pull request of D-140, CodeQL, Dependabot]

actuals:
  tokens: 1235
  tasks: 3
  commits: 7
# Measured over the whole range. It also holds the commits of plans 02-02 and 02-04, which ran while this plan waited.
commits: 18
plan_head_before: e43fda940cc8da0ae393ba6862c8471cc18ad2b6
plan_head_after: 6230c7cd4eb83f3e87c1660b23d30d6ad8f30f6d

tech-stack:
  added: []
  patterns:
    - "A settings file that no other check reads is held by a test in tools/gates/project-settings.test.mjs"

key-files:
  created:
    - .github/dependabot.yml
    - LICENSE
    - README.md
  modified:
    - tools/repo-settings/settings.json
    - tools/repo-settings/repo-settings.test.mjs
    - tools/gates/project-settings.test.mjs

key-decisions:
  - "D-154: the readme says 'Pull requests from others are not accepted.', and the license and readme texts are approved"

patterns-established: []

requirements-completed: [CI-12, CI-09]

coverage:
  - id: D1
    description: "The settings tool plans to let only collaborators open pull requests"
    verification:
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/repo-settings/repo-settings.mjs --plan"
        status: pass
    human_judgment: false
  - id: D2
    description: "Dependabot groups its updates, runs monthly, waits 15 days and leaves out major versions"
    requirement: CI-12
    verification:
      - kind: unit
        ref: "tools/gates/project-settings.test.mjs#Dependabot groups its updates, waits 15 days and leaves out major versions"
        status: pass
    human_judgment: false
  - id: D3
    description: "The repo holds the MIT license and a readme that leaves out the parish's name, logo, photos and texts"
    requirement: CI-09
    verification:
      - kind: unit
        ref: "tools/gates/project-settings.test.mjs#the license names the owner and the readme says what it leaves out"
        status: pass
    human_judgment: false

duration: 5min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 01: Early merge content Summary

**The repo now holds the MIT license, a readme, monthly grouped Dependabot settings and the planned setting that limits pull requests to collaborators. Nothing was sent to GitHub.**

## Performance

- **Duration:** Task 3 took about 5 min. The start time of Tasks 1 and 2 was not recorded. Their commits run from 14:09:53 to 14:10:52.
- **Completed:** 2026-12-24T14:39:16-06:00
- **Tasks:** 3
- **Files:** 3 new, 3 changed

## Accomplishments

- D-130: the tool lists 11 calls. Call 10 is "Only collaborators open pull requests". Call 11 is still the rule for `main`.
- CI-12: Dependabot settings are in the repo, and a test compares the whole file.
- D-119: the license and the readme are committed with the texts the owner approved.

## Code commits (Plan 12 needs these six, in this order)

| # | Id | Title | Task |
|---|---|---|---|
| 1 | `91bfbae` | test(02-01): expect that only collaborators open pull requests | 1 |
| 2 | `fe90b49` | feat(02-01): plan the pull request setting | 1 |
| 3 | `6cb88b1` | test(02-01): expect the Dependabot settings | 2 |
| 4 | `e1b4de4` | ci(02-01): set how Dependabot updates packages | 2 |
| 5 | `8ffba5d` | test(02-01): expect the license and the readme note | 3 |
| 6 | `6230c7c` | docs(02-01): add the license and the readme | 3 |

None of them holds a file under `.planning/`. The planning commit of the ruling is `46448af`.

For the files these six change, `origin/main` is the same as the base of this plan. The local `main` branch is behind, so the small branch of D-146 should start from `origin/main`.

## TDD Gate Compliance

| Task | RED | GREEN | Run by |
|---|---|---|---|
| 1 | 34 tests, 7 failing | 34 passing | first executor |
| 2 | 14 tests, 1 failing | 14 passing | first executor |
| 3 | 15 tests, 1 failing with the two files moved out of the repo. `RED_EVIDENCE_OK` | 15 passing | this executor |

Task 3: the new test failed because `LICENSE` was not there. The other 14 passed. File hashes were the same before and after the move.

## Planted failures

| Planted | Result | Run by |
|---|---|---|
| Three separate edits of `.github/dependabot.yml` | The test failed each time | first executor |
| Another first line in `LICENSE` | The new test failed | this executor |
| Another name in the copyright line | The new test failed | this executor |
| A shorter note in `README.md` | The new test failed | this executor |

All were put back. The file hashes match the approved texts.

## Checks

Run by this executor, after Task 3.

| Check | Result |
|---|---|
| `node --test "tools/gates/project-settings.test.mjs"` | 15 tests, 15 passed, 0 failed, 0 skipped |
| `node tools/gates/private-details.mjs --staged`, with the two files staged | Exit 0, no output |
| Commit hook and secret scan, on each commit | Passed, no leaks found |
| `node --test "tools/**/*.test.mjs"` | 322 tests, 322 passed, 0 failed, 0 skipped |
| `node tools/repo-settings/repo-settings.mjs --plan` | Exit 0, 11 calls |

## Not done

- `--apply` and `--check` of the settings tool. Plan 12 does both, after the owner's yes.
- No YAML parser has read `.github/dependabot.yml`. The test compares its lines only. GitHub reads it once it is on `main`.

## Decisions Made

- D-154 (owner, 2026-12-24): "Only the owner opens pull requests." became "Pull requests from others are not accepted." Dependabot opens pull requests too, so the old sentence was not true.

## Deviations from Plan

- The readme differs from the plan's wording in that one sentence, by D-154.
- `.planning/PROJECT.md`: the line that says where each ruling came from now also names D-154.
- Task 1 has one extra test row, for a GitHub answer that leaves the field out.

No bug fix or added package was needed.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- The six commits above are ready for the early pull request (Plan 12).
- CI-12 and CI-09 stay open in `REQUIREMENTS.md`. Later plans of this phase share them.
- Dependabot may not update every NuGet lock file. The first real pull request shows it (Plan 27).

## Self-Check: PASSED

`LICENSE`, `README.md` and `.github/dependabot.yml` exist. The six code commits and `46448af` are on the branch.
