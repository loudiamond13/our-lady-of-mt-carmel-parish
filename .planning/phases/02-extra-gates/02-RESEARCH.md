# Phase 2: Extra gates - Research

*Created: 2026-12-24T10:50:00-06:00 · Updated: 2026-12-25T12:37:47-06:00*

**Researched:** 2026-12-24
**Domain:** GitHub Actions, rulesets, merge tooling, security scans, deploy package
**Confidence:** HIGH for GitHub rules, the repo's own files and tool versions. MEDIUM for how ZAP results look in the Security tab and how Dependabot behaves here. Both need a live test.

<user_constraints>
## User Constraints (from CONTEXT.md)

Copied from `02-CONTEXT.md`. The IDs are rulings in `.planning/PROJECT.md`.

### Locked Decisions

The IDs are the project's own rulings in `.planning/PROJECT.md`. D-117 to D-137 were made by the owner on 2026-12-24.

#### Merge script
- **D-117:** A Dependabot pull request has no checklist. The owner adds a short one to its text (for example: versions checked, licenses fine, I approve) and ticks it. The script accepts this shorter list for Dependabot pull requests only. It refuses any pull request with no boxes at all.
- **D-118:** When every check is good, the script shows the title, the commit and the check results. It merges only after the owner types the pull request number. There is no option to skip this, and a session must not run it unattended.
- **D-132:** The required checks must have passed at most 7 days ago. Otherwise the script refuses, and the checks are run again.

#### Who may open pull requests
- **D-130:** Only collaborators may open pull requests, which today means the owner. GitHub's repo setting is `pull_request_creation_policy: collaborators_only`. Turn it on early in the phase through `tools/repo-settings`, then test that Dependabot can still open one. GitHub's pages do not say. If it cannot, stop and ask the owner. Do not choose a way around it.

#### License of the repo
- **D-119:** The code gets the MIT license, so that CodeQL's terms allow its use. The copyright line shows the owner's GitHub username, not a real name. It covers the code only: a readme note leaves out the parish's name, logo, photos and texts. There is no readme yet, so one is made. The owner sees both texts before they are committed. - **Reversibility:** one-way - people keep the rights to copies they took while the license was there.

#### What blocks a merge
- **D-120:** Lighthouse runs five times, and the middle performance score must be at least 90. The other limits of TEST-07 stay.
- **D-121:** Every ZAP and CodeQL finding or warning blocks. A harmless one goes on a short list in the repo with a reason, and only after the owner says yes.
- **D-122:** Details of ZAP and CodeQL findings go to GitHub's Security tab. The public log shows only how many there are, and no report is uploaded as a public file (D-45). Before building this, confirm that the public cannot see the alerts, including notes that GitHub puts on a pull request. If they can, stop and ask the owner.
- **D-131:** When a browser test fails, CI tries it once more. If it then passes, the merge is allowed and the run page names the test. Record each case in the backlog.

#### How CI runs
- **D-123:** The jobs keep running side by side. All ten steps of CI-02 run, spread over those jobs, and `gate result` needs all of them. The Windows job stays (D-55).
- **D-124:** A draft runs build, lint, all tests with coverage, license checks and secret scans. It skips Playwright, Lighthouse, ZAP, CodeQL and the Windows job. A fast run never counts as a pass for merging. Leaving draft starts the full mode.
- **D-125:** A pull request is docs-only when every changed file ends in `.md`. The secret scans and the title check always run. A docs run may be merged.

#### Deploy package
- **D-126:** GitHub keeps each package for 90 days. Keeping some longer stays open as question 24 for the launch phase.
- **D-127:** When a pull request changes the database, CI shows the new part of the script on its run page. The owner reads it there, and the merge is the approval.

#### Weekly run
- **D-129:** It starts early on Monday, about 04:00 US Central time. When it fails, GitHub's own email is the only notice. It opens no public issue.
- **D-128 [deferred]:** The check that changes the code on purpose is decided in Phase 5, and only for permissions, dates, sessions and special dates.

#### Approved tools
Only these exact versions. Anything else needs the owner's yes first (SUP-04).

| Ruling | Tool | Pin | Limits |
|---|---|---|---|
| D-133 | `lighthouse` 13.8.0 | exact version | Apache-2.0. Not before 2026-12-24 22:02 UTC. Not 13.7.0, which has a known hole. Adds 68 packages. Keep `graceful-fs` at 4.2.11 |
| D-134 | `actions/upload-artifact` v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | MIT |
| D-135 | ZAP 2.17.1 image, `ghcr.io/zaproxy/zaproxy` | `sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c` | Named exception: CI only, never handed out. The image also holds GPL programs and Webswing, a commercial product. Never start Webswing |
| D-136 | `github/codeql-action` v4.39.7 | `536ab0cf61cdc964bbc218ac93b5274e7c297b2c` | Not before 2026-12-29 18:03 UTC, and only once the license file is on GitHub. Named exception for the CodeQL program: CI only |
| D-137 | Firefox and WebKit from Playwright | the approved Playwright version | Named exception (MPL-2.0, and LGPL in parts of WebKit): weekly tests on GitHub's machines only, never handed out |

#### Carried forward from earlier rulings
- **D-84:** A skipped client or script test must fail CI. Today only skipped server tests do.
- **D-90:** Add a check of the .NET runtime packs that a self-contained publish brings in: license, age and advisories.
- **D-108:** The small missing tests: a CSS file outside `src` is refused, and a client test fails on any console message without setup in each file. Also look at banning `TimeProvider.LocalTimeZone`.
- **D-115:** Early task: make `TheAppDoesNotStartWithoutTheParishTimeZone` steady.
- **D-116:** Early task: fix the private finding of the last Phase 1 check, with a test. Its details are in the owner's private file.
- **D-114 [informational]:** One Phase 1 fix is already on this branch and reaches `main` with it.

### Claude's Discretion

None was given. How to build the above is for planning, inside these rulings.

### Deferred Ideas (OUT OF SCOPE)

- The check that changes the code on purpose: Phase 5 (D-128)
- Keeping some deploy packages longer than 90 days: launch phase, question 24 (D-126)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CI-02 | Ten steps, spread over jobs that run side by side | Job map in Pattern 1. Missing today: format check for C#, size budgets, notices, SQL Server for the browser tests, Lighthouse |
| CI-03 | On `main`: published app, web build, idempotent migration script, secret scan, one artifact named with the SHA, 90 days | Pattern 6 |
| CI-05 | Draft, docs and full modes. A draft never counts as a pass | Pattern 1 and 2 |
| CI-09 | `codeql.yml` on PRs, pushes to `main` and weekly. Every finding blocks | Pattern 4, Open Questions 1, 2 and 3 |
| CI-10 | `zap.yml` on PRs and weekly. Every finding blocks | Pattern 5 |
| CI-11 | `weekly.yml`: full suite, every browser engine, plus ZAP | Pattern 7 |
| CI-12 | `.github/dependabot.yml` | Pattern 8 |
| GATE-02 | Merge only through a script in the repo | Pattern 3: a Node script, like every other tool here |
| GATE-03 | Refusal rules | Pattern 3, refusal table |
| GATE-04 | Squash merge of the exact commit, after the number is typed | Pattern 3 |
| GATE-05 | A test for every refusal | Pattern 3, Validation Architecture |
| TEST-07 | Size budgets and Lighthouse limits | Pattern 9 |

Also in scope: D-84, D-90, D-108, D-115, D-116 and D-130. See Pattern 10.
</phase_requirements>

## Project Constraints (from CLAUDE.md)

Give these to every planner, executor and reviewer.

- Rulings D-xx are locked. An open question is not a decision: ask the owner.
- Never add or bump a package, action or image without the owner's yes on that exact version (SUP-04, D-24). Versions must be at least 15 days old.
- Licenses: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, 0BSD, and exceptions approved by name. Never GPL, AGPL, SSPL or commercial. Free only.
- The repo is public. No secrets, real names, emails, server or database names, machine names, local paths or parish data in any tracked file. No example passwords.
- Scan for secrets before each commit. Stage files by path. Never `git add -A` or `git add .`.
- No push, merge, GitHub setting change or approved checkpoint without the owner's yes.
- Test first, then code. Zero warnings. Quote the result of each check. Run a failing test again alone before calling it flaky, and record it.
- No SQL text in application code. Generated migrations and migration scripts are allowed. No new triggers. No schema drops or renames without asking.
- Never touch another project's databases, ports, folders or processes. No Docker on the owner's PC (D-52). No User or Machine settings.
- Never run a command that waits on stdin. Leave no background process running.
- Plain English. No em dash or en dash in client code, UI text or comments. Few, short comments.
- Every markdown file has a created and an updated time in ISO 8601 with offset.
- Work goes through a GSD command.

## Summary

Phase 1 left a good base. `gate result` already fails when a job is skipped, and `workflow-rules.mjs` already forces it to wait for every job in `ci.yml`. So Phase 2 is mostly new jobs, a mode switch, small gate scripts and one merge script. No new package is needed beyond the approved tools.

Four facts shape the plan. **First, the public can see CodeQL notes on a pull request.** D-122 says to stop and ask, so this is Open Question 1. **Second, some parts work only from `main`:** `schedule`, Dependabot version updates and the `main` package. They cannot be proved before the phase is merged. Plan a short list of live checks after the merge, or an early small merge if the owner wants one (Open Question 4). **Third, CodeQL cannot be used before 2026-12-29 18:03 UTC and needs the license file on GitHub first (D-136).** Plan it last. **Fourth, `tools/gates/workflow-content.test.mjs` holds the exact text of `ci.yml` and `hygiene.yml`.** Every plan that touches those files must change that test first.

**Primary recommendation:** Add one small `mode` job to `ci.yml`, let `gate result` decide by mode, call `zap.yml` from `ci.yml`, let `weekly.yml` call `ci.yml` with every browser, keep `codeql.yml` on its own triggers, and write all logic as tested Node scripts in `tools/`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Mode choice (draft, docs, full) | CI (`ci.yml`, `codeql.yml`) | Script in `tools/gates` | GitHub path filters leave a required check waiting forever |
| Pass or fail of a commit | CI (`gate result`) | GitHub ruleset | One required check covers every job |
| Merge rules (ticks, age, up to date) | Script on the owner's PC | GitHub ruleset | The ruleset cannot read the PR text |
| Who may open PRs | GitHub setting | `tools/repo-settings` | D-130 |
| Finding details | GitHub Security tab | None | D-122. The log shows a count only |
| Migration script | CI (`package`) | Owner, by hand (DEP-07) | The app never migrates at start |
| Size budgets, Lighthouse | CI (`web`, `lighthouse`) | None | Measures the built client |
| Client console rule | Client test setup | None | D-108 |

## Standard Stack

### Core

| Tool | Version and pin | Purpose | Status |
|------|-----------------|---------|--------|
| `lighthouse` | 13.8.0, exact | TEST-07 scores | D-133. Published 2026-12-09T22:02:44Z, Apache-2.0, needs Node 22.19 or newer `[VERIFIED: npm registry]` |
| `actions/upload-artifact` | v7.0.2, `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | Deploy package | D-134. The tag points at this commit `[VERIFIED: GitHub API]` |
| ZAP image | 2.17.1, `ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c` | CI-10 | D-135. The digest is the index for tags `2.17.1` and `stable` `[VERIFIED: GHCR]` |
| `github/codeql-action` | v4.39.7, `536ab0cf61cdc964bbc218ac93b5274e7c297b2c` | CI-09, and `upload-sarif` for ZAP | D-136. Published 2026-12-14T18:03:27Z. Bundles CodeQL 2.27.7 `[VERIFIED: GitHub API and the action's defaults.json]` |
| Playwright | 1.65.2, already installed | Chromium on PRs, all engines weekly | D-137 |
| SQL Server image | `mcr.microsoft.com/mssql/server@sha256:8b39805405ae65bd6342cc9e848ee8fe33f7af819b85899654610c368ebfb901` | Step 7 and the script check | Already approved for CI (D-41, D-52, D-89). In use in `ci.yml` `[VERIFIED: .github/workflows/ci.yml, job server]` |
| `dotnet-ef` | 10.0.16, already in `.config/dotnet-tools.json` | Migration script | Phase 1 |

**No other package, action or image is needed.** `actions/cache` and `actions/download-artifact` are not approved. So one job must build, scan and upload the package.

### Supporting (already in the repo)

| Asset | Use it for |
|-------|-----------|
| `ghClient` in `tools/repo-settings/repo-settings.mjs` | The merge script's `gh` calls, with a fake in tests |
| `registryDates` in `tools/gates/package-age.mjs` | Age of the .NET runtime packs (D-90) |
| `CapturedLogs` in `OLMCP.Server.Tests/Support` | The steady start test (D-115) |
| `tools/get-tools.sh` | Betterleaks and gitleaks on the runner |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Node merge script | `Merge-PullRequest.ps1` | GATE-02 says "for example". PowerShell tests need Pester, which is not approved |
| Own median of five scores | Lighthouse's `computeMedianRun` | That one picks a run by paint times, not by score. D-120 asks for the middle score |
| `ghcr.io` image with `docker run` | `zaproxy` action | Not allowed: only GitHub's own actions are |
| `@lhci/cli` | None | Forbidden: its licenses do not fit SUP-05 |

**Installation (after 2026-12-24 22:02 UTC):** `npm install --save-dev --save-exact lighthouse@13.8.0` in `olmcp.client`. Then check that `graceful-fs` is still 4.2.11.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `lighthouse` 13.8.0 | npm | 14.8 days at the time of writing | 8.7M a week | github.com/GoogleChrome/lighthouse | SUS ("too-new") | Approved by the owner (D-133). The tool looked at the newest release, 13.9.1 of 2026-12-19, not at 13.8.0 |

**Removed as [SLOP]:** none. **Flagged [SUS]:** `lighthouse`, for the reason above. Add a `checkpoint:human-verify` before the install that shows the exact version, its age and the license list.

- No install script. No advisory for 13.8.0 in OSV `[VERIFIED: npm registry, OSV]`.
- I resolved its tree in a scratch folder, registry data only. It added 71 package versions, not the 68 that D-133 names. All are MIT, ISC, Apache-2.0, BSD-2-Clause or BSD-3-Clause, except `type-fest` 5.10.0, which is `MIT OR CC0-1.0`. `licenses.mjs` reads such expressions. `[VERIFIED: npm registry]` The count can differ with the date of the install, so record the real number.
- Every added package must also be 15 days old. `min-release-age=15` in `.npmrc` and `package-age.mjs` both check this.

## Architecture Patterns

### System Architecture Diagram

```text
Pull request or push
   |
   +--> hygiene.yml ............ always, in every mode (secret scans, title, workflow rules)
   |
   +--> ci.yml
   |      mode ---- draft --> server, web ----------------------> gate result FAILS on purpose
   |        |------ docs ---> (no other job) -------------------> gate result passes
   |        '------ full ---> server       steps 1 2 3 9 10
   |                          web          steps 1 4 5 6 9 10
   |                          browser      step 7, with SQL Server
   |                          lighthouse   step 8
   |                          zap          calls zap.yml
   |                          published-app (Windows, D-55)
   |                          package ----> script run twice, secret scan
   |                                  '---> on push to main: upload olmcp-<sha>
   |                                        |
   |                              gate result needs every job
   |
   '--> codeql.yml  mode --> scan (C#, JS/TS) --> count --> codeql result
                                   '--> Security tab

weekly.yml (Monday 04:17 US Central) --> ci.yml with browsers = all
codeql.yml has its own weekly schedule

Owner's PC: merge script --> GitHub API (checks, age, ticks, up to date)
                         --> owner types the PR number --> gh pr merge --squash --match-head-commit
```

### Recommended Project Structure

```text
.github/
  dependabot.yml
  workflows/   ci.yml  codeql.yml  zap.yml  weekly.yml  hygiene.yml
tools/
  gates/       ci-mode, gate-result, size-budgets, lighthouse-scores, no-skips,
               findings, runtime-packs, migration-script, package-content, notices
  merge/       merge-pull-request.mjs and its test
  accepted-findings.json   the short list of D-121
README.md   LICENSE
```

Each script has its test beside it, as today. Names are proposals.

### Pattern 1: One mode job, one gate

**What:** The first job, `mode`, prints `draft`, `docs` or `full`. Other jobs use `if: needs.mode.outputs.mode == ...`. `gate result` reads the mode and every job result.

**Rules for the mode script:**
1. Not a pull request: `full`.
2. `github.event.pull_request.draft` is true: `draft`. This comes before the docs rule, so a docs-only draft also fails the gate.
3. Every changed file ends in `.md`, and there is at least one: `docs`.
4. Anything else, or any doubt: `full`.

**Changed files:** the checkout of a pull request is the merge commit. With `fetch-depth: 2`, use `git diff --name-only -z --no-renames HEAD^1 HEAD`. `--no-renames` matters: a file renamed from `.cs` to `.md` must show both names. `[ASSUMED: standard git behavior, prove it in the script's test]`

**Rules for the gate script:**

| Mode | Passes when |
|------|-------------|
| `full` | `mode` and every other job are `success` |
| `docs` | `mode` is `success`, every other job is `skipped` |
| `draft` | never. It prints "A draft never counts as a pass" |
| empty or unknown | never |

Why this is needed: GitHub says a job skipped by a condition reports "Success", and `success`, `skipped` and `neutral` all satisfy a required check. `[CITED: docs.github.com, troubleshooting required status checks]` Path filters are no way out, because a filtered workflow leaves its check pending. `[CITED: same page]`

**Draft jobs:** `server` and `web` (D-124). **Docs jobs:** only `hygiene.yml`, which has no modes and always runs whole.

**One gap in docs mode:** `.github/pull_request_template.md` ends in `.md`, but `project-settings.test.mjs` pins its seven boxes, and the merge script reads them. In docs mode that test would not run. Run `node --test tools/gates/project-settings.test.mjs` in `hygiene.yml`. It is the only script test that reads a `.md` file `[VERIFIED: codebase search]`.

**What each step of CI-02 still needs:**

| Step | Today | To add |
|------|-------|--------|
| 1 restore, audits | done | nothing |
| 2 build, format check | build only | `dotnet format OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --verify-no-changes --no-restore`, and the same for the server project. `licenses.mjs` wants a named `.csproj` |
| 3 server tests | done | nothing |
| 4, 5 web checks | done | D-84 for skipped tests |
| 6 web build | build only | size budgets |
| 7 Playwright | no database | own job with the SQL Server container |
| 8 Lighthouse | missing | own job |
| 9 coverage | done | nothing |
| 10 licenses, notices | licenses only | notices, D-90 |

Move the browser tests out of `web`, so that a draft can skip them.

### Pattern 2: Leaving draft on the same commit

- `ready_for_review` is already a trigger. It starts a new `ci` run on the same commit.
- "required status checks only evaluate the latest check suite for each workflow." `[CITED: docs.github.com, troubleshooting required status checks]` So GitHub then uses the full run.
- The older failed `gate result` still shows in the REST lists. The merge script must take the newest run of each workflow, not every run it finds.
- The concurrency group is by PR number, so the full run cancels a draft run that is still going. That is fine.
- "Re-run jobs" on an old draft run replays the old event, so it stays a draft run and fails. That is safe. `[ASSUMED]`
- Side effect: every draft shows a red `gate result`, and GitHub may send an email. This follows from D-124.

### Pattern 3: The merge script

Use `node tools/merge/merge-pull-request.mjs <number>`. Pure functions decide. A thin part calls `gh` through the `ghClient` shape, so tests need no network.

**Read (one GraphQL query, tested on PR 1):** `number title body isDraft state baseRefName headRefOid headRefName mergeStateStatus isCrossRepository author{__typename login ... on Bot{databaseId}}` and, on the last commit, `statusCheckRollup{contexts{... on CheckRun{databaseId name status conclusion startedAt completedAt isRequired(pullRequestNumber:N) checkSuite{app{databaseId} workflowRun{databaseId event workflow{resourcePath}}}}}}`. `[VERIFIED: GitHub GraphQL API]` Read every page of `contexts`.
**Up to date:** `GET repos/{owner}/{repo}/compare/main...{head}` and require `behind_by` to be 0. `mergeStateStatus` is worked out late and can say `UNKNOWN`, so use it only as a second check.

**Refusals (one test each, GATE-05):**

| # | Refuse when |
|---|-------------|
| 1 | The PR is not open, is a draft, or does not target `main` |
| 2 | A check on the script's own list is missing: `gate result`, `hygiene` and, once it exists, `codeql result` |
| 3 | One of those did not come from app 15368 (GitHub Actions), event `pull_request` and the expected workflow file |
| 4 | Its conclusion is not exactly `success`. For these, `skipped` and `neutral` are refused |
| 5 | Any newest check on the commit failed, was cancelled, timed out or needs action |
| 6 | Any check is queued or running |
| 7 | A listed check finished more than 7 days ago, or has no finish time (D-132) |
| 8 | `behind_by` is not 0 |
| 9 | There is no box at all, or any box is not ticked |
| 10 | Not Dependabot, and one of the seven template lines is missing |
| 11 | Dependabot, and the short list is missing |
| 12 | The input or output is not a terminal, so no session can run it unattended (D-118) |
| 13 | The typed number is wrong |
| 14 | The head commit changed while waiting. `--match-head-commit` also guards this |
| 15 | GitHub cannot be read, or an answer has an unknown shape |

**Then:** show title, commit, checks with times, and for Dependabot any commit by someone else. Quote the title as JSON, so it cannot fake output. After the typed number, read everything again, then run `gh pr merge <n> --squash --match-head-commit <sha>`. Never `--admin`, never `--auto`. `[VERIFIED: gh pr merge --help, gh 2.102.0]`

**True Dependabot:** in REST, `user.login` is `dependabot[bot]`, `user.id` is 49699333, `user.type` is `Bot`, and the head repo is this repo. `[VERIFIED: GitHub API]` A branch name or title proves nothing.

**The short list:** Dependabot's text holds release notes from other projects, and these can hold ticked boxes. So do not accept just any ticked box. Keep three fixed lines in the repo, for example "Versions checked", "Licenses are fine", "I approve", and require those exact lines, ticked. The owner approves the wording.

**Timing trap:** ticking a box edits the PR text, and `hygiene.yml` runs again on `edited`. The script then refuses with "still running" for about a minute. Say so in its message.

### Pattern 4: CodeQL

- `codeql.yml` has its own triggers: `pull_request`, `push` to `main`, `schedule`. CodeQL names a scan by the workflow file of the run plus the job name `[VERIFIED: codeql-action v4.39.7, src/api-client.ts getAnalysisKey]`. One file for all three keeps that name the same. If `ci.yml` and `weekly.yml` called it, pull requests would be compared with the wrong scan.
- Jobs: `mode` (same script), `scan` for `csharp` and `javascript-typescript`, and `codeql result` with `if: always()`.
- **`codeql result` is a must.** If `mode` fails, `scan` is skipped, and GitHub counts skipped as passed. The last job uses the same rule table as `gate result`.
- C#: start with `build-mode: none`. It is supported for C# and is what GitHub's own default uses. `[CITED: docs.github.com, CodeQL build options for compiled languages]` Run the locked `dotnet restore` first, because it reads `project.assets.json`. `[ASSUMED: better results, not measured]`
- Blocking (D-121): the job reads the SARIF folder from `analyze` (`output`), removes accepted findings, prints only the count, and fails when it is not 0.
- **Pull request scans look only at changed lines by default** (`DiffInformedQueries`, default true) `[VERIFIED: codeql-action v4.39.7, src/feature-flags.ts:140-144]`. So an old finding in `main` blocks the `main` and weekly runs, not a new PR. The switch for it is an internal environment variable, `CODEQL_ACTION_DIFF_INFORMED_QUERIES`. Do not build on it. The full scan on `main` catches the rest.
  - **Changed by D-200 (owner, 2026-12-25):** `codeql.yml` now sets that variable to `"false"` for the job `scan`, so a pull request scan reports everything. On a large pull request GitHub sends no changes for many files, and the action then drops their findings. The variable is internal, so read the action's source again before a new version is approved.
- Set `upload-database: false`. Job permissions: `contents: read`, `security-events: write`. Add `actions: read` only if a run shows it is needed.
- GitHub's own `code_scanning` ruleset rule is weaker: it looks only at findings whose lines are all in the PR `[CITED: docs.github.com, code scanning merge protection]`. Use the job result instead.
- Dependabot PRs: uploads are allowed on `pull_request`. `[CITED: docs.github.com, resource not accessible]` A push to `main` after merging a Dependabot PR may get a read-only token, so its upload can fail. Watch this after the first such merge. `[ASSUMED]`

### Pattern 5: ZAP

- `zap.yml` is `on: workflow_call` only. `ci.yml` calls it, so `gate result` covers it with no ruleset change. `weekly.yml` calls `ci.yml`, so the weekly scan comes with it. CI-10 and CI-11 are both met, and nothing scans twice.
- Start the published app on the runner. Then:

```bash
docker run --rm --network host -v "$RUNNER_TEMP/zap:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c \
  zap-baseline.py -t https://127.0.0.1:7218/ -c rules.conf -J report.json -s -z "-silent" > "$RUNNER_TEMP/zap.log" 2>&1
```

- `-z "-silent"` is important. Without it ZAP downloads newer add-ons at start, and the pinned digest means little. `[VERIFIED: zap-baseline.py v2.17.1]`
- Exit codes: 0 clean, 1 a FAIL rule, 2 a WARN rule, 3 other error. Without `-I`, a warning already fails the step, which is what D-121 wants. `[VERIFIED: zap-baseline.py v2.17.1]`
- Never use `-I`. Treat a missing report or an exit code of 3 or more as a failure.
- The mounted folder must be writable for user id 1000. Never print `zap.log`: it holds addresses and details (D-122).
- The image holds Webswing. Run only `zap-baseline.py`, and never publish a port.
- **To the Security tab:** ZAP has its own SARIF report, but it uses web addresses as file names and holds full requests and answers `[VERIFIED: zap-extensions, reports add-on]`. GitHub wants repo paths. So a small Node script turns `report.json` into a minimal SARIF: one result for each `pluginid`, with one location in a fixed repo file, for example the rules file. Upload it with `github/codeql-action/upload-sarif` and category `zap`. `[ASSUMED until the live test]`
- `upload-sarif` is part of the CodeQL action, so D-136's date applies to it too. Before then ZAP can scan and block, but shows a count only.
- **Expect findings on day one.** The baseline warns about small things. The plan needs a checkpoint where the owner approves each entry of the short list with its reason.
- `workflow-rules.mjs` does not check images inside `run:` text. Extend it: a `docker run` line must hold a full digest.

### Pattern 6: The deploy package

One Linux job, `package`, on full runs. It needs the other jobs, so an upload happens only when they passed. On a PR it does everything but the upload. That way a broken package shows before the merge.

1. Checkout with full history, locked restore, D-90 check, client build.
2. Publish with the same options as `PublishedAppTests.cs`: `--configuration Release --runtime win-x64 --self-contained -p:RestoreLockedMode=true`. Fail if a file named like `msalruntime` or `Microsoft.Identity.Client.NativeInterop.dll` is there (D-38).
3. `dotnet ef migrations script --idempotent --project OLMCP.Server/OLMCP.Server.csproj --output <file>`.
4. Run the script twice against the SQL Server service container, and compare the list of applied migrations. Both runs must succeed.
5. Build the notices file. Check the content list. Scan with betterleaks and gitleaks.
6. On a push to `main` only: upload.

```yaml
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: ${{ github.event_name == 'push' }}
        with:
          name: olmcp-${{ github.sha }}
          path: package
          if-no-files-found: error
          retention-days: 90
```

- **Layout:** `app/` (with the web build in `wwwroot`), `database/migrations.sql`, `THIRD-PARTY-NOTICES.txt`.
- **Running the script:** the runner has no `sqlcmd` `[VERIFIED: runner image readme, not listed]`, but the container does. Copy the file in with `docker cp`, using `${{ job.services.sql.id }}` `[CITED: docs.github.com, contexts]`. Run `/opt/mssql-tools18/bin/sqlcmd -C -b -I -i`. `-b` makes an error fail. `-I` turns on quoted identifiers, which some indexes need.
- **The database must exist first.** EF's docs say that scripts do not create it `[CITED: learn.microsoft.com, applying migrations]`. Create it in the container in CI.
- **D-127, the new part:** find the migrations that the PR adds or changes. Take the migration just before the first of them, or `0`. Run `dotnet ef migrations script <that one> --idempotent` and write the result to `GITHUB_STEP_SUMMARY`. With a start migration, the script leaves out the history table and all older parts `[VERIFIED: efcore v10.0.0, Migrator.GenerateScript]`. The run page holds at most 1 MiB for each step `[CITED: docs.github.com, workflow commands]`: when the text is larger, fail with a clear message.
- **Today:** one migration exists, `20261223152925_InitialCreate`, with empty `Up` and `Down` `[VERIFIED: OLMCP.Server/Data/Migrations/20261223152925_InitialCreate.cs]`. The checks need a test sample with real changes, or they prove nothing.
- **Secret scan:** both scanners skip some file types and large files. So also refuse by name: `.env`, `.pfx`, `.pem`, `.key`, `secrets.json`, `appsettings.Development.json`, logs, and any `ConnectionStrings` value in a settings file. Print the rule and file name only.
- **Anyone signed in to GitHub can download the package** from a public repo `[CITED: docs.github.com, downloading workflow artifacts]`. It must hold no private setting.
- **For Phase 3:** find the package by its run (`ci.yml`, event `push`, branch `main`, that commit, success), never by name alone. Write the `artifact-digest` output on the run page.

### Pattern 7: The weekly run

```yaml
on:
  schedule:
    - cron: '17 4 * * 1'
      timezone: "America/Chicago"
```

- GitHub now takes a time zone, so 04:17 stays right in summer and winter `[CITED: docs.github.com, events that trigger workflows, schedule]`. The pinned `actionlint` 1.7.12 and `zizmor` 1.33.1 both know the key `[VERIFIED: their source at those tags]`. `workflow-rules.mjs` reads this shape too. A minute off the hour avoids the busiest moment.
- `weekly.yml` has one job: `uses: ./.github/workflows/ci.yml` with `browsers: all`. The calling job must grant what the called jobs need: `contents: read` and `security-events: write`. Permissions can only shrink on the way down `[CITED: docs.github.com, reusing workflows]`.
- `ci.yml` gets a `workflow_call` trigger with a `browsers` input. Add the event name to its concurrency group, so a weekly run and a push on the same commit do not wait for each other.
- `workflow-rules.mjs` refuses `uses: ./...` today. Allow only local files that exist.
- Firefox and WebKit: install with `playwright install --with-deps chromium firefox webkit`. Playwright does not support `isMobile` in Firefox `[ASSUMED]`, so its phone project sets only the screen size and touch.
- Scheduled workflows run only from `main` `[CITED: same page]`. On a public repo GitHub turns them off after 60 days with no activity `[CITED: same page]`. See Open Question 5.
- The failure email goes to the user who last changed the `cron` line `[CITED: same page]`.

### Pattern 8: Dependabot

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /olmcp.client
    schedule:
      interval: monthly
    cooldown:
      default-days: 15
    groups:
      npm:
        patterns: ["*"]
    ignore:
      - dependency-name: "*"
        update-types: ["version-update:semver-major"]
    commit-message:
      prefix: build
```

Repeat for `nuget` (directory `/`, prefix `build`) and `github-actions` (directory `/`, prefix `ci`).

- `cooldown` works for npm, NuGet and GitHub Actions, and applies to version updates only, never to security updates. `[CITED: docs.github.com, Dependabot options reference]` The same holds for the major-version `ignore`.
- A colon is added after the prefix `[CITED: same page]`, so titles pass `commit-titles.mjs`: `build` and `ci` are on its list `[VERIFIED: tools/gates/commit-titles.mjs:6]`.
- **Actions updates will fail `hygiene` on purpose.** The approved commits are listed in `workflow-rules.mjs` and `workflow-content.test.mjs`. The owner approves the version, then a commit updates both lists. The script shows such extra commits but still uses the short list.
- **A young security fix fails `package-age.mjs`** until a D-24 exception is added.
- Watch the first NuGet PR: Dependabot may not update every `packages.lock.json`, and the locked restore would fail. `[ASSUMED]`
- **D-130:** GitHub's page is silent. A GitHub employee who announced the setting wrote: "Dependabot can still create PRs if PRs are restricted to collaborators only. It's technically considered a collaborator since it has write access to the repo". `[CITED: github.com/orgs/community/discussions/187038]` The live test stays. Dependabot reads its settings from `main`, so the test needs that file on `main` first (Open Question 4).

### Pattern 9: Size budgets and Lighthouse

**Size budgets**
- Do not switch on `build.manifest` in the shipped build: the file would land in `wwwroot` and could be served. Run a second build into a temporary folder: `vite build --manifest --outDir <temp> --emptyOutDir`. `[CITED: vite.dev, CLI, v8.4.1]`
- First load is the entry file plus everything it imports directly, followed to the end. Leave out `dynamicImports`. Compress each file with `node:zlib` gzip and add them up.
- Count 1 KB as 1000 bytes, the stricter reading `[ASSUMED]`. Gzip is the safer choice, as Brotli gives smaller numbers.
- There is no admin entry yet. Test the 250 KB limit with sample manifests. Make the script fail once an admin page exists without a named entry.

**Lighthouse**
- Run its command line five times, one after the other. Its docs say never to run several at once on one machine `[CITED: lighthouse v13.8.0, docs/variability.md]`. Give it its own job.
- `--output=json --output-path=<file> --only-categories=performance,accessibility,best-practices,seo --no-enable-error-reporting --quiet`. Mobile is the default.
- Browser: set `CHROME_PATH` to `chromium.executablePath()` from Playwright, so the version is pinned. The runner also has a Google Chrome, but that changes with the image `[VERIFIED: runner image readme]`. Flags: `--headless=new --ignore-certificate-errors --no-sandbox`, on the runner only. `[ASSUMED: the last flag may not be needed]`
- Score rule: sort the five performance scores and take the third. It must be at least 0.90. Accessibility 1.00, best practices 0.95 and SEO 0.95 must hold in **every** run. Fail on fewer than five reports, a `runtimeError`, or a missing score.
- Never upload the reports. The scores may go on the run page.
- **SEO:** D-36 asks search engines not to list the site before launch. From Phase 3 on this can push SEO below 95. Tell the owner then. Do not lower the limit.

### Pattern 10: Carried forward tasks

| Ruling | Smallest sound approach |
|--------|-------------------------|
| **D-84** | Scripts: a small reporter for `node --test` that sets the exit code when a test is skipped or marked "todo". I tried it: plain `node --test` ends with 0 on a skip, with the reporter it ends with 1 `[VERIFIED: run on Node 24.21.0]`. Client: read the JSON reports. Vitest gives `numPendingTests` and `numTodoTests` `[CITED: vitest v5.1.2 docs]`. Playwright gives `stats.skipped` and `stats.flaky` `[VERIFIED: playwright v1.65.2, testReporter.d.ts:284-291]` |
| **D-131** | `retries: 1` only when `CI` is set. The same JSON gives `stats.flaky` and the test names for the run page. Do not set `failOnFlakyTests`. Someone must still add each case to the backlog by hand |
| **D-90** | After restore, read `project.assets.json`, `project.frameworks["net10.0"].downloadDependencies`. It lists the three runtime packs at 10.0.16. License from the pack's nuspec (`MIT`), date from NuGet's registration page, advisories from `https://api.nuget.org/v3/vulnerabilities/index.json`. No new package. Today all pass: published 2026-12-08, not in any listed range `[VERIFIED: NuGet API and the restored pack]`. Fail when the list is empty |
| **D-108, CSS** | `client-layout.mjs` reads only `src` today. Read the whole client folder for `.css`, `.scss`, `.sass` and `.less`, without `node_modules`, `coverage`, `test-results`, `playwright-report` and `obj`. An existing test expects `public/other.css` to pass: change that test first |
| **D-108, console** | Move the repeated spies from `App.test.tsx` and `main.test.tsx` into one Vitest `setupFiles` file that fails on any console message. Keep it out of `src`, and add it to `include` in `tsconfig.json` |
| **D-108, zone** | Add `P:System.TimeProvider.LocalTimeZone;It is the server's zone. Use ParishClock.` to `BannedSymbols.txt`. No code uses it. The tests call `FakeTimeProvider.SetLocalTimeZone`, another member `[VERIFIED: codebase search]` |
| **D-115** | See below |
| **D-116** | One private fix with a test. The owner gives the details |
| **D-119** | `LICENSE` and `README.md`. The owner sees both texts first |
| **D-130** | One `PATCH` entry in `tools/repo-settings/settings.json` with `{ "pull_request_creation_policy": "collaborators_only" }`. The setting is `all` today `[VERIFIED: GitHub API]` |

**D-115, the cause.** The test host hands the built app to the test at once, on another thread. Meanwhile `Program.cs` finds no time zone, logs it, and disposes the app. If the dispose wins, the test host asks a closed app for its server and throws `ObjectDisposedException`. The test expects exactly `InvalidOperationException`, so it fails. `[VERIFIED: dotnet/runtime v10.0.0 HostFactoryResolver.cs, dotnet/aspnetcore v10.0.0 WebApplicationFactory.cs CreateHost, and LogSetup.LogFailedStart]` I read this in the source. I did not reproduce it.

**D-115, the fix.** `LogFailedStart` writes the critical entry before it disposes the app. So the log always holds the true reason:

```csharp
var logs = new CapturedLogs();
await using var app = App(services => services
    .AddSingleton(new TimeZoneFinder(_ => null))
    .AddSingleton<ILogEventSink>(logs));

// Which error the test host reports depends on timing. The log does not.
Assert.ThrowsAny<Exception>(() => app.CreateClient());

var failure = Assert.IsType<InvalidOperationException>(
    Assert.Single(logs.Entries, entry => entry.Level == LogLevel.Critical).Error);
Assert.Equal("The parish time zone 'Asia/Manila' was not found. The app does not start without it.", failure.Message);
Assert.Null(failure.InnerException);
```

It changes no app code. Prove it with many runs in a row while the script tests run beside it.

### Pattern 11: The browser tests with a database

- Copy the `services.sql` block from the `server` job. The password is made from the run id and stored nowhere.
- Create the database, then apply the idempotent script, the same way as on the host. The app does not migrate at start.
- `playwright.config.ts` reads the connection string from the environment and keeps the unreachable one as the default. The PC then works as before (D-52).
- Add one test that asks `/health` and expects 200 when a database is given, and 503 when not. Without it, nothing proves that the database is used.
- Keep `TZ: America/New_York` on this job too, to catch date mistakes.

### Anti-Patterns to Avoid

- **`paths` or `paths-ignore` for docs mode:** the required check never reports, and the PR is stuck.
- **A job with conditions and no final `if: always()` job:** a failure upstream turns into "skipped", which counts as passed.
- **Reading check runs by name only:** old runs on the same commit give the wrong answer.
- **Uploading SARIF, ZAP or Lighthouse reports as artifacts:** they are public (D-45, D-122).
- **`workflow_dispatch` to repeat a required check:** such a run does not satisfy the rule. Use "Re-run".
- **Changing the ruleset by hand:** `repo-settings.mjs --check` then fails.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Merge at an exact commit | Own API call | `gh pr merge --match-head-commit` | GitHub checks the commit at the moment of the merge |
| Repeatable migration script | Own `IF` blocks | `dotnet ef migrations script --idempotent` | EF tracks the history table |
| Summer time | Two crons or date maths | `timezone:` on the schedule | GitHub supports it |
| Client license texts | A crawler | Vite `build.license` with a `.json` file name | It lists what is really in the bundle `[CITED: vite.dev, build options, v8.4.1]` |
| .NET notices | Own text | `THIRD-PARTY-NOTICES.TXT` in the runtime pack | Microsoft's own list |
| Advisory lookup | Scraping pages | NuGet's vulnerability index | Same data as the NuGet audit |

**Key insight:** the risk in this phase is a check that passes while it did nothing. Each new gate needs a test where it fails, and a test where its input is missing.

## Common Pitfalls

### Pitfall 1: The exact-content test
**What goes wrong:** any edit of `ci.yml` or `hygiene.yml` breaks `workflow-content.test.mjs`.
**Why it happens:** it compares settings and steps one by one, and about 30 mutation tests depend on them.
**How to avoid:** change the expected list first, as the failing test. Add `codeql.yml`, `zap.yml` and `weekly.yml` to it.
**Warning signs:** a plan that lists `ci.yml` but not this test.

### Pitfall 2: The word "secrets" in a workflow
**What goes wrong:** the test fails on any use of the word outside comments, for example in a step name or `secrets: inherit`.
**How to avoid:** write "secret scan" in names. Do not pass secrets to a called workflow.

### Pitfall 3: Three-digit rulings
**What goes wrong:** `package-age.mjs` accepts only `/^D-\d{2}$/` in the exceptions file. An entry with D-133 is refused.
**How to avoid:** widen it to two or three digits, with a test, before any new exception.

### Pitfall 4: Parts that work only from `main`
**What goes wrong:** the phase is called done, but the weekly run, Dependabot and the package were never seen working.
**How to avoid:** a last plan with live checks after the merge, each with a link as proof.

### Pitfall 5: A green check that measured the wrong thing
**What goes wrong:** Lighthouse or ZAP scans an error page and passes.
**How to avoid:** before each scan, check that the page answers 200 and holds the parish name. Lighthouse reports the final address: compare it.

### Pitfall 6: Findings in the public log
**What goes wrong:** a tool prints a finding by itself.
**How to avoid:** send the output to a file, print the count only. Try it with a planted finding and read the log signed out.

### Pitfall 7: Notes from the bot block the merge
**What happens:** the rule on `main` needs every review thread resolved `[VERIFIED: tools/repo-settings/ruleset.json]`. A CodeQL note opens a thread `[ASSUMED]`, so it blocks until it is resolved. This supports D-121, but may look odd the first time.

### Pitfall 8: Budgets on an almost empty site
**What goes wrong:** the limits always pass, so nobody sees that the check is broken.
**How to avoid:** test each gate script with samples just above and just below the limit, and prove one real failure on a trial PR.

## Code Examples

The main examples are in the patterns above. Two more:

### A gate that fails on skipped script tests

```js
// Tried on Node 24.21.0: exit code 1 with a skipped test, 0 without.
export default async function* noSkips(source) {
  for await (const event of source) {
    if (event.type === 'test:pass' && (event.data.skip !== undefined || event.data.todo !== undefined)) {
      process.exitCode = 1;
      yield `not run: ${JSON.stringify(event.data.name)}\n`;
    }
  }
}
```

Use it with `--test-reporter=spec --test-reporter-destination=stdout --test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr`.

### The gate job

```yaml
  gate-result:
    name: gate result
    if: ${{ always() }}
    needs: [mode, server, web, browser, lighthouse, zap, published-app, package]
    runs-on: ubuntu-24.04
    timeout-minutes: 5
    permissions:
      contents: read
    steps:
      # checkout and setup-node as in the other jobs
      - run: node tools/gates/gate-result.mjs
        env:
          MODE: ${{ needs.mode.outputs.mode }}
          RESULTS: ${{ toJSON(needs) }}
```

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Cron in UTC only | `timezone` key on `schedule` | No drift across summer time |
| Dependabot updates at once | `cooldown`, with a default of 3 days | Set 15 days ourselves |
| PRs open to everyone | `pull_request_creation_policy` | D-130 |
| CodeQL scans everything on a PR | Only changed lines by default | Turned off by D-200 |
| C# needs a build for CodeQL | `build-mode: none` | Simpler and faster job |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | ZAP results tied to a repo file show in the Security tab and make no public note | Pattern 5 | D-122 broken. Live test with a planted finding, viewed signed out |
| A2 | Playwright does not support `isMobile` in Firefox | Pattern 7 | Only the weekly settings change |
| A3 | Chromium needs `--no-sandbox` on the runner | Pattern 9 | Drop the flag if it runs without |
| A4 | Dependabot updates all NuGet lock files | Pattern 8 | Locked restore fails on its PRs, and the lock files need an extra commit |
| A5 | A push to `main` after a Dependabot merge may not upload CodeQL results | Pattern 4 | A red run on `main` once a month |
| A6 | 1 KB is 1000 bytes in TEST-07, measured with gzip | Pattern 9 | The limit is 2.4% stricter than with 1024 |
| A7 | `dotnet ef migrations script` works with no connection string | Pattern 6 | Set a fake one in the step |
| A8 | `git diff HEAD^1 HEAD` on the merge commit gives the PR's files | Pattern 1 | Wrong mode. Covered by a script test and trial PRs |
| A9 | The weekly ZAP scan runs under another workflow name than the PR scan, and GitHub may show a "configuration not found" note | Pattern 5 | Only a notice, but check it |
| A10 | A CodeQL note opens a review thread | Pitfall 7 | The job result blocks anyway |
| A11 | Betterleaks and gitleaks read the settings and script files in the package | Pattern 6 | Prove it with a planted fake value |

## Open Questions (RESOLVED)

The owner answered all six on 2026-12-24. Option A was chosen for questions 1 to 5, and the suggested words for question 6:
1. RESOLVED: D-138. 2. RESOLVED: D-139. 3. RESOLVED: D-141. 4. RESOLVED: D-140. 5. RESOLVED: D-142. 6. RESOLVED: D-143.

The questions stay below as a record.

1. **The public can see CodeQL notes on pull requests (D-122). What should we do?**
   - What we know: GitHub says "Anyone with read permission for a repository can see code scanning annotations on pull requests." The full list needs more: "You need write permission to view a summary of all the alerts for a repository on the Security and quality tab." Both from `https://docs.github.com/en/code-security/how-tos/manage-security-alerts/manage-code-scanning-alerts/assess-alerts`. On a public repo everyone can read. I also looked at other public repos signed out: the bot's notes show file, line and problem. The alert list itself was refused.
   - Limit: a note appears only when all lines of the finding are in that pull request. Findings already in `main`, and the weekly results, stay private.
   - **Option A (recommended):** accept the notes on pull requests. They cover only new code that is public anyway and not merged, and anyone can run the same free scan.
   - **Option B:** upload nothing from pull requests. The PR then shows only a count and fails. Nobody, the owner included, sees what is wrong until another private way is found.
   - **Option C:** first try a way to upload without notes, on a trial PR. It is not known to work.

2. **May the rule on `main` also require `codeql result`?**
   - What we know: `gate result` cannot cover `codeql.yml`. The merge script will refuse without it in any case. D-65 says the settings tool never changes an existing rule, so it stops when the rule differs.
   - **Option A (recommended):** yes. Add one tested "update this rule" step to the tool. It shows the old and new rule and asks first. This needs a small addition to D-65.
   - **Option B:** the owner changes the rule by hand on GitHub, and `--check` confirms it matches the file.
   - **Option C:** leave the rule. Only the merge script checks CodeQL. A merge on GitHub's own page could then skip it.

3. **When does the license count as "on GitHub" (D-136)?**
   - **Option A (recommended):** when it is on `main`. GitHub shows a repo's license from there. This fits the early merge in question 4.
   - **Option B:** when the phase branch with the file is pushed. Faster, and the file is public, but GitHub does not show the license yet.
   - In both cases CodeQL waits until 2026-12-29 18:03 UTC.

4. **One merge at the end, or a small early one too?**
   - What we know: the weekly run, Dependabot and the package work only from `main`. D-130 asks for its Dependabot test early.
   - **Option A (recommended):** a small early pull request with the license, readme, `dependabot.yml` and the D-130 setting. It allows the early test, and settles question 3.
   - **Option B:** one merge at the end, with all live tests after it. Fewer steps, but the D-130 test comes late.

5. **GitHub turns the weekly run off after 60 days with no activity in a public repo. Is that fine?**
   - **Option A (recommended):** accept it for now, and add a line to the launch checklist. During the build there is activity every week, and monthly Dependabot PRs may help later.
   - **Option B:** add a reminder in the owner's calendar.

6. **The three lines for Dependabot pull requests.** D-117 gives examples only. Suggested: "Versions checked", "Licenses are fine", "I approve". The owner confirms the exact words.

For information, no answer needed: drafts will show a red `gate result` and may send emails. The first ZAP run will need the owner's yes for each accepted warning.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | All scripts | yes | 24.21.0 on the PC, 24.24.0 in CI | - |
| .NET SDK | Build, script | yes | 10.0.405 | - |
| `gh` | Merge script | yes | 2.102.0 | - |
| Docker on the PC | SQL Server, ZAP | not to be used (D-52) | - | GitHub's runner only |
| Docker on the runner | ZAP, SQL Server | yes | 28.0.4 | - |
| `sqlcmd` on the runner | Migration check | no | - | The one inside the container |
| `actionlint`, `zizmor` on the PC | Workflow lint | no | - | They run in `hygiene` on GitHub |
| Google Chrome on the runner | Lighthouse | yes | changes with the image | Use Playwright's Chromium |

**Blocking, no fallback:** `github/codeql-action` before 2026-12-29 18:03 UTC. `lighthouse` before 2026-12-24 22:02 UTC.
**With fallback:** ZAP, SQL Server steps and the workflow linters cannot be tried on the PC. Test their scripts with sample files there, and prove the rest on trial PRs.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Node 24 test runner for scripts. xunit.v3.mtp-v2 4.0.4 for the server. Vitest 5.1.2 and Playwright 1.65.2 for the client |
| Config file | None for scripts. `olmcp.client/vite.config.ts`, `olmcp.client/playwright.config.ts`, `OLMCP.Server.Tests/testconfig.json` |
| Quick run command | `node --test "tools/**/*.test.mjs"` |
| Full suite command | The quick command, `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj`, `npm --prefix olmcp.client run test:coverage`, `npm --prefix olmcp.client run e2e` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CI-02 | `ci.yml` holds all ten steps, and the gate needs every job | script | `node --test tools/gates/workflow-content.test.mjs` | Yes, extend |
| CI-02 | Browser tests reach the database | end to end | `npm --prefix olmcp.client run e2e` in CI | Extend `e2e/` |
| CI-03 | Content list, banned files, planted fake value, script run twice | script, then CI | `node --test tools/gates/package-content.test.mjs` | Wave 0 |
| CI-03, D-127 | The new part starts after the last migration on `main` | script | `node --test tools/gates/migration-script.test.mjs` | Wave 0 |
| CI-05 | Mode rules: draft, docs, rename, empty list, push | script | `node --test tools/gates/ci-mode.test.mjs` | Wave 0 |
| CI-05 | Gate rules for each mode | script | `node --test tools/gates/gate-result.test.mjs` | Wave 0 |
| CI-05 | Draft fails, leaving draft passes, docs-only passes | trial PRs | `gh pr checks <number> --required` | Manual proof |
| CI-09, CI-10 | Count, accepted list, missing report, nothing private printed | script | `node --test tools/gates/findings.test.mjs` | Wave 0 |
| CI-09, CI-10 | Planted finding blocks, and is not public | trial PR | Look signed out | Manual proof |
| CI-11 | Weekly file calls `ci.yml` with every browser | script, then one real run | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| CI-12 | Dependabot settings are as agreed | script | `node --test tools/gates/project-settings.test.mjs` | Extend |
| GATE-02 to GATE-05 | One test for each refusal, and one good merge with the exact commit | script | `node --test tools/merge/merge-pull-request.test.mjs` | Wave 0 |
| TEST-07 | Just above and below each size limit | script | `node --test tools/gates/size-budgets.test.mjs` | Wave 0 |
| TEST-07 | Middle of five, limits, broken or missing report | script | `node --test tools/gates/lighthouse-scores.test.mjs` | Wave 0 |
| D-84 | A skipped test fails | script | `node --test tools/gates/no-skips.test.mjs` | Wave 0 |
| D-90 | License, age, advisory, empty list | script | `node --test tools/gates/runtime-packs.test.mjs` | Wave 0 |
| D-108 | CSS outside `src` is refused | script | `node --test tools/gates/client-layout.test.mjs` | Yes, extend |
| D-108 | A console message fails a client test | component | `npm --prefix olmcp.client run test` | Wave 0 setup file |
| D-115 | The test is steady | unit | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-class "*ParishClockTests"`, many times | Yes, change |
| D-130 | The setting is as planned | read back | `node tools/repo-settings/repo-settings.mjs --check` | Yes, extend |

### Sampling Rate

- **Per task commit:** the quick command, or the test of the changed part.
- **Per wave merge:** the full suite.
- **Phase gate:** full suite green, a full PR run green, the trial PRs recorded, then the checks after the merge: one package, one weekly run, one Dependabot PR.

### Wave 0 Gaps

- [ ] The new script tests marked "Wave 0" above. Each is written first and seen to fail.
- [ ] Sample files with fake data: Lighthouse reports, a ZAP report, a SARIF file, a Vite manifest, check results from GitHub.
- [ ] A sample with a real migration, because the only one today is empty.
- [ ] Vitest setup file for the console rule.
- [ ] No framework install is needed.

**Manual only:** what the public can see (signed out), leaving draft, the weekly run, Dependabot, and the real merge with a typed number.

## Security Domain

### Applicable ASVS Categories (level 1)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No sign-in in this phase. `gh` uses the owner's own login |
| V3 Session Management | no | - |
| V4 Access Control | yes | `permissions: {}` at the top, each job asks for little, D-130, ruleset |
| V5 Input Validation | yes | PR text, titles, file names and reports are untrusted. Check shapes, quote as JSON, pass through `env`, never paste into `run:` |
| V6 Cryptography | no | - |
| V14 Configuration | yes | Pinned commits and digests, locked packages, scanned package |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| PR title or file name runs as shell code | Tampering | Values go through `env`. `zizmor` checks this |
| A skipped or draft run passes as a real check | Spoofing | Gate table by mode, script checks the newest run |
| A look-alike Dependabot PR gets the short list | Spoofing | Check id 49699333, type `Bot`, and same repo |
| Ticked boxes hidden in release notes | Spoofing | Require fixed lines, not any box |
| Commit swapped after the check | Tampering | `--match-head-commit` |
| ZAP updates itself at start | Tampering | `-silent` and the pinned digest |
| Finding details in public logs or files | Information disclosure | Count only, no report upload, look signed out |
| Private setting in the public package | Information disclosure | Name list, two scanners, planted-value test |
| Another workflow uploads a package with the same name | Spoofing | Phase 3 finds it by run, not by name |

## Sources

### Primary (HIGH confidence)
- This repo, read this session: `.github/workflows/ci.yml`, `hygiene.yml`, `tools/gates/*`, `tools/repo-settings/*`, `Program.cs`, `LogSetup.cs`, `ParishClockTests.cs`, `PublishedAppTests.cs`, client settings and tests.
- GitHub REST and GraphQL, read only: repo settings, ruleset, PR 1 checks, action tags and dates.
- Source at the pinned versions: `github/codeql-action` v4.39.7, `zaproxy` v2.17.1, `lighthouse` v13.8.0, `playwright` v1.65.2, `vitest` v5.1.2, `vite` v8.4.1, `actionlint` v1.7.12, `zizmor` v1.33.1, `dotnet/runtime`, `dotnet/aspnetcore` and `dotnet/efcore` v10.0.0.
- npm registry, OSV, NuGet API, GHCR.

### Secondary (official docs, MEDIUM confidence)
- docs.github.com: required status checks and their troubleshooting page, code scanning alerts, assess alerts, SARIF support, Dependabot options reference, events that trigger workflows, reusing workflows, workflow commands, contexts, downloading artifacts, CodeQL build options.
- learn.microsoft.com: applying EF Core migrations.
- `https://github.com/orgs/community/discussions/187038`, answer by a GitHub employee (D-130).

### Tertiary (LOW confidence)
- Everything in the Assumptions Log.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. All pins were checked against their registry.
- Architecture: HIGH for modes, gate, merge script and package. MEDIUM for ZAP to the Security tab.
- Pitfalls: HIGH where the repo's own tests cause them. MEDIUM for Dependabot.

**Not done:** no app, test suite, database or container was run. No GitHub setting was changed. The D-115 race was read in the source, not reproduced.

**Research date:** 2026-12-24
**Valid until:** 2027-01-07. Check for new advisories on the CodeQL action and Lighthouse just before each is added.
