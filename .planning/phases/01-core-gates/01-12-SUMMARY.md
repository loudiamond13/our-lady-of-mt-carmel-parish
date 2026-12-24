---
phase: 01-core-gates
plan: "12"
subsystem: infra
tags: [github-actions, ci, hygiene, gitleaks, betterleaks, codeowners, ruleset, localdb]
created: "2026-12-23T19:09:00-06:00"
updated: "2026-12-23T19:29:08-06:00"

requires:
  - phase: 01-core-gates
    provides: "Gate scripts and the scanner download (01-01, 01-03, 01-04, and the D-80 fixes)"
  - phase: 01-core-gates
    provides: "Test database guard, end-to-end run, published app test and coverage (01-06, 01-11)"
provides:
  - "ci.yml with the jobs server, web, published-app and gate result"
  - "hygiene.yml with secret scans, title check, workflow checks and dependency review"
  - "CODEOWNERS and the pull request template"
  - "A tool that shows, applies and checks the planned GitHub settings"
affects: [01-13 (history scan and first push), 01-14 (first run on GitHub and the ruleset)]

actuals:
  tokens: 14322
  tasks: 3
  commits: 12

tech-stack:
  added: []
  patterns:
    - "Every dotnet build, restore or test line in a workflow names a .csproj"
    - "A push and a pull request give the scans the same two values, BASE_SHA and HEAD_SHA"

key-files:
  created:
    - .github/workflows/ci.yml
    - .github/workflows/hygiene.yml
    - .github/CODEOWNERS
    - .github/pull_request_template.md
    - tools/repo-settings/repo-settings.mjs
    - tools/repo-settings/repo-settings.test.mjs
    - tools/repo-settings/ruleset.json
    - tools/repo-settings/settings.json
  modified:
    - tools/gates/commit-titles.mjs
    - tools/gates/commit-titles.test.mjs

key-decisions:
  - "The secret scans also read the changes a merge commit makes, and stop when git cannot read the commit range."
  - "The test that reports a leftover test database runs in its own step, so only that skip is allowed (D-69)."
  - "CI uses the npm that comes with Node 24.24.0, which is 11.21.3. No separate npm is installed."

requirements-completed: [SUP-03]

coverage:
  - id: D1
    description: "The planned GitHub settings can be shown, applied and checked"
    requirement: "GATE-06"
    verification:
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs (part of 211 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Workflows with approved pins, read-only jobs, and one job that waits for all others"
    requirement: "CI-04"
    verification:
      - kind: other
        ref: "node tools/gates/workflow-rules.mjs, plus scratch copies with a job or a rule broken"
        status: pass
    human_judgment: true
    rationale: "GitHub has not run them yet. Plan 14 proves them."
  - id: D3
    description: "The shell steps of hygiene.yml find secrets, ignore files and bad titles"
    requirement: "CI-08"
    verification:
      - kind: integration
        ref: "The run blocks, run as written in throwaway repos with gitleaks 8.30.1 and betterleaks 1.10.1"
        status: pass
    human_judgment: true
    rationale: "actionlint, zizmor and dependency review run first on GitHub."
  - id: D4
    description: "Owner for every path, and the Definition of Done in the pull request template"
    requirement: "REPO-05"
    verification:
      - kind: other
        ref: "Seven lines and the closing sentence compared word for word with section 12.3 of the PRD"
        status: pass
    human_judgment: true
    rationale: "GitHub reads both files only after the first push."

duration: 30min
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 12: CI workflows and planned GitHub settings Summary

**Two GitHub workflows, the code owners, the pull request template and a settings tool are ready. They pass every check that can run without GitHub. Nothing has run on GitHub yet.**

## Task Commits

The tasks were done in two runs. Task 3 came first.

| Task | Commits |
|---|---|
| 3, settings tool | `434fc91` (test), `cbb852c` (test), `0efce73` (feat), `c5c8328` (test), `f78055d` (fix) |
| 3, after D-63 and D-66 | `c5d50e5` (test), `b0437d2` (feat), `f75e8a5` (feat) |
| 1, `ci.yml` | `9f7f3f2` (ci) |
| 2, `hygiene.yml`, CODEOWNERS, template | `ea883d9` (ci) |

Also `ec051f8` and `eeb877c` (docs). The count of 12 is `git log --grep='(01-12)'` before this summary. The saved start commit of the plan (`7194314`) is not used for the count, because plans 01-06 to 01-11 and 01-15 committed in the same range.

## What runs where

| Job | Machine | Time limit | What it does |
|---|---|---|---|
| `server` | `ubuntu-24.04` with a SQL Server container | 15 min | Age and license gates, locked restore, build, all tests but the published app test, coverage |
| `web` | `ubuntu-24.04` | 20 min | Script tests, client gates, `npm ci`, audit, types, lint, format, component tests, build, end-to-end run |
| `published-app` | `windows-2025-vs2026` with its own LocalDB instance | 20 min | Publishes and starts the app. A skipped test fails |
| `gate result` | `ubuntu-24.04` | 5 min | Fails unless all three say `success` |
| `hygiene` | `ubuntu-24.04` | 10 min | Ignore files, gitleaks, betterleaks, titles, workflow rules, actionlint, zizmor, dependency review |

## Failing runs (before the code)

**Task 3**, run with `node --test --test-reporter=tap tools/repo-settings/repo-settings.test.mjs`, classified `RED_EVIDENCE_OK` each time.

1. Against an empty stand-in: 33 tests, 32 failed. The one pass proves the guard against the real `gh`.
2. A stopped apply names the setting: 31 passed, 2 failed.
3. The folder `gh` starts in: 33 passed, 1 failed.

**Task 1**, before `ci.yml` existed: `workflow-rules.mjs` said "no workflow files to check" (exit 1), the four-job check exit 1, the gate order check exit 2.

**Task 2**, before the files existed: the template and owners check exit 1.

**Task 2, two gaps in the scan step, both seen before the fix:**

- A fake secret added by a merge commit: gitleaks exit 0 and betterleaks exit 0. With `--diff-merges=first-parent`, both exit 1.
- A base commit that git cannot find: gitleaks said "no leaks found" and exit 0. With `git rev-list` first, the step exits 128.

## Evidence

Run on 2026-12-23 on the owner's PC (Node 24.21.0, npm 11.19.0).

| Check | Result |
|---|---|
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| Four jobs, gate order, template and owners checks of the plan | exit 0 |
| Each of `server`, `web`, `published-app` taken out of `needs` in a copy | exit 1, `job "..." is not in the needs list of "gate result"` |
| `continue-on-error` added to a step, and to a job | exit 1, `continue-on-error is not allowed` |
| `node --test "tools/**/*.test.mjs"` | 211 passed, 0 failed, 0 skipped |
| `licenses.mjs --installed` | exit 0, 182 npm packages, 0 failed, 14 excepted |
| `package-age.mjs` | exit 0, 298 packages, 0 failed, 1 excepted (D-56) |
| `private-details.mjs --history` | exit 0 |
| betterleaks and gitleaks over `.github/` | no leaks found |
| Dependency review list against the D-05 packages | same 14 names |

### Every `run:` block

All shell blocks pass `bash -n`, and the Windows blocks pass the PowerShell parser. The blocks ran in fresh clones outside the repo.

| Block | Result |
|---|---|
| `server`, all eight | exit 0. Tests 196 passed, 0 skipped, then 1 passed. Coverage 99.27% of lines, 89.16% of branches |
| `web`: `get-tools.sh betterleaks` through `npm run e2e` | exit 0. 211 script tests, 4 component tests, 12 end-to-end tests, build with 0 warnings |
| `published-app`: gates, `npm ci`, client build, restore, build, the test | exit 0, 1 passed, 0 skipped |
| `gate result` with `success`, `skipped`, `cancelled`, `failure` | exit 0 only when all are `success` |
| `hygiene` scan, ignore file and title blocks | Behaved as planned in throwaway repos |

**Not run here:**

- `playwright install --with-deps chromium`: no browser is installed on this PC. A dry run accepted the command.
- `dotnet dev-certs https`: it would change the certificate store. The check-only call found a valid certificate, which the end-to-end run used.
- `sqllocaldb create` and `info` for the job's instance: a new instance would change this PC. The test ran on the instance from user secrets.
- `get-tools.sh` with all four tools: it has Linux downloads only for three of them.
- **actionlint and zizmor run first on GitHub.** They are not approved for this PC.

### Test options, proven for real

`--fail-skips`, `--filter-not-trait`, `--filter-trait`, `--filter-method` and `--filter-not-method` exist in `dotnet test --help`. With one planted skipped test in a copy:

| Options | Exit |
|---|---|
| none, or `--minimum-expected-tests 1` | 0 |
| `--fail-skips on` | 2 |
| a method filter that matches nothing | 8 |

So `--minimum-expected-tests` does not catch a skip. `--fail-skips on` does.

### npm settings

Node 24.24.0 comes with npm 11.21.3 (Node's release list). The source of npm 11.21.3 defines all six settings in `olmcp.client/.npmrc`, including `min-release-age`, `allow-git` and `allow-remote`. npm 11.21.3 has not been run.

## Deviations from the plan

### Auto-fixed

**1. [Rule 2] The scans skipped what a merge commit adds**
- **Fix:** `--diff-merges=first-parent` for both scanners.
- **Commit:** `ea883d9`

**2. [Rule 1] gitleaks passes on a range that git cannot read**
- **Fix:** `git rev-list --count` runs first and stops the step.
- **Commit:** `ea883d9`

**3. [Rule 3] D-69 needs two test steps**
- **Issue:** `--fail-skips` counts every skip, also the one that only reports a leftover test database.
- **Fix:** The main run fails on skips and leaves that one test out by name. The next step runs it alone. If the test is renamed, that step fails.
- **Commit:** `9f7f3f2`

**4. [Rule 2] Task 3: more care around the real GitHub calls**
- The tool reads the rules before it sends one, and never overwrites a rule. `gh` starts in a new empty folder. The owner kept both (D-65).

### Smaller differences from the plan text

- `server` runs the age gate before the restore, so nothing is downloaded first.
- `web` sets `RestoreLockedMode`, so the publish inside the end-to-end run restores locked too.
- `hygiene` sets up Node 24.24.0 (D-54). The plan's step list does not name it.
- The ignore file check looks in every folder, not only the top one.
- `settings.json` has 9 calls, because one repo call is split and the allowed actions are named. One call was added for D-66.

## Settings tool (Task 3)

- `--apply` and `--check` were not run. There is no repo yet. `--plan` exits 2, because there is no `origin` address.
- Assumed until the first real run: the output of `gh api --include`, that GitHub returns the rule fields as sent, that the rule can be made before the first check run, and that a new public repo accepts every call.

## Not proven until GitHub

- That GitHub accepts both files, and every expression in them.
- The SQL Server container: start, health check, sign-in, and the server tests on Linux.
- Linux: the script and hook tests, the tool downloads and their SHA-256, the Chromium install, the development certificate, the end-to-end run.
- Windows: `sqllocaldb` on the path, the SQL Server version (D-55), and whether 20 minutes is enough.
- actionlint, zizmor and dependency review.
- That a skipped or cancelled job really blocks a merge, and that the check names are `gate result` and `hygiene`.
- That GitHub reads CODEOWNERS and shows the template.
- The time limits of all jobs are estimates.

## Requirements

Only SUP-03 is marked, because the files alone prove it. CI-01, CI-04, CI-06, CI-07, CI-08, SUP-01, SUP-02, SAFE-01, REPO-04, REPO-05 and GATE-06 stay pending until the checks run on GitHub. TEST-06, SUP-05 and SUP-07 stay pending too. Plan 14 does not list CI-06, SUP-01, SUP-02, REPO-04 or REPO-05, so they need marking after its first run.

## Open for the owner

Answered on 2026-12-23: A for both (D-83 and D-84). The finding named at the end is D-82.

**1. A changed pull request title is not checked again.** The workflows start on four events, and editing a title is not one of them. A title changed after the check would reach `main` with a squash merge, and the run on `main` would fail only then.
- A (recommended): add `edited` to `hygiene.yml` only. It is cheap and closes the gap.
- B: keep the four events, and read the title before each merge.

**2. A skipped client or script test does not fail CI.** Only the .NET runs fail on a skip. None is skipped today.
- A (recommended): make those runs fail on a skip too, in Phase 2. A skipped test cannot then stay unnoticed.
- B: leave it to review.

One open finding is tracked privately (D-45).

## Threat Flags

None beyond the plan's threat model. No write permission and no stored secret in either workflow.

## Known Stubs

None.

## Notes for later plans

- **Plan 13:** its gitleaks and betterleaks commands lack `--ignore-gitleaks-allow` (D-80). The history has no merge commit today.
- **Plan 13:** show the owner the login in CODEOWNERS before the first push.
- **Plan 14:** confirm the LocalDB version in the first `published-app` log (D-55).
- **Plan 14, fake secret trial:** the scan step stops at the first scanner that finds it, so gitleaks may fail it alone.
- A new npm license exception also needs its line in `hygiene.yml`.
- The NuGet license exceptions are not in the dependency review list. If a later pull request changes one of those packages and dependency review fails, ask the owner.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*

## Self-Check: PASSED

The 8 files and the 12 commits named above exist.
