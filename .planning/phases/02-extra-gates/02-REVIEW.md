---
phase: 02-extra-gates
created: 2026-12-26T00:14:47-06:00
updated: 2026-12-26T00:14:47-06:00
reviewed: 2026-12-25T17:40:00-06:00
depth: standard
files_reviewed: 73
files_reviewed_list:
  - .editorconfig
  - .github/workflows/ci.yml
  - .github/workflows/codeql.yml
  - .github/workflows/hygiene.yml
  - .github/workflows/weekly.yml
  - .github/workflows/zap.yml
  - BannedSymbols.txt
  - OLMCP.Server.Tests/Health/HealthTests.cs
  - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
  - OLMCP.Server.Tests/Support/FakeSqlServer.cs
  - OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs
  - OLMCP.Server/OLMCP.Server.csproj
  - OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs
  - olmcp.client/e2e/health.spec.ts
  - olmcp.client/e2e/home.spec.ts
  - olmcp.client/index.html
  - olmcp.client/package.json
  - olmcp.client/playwright.config.ts
  - olmcp.client/public/robots.txt
  - olmcp.client/src/App.test.tsx
  - olmcp.client/src/main.test.tsx
  - olmcp.client/test/console-rule.test.ts
  - olmcp.client/test/console-rule.ts
  - olmcp.client/test/setup.ts
  - olmcp.client/tsconfig.json
  - olmcp.client/vite.config.ts
  - tools/accepted-findings.json
  - tools/gates/apply-migrations.mjs
  - tools/gates/apply-migrations.test.mjs
  - tools/gates/ci-mode.mjs
  - tools/gates/ci-mode.test.mjs
  - tools/gates/client-layout.mjs
  - tools/gates/client-layout.test.mjs
  - tools/gates/client-reports.mjs
  - tools/gates/client-reports.test.mjs
  - tools/gates/findings.mjs
  - tools/gates/findings.test.mjs
  - tools/gates/gate-result.mjs
  - tools/gates/gate-result.test.mjs
  - tools/gates/lighthouse-scores.mjs
  - tools/gates/lighthouse-scores.test.mjs
  - tools/gates/migration-script.mjs
  - tools/gates/migration-script.test.mjs
  - tools/gates/no-skips.mjs
  - tools/gates/no-skips.test.mjs
  - tools/gates/notices.mjs
  - tools/gates/notices.test.mjs
  - tools/gates/package-age.mjs
  - tools/gates/package-age.test.mjs
  - tools/gates/package-content.mjs
  - tools/gates/package-content.test.mjs
  - tools/gates/private-details.mjs
  - tools/gates/private-details.test.mjs
  - tools/gates/runtime-packs.mjs
  - tools/gates/runtime-packs.test.mjs
  - tools/gates/scan-text.mjs
  - tools/gates/scan-text.test.mjs
  - tools/gates/size-budgets.mjs
  - tools/gates/size-budgets.test.mjs
  - tools/gates/workflow-content.test.mjs
  - tools/gates/workflow-rules.mjs
  - tools/gates/workflow-rules.test.mjs
  - tools/merge/merge-pull-request.mjs
  - tools/merge/merge-pull-request.test.mjs
  - tools/merge/merge-rules.mjs
  - tools/merge/merge-rules.test.mjs
  - tools/repo-settings/repo-settings.mjs
  - tools/repo-settings/repo-settings.test.mjs
  - tools/repo-settings/ruleset.json
  - tools/run-lighthouse.mjs
  - tools/run-lighthouse.test.mjs
  - tools/with-app.mjs
  - tools/with-app.test.mjs
findings:
  critical: 3
  warning: 9
  info: 14
  total: 26
status: resolved
---

# Phase 02: Code Review Report

## Summary

Four reviewers read the 73 files at the same time, at commit `2b8f30a` against `4376176`. This page holds their merged results. "Report" is the number in the report of each reviewer.

There were 3 critical findings, 9 warnings and 14 notes. Every finding has an outcome. The 12 findings of GitHub's CodeQL scan are in `02-36-SUMMARY.md`.

One reviewer then read the fixes, from `2b8f30a` to `9e1c5ac`. That review had no critical finding, no warning and 5 notes. They are in the last table.

"Resolved" means that every finding has an outcome. One is deferred to Phase 3 (IN-11).

## Critical Issues

| Id | Report | File | What was wrong | Ruling | Outcome | Commits |
|---|---|---|---|---|---|---|
| CR-01 | R1-CR-01 | `tools/merge/merge-rules.mjs` | Running only the result job again made old checks count as new. | D-208 | Fixed in Plan 30, Task 1 | `a1d65b4`, `aeeb6d7` |
| CR-02 | R3-CR-01 | `tools/gates/package-content.mjs` | The package check did not refuse one type of private key file. | D-207 | Fixed in Plan 34, Tasks 1 and 2 | `4b6cb17`, `cbade42`, `f005fe8`, `5d27810` |
| CR-03 | R4-CR-01 | `olmcp.client/test/setup.ts` | The console rule missed messages written outside a test. | D-108 | Fixed in Plan 36, Task 1 | `890c216`, `ef3c8f4`, `f3fde36`, `7568a40` |

## Warnings

| Id | Report | File | What was wrong | Ruling | Outcome | Commits |
|---|---|---|---|---|---|---|
| WR-01 | R1-WR-01 | `tools/merge/merge-pull-request.mjs` | For a pull request with one commit, `main` could get another title than the one shown. | D-209 | Fixed in Plan 30, Task 2 | `840c3f1`, `43175b8` |
| WR-02 | R1-WR-02 | `tools/merge/merge-pull-request.mjs` | A commit added by hand to a Dependabot pull request could stay off the list. | D-210 | Fixed in Plan 31, Task 1 | `e44156c`, `2c35df7`, `e14bc5b` |
| WR-03 | R2-WR-01 | `tools/gates/findings.mjs` | An accepted ZAP entry also covered other warnings of the same rule on that page. | D-205 | Fixed in Plan 32, Task 1 | `dd88d60`, `a944c37` |
| WR-04 | R2-WR-02 | `.github/workflows/zap.yml` | ZAP stopped a rule after 10 alerts, so the report could be incomplete. | D-205 | Fixed in Plan 33, Tasks 1 and 2, and Plan 32, Task 2 | `faf52a4`, `9bbcd7e`, `32acf48`, `96055a0`, `b47a388`, `6113097` |
| WR-05 | R2-WR-03 | `tools/gates/findings.mjs` | An accepted CodeQL entry could cover a different finding later. | D-206 | Fixed in Plan 32, Task 3 | `fa7b324`, `6ff480f` |
| WR-06 | R3-WR-01 | `tools/gates/client-layout.mjs` | The rule of one stylesheet missed five file types. | None needed | Fixed in Plan 34, Task 3 | `ef9fa97`, `f915fa2` |
| WR-07 | R3-WR-02 | `tools/gates/package-content.mjs` | Source maps, database files and archives passed the package check. | D-207 | Fixed in Plan 34, Task 2 | `f005fe8`, `5d27810` |
| WR-08 | R3-WR-03 | `tools/with-app.mjs` | A stop signal to the helper alone could leave the app running on Linux. | None needed | Fixed in Plan 35, Tasks 1 and 2 | `19095fd`, `865bcb8`, `cdd906d`, `81e4a16` |
| WR-09 | R4-WR-01 | `olmcp.client/vite.config.ts` | No test failed when the shared console check was switched off. | D-108 | Fixed in Plan 36, Task 1 | `890c216`, `ef3c8f4` |

## Info

| Id | Report | File | What was wrong | Ruling | Outcome | Commits |
|---|---|---|---|---|---|---|
| IN-01 | R1-IN-01 | `tools/merge/merge-pull-request.mjs` | An empty later page of checks was taken as "no more checks". | None needed | Fixed in Plan 30, Task 3 | `5d66d95`, `24b4d99` |
| IN-02 | R1-IN-02 | `tools/merge/merge-rules.mjs` | Two open pull requests with the same last commit share their checks. | D-214 | Fixed in Plan 31, Task 4. A second case is note F-03 below | `9c64e95`, `d504b74` |
| IN-03 | R1-IN-03 | `tools/merge/merge-pull-request.mjs` | The merge rules are those of the checked-out branch. | D-211 | Fixed in Plan 31, Task 2 | `d992ca5`, `6703413`, `929c905` |
| IN-04 | R1-IN-04 | `tools/repo-settings/repo-settings.mjs` | `--update-rule` did not show a setting that only GitHub has. | None needed | Fixed in Plan 31, Task 3 | `2a9efb8`, `1e5d3ef` |
| IN-05 | R1-IN-05 | `tools/merge/merge-pull-request.mjs` | Two fields were read and never used. | None needed | Fixed in Plan 30, Task 3 | `5d66d95`, `24b4d99` |
| IN-06 | R2-IN-01 | `tools/gates/findings.mjs` | A ZAP report about another site counted as clean. | D-205 | Fixed in Plan 32, Task 2 | `b47a388`, `6113097` |
| IN-07 | R2-IN-02 | `tools/gates/findings.mjs` | It was open what a CodeQL report without an answer about its run means. | D-177 | Prepared in Plan 32, Task 3. Fixed in Plan 26: real reports always say it, so a missing answer ends with 2 | `fa7b324`, `6ff480f`, `193974d`, `1ca0a33` |
| IN-08 | R2-IN-03 | `.github/workflows/ci.yml` | New package code runs in a job that may write security findings. | D-213 | No change: the owner accepted the risk | none |
| IN-09 | R3-IN-01 | `tools/with-app.mjs` | The port was checked before a slow step, not right before the start. | None needed | Fixed in Plan 35, Task 1 | `19095fd`, `865bcb8` |
| IN-10 | R3-IN-02 | `tools/gates/runtime-packs.mjs` | The check did not ask for the .NET runtime pack itself. | None needed | Fixed in Plan 34, Task 3 | `ef9fa97`, `f915fa2` |
| IN-11 | R3-IN-03 | `tools/gates/size-budgets.mjs` | Pages that load on demand will not count in the first load. | Open | Deferred to Phase 3, the first one that loads a page on demand. Recorded in STATE.md and in Phase 3 of ROADMAP.md by Task 3 | `b06e8c6` |
| IN-12 | R3-IN-04 | `tools/gates/client-layout.mjs` | A test file with an odd ending passed the check and never ran. | None needed | Fixed in Plan 34, Task 3 | `ef9fa97`, `f915fa2` |
| IN-13 | R4-IN-01 | `OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs` | One kind of database error was logged without its number. | D-103 | Fixed in Plan 36, Task 2 | `01f2f3f`, `7ed16d2` |
| IN-14 | R4-IN-02 | `OLMCP.Server.Tests/Health/HealthTests.cs` | A test did not check that its question was really late. | None needed | Fixed in Plan 36, Task 2 | `01f2f3f` |

## Second review: the fixes

| Id | File | What was noted | Ruling | Outcome | Commits |
|---|---|---|---|---|---|
| F-01 | `tools/gates/package-content.mjs` | Related names of databases, archives and keys still passed the package check. | D-217 | Fixed in Plan 26. Free endings such as `.bak1` or `.sql.old` stay out of the list, as no list can hold them all | `03bc64c`, `6f1f1bd` |
| F-02 | `tools/gates/findings.mjs` | Two CodeQL findings of one rule at the same spot cannot both be accepted. | D-218 | No change until it happens. The check stays red, which is the safe side | none |
| F-03 | `tools/merge/merge-rules.mjs` | An older run that is started again and turns red is not seen next to a newer green one. | D-219 | No change: the owner accepted it | none |
| F-04 | `olmcp.client/test/setup.ts` | No test failed when the last console check of a test file was removed. | None needed | Fixed in Plan 26 | `4d4937e` |
| F-05 | `tools/merge/merge-pull-request.mjs` | The list of rule files was said to have no test that follows the imports. | None needed | Not a fault. That test is there since Plan 31: "the compared rule files are all that the script loads from this repo" | none |

The security check of the fixes added one note: a closed pull request on the same commit can still give results. The merge script now only advises to add a commit (D-220, `b5a81ff`, `38ffb21`).
