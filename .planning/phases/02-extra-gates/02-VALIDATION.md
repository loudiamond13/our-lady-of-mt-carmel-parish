---
phase: "02"
slug: "extra-gates"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-24T10:58:00-06:00"
updated: "2026-12-24T10:58:00-06:00"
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
| **Estimated runtime** | Not measured yet. The first plan records it |

---

## Sampling Rate

- **After every task commit:** the quick command, or the test of the changed part
- **After every plan wave:** the full suite
- **Before `/gsd-verify-work`:** the full suite is green, a full pull request run is green, and the trial pull requests are recorded
- **After each merge:** the checks that work only from `main`: one package, one weekly run, one Dependabot pull request

---

## Per-Task Verification Map

Plan and task numbers are filled in once the plans exist.

| Requirement | Behavior | Test type | Command | File exists |
|-------------|----------|-----------|---------|-------------|
| CI-02 | `ci.yml` holds all ten steps, and the gate needs every job | script | `node --test tools/gates/workflow-content.test.mjs` | Yes, extend |
| CI-02 | Browser tests reach the database | end to end | `npm --prefix olmcp.client run e2e` in CI | Extend `e2e/` |
| CI-03 | Content list, banned files, planted fake value, script run twice | script, then CI | `node --test tools/gates/package-content.test.mjs` | Wave 0 |
| CI-03, D-127 | The new part starts after the last migration on `main` | script | `node --test tools/gates/migration-script.test.mjs` | Wave 0 |
| CI-05 | Mode rules: draft, docs, rename, empty list, push | script | `node --test tools/gates/ci-mode.test.mjs` | Wave 0 |
| CI-05 | Gate rules for each mode | script | `node --test tools/gates/gate-result.test.mjs` | Wave 0 |
| CI-09, CI-10 | Count, accepted list, missing report, nothing private printed | script | `node --test tools/gates/findings.test.mjs` | Wave 0 |
| CI-11 | The weekly file calls `ci.yml` with every browser | script, then one real run | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| CI-12 | Dependabot settings are as agreed | script | `node --test tools/gates/project-settings.test.mjs` | Extend |
| GATE-02 to GATE-05 | One test for each refusal, and one good merge at the exact commit | script | `node --test tools/merge/merge-pull-request.test.mjs` | Wave 0 |
| TEST-07 | Just above and just below each size limit | script | `node --test tools/gates/size-budgets.test.mjs` | Wave 0 |
| TEST-07 | Middle of five, the limits, a broken or missing report | script | `node --test tools/gates/lighthouse-scores.test.mjs` | Wave 0 |
| D-84 | A skipped test fails | script | `node --test tools/gates/no-skips.test.mjs` | Wave 0 |
| D-90 | License, age, advisory, empty list | script | `node --test tools/gates/runtime-packs.test.mjs` | Wave 0 |
| D-108 | CSS outside `src` is refused | script | `node --test tools/gates/client-layout.test.mjs` | Yes, extend |
| D-108 | A console message fails a client test | component | `npm --prefix olmcp.client run test` | Wave 0 setup file |
| D-115 | The time zone test is steady | unit, run many times | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-class "*ParishClockTests"` | Yes, change |
| D-130, D-139 | The settings and the rule are as planned, and a rule is changed only after a yes | script, then read back | `node --test "tools/repo-settings/**/*.test.mjs"`, then `node tools/repo-settings/repo-settings.mjs --check` | Yes, extend |

---

## Wave 0 Requirements

- [ ] The new script tests marked "Wave 0" above. Each is written first and seen to fail
- [ ] Sample files with fake data: Lighthouse reports, a ZAP report, a SARIF file, a Vite manifest, check results from GitHub
- [ ] A sample with a real migration, because the only one today is empty
- [ ] A Vitest setup file for the console rule

No new test framework is needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why by hand | How |
|----------|-------------|-------------|-----|
| A draft fails the gate, leaving draft passes, a docs-only one passes | CI-05 | GitHub decides how checks count | Trial pull requests, then `gh pr checks <number> --required` |
| A planted finding blocks. ZAP details are not public, and CodeQL shows only its pull request notes (D-138) | CI-09, CI-10, D-122 | It depends on what GitHub shows to a visitor | Trial pull request, viewed signed out |
| The weekly run starts and covers every browser | CI-11 | Works only from `main` | One real run after the merge |
| Dependabot can open a pull request with the setting of D-130 on | CI-12, D-130 | GitHub's docs do not say | One real Dependabot pull request after the early merge |
| The real merge with the typed number | GATE-02, D-118 | Only the owner may do it | The owner runs the merge script |

---

## Validation Sign-Off

- [ ] All tasks have an automated check or a Wave 0 dependency
- [ ] No three tasks in a row without an automated check
- [ ] Wave 0 covers every missing file
- [ ] No watch-mode flags
- [ ] The time of the quick command is recorded
- [ ] `nyquist_compliant: true` is set in the frontmatter

**Approval:** pending
