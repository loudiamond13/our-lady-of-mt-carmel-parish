# Phase 1: proof on GitHub

*Created: 2026-12-23T23:47:22-06:00 · Updated: 2026-12-24T00:14:15-06:00*

The phase pull request is green and waits for the owner. All six trials failed at the step they were made for. None was merged.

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
| 5 | Phase branch | `c87bf40` | 160 | All exit 0 |
| Trial | License | `96f6820` | 161 | All exit 0 |
| Trial | Too new | `b977e01` | 162 | All exit 0 |
| Trial | Warning | `165d150` | 163 | All exit 0 |
| Trial | Coverage | `e29301e` | 164 | All exit 0 |
| Trial | Skipped job | `b6a0285` | 165 | All exit 0 |
| Trial | Fake secret | `0848cf1` | 166 | One finding in each secret scan: the planted line. The other two exit 0 |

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

## Green after the fix

At `c87bf40`, `gh pr checks --required` listed `gate result` and `hygiene`, both as pass. The merge state was `CLEAN`. Auto-merge is off.

| Workflow | Run |
|---|---|
| `ci` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51522134385 |
| `hygiene` | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51522134367 |

## A newer push cancels the older run (CI-07)

`c87bf40` was pushed while `ci` was still running for `098369a`. That run ended as cancelled: https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/51522073574. Its `gate result` job failed, so a cancelled run does not count as a pass.

## Trials

Each was a draft pull request to `main` from its own branch, with one change on top of `c87bf40`.

| # | Trial | Pull request | Failing job | Failing step | Result |
|---|---|---|---|---|---|
| 1 | Fake secret | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/7 | `hygiene` | Secret scans of the new commits | As expected. One leak, in the planted file. All `ci` jobs passed |
| 2 | License | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/2 | `web`, `published-app`, `hygiene` | License check (`licenses.mjs`), Dependency review | As expected. `graceful-fs` 4.2.12, BlueOak-1.0.0 is not allowed. `gate result` failed |
| 3 | Too new | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/3 | `web`, `server`, `published-app` | Age check (`package-age.mjs`) | As expected. `@types/react` 19.3.4 was 9 days old. `gate result` failed |
| 4 | Warning | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/4 | `server`, `web`, `published-app` | Build | As expected. Error CS0168, an unused variable. `gate result` failed |
| 5 | Coverage | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/5 | `server` | Coverage check (`coverage.mjs`) | As expected. Tests passed, lines 76.47%, branches 53.5%. `gate result` failed |
| 6 | Skipped job | https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/6 | `gate result` | Every job must succeed | As expected. `published-app` was skipped, the other jobs passed |

- Only one commit skipped the commit check: `0848cf1` of trial 1 (D-57). The private details and hidden files checks were run by hand on it and passed. Its value is made up and stays public.
- Trials 2 and 3 downloaded no npm package in any job. In trial 2, `server` passed and restored its normal NuGet packages.
- Trials 2 and 3 changed only `package.json` and the lock file. No trial changed `.npmrc` or `package-exceptions.json`. npm's age setting was off for the one command of trial 3 only. Its remote setting was never turned off, and nothing was installed.
- Trial 6 was set to ready. Its merge state was `BLOCKED`, also after its checks had run again. It was then set back to draft. No merge was tried.
- All six are closed without a merge. Their branches and the trial folder are removed.
- GitHub showed 0 secret scanning alerts and 0 Dependabot alerts after the trials.

## Settings read back

`node tools/repo-settings/repo-settings.mjs --check`, exit 0, on 2026-12-23 and again on 2026-12-24:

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

## Not seen yet

Both workflows also run on a push to `main`, and a run there is never cancelled. This is first seen when the owner merges.
