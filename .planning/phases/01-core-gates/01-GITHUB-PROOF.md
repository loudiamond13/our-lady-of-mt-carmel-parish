# Phase 1: proof on GitHub

*Created: 2026-12-23T23:47:22-06:00 · Updated: 2026-12-23T23:57:06-06:00*

The first runs found one failure, in `hygiene`. The fix is pushed (D-94).

## Phase pull request

https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/1

Opened as ready for review, not as a draft.

## Pushes and scans

| Push | What | Last scanned commit | Commits in the scan | Result of the four checks |
|---|---|---|---|---|
| 1 | `main`, once (Plan 13) | `24544da` | 153 | All exit 0 |
| 2 | Phase branch | `289046f` | 156 | All exit 0 |
| 3 | Phase branch | `05a88ac` | 157 | All exit 0 |
| 4 | Phase branch, the fix | `098369a` | 159 | All exit 0 |

`main` is at `8e0f113` on GitHub.

## Merge is refused

At 2026-12-23T23:43:52-06:00, while `ci` was still running, GitHub reported the merge state `BLOCKED`. It still did after `ci` passed and `hygiene` failed.

## First runs

| Workflow | Run | Result |
|---|---|---|
| `ci` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51520177972 | Passed on the first run |
| `hygiene` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51520177191 | Failed at Dependency review |
| `hygiene`, after a title edit (D-83) | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51520622390 | Ran again, same failure. `ci` did not run again |

| Job | Time | What it showed |
|---|---|---|
| `published-app` | 1 min 59 s | LocalDB engine 17.0.4025.3, which is SQL Server 2025 (D-55). 1 test run, 0 skipped |
| `web` | 1 min 30 s | Script tests 223 of 223, 0 skipped. Client tests 4 of 4. End to end 12 of 12 |
| `server` | 1 min 21 s | SQL Server container. 196 tests and 1 report test passed, 0 skipped. Lines 273 of 275 (99.27%), branches 107 of 120 (89.16%) |
| `gate result` | 4 s | Passed |
| `hygiene` | 15 s | Hidden files, both secret scans, titles, workflow rules, `actionlint` and `zizmor` passed |

`zizmor` reported no findings and 4 suppressed ones.

## Fixed: dependency review

It refused `Microsoft.Identity.Client.NativeInterop` with an unknown license. The owner had approved this package's license by name (D-38), and our own NuGet license check allows that exact version. The list in `hygiene.yml` held only the D-05 packages.

The owner chose to add this one package to the list (D-94). A test in `tools/gates` was seen to fail first. It keeps GitHub's list in step with the license exceptions that the review can see. GitHub goes by name only, so our own check is still the one that holds the version.

## Accepted: four low scores

The same step warns that `totalist`, `mrmime`, `estree-walker` and `@jridgewell/resolve-uri` have a low OpenSSF Scorecard. The owner accepted these four on 2026-12-23 (D-95). The warnings stay on.

## Settings read back

`node tools/repo-settings/repo-settings.mjs --check`, exit 0, on 2026-12-23:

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
as planned: Rule "Protect main"
All settings are as planned.
```

## Not done yet

- A green phase pull request.
- A second push that cancels an older run (CI-07).
- The six trial pull requests.
