---
phase: "1"
slug: "core-gates"
status: draft
nyquist_compliant: false
wave_0_complete: true
created: "2026-12-22T23:36:44-06:00"
updated: "2026-12-24T08:28:38-06:00"
---

# Phase 1: Validation Strategy

> Checks to run while the phase is built. Source: `01-RESEARCH.md`, Validation Architecture.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Server: xunit.v3.mtp-v2 4.0.4 and coverlet.MTP 10.1.1. Client: Vitest 5.1.2, Playwright 1.65.2, axe-core 4.14.1. Scripts: Node's built-in test runner |
| **Config file** | `OLMCP.Server.Tests/testconfig.json`, `olmcp.client/vite.config.ts`, `olmcp.client/playwright.config.ts` |
| **Quick run, server** | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-namespace "OLMCP.Server.Tests.Unit*"` |
| **Quick run, client** | `npm --prefix olmcp.client run test` |
| **Quick run, scripts** | `node --test "tools/**/*.test.mjs"` (Node 24 fails on a bare folder name) |
| **Full suite** | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj`, client tests with coverage, `npm --prefix olmcp.client run e2e`, all gates |
| **Estimated runtime** | Not measured yet |

Server tests need SQL Server: the shared LocalDB instance on the PC, a container on GitHub (D-52). No Docker on the PC.

## Sampling Rate

- **After every task commit:** the quick command for the part that changed
- **After every plan wave:** the full suite
- **Before `/gsd-verify-work`:** full suite green, both checks green on the pull request, trial pull requests recorded, settings read back
- **Max feedback latency:** target 60 seconds for the quick commands. Measure it once they exist

## Per-Requirement Verification Map

Plan and task: `07 T1` means Task 1 of `01-07-PLAN.md`.

`S` means `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-class`.

| Req | Plan and task | Behaviour | Type | Command or proof |
|---|---|---|---|---|
| API-01, ROLE-08 | 02 T2, 07 T1 | Routes under `/api/v1`, every endpoint declared, undeclared one refused with 401 | integration | `S "*EndpointPolicyTests"` |
| API-02, TEST-02 | 06 T3, 10 T3 | Migration applies, no pending model changes, major version 17 | integration | `S "*MigrationTests"` |
| API-03, API-04 | 05 T3 | Slices apart, planted bad slice caught | architecture | `S "*SliceRuleTests"` |
| API-05 | 08 T1 | Only the reference ID and the D-51 text, ID found in the log | integration | `S "*ErrorResponseTests"` |
| API-06 | 02 T2, 06 T3 | 200 and 503, nothing revealed | integration | `S "*HealthTests"` |
| API-08 | 08 T2 | Second save gets 409 and the D-51 text | integration | `S "*SaveConflictTests"` |
| API-09, TEST-08 | 05 T1, 05 T2 | Manila date at five times in other zones, banned clock calls fail the build | unit, build | `S "*ParishClockTests"`. The failing build was seen once (`01-05-SUMMARY.md`). Storing dates is not proven yet (B-31) |
| SEC-03, SEC-04 | 07 T2, 11 T1 | CSP on page, API and error. HSTS and redirect on a non-local host. No blocked content in the browser. No admin page exists yet (B-31) | integration, end to end | `S "*SecurityHeaderTests"`, `npm --prefix olmcp.client run e2e` |
| SEC-08 | 01 T2, 06 T1, 15 T1, 15 T2 | Planted fake value never logged. Guard and commit check hide names | integration, script | `S "*LogSafetyTests"`, `node --test "tools/**/*.test.mjs"` |
| D-52 | 06 T1, 06 T3 | Guard refuses, cleans up, survives parallel runs | unit and integration | `S "*TestDatabaseRefusalTests"`, `S "*TestDatabaseTests"` |
| D-38, D-55 | 11 T2, 12 T1 | Published app has no banned file and connects | integration, slow | `S "*PublishedAppTests"`, Windows only |
| WEB-01 | 09 T2, 09 T3 | Strict types | static | `npm --prefix olmcp.client run typecheck` |
| WEB-02, WEB-03 | 04 T2, 09 T3 | Folders and single CSS file | script | `node tools/gates/client-layout.mjs` |
| TEST-03, TEST-05 | 09 T2 | Page renders, no axe violations | component | `npm --prefix olmcp.client run test` |
| TEST-04, TEST-05 | 11 T1 | Two sizes, axe, empty console | end to end | `npm --prefix olmcp.client run e2e` |
| TEST-06 | 04 T1, 09 T3, 11 T3, 14 T2 | Limits enforced, 0% fails | script and trial PR | `node tools/gates/coverage.mjs TestResults/coverage`, `npm --prefix olmcp.client run test:coverage` |
| CODE-01 | 02 T1, 05 T1, 09 T3, 14 T2 | Warnings fail | build and trial PR | `dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj -c Release`, `npm --prefix olmcp.client run lint` |
| SUP-02, SUP-03 | 02 T1, 09 T1, 12 T1 | Locked restore works | static | `dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode`, `npm --prefix olmcp.client ci` |
| SUP-05, SUP-07 | 03 T1, 03 T2, 03 T3, 09 T1, 14 T2 | License and age gates fail on bad samples | script and trial PRs | `node tools/gates/licenses.mjs`, `node tools/gates/nuget-licenses.mjs`, `node tools/gates/package-age.mjs` |
| SUP-06 | 02 T1, 03 T3, 09 T1 | Audits run | static | Restore with audit, `npm --prefix olmcp.client audit` |
| SUP-01, CI-06, CI-08 | 04 T3, 12 T1, 12 T2 | Pins, permissions, workflow lint | static | `node tools/gates/workflow-rules.mjs`. On GitHub also `actionlint` and `zizmor --offline .github/workflows` |
| CI-01, CI-04, CI-07 | 04 T3, 12 T1, 14 T1, 14 T2 | Triggers, skipped job fails, cancel rule | trial PRs | `gh pr checks gsd/phase-01-core-gates --required`, links in `01-GITHUB-PROOF.md` |
| GATE-01, GATE-06, REPO-01 to REPO-03 | 12 T3, 14 T1 | Settings are as planned | read back | `node tools/repo-settings/repo-settings.mjs --check` |
| REPO-04, REPO-05 | 12 T2 | Files exist and are complete | script | `node --test tools/gates/project-settings.test.mjs` |
| SAFE-01 | 01 T1, 13 T2 | Hook stops a staged fake secret, history is clean | script | `node --test "tools/hooks/**/*.test.mjs"` |
| SAFE-02, TEST-01, CODE-02 | 01 T1, 05 T3, all plans | Working rules | review | Commit history shows the test first and only named files |
| SAFE-03 | 13 T3, 14 T1 | No push or merge without a yes | review | Dated answers in `01-FIRST-PUSH.md` |
| SUP-04, SEC-01 | 13 T1 | Records exist and are complete | static, review | The row count check in 13 T1, and the owner confirms |
| HOST-01 | 14 T3 | Plan limits and support's answers are recorded | review | Owner confirms the text |
| D-44, D-50 | 10 T3 | F5 starts both, own development database | manual | Owner, in Visual Studio |
| D-61 | 10 T1, 10 T2 | New tab icon, approved before its commit | manual | Owner looks at the picture |

## Wave 0 Requirements

- [x] `OLMCP.Server.Tests` project with `Support/` (settings, database guard, app factory): plans 02 and 06
- [x] `global.json`, `Directory.Build.props`, `Directory.Packages.props`, `nuget.config`: plan 02
- [x] Vitest and Playwright settings, and the `package.json` scripts: plans 09 and 11
- [x] `tools/gates/` with its first failing tests: plans 01, 03 and 04
- [x] User secrets for the test project, from the owner: plan 06, Task 2

## Results

| Where | When | Checked | Result |
|---|---|---|---|
| Owner's PC, at `05a88ac` (main session) | 2026-12-23 | Full server suite | 198 of 198, 0 skipped |
| Owner's PC, at `05a88ac` (main session) | 2026-12-23 | End to end, client tests | 12 of 12, 4 of 4 |
| Owner's PC, at `05a88ac` (main session) | 2026-12-23 | Types, lint, format | Clean |
| Owner's PC, at `05a88ac` (main session) | 2026-12-23 | Release build of the server and its tests | 0 warnings |
| Owner's PC, at `098369a` | 2026-12-23 | Script tests, workflow rules | 224 of 224, exit 0 |
| GitHub, at `c87bf40` | 2026-12-24 | `gate result` and `hygiene` | Both pass |
| GitHub, six trials | 2026-12-24 | Secret scan, license, age, compiler warning, server coverage and skipped job each fail when they should | All as expected (`01-GITHUB-PROOF.md`). The other checks had no trial on GitHub |
| GitHub | 2026-12-24 | `repo-settings --check` | All settings as planned |
| Owner's PC, at `cb012bd` (main session) | 2026-12-24 | Full server suite | 201 of 201, 0 skipped, 29 seconds |
| Owner's PC, at `cb012bd` (main session) | 2026-12-24 | End to end, client tests, script tests | 14 of 14, 4 of 4, 237 of 237 |
| Owner's PC, at `cb012bd` (main session) | 2026-12-24 | Types, lint, format, Release build | Clean, 0 warnings |

The first runs on a push to `main` were on 2026-12-24, at `7cb1cd6`: `ci` (run 51604299783) and `hygiene` (run 51604299780) passed and were not cancelled.

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions | State |
|----------|-------------|------------|-------------------|-------|
| The tab icon is clear and fitting | D-61 | Owner's choice before the commit | Plan 10, Task 2: owner looks at 16, 32 and about 200 px | Done. Approved (D-62) |
| The development database is new and only for this project | D-50 | Only the owner knows the instance | Plan 10, Task 3: owner runs the one command | Done by the owner, 2026-12-23 (B-20). `/health` says the database is ok |
| F5 starts the server and the client | D-44 | Needs Visual Studio | Owner opens the solution, presses F5 and sees both start | Done by the owner, 2026-12-23 (B-20) |
| Host answers are recorded | HOST-01 | They come from host support | Owner sends `01-HOST-QUESTIONS.md` and records the replies | Done (D-85) |
| Package and security records are complete | SUP-04, SEC-01 | Needs the owner's judgment | Owner reads the records and confirms | Done. Confirmed by the owner on 2026-12-24 (D-112) |

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (owner checkpoints aside)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [ ] Feedback latency under 60 seconds: not measured for the server and client quick commands. The script tests took 38 seconds on the PC
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
