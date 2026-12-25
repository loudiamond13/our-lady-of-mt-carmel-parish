# Phase 2: proof on GitHub

*Created: 2026-12-24T17:40:54-06:00 · Updated: 2026-12-24T22:04:30-06:00*

The setting of D-130 is on. The early pull request is merged, and `LICENSE` is on `main`. Dependabot opens pull requests with the setting on. One of its two first pull requests fails `ci`.

| Ruling | Result | Proof |
|---|---|---|
| D-130 | Met. Only collaborators may open pull requests, and Dependabot still can | `--check` as planned before the merge. Pull requests 9 and 10 came after it |
| D-140 | Met, with one difference in who merged (D-182) | Pull request 8 holds the six early files and is on `main` |
| D-141 | Met since 2026-12-25T03:46:42Z | `git show origin/main:LICENSE` ends with 0 |

## Early pull request

https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/8

Opened as ready for review, from `chore/license-and-dependabot` to `main` (D-140, D-146, D-156). It changes six files:

- `.github/dependabot.yml`
- `LICENSE`
- `README.md`
- `tools/gates/project-settings.test.mjs`
- `tools/repo-settings/repo-settings.test.mjs`
- `tools/repo-settings/settings.json`

The branch starts at `origin/main` (`7cb1cd6`). Its six commits are copies, in order, of the six code commits of Plan 01:

| From the phase branch | On the small branch |
|---|---|
| `91bfbae` | `6e053d9` |
| `fe90b49` | `dd71c4c` |
| `6cb88b1` | `96b0e3e` |
| `e1b4de4` | `16dbc8f` |
| `8ffba5d` | `e63a9e5` |
| `6230c7c` | `90675c9` |

On the PC, the two changed test files ran on the small branch: 49 tests, 49 passed, 0 failed, 0 skipped.

## Push and scans

One push, at about 2026-12-24T17:36:29-06:00. Only the small branch was pushed. No history was rewritten.

| Last scanned commit | Commits in the scan | gitleaks | betterleaks | Private details | Hidden files |
|---|---|---|---|---|---|
| `90675c9b8ee79eab54c5a16c66bcbf27bb2f8f14` | 323, from all local refs | Exit 0 | Exit 0 | Exit 0 | Exit 0 |

## Settings (D-130, D-155)

Sent with `repo-settings.mjs --apply` at about 2026-12-24T17:36:00-06:00, before the push. It ended with 0.

Just before it, `--check` ended with 1 and one difference: GitHub had `all` for who may open pull requests. Everything else was as planned.

`--check` at 2026-12-24T17:40:47-06:00 ended with 0:

```
as planned: Squash merges only, and merged branches are deleted
as planned: Secret scanning with push protection
as planned: Private vulnerability reports
as planned: Dependabot alerts
as planned: Dependabot security updates
as planned: Only chosen actions, pinned to full commits
as planned: The chosen actions are GitHub's own
as planned: Read-only default token, and no approving of pull requests
as planned: Approval for all outside contributors
as planned: Only collaborators open pull requests (D-130)
as planned: Rule "Protect main"
All settings are as planned.
```

## Checks on the pull request

All passed on the first push, with no annotations. No fix was needed.

| Check | Time | What it showed |
|---|---|---|
| `server` | 1 min 32 s | 210 tests and 1 report test passed, 0 skipped. 0 build warnings |
| `web` | 1 min 22 s | Script tests 318 of 318, 0 skipped. Client tests 4 of 4. End to end 14 of 14. 0 warnings in build and lint |
| `published-app` | 2 min 3 s | 1 test passed, 0 skipped. 0 build warnings |
| `gate result` | 3 s | Passed |
| `hygiene` | 17 s | Both secret scans of the 6 new commits found no leaks. Dependency review found nothing |

The pull request text was edited once to add these results, so `hygiene` ran again and passed.

| Workflow | Run |
|---|---|
| `ci` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51687529970 |
| `hygiene`, first | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51687529933 |
| `hygiene`, after the edit | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51687913615 |

At 2026-12-24T17:40:54-06:00, `gh pr checks --required` ended with 0, the merge state was `CLEAN` and auto-merge was off. All seven boxes were open.

## The merge

Pull request 8 was squash merged into `main` at **2026-12-25T03:46:42Z** (2026-12-24T21:46:42-06:00). This is the time that D-136 needs.

| Item | Value |
|---|---|
| Merge commit | `43761765680607121222d91259a864c3623361b0` |
| Head that was merged | `90675c9b8ee79eab54c5a16c66bcbf27bb2f8f14` |
| Title | `chore: add the license, the readme and the Dependabot settings (#8)` |
| Files | The six listed above |

**This differs from the plan.** The plan had the owner tick the seven boxes and press "Squash and merge". The owner wrote "merge pr8" in the chat, and the main session did the merge on GitHub, after all checks were green. The seven boxes were not ticked, and nobody ticked them. They are still open. It was for this pull request only (D-182). D-118 is unchanged.

On `main`, the runs for the merge commit passed:

| Workflow | Jobs | Run |
|---|---|---|
| `ci` | `server`, `web`, `published-app`, `gate result` passed | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51719440222 |
| `hygiene` | `hygiene` passed | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51719440403 |

Checked after the merge: the worktree was clean at `90675c9`, and the tree of the small branch was the same as the tree of the merge commit. Then the worktree and the local branch were removed. GitHub had already removed the remote branch.

## Dependabot (D-130, CI-12)

**Yes**, as of 2026-12-24: Dependabot can open pull requests with only collaborators allowed. It started by itself after the merge. Nobody had to press "Check for updates".

| Line in `dependabot.yml` | Run | Result |
|---|---|---|
| npm, `/olmcp.client` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51719445041 | Pull request 9 |
| NuGet, `/` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51719445121 | Pull request 10 |
| GitHub Actions, `/` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51719445059 | No pull request: "No update needed" for all four actions |

| Pull request | Group | Title | Checks |
|---|---|---|---|
| https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/9 | `npm` | `build: Bump vite from 8.4.1 to 8.4.2 in /olmcp.client in the npm group` | All five passed |
| https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/10 | `nuget` | `build: Bump the nuget group with 1 update` | `server`, `published-app` and `gate result` failed. `web` and `hygiene` passed |

Both are open. Nothing was merged, closed, commented on, rebased or pushed. Neither package version has the owner's yes.

Both titles start with `build:`, as planned. The `ci:` prefix is set for the actions line, but no pull request shows it yet. The merge commit title starts with `chore:`, the title the plan gave it.

The 15 day wait was at work: the NuGet run skipped `nuget-license` 4.0.21 "due to cooldown settings" (published 2026-12-14).

### Why pull request 10 fails

`dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode` stops with NU1004 (run https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51719723095). The pull request moves `Microsoft.Identity.Client.NativeInterop` from 0.20.6 to 0.20.8 in `Directory.Packages.props` and in `OLMCP.Server/packages.lock.json`. `OLMCP.Server.Tests/packages.lock.json` still says 0.20.6. The test project gets this package through its reference to the server project.

This is a limit of Dependabot, not of our `dependabot.yml`:

- The run log shows that `directory: /` found `OLMCP.slnx` and all three projects, the test project too. It then updated the package for `OLMCP.Server.csproj` only.
- The same fault is open in Dependabot's own repo: https://github.com/dependabot/dependabot-core/issues/13950, "Dependabot does not update packages.lock.json for projects affected transitively via <ProjectReference> (Central Package Management + locked mode)", and https://github.com/dependabot/dependabot-core/issues/12318, "Dependabot not updating all required packages.lock.json files from referencing projects". On the second one, a contributor to Dependabot wrote on 2025-09-03: "Good find, we'll likely have to pre-scan the repo to find all packages.lock.json files and their associated csproj."

What to do about it is an open question for the owner (see the summary of Plan 12).

## Not proven

- A Dependabot pull request for GitHub Actions: there was nothing to update. Plan 27 looks again.
- The seven boxes and the check that reads them: no box was ticked.
