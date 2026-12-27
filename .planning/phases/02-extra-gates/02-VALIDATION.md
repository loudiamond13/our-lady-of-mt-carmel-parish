---
phase: "02"
slug: "extra-gates"
status: complete
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-24T10:58:00-06:00"
updated: "2026-12-26T14:05:15-06:00"
---

# Phase 2: Extra gates - Validation Strategy

How each part of the phase is checked while it is built. The source is `02-RESEARCH.md`, section Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node 24 test runner for scripts. xunit.v3.mtp-v2 4.0.4 for the server. Vitest 5.1.2 and Playwright 1.65.2 for the client |
| **Config file** | None for scripts. `olmcp.client/vite.config.ts`, `olmcp.client/playwright.config.ts`, `OLMCP.Server.Tests/testconfig.json` |
| **Quick run command** | `node --test "tools/**/*.test.mjs"` |
| **Full suite command** | The quick command, then `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj`, `npm --prefix olmcp.client run test:coverage` and `npm --prefix olmcp.client run e2e` |
| **Estimated runtime** | The quick command: 115 seconds for 1261 tests on the owner's PC (2026-12-26, all passed). The other parts are timed on GitHub |

---

## Sampling Rate

- **After every task commit:** the quick command, or the test of the changed part
- **After every plan wave:** the full suite
- **Before `/gsd-verify-work`:** the full suite is green, a full pull request run is green, and the trial pull requests are recorded
- **After each merge:** the checks that work only from `main`: one package, one weekly run, one Dependabot pull request

---

## Per-Task Verification Map

T1 is the first task of a plan. "Wave 0" means that the task writes this test first and sees it fail. "Live" means that it can be seen only on GitHub.

| Plan and task | Requirement | Behavior | Test type | Command | File exists |
|---|---|---|---|---|---|
| 02-01 T1 | D-130 | The new setting is in the planned file and in the output of the tool | script | `node --test "tools/repo-settings/**/*.test.mjs"` | Yes, extend |
| 02-01 T2 | CI-12 | Dependabot settings are as agreed | script | `node --test tools/gates/project-settings.test.mjs` | Extend |
| 02-02 T1 | D-115 | The time zone test is steady | unit, run many times | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-class "*ParishClockTests" --minimum-expected-tests 5` | Yes, change |
| 02-02 T2 | D-108 | The server's own time zone cannot be used in code | build | `dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj -c Release --no-incremental` | Yes, extend |
| 02-03 T2 | D-116 | One private fix with a test | every suite, wherever the test lives | `node --test "tools/**/*.test.mjs"`, the server build, `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --minimum-expected-tests 45`, `npm --prefix olmcp.client run test:coverage` and `npm --prefix olmcp.client run e2e` after the client build | Written in the task |
| 02-04 T1, T2 | D-108 | A console message fails a client test | component | `npm --prefix olmcp.client run test` | Wave 0 setup file |
| 02-04 T3 | D-108 | CSS outside `src` is refused | script | `node --test tools/gates/client-layout.test.mjs` | Yes, extend |
| 02-05 T1 | CI-05 | Mode rules: draft, docs, rename, empty list, push | script | `node --test tools/gates/ci-mode.test.mjs` | Wave 0 |
| 02-05 T2 | CI-05 | Gate rules for each mode | script | `node --test tools/gates/gate-result.test.mjs` | Wave 0 |
| 02-06 T1 | D-90 | Rulings with three digits, and one shared read of the registry | script | `node --test tools/gates/package-age.test.mjs` | Yes, extend |
| 02-06 T2 | D-90 | License, age, advisory, empty list | script | `node --test tools/gates/runtime-packs.test.mjs` | Wave 0 |
| 02-07 T1 | TEST-07, D-151 | Just above and just below each size limit | script | `node --test tools/gates/size-budgets.test.mjs` | Wave 0 |
| 02-07 T2 | TEST-07, D-150 | Middle of five for performance, the other three limits in every run, a broken or missing report | script | `node --test tools/gates/lighthouse-scores.test.mjs` | Wave 0 |
| 02-08 T1 | CI-03, D-127 | The new part starts after the last migration on `main` | script | `node --test tools/gates/migration-script.test.mjs` | Wave 0 |
| 02-08 T2 | CI-03, D-144 | The script runs twice, a fault stops it, and only the two allowed SQL statements are written by hand | script, then CI | `node --test tools/gates/apply-migrations.test.mjs` | Wave 0 |
| 02-09 T1 | CI-03 | Content list, banned files, planted fake value | script, then CI | `node --test tools/gates/package-content.test.mjs` | Wave 0 |
| 02-09 T2 | CI-03 | Each package in the notices file has its license text | script | `node --test tools/gates/notices.test.mjs` | Wave 0 |
| 02-10 T1, T2 | CI-03, CI-10, CI-11 | Images in shell text, local calls, the upload action and the final jobs | script | `node --test tools/gates/workflow-rules.test.mjs` | Yes, extend |
| 02-11 T1, T2 | GATE-03, GATE-05, D-148, D-152 | One test for each refusal about the state, the checks, the text and the author | script | `node --test tools/merge/merge-rules.test.mjs` | Wave 0 |
| 02-12 T2, T3 | CI-12 | The settings on GitHub are as planned, and Dependabot can open a pull request | read back | `node tools/repo-settings/repo-settings.mjs --check` | Yes |
| 02-13 T1, T2, T3 | CI-02, CI-05 | `ci.yml` has its modes, the browser job and the format check, and the gate needs every job | script | `node --test tools/gates/workflow-content.test.mjs` | Yes, extend |
| 02-14 T1, T2 | CI-09, CI-10 | Count, accepted list, missing report, nothing private printed | script | `node --test tools/gates/findings.test.mjs` | Wave 0 |
| 02-15 T1, T2 | GATE-02 to GATE-05 | Unclear answers are refused, and one good merge at the exact commit | script | `node --test tools/merge/merge-pull-request.test.mjs` | Wave 0 |
| 02-16 T1, T2 | D-139 | A rule is changed only after a yes, and never loosened | script | `node --test "tools/repo-settings/**/*.test.mjs"` | Yes, extend |
| 02-17 T1 | D-84 | A skipped script test fails | script | `node --test tools/gates/no-skips.test.mjs` | Wave 0 |
| 02-17 T2, T3 | D-84, D-131 | A skipped client or browser test fails, and a second try is shown | script | `node --test tools/gates/client-reports.test.mjs` | Wave 0 |
| 02-18 T1, T2 | TEST-07 | The real build is under the size limits | build, then CI | `node tools/gates/size-budgets.mjs TestResults/client-report OLMCP.Server/wwwroot` after both builds | Wave 0 |
| 02-19 T1, T2 | CI-02 | Browser tests reach the database | end to end | `npm --prefix olmcp.client run e2e`, with the database only in CI | Extend `e2e/` with `health.spec.ts` |
| 02-20 T1, T2 | CI-03 | One package with exactly the allowed files | try run, then CI | `node tools/gates/package-content.mjs TestResults/package` | Made in 02-09 |
| 02-21 T1 | CI-10 | The app runs while a command runs, and it always stops after | script | `node --test tools/with-app.test.mjs` | Wave 0 |
| 02-21 T2 | CI-10, D-149 | `zap.yml` scans the published app, prints only a number, and gives ZAP no key | script, then CI | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| 02-22 T1, T2 | CI-11 | The weekly file calls `ci.yml` with every browser | script, then one real run | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| 02-23 T2, T3 | TEST-07, D-145 | Five runs against the published app, and the limits hold | script, then CI | `node --test tools/run-lighthouse.test.mjs` | Wave 0 |
| 02-24 T2, T3 | CI-02, CI-05, CI-10 | The first full run, and six trials that each fail or pass for the right reason | live on GitHub | `gh pr checks gsd/phase-02-extra-gates` | Live |
| 02-25 T1, T2 | CI-09, CI-10, D-149, D-153 | CodeQL and the ZAP upload have only the rights they need | script | `node --test tools/gates/workflow-rules.test.mjs` and the content test | Extend |
| 02-28 T1 | D-139, D-148 | `codeql result` is required in both tools, and a red check of GitHub's own app is refused beside it | script | `node --test "tools/merge/**/*.test.mjs" "tools/repo-settings/**/*.test.mjs"` | Extend |
| 02-28 T2, T3 | CI-09, CI-10, GATE-03, D-148 | Made-up findings block and stay private, and an accepted one gets through in the tested way | live, by the owner | The refusals that `readPull` and `refusals` give for the trial, and the links in the proof file | Live |
| 02-26 T1, T2 | CI-09, CI-10, GATE-02 to GATE-05 | Each real finding is settled, and the owner merges | live, by the owner | `gh pr checks gsd/phase-02-extra-gates` | Live |
| 02-27 T1 | CI-03 | One package from `main` with the right name | live on GitHub | The command in the plan, then `package-content.mjs` on the download | Live |
| 02-27 T2 | CI-05, CI-09, CI-12 | The rule, one docs-only pull request and one Dependabot pull request. None of them waits for the weekly run | live on GitHub | `node tools/repo-settings/repo-settings.mjs --check`, `gh pr checks docs/phase-2-proof --required` and the links in the proof file | Live |
| 02-27 T3 | CI-11 | One weekly run. Started by hand, as D-225 allows. The timer itself is looked at after 2026-12-28 | live on GitHub | The run 51985047107 in the proof file | Live |

Tasks without a row are questions to the owner: 02-01 T3, 02-03 T1, 02-12 T1, 02-23 T1 and 02-24 T1. The last two tasks of 02-28 and the two tasks of 02-26 are owner steps in a row. Each of them is checked by what GitHub answers.

---

## Wave 0 Requirements

- [x] The new script tests marked "Wave 0" above. Each is written first and seen to fail
- [x] Sample files with fake data: Lighthouse reports, a ZAP report, a SARIF file, a Vite manifest, check results from GitHub
- [x] A sample with a real migration, because the only one today is empty
- [x] A Vitest setup file for the console rule

Evidence: all 16 test files marked "Wave 0" exist. The test-first check on the original commits of pull request 11 looked at 16 plans and found no violation. The samples are written inside the tests.

No new test framework is needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why by hand | How |
|----------|-------------|-------------|-----|
| A draft fails the gate, leaving draft passes, a docs-only one passes | CI-05 | GitHub decides how checks count | Trial pull requests, then `gh pr checks <number> --required` |
| A planted finding blocks. ZAP details are not public, and CodeQL shows only its pull request notes (D-138) | CI-09, CI-10, D-122 | It depends on what GitHub shows to a visitor | Trial pull request, viewed signed out |
| An accepted CodeQL finding, in the list and dismissed, leaves no red check. If GitHub's own check stays red, the owner is asked again | GATE-03, D-148 | GitHub's docs do not say | A made-up finding on a trial pull request, before any real one is accepted |
| The weekly run starts and covers every browser | CI-11 | Works only from `main` | One real run after the merge |
| Dependabot can open a pull request with the setting of D-130 on | CI-12, D-130 | GitHub's docs do not say | One real Dependabot pull request after the early merge |
| The real merge with the typed number | GATE-02, D-118 | Only the owner may do it | The owner runs the merge script |

---

## Validation Sign-Off

- [x] All tasks have an automated check or a Wave 0 dependency
- [x] No three tasks in a row without an automated check
- [x] Wave 0 covers every missing file
- [x] No watch-mode flags
- [x] The time of the quick command is recorded
- [x] `nyquist_compliant: true` is set in the frontmatter

**Approval:** 2026-12-26. Checked by the session: the quick command passed, and `ci`, `codeql` and `hygiene` were green on `main` at `5b0d33f` (runs 51992561510, 51992561366 and 51992561404). Those runs hold the tests of Phase 1 too, so nothing older broke. Since then only `.md` files changed.
