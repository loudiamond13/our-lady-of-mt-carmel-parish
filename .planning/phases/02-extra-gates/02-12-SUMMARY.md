---
phase: 02-extra-gates
plan: "12"
subsystem: infra
tags: [dependabot, license, repo-settings, github, nuget]
created: "2026-12-24T22:04:19-06:00"
updated: "2026-12-24T22:04:19-06:00"

requires:
  - phase: 02-extra-gates
    provides: The six early commits and the planned setting of Plan 01
provides:
  - The MIT license, the readme and the Dependabot settings on main
  - The setting of D-130 on GitHub
  - Proof that Dependabot opens pull requests under that setting
affects: [02-16, 02-24, 02-25, 02-27, CodeQL, Dependabot]

actuals:
  tokens: 2480
  tasks: 3
  commits: 3
# Measured from the start of this plan to the summary. It also holds the commits of other plans and quick tasks, which ran while this plan waited.
commits: 63
plan_head_before: 58ab5cefbac9dc9045b1d9bfeb369f2ed50c67f2
plan_head_after: 52d68a19d0067446bfa8d16964b7c129758bb587

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/02-extra-gates/02-GITHUB-PROOF.md
  modified:
    - .planning/PROJECT.md

key-decisions:
  - "D-182: pull request 8 was merged by the session on the owner's word, with the seven boxes not ticked. D-118 is unchanged"
  - "Dependabot opens pull requests with only collaborators allowed (D-130). Its NuGet update misses the test project's lock file, which is open for the owner"

patterns-established: []

requirements-completed: [CI-12]

coverage:
  - id: D1
    description: "Only collaborators open pull requests, and GitHub shows it"
    requirement: CI-12
    verification:
      - kind: other
        ref: "node tools/repo-settings/repo-settings.mjs --check"
        status: pass
    human_judgment: false
  - id: D2
    description: "The license, the readme and the Dependabot settings are on main"
    verification:
      - kind: other
        ref: "git show origin/main:LICENSE"
        status: pass
      - kind: other
        ref: "ci and hygiene on main for 4376176"
        status: pass
    human_judgment: false
  - id: D3
    description: "Dependabot can open pull requests with the setting on"
    requirement: CI-12
    verification:
      - kind: other
        ref: "gh pr list --app dependabot --state all: pull requests 9 and 10"
        status: pass
    human_judgment: false

duration: 11min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 12: Early merge and Dependabot test Summary

**The license, the readme and the Dependabot settings are on `main`, and Dependabot opened two pull requests with only collaborators allowed. The NuGet one fails `ci` because of a Dependabot limit.**

## Performance

- **Duration:** about 11 min of work. Waiting for the owner is not counted.
- **Completed:** 2026-12-24T22:04:19-06:00
- **Time of the merge:** 2026-12-25T03:46:42Z (2026-12-24T21:46:42-06:00). D-136 needs it.
- **Tasks:** 3

## Accomplishments

- D-130: the setting is on. `--check` ended with 0 before the merge and again after it.
- D-140 and D-141: pull request 8 is on `main` as `4376176`, with `LICENSE`.
- CI-12: Dependabot ran for all three lines by itself. Proof: `02-GITHUB-PROOF.md`.

## Task Commits

| Task | What | Commit |
|---|---|---|
| 1 | The owner's yes to the settings and the push (D-155, D-156), made before this executor | `58ab5ce` |
| 2 | `docs(02-12): record the early pull request` | `2292e4b` |
| 3 | `docs(02-12): record how the early pull request was merged (D-182)` | `e31fbe7` |
| 3 | `docs(02-12): record the early merge` | `52d68a1` |

On the small branch: `6e053d9`, `dd71c4c`, `96b0e3e`, `16dbc8f`, `e63a9e5`, `90675c9`, squashed into `4376176`.

## Checks

| Check | Result |
|---|---|
| Four full-history scans before the push | All exit 0 |
| `repo-settings.mjs --check`, after the merge | "All settings are as planned.", exit 0 |
| `gh pr checks --required` on pull request 8, before the merge | `gate result` and `hygiene` pass, exit 0 |
| `ci` and `hygiene` on `main` for `4376176` | All five jobs passed |
| `git show origin/main:LICENSE` | Exit 0 |
| `git worktree list` | No longer names `olmcp-early` |
| `gh pr list --app dependabot --state all` | 9 and 10, both open |

## Deviations from Plan

1. **The session merged, not the owner on GitHub's page.** The owner wrote "merge pr8" in the chat. The main session did the squash merge, tied to head `90675c9`, after all checks were green.
2. **The seven boxes were not ticked**, by the owner or anyone else. The pull request was not edited. It was for this pull request only, and D-118 is unchanged (D-182).
3. **D-182 was recorded in `PROJECT.md`.** The plan's owner rules ask for a ruling for each answer.
4. **`git branch -D`** removed the small local branch. A squash merge makes `-d` refuse. The worktree was clean and the two trees were the same.
5. **"Check for updates" was not needed.** Dependabot started by itself.

No code was fixed and no package was added.

## Open question for the owner: the NuGet lock file

Pull request 10 fails with NU1004. Dependabot updated `Directory.Packages.props` and the server's lock file, but not `OLMCP.Server.Tests/packages.lock.json`. The cause is a Dependabot limit, not `dependabot.yml` (see the proof file: issues 13950 and 12318 in `dependabot/dependabot-core`). It can happen again with any NuGet package that the test project gets through the server project.

| # | Option | Effect |
|---|---|---|
| 1 (recommended) | Leave the setup as it is. When you want an update, a session makes the same change on its own branch, with all lock files, and runs the checks. The Dependabot pull request then serves as the notice | Free. No new rights and no weaker check. Some hand work for each NuGet update you take |
| 2 | A small workflow writes the missing lock file into Dependabot's pull request | No hand work. A workflow gets the right to write to the repo, which the read-only rule avoids today, and a push with the default token starts no checks by itself |
| 3 | Take the NuGet line out of `dependabot.yml` | No red pull requests. No monthly notice of NuGet updates, and security updates for NuGet would still hit the same limit |

None of these was tried or changed.

**Pull request 10 itself:** it moves `Microsoft.Identity.Client.NativeInterop` to 0.20.8. Its license exception is for 0.20.6 (D-38, `tools/gates/package-exceptions.json`), and D-94 says our own license check allows the exact version only. So it needs a new ruling, also with a fixed lock file. That check did not run, because the restore failed first.

**Pull request 9:** its checks pass, but `vite` 8.4.2 has no yes from the owner yet. Dependabot pull requests are merged only once the merge script is on `main`.

## Issues Encountered

Pull request 10 fails `ci`, as above.

## User Setup Required

None.

## Next Phase Readiness

- Plan 16 no longer waits for this plan.
- Plan 24 brings `main` into the phase branch. It was not done here.
- Plan 25: the license is on `main`. CodeQL still waits for 2026-12-29 18:03 UTC (D-136).
- Plan 27 looks at Dependabot again. No GitHub Actions update was due.
- CI-12 stays open in `REQUIREMENTS.md`, because later plans share it.

## Self-Check: PASSED

`02-GITHUB-PROOF.md` exists. `2292e4b`, `e31fbe7`, `52d68a1` and `58ab5ce` are on the branch, and `4376176` is on `origin/main`.
