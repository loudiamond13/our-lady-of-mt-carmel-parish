# Phase 2: proof on GitHub

*Created: 2026-12-24T17:40:54-06:00 · Updated: 2026-12-24T17:40:54-06:00*

The setting of D-130 is on. The early pull request is green and waits for the owner. It is not merged.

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

## Not proven yet

- Dependabot: no pull request from it exists yet. It is tried after the merge.
- GitHub reads `.github/dependabot.yml` only once it is on `main`.
- `LICENSE` is not on `main` yet, so D-141 is not met yet.
