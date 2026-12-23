---
phase: "1"
slug: "core-gates"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-22T23:36:44-06:00"
updated: "2026-12-22T23:36:44-06:00"
---

# Phase 1: Validation Strategy

> Checks to run while the phase is built. Source: `01-RESEARCH.md`, Validation Architecture.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Server: xunit.v3.mtp-v2 4.0.4 and coverlet.MTP 10.1.1. Client: Vitest 5.1.2, Playwright 1.65.2, axe-core 4.14.1. Scripts: Node's built-in test runner |
| **Config file** | None yet. Wave 0 creates them |
| **Quick run, server** | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-namespace "OLMCP.Server.Tests.Unit*"` |
| **Quick run, client** | `npm --prefix olmcp.client run test` |
| **Quick run, scripts** | `node --test tools/gates/` |
| **Full suite** | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj`, client tests with coverage, `npm --prefix olmcp.client run e2e`, all gates |
| **Estimated runtime** | Not measured yet |

Server tests need SQL Server: the shared LocalDB instance on the PC, a container on GitHub (D-52). No Docker on the PC.

## Sampling Rate

- **After every task commit:** the quick command for the part that changed
- **After every plan wave:** the full suite
- **Before `/gsd-verify-work`:** full suite green, both checks green on the pull request, trial pull requests recorded, settings read back
- **Max feedback latency:** target 60 seconds for the quick commands. Measure it once they exist

## Per-Requirement Verification Map

Task and plan numbers are added when the plans exist.

`S` means `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-class`. Class names are proposals under `OLMCP.Server.Tests`. No test file exists yet.

| Req | Behaviour | Type | Command or proof |
|---|---|---|---|
| API-01, ROLE-08 | Routes under `/api/v1`, every endpoint declared, undeclared one refused with 401 | integration | `S "*EndpointPolicyTests"` |
| API-02, TEST-02 | Migration applies, no pending model changes, major version 17 | integration | `S "*MigrationTests"` |
| API-03, API-04 | Slices apart, planted bad slice caught | architecture | `S "*SliceRuleTests"` |
| API-05 | Only the reference ID and the D-51 text, ID found in the log | integration | `S "*ErrorResponseTests"` |
| API-06 | 200 and 503, nothing revealed | integration | `S "*HealthTests"` |
| API-08 | Second save gets 409 and the D-51 text | integration | `S "*SaveConflictTests"` |
| API-09, TEST-08 | Manila date at five times in other zones | unit | `S "*ParishClockTests"` |
| SEC-03, SEC-04 | CSP on page, API and error. HSTS and redirect on a non-local host | integration | `S "*SecurityHeaderTests"` |
| SEC-08 | Planted fake value never logged. Guard hides names | integration | `S "*LogSafetyTests"` |
| D-52 | Guard refuses, cleans up, survives parallel runs | unit and integration | `S "*TestDatabaseTests"` |
| D-38 | Published app has no banned file and connects | integration, slow | `S "*PublishedAppTests"`, Windows only |
| WEB-01 | Strict types | static | `npm --prefix olmcp.client run typecheck` |
| WEB-02, WEB-03 | Folders and single CSS file | script | `node --test tools/gates/` |
| TEST-03, TEST-05 | Page renders, no axe violations | component | `npm --prefix olmcp.client run test` |
| TEST-04, TEST-05 | Two sizes, axe, empty console | end to end | `npm --prefix olmcp.client run e2e` |
| TEST-06 | Limits enforced, 0% fails | script and trial PR | `node --test tools/gates/` |
| CODE-01 | Warnings fail | build and trial PR | `dotnet build -c Release`, `npm --prefix olmcp.client run lint` |
| SUP-02, SUP-03 | Locked restore works | static | `dotnet restore --locked-mode`, `npm ci` |
| SUP-05, SUP-07 | License and age gates fail on bad samples | script and trial PRs | `node --test tools/gates/` |
| SUP-06 | Audits run | static | restore with audit, `npm audit` |
| SUP-01, CI-06, CI-08 | Pins, permissions, workflow lint | static | `actionlint`, `zizmor --offline .github/workflows` |
| CI-01, CI-04, CI-07 | Triggers, skipped job fails, cancel rule | trial PRs | Links recorded |
| GATE-01, GATE-06, REPO-01 to REPO-03 | Settings are as planned | read back | `gh api` output compared with the planned file |
| REPO-04, REPO-05 | Files exist and are complete | review | Manual |
| SAFE-01 | Hook stops a staged fake secret | script | Run the hook in a temporary repo |
| SAFE-02, SAFE-03, TEST-01, CODE-02 | Working rules | review | Commit history shows the test first |
| SUP-04, SEC-01, HOST-01 | Records exist | review | Manual, owner confirms |
| D-44 | F5 starts both | manual | Owner, in Visual Studio |

## Wave 0 Requirements

- [ ] `OLMCP.Server.Tests` project with `Support/` (settings, database guard, app factory)
- [ ] `global.json`, `Directory.Build.props`, `Directory.Packages.props`, `nuget.config`
- [ ] Vitest and Playwright settings, and the `package.json` scripts
- [ ] `tools/gates/` with its first failing tests
- [ ] User secrets for the test project, from the owner

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| F5 starts the server and the client | D-44 | Needs Visual Studio | Owner opens the solution, presses F5 and sees both start |
| Host answers are recorded | HOST-01 | They come from host support | Owner sends `01-HOST-QUESTIONS.md` and records the replies |
| Package and security records are complete | SUP-04, SEC-01 | Needs the owner's judgment | Owner reads the records and confirms |

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency under 60 seconds
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
