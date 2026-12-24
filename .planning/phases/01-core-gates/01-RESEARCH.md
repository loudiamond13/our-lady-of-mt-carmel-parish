# Phase 1: Core gates - Research

*Created: 2026-12-22T23:27:37-06:00 · Updated: 2026-12-23T00:41:27-06:00*

**Researched:** 2026-12-22
**Domain:** Repository protection, CI gates and an empty .NET 10 + React app
**Confidence:** MEDIUM. Versions, SHAs, dates and API shapes were read from primary sources. Nothing was installed or run, so the way the pieces behave together is not proven yet.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
The IDs are the project's own rulings in `.planning/PROJECT.md`. All were made by the owner on 2026-12-22.

### Stack
- **D-37:** Oxlint checks the client code, with TypeScript 7.0.2. ESLint and its config go.
- **D-38:** Two license exceptions by name: `Microsoft.Data.SqlClient.SNI.runtime` and `Microsoft.Identity.Client.NativeInterop`. The second stays out of the published app. A test must prove that the app still connects to SQL Server without it. If it does not, stop and ask the owner.
- **D-39:** The whole Microsoft .NET package family uses 10.0.16. **Do not install it before 2026-12-23.** Never use 10.0.15.
- **D-40:** Server tests live in a separate test project whose folders mirror the features. This replaces the wording of API-03 in the PRD. ARCHITECTURE.md's linked-file method is not used.
- **D-42:** The client packages below are approved at these exact versions.
- **D-46:** `Serilog.AspNetCore` 10.0.0 writes the log files.

### Tools and safety
- **D-41:** The test and checking tools below are approved at these exact versions.
- **D-43:** betterleaks 1.10.1. Download the official release file and check its SHA-256. Ask the owner for a yes before installing it. Do not use its npm package.
- **D-45:** Security holes that are not fixed yet go in a private GitHub advisory. Public files, including reviews in `.planning/`, say only "N open findings, tracked privately". Fixed ones may be described.

### Starter, repo and host
- **D-44:** Remove all three devtools packages. Keep `olmcp.client.esproj` for Visual Studio only: CI must not use it, and the server project must not need it to build. Pin SpaProxy to 10.0.16 so F5 starts the server and the client.
- **D-47:** The owner creates the public GitHub repo. Before the first push, scan the full history for secrets and private details, show the owner the result, and wait for a yes. — **Reversibility:** one-way — a public push can be copied by anyone and cannot be recalled.
- **D-48:** The app is always published standalone (self-contained) for `win-x64`. The publish step itself arrives in later phases. In this phase, keep the project settings compatible with it and test D-38 against a standalone publish.
- **D-49 [informational]:** Planning does not wait for host support. Their answers on idle timeout, email limits and proxy addresses must be recorded before Phase 1 is marked done. The owner sends `01-HOST-QUESTIONS.md`.
- **D-50:** The development database is this project's own database on the owner's existing SQL Server 2025 LocalDB instance. **Another project uses the same instance.** Create and change only this project's database. Never stop, delete or reconfigure the instance, and never open, change or drop its other databases. Ask the owner for the instance name if it is not known: it stays out of tracked files. Keep the connection string in user secrets. It uses Windows sign-in, so there is no password. Automated tests do not use LocalDB: they start their own SQL Server containers (D-41), so Docker must be running for them.

- **D-52 (owner, 2026-12-22):** No Docker on the owner's PC. This replaces the container parts of D-41 and D-50. On the PC, the server tests create their own temporary databases on the same shared LocalDB instance as the development database. They must never open, change or drop a database they did not create, and must never stop or reconfigure the instance. The instance name stays out of tracked files. On GitHub's machines only, the tests may use a throwaway SQL Server 2025 container. The same tests run in both places and get their connection from configuration. `Testcontainers.MsSql` is off the approved list.

### Message wording
- **D-51:** The owner approved these two messages word for word.
  - **Server error:** "Something went wrong on our side. Please try again. If it keeps happening, contact the parish office and give this reference: [ID]."
  - **Two people saved the same item:** "Someone else changed this while you were editing. Your changes were not saved. Reload to see the latest version, then make your changes again."

### Approved versions

Nothing outside these tables may be added without asking the owner (SUP-04). Direct packages are listed. If the real lock files bring in a package that fails the license, age or advisory check, stop and ask.

**Server (D-39, D-46)**

| Package | Version |
|---|---|
| .NET SDK / runtime | 10.0.405 / 10.0.16 |
| `Microsoft.EntityFrameworkCore.SqlServer`, `Microsoft.EntityFrameworkCore.Design`, `dotnet-ef` | 10.0.16 |
| `Microsoft.AspNetCore.OpenApi`, `Microsoft.AspNetCore.SpaProxy` | 10.0.16 |
| `Microsoft.Data.SqlClient` (comes with EF Core, do not raise it) | 6.1.8 |
| `Serilog.AspNetCore` | 10.0.0 |

**Client (D-37, D-42)**

| Package | Version |
|---|---|
| `react`, `react-dom` | 19.3.1 |
| `typescript` | 7.0.2 |
| `vite` | 8.4.1 |
| `@vitejs/plugin-react` | 6.3.1 |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 |
| `@types/react` / `@types/react-dom` / `@types/node` | 19.3.3 / 19.3.0 / 24.19.4 |
| `graceful-fs`, held by an npm override | 4.2.11 |

**Tests and checks (D-41)**

| Tool | Version |
|---|---|
| `oxlint` / `oxlint-tsgolint` | 1.97.0 / 7.0.2009 |
| `prettier` | 3.10.2 |
| `vitest`, `@vitest/coverage-v8`, `@vitest/browser-playwright` | 5.1.2 |
| `vitest-browser-react` | 2.3.0 |
| `playwright`, `@playwright/test` | 1.65.2 |
| `axe-core`, `@axe-core/playwright` | 4.14.1 |
| `xunit.v3.mtp-v2` | 4.0.4 |
| `coverlet.MTP` | 10.1.1 |
| `Microsoft.AspNetCore.Mvc.Testing` | 10.0.16 |
| `Microsoft.Extensions.TimeProvider.Testing` | 10.11.1 |
| `TngTech.ArchUnitNET` | 0.13.5 |
| `Microsoft.CodeAnalysis.BannedApiAnalyzers` | 5.6.0 |
| `nuget-license` tool | 4.0.19 |
| SQL Server 2025 image (GitHub's machines only, D-52) | `2025-CU11-GDR1-ubuntu-24.04`, pinned by the digest in STACK.md 2.5 |
| gitleaks / actionlint / zizmor | 8.30.1 / 1.7.12 / 1.33.1 |

BannedApiAnalyzers was checked on 2026-12-22: released 2026-07-02, MIT, no OSV advisories, not deprecated, no dependencies. An open report from 2023 says it did not work in one project, so prove that a banned call fails the build.

### Still needs a yes during the phase
- Each GitHub Action, with its version and commit SHA (SUP-01, SUP-04). STACK.md did not check them. Bring them as one table.
- Node.js 24.24.0 for CI, a security release. The owner's machine has 24.21.0, and only the owner updates it.
- Creating the repo, the first push, the repo settings and the ruleset.

### Claude's Discretion
- Script and workflow layout, log retention and format, port numbers, and how the trial pull requests are built, inside the rulings and requirements above.
- Which small sample proves the save conflict and clock rules without adding a real feature.

### Deferred Ideas (OUT OF SCOPE)
None. The discussion stayed within the phase scope. Research questions 18 to 20 wait for Phase 2.
</user_constraints>

**How to read D-41, D-50 and D-52 together.** D-52 is newest and wins. The last sentence of D-50 (tests start containers, so Docker must be running) no longer applies. On the owner's PC the tests use temporary databases on the shared LocalDB instance, with no Docker. On GitHub's machines only, they may use the approved SQL Server 2025 container. `Testcontainers.MsSql` is not approved, and this research found no strong reason to ask for it back.

<phase_requirements>
## Phase Requirements

Wording is shortened. `.planning/REQUIREMENTS.md` holds the exact text.

| ID | Description | Research support |
|----|-------------|------------------|
| API-01 | .NET 10 Web API, controllers under `/api/v1` | Convert the starter `Program.cs`. Pattern 5 |
| API-02 | EF Core code-first with SQL Server 2025 | Empty first migration, applied to a temporary database. Pattern 1 |
| API-03 | Vertical slices, separate mirrored test project (D-40) | Project structure |
| API-04 | Architecture tests stop slices reaching into each other | ArchUnitNET slices rule plus a planted bad slice. Pattern 8 |
| API-05 | Production errors show only a reference ID | Pattern 6, D-51 wording |
| API-06 | `/health` works and reveals nothing | Pattern 5 |
| API-08 | Second save is refused with a clear message | `rowversion`, 409. Pattern 6 |
| API-09 | "Today" follows `Asia/Manila` | Pattern 7 |
| ROLE-08 | Default deny, every endpoint declares a policy | Pattern 5 |
| WEB-01 | React, strict TypeScript, Vite, Tailwind | Pattern 9 |
| WEB-02 | Folders follow the design file, tests beside code | Project structure |
| WEB-03 | No CSS beyond Tailwind's entry | Remove `App.css`. A small check fails on a second `.css` file |
| CI-01 | `ci.yml` on every PR and every push to `main`, no path filters | Pattern 3 |
| CI-04 | `gate result` always runs | Pattern 3, Pitfall 3 |
| CI-06 | `permissions: {}` first, then per job | Pattern 3 |
| CI-07 | Newer push cancels an older PR run, never `main` | Pattern 3 |
| CI-08 | `hygiene.yml` checks | Pattern 4 |
| GATE-01 | Ruleset on `main` at once | Pattern 10 |
| GATE-06 | Ruleset needs `hygiene` and `gate result` | Pattern 10 |
| REPO-01 | Squash merges only | Pattern 10 |
| REPO-02 | Dependabot, secret scanning, push protection, private reports | Pattern 10 |
| REPO-03 | Full-SHA pins, read-only token, fork approval | Pattern 10 |
| REPO-04 | `CODEOWNERS`, 0 approvals | One line: `* @<owner login>`. Note in Security Domain |
| REPO-05 | PR template with the Definition of Done | Copy PRD 12.3. Open question 9 |
| SUP-01 | Actions pinned by SHA with version comment | Actions table |
| SUP-02 | Lock files, locked restore | Pattern 11 |
| SUP-03 | Central NuGet versions, none floating | Pattern 11 |
| SUP-04 | Check and approve each version | Tables below. Owner decisions 1 to 4 |
| SUP-05 | License gate | Pattern 11 |
| SUP-06 | NuGet audit warnings are errors, `npm audit` in CI | Pattern 11 |
| SUP-07 | 15-day rule for every locked package | Pattern 11 |
| SAFE-01 | betterleaks before each commit, gitleaks in CI | Pattern 4 |
| SAFE-02 | Stage by path | Working rule. Written in the PR template and guide |
| SAFE-03 | No push or merge without the owner | Owner checkpoints. Pattern 10 |
| TEST-01 | Failing test first | Each plan starts with a red test |
| TEST-02 | Unit tests, and integration tests on real SQL Server | Patterns 1 and 2 |
| TEST-03 | Component tests | Vitest browser mode. Pattern 9 |
| TEST-04 | Playwright at desktop and phone size | One smoke journey, two sizes. Pattern 9 |
| TEST-05 | axe in component and Playwright tests | Pattern 9 |
| TEST-06 | Coverage limits fail the build | Pattern 11 and Vitest thresholds |
| TEST-08 | Tests control the clock | `FakeTimeProvider`. Pattern 7 |
| CODE-01 | Zero warnings | `TreatWarningsAsErrors`, `--deny-warnings`, console check |
| CODE-02 | Short comments, no unexplained suppressions | Review item. Lint can flag unused disables |
| SEC-01 | CWE Top 25 review recorded | Security Domain lists the 2026 IDs |
| SEC-03 | Strict CSP | Pattern 5 |
| SEC-04 | HTTPS only, HSTS | Pattern 5 |
| SEC-08 | No secrets in git | Patterns 1, 2 and 4 |
| HOST-01 | Host plan, limits and answers recorded | Answers 1 to 8 all say "Waiting". The owner sends the message |
</phase_requirements>

## Summary

The stack is settled, and the pieces fit. The work is mostly wiring: one server test project, one client, two workflows, a few small scripts and one set of repository settings. Every GitHub Action needed is made by GitHub, MIT licensed and more than 15 days old. Only four are needed.

The server tests need one database fixture that reads its server from configuration. On the PC it points to the shared LocalDB instance with Windows sign-in. In CI it points to a throwaway SQL Server 2025 container. The fixture must be careful, because EF Core's delete call sends a real `DROP DATABASE` for whatever name the connection holds. The safe design keeps a record of each database it creates, and drops only a database that matches that record.

Three findings change the plan. First, GitHub's service containers run only on Ubuntu, and the D-38 test needs Windows, so they cannot share a job. Second, GitHub's dependency review does not read NuGet lock files, so our own license, age and audit gates must do that work. Third, removing the `.esproj` reference (D-44) also removes the step that copied the web build into the server, so the plan must add it back.

**Primary recommendation:** Build the smallest version of each gate, prove it fails once, and stop. Aim for 7 or 8 plans.

## Owner decisions needed

**Answered by the owner on 2026-12-22:** 1A (D-53), 2A (D-54), 3A (D-55), 4B (D-56), 5A and 6A (D-57), 8A (D-58), 9A (D-59). Question 7 stays at the agent's discretion: use option A. Where this file still says `nuget-license` 4.0.19, use 4.0.20.

| # | Question | Options |
|---|---|---|
| 1 | May CI use these four GitHub Actions? | **A. Yes to all four** in the table below (recommended: all by GitHub, MIT, checked). B. Yes, plus `upload-artifact` so failed browser tests can be looked at. The files would be public. C. Fewer: replace dependency review with only our own scripts. CI-08 would then need new wording |
| 2 | May CI use Node.js 24.24.0? | **A. Yes** (recommended: security release, 15 days old today). B. Use 24.21.0, the same as the PC, without the security fixes |
| 3 | Where does the D-38 test run? It must start the Windows app and connect to SQL Server | **A. On the PC and in a small Windows CI job** that uses the SQL Server 2025 LocalDB already on GitHub's Windows machines. Nothing is installed (recommended: a later package update cannot break it unseen). B. Connection test on the PC only. CI checks on Ubuntu that the banned file is absent. Simpler, but the connection is proven only when someone runs it. C. Wait for the first deploy to the host. This does not meet D-38 in Phase 1 |
| 4 | `nuget-license` 4.0.19 contains a library copy with a known high-severity flaw (a crash with crafted input). Keep it? | **A. Keep 4.0.19 now** and move to 4.0.20 when it is 15 days old, on 2026-12-26 (recommended: it reads only local files). B. Approve 4.0.20 now under D-24, because it is a security fix |
| 5 | Trial pull requests stay visible for good on a public repo, even when closed. Is that fine for the planted fake secret? | **A. Yes, with a value that is clearly fake** (recommended: criterion 2 asks for it). B. Prove the secret check with a local run only, and record the output |
| 6 | The planted secret will be stopped by our own commit hook first. May that one commit skip the hook? | **A. Yes, for that one trial commit, by name** (recommended). B. The owner makes that commit by hand |
| 7 | How should the save conflict (API-08) be shown without a real feature? | **A. A sample that lives only in the test project** (recommended: nothing extra ships). B. A small hidden endpoint in the app, removed later. This one is at the agent's discretion in CONTEXT.md. It is listed so the owner can object |
| 8 | HSTS tells browsers to refuse plain HTTP for a set time. How long at first? | **A. 1 day, no subdomains, no preload, raised after launch** (recommended: easy to undo). B. 30 days, the framework default. C. 1 year |
| 9 | May the installs on the PC go ahead? betterleaks 1.10.1 (D-43 asks for this yes) and the Chromium that Playwright 1.65.2 downloads | **A. Yes to both** (recommended). B. betterleaks only. Browser tests then run only in CI |

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Rationale |
|---|---|---|---|
| Default deny, endpoint policies | API | - | The browser cannot enforce access |
| Error reference ID, save conflict | API | Browser shows the message | Server creates the ID and logs the detail |
| `/health` | API | Database | Reports both |
| Parish "today" | API | - | One clock. The browser's zone is not trusted |
| CSP, HSTS, HTTPS redirect | API (it serves the pages) | - | Same app serves the client |
| Row version | Database | API | SQL Server creates the value, and EF checks it |
| React shell | Browser | - | No server rendering |
| License, age, coverage, secret checks | CI | Local scripts | Same scripts run in both places |
| Merge rules | GitHub settings | - | Must not depend on code in the PR |

## Project Constraints (from CLAUDE.md)

- Only versions named in D-37 to D-46 are approved, as changed by D-52. Ask before adding or bumping any package.
- Minimum package age is 15 days. The global file says 14. The project rule wins.
- Licenses: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, 0BSD, and exceptions by name.
- No inline SQL in application code. No new database triggers. No lossy schema change without asking.
- No secrets, real names, emails, server, database or domain names, account ids or user paths in tracked files.
- Failing test first. Zero warnings. Quote the evidence before saying "done".
- Stage by path. No push or merge to `main` without the owner's word. No auto-approved checkpoint.
- Never set User or Machine environment variables. Never touch another project's databases, ports, folders or processes.
- Never run a command that waits for input. Leave no shell running.
- Plain English. No em dash or en dash in code, UI copy or comments. Markdown files carry timestamps.
- The global file asks for a preflight check before full test runs. This project has none yet. A short check inside the test fixture is enough for now: is the instance reachable, and is there leftover work to clean.

## Standard Stack

The approved versions are in the tables copied above. They are not repeated here. This section covers what was still open.

### GitHub Actions for approval

All were read with `gh api` on 2026-12-22: release, commit, signature, license file, repository status and advisories. All run on Node 24, none is archived, and no advisory was found. [VERIFIED: GitHub API]

| Action | Version | Full commit SHA | Released | Age | License | Use |
|---|---|---|---|---|---|---|
| `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` | 2026-07-20 | 155 days | MIT | Get the code |
| `actions/setup-dotnet` | v6.1.0 | `0f4a354dd5547a28c70b7853dbd95d5b67886e73` | 2026-11-03 | 49 days | MIT | SDK 10.0.405 |
| `actions/setup-node` | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | 2026-12-02 | 20 days | MIT | Node 24.24.0 |
| `actions/dependency-review-action` | v5.0.1 | `bbc44d14a204704ccc493733616cd1e93a0321ec` | 2026-11-17 | 35 days | MIT | CI-08 |
| Optional: `actions/upload-artifact` | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | 2026-10-07 | 76 days | MIT | Failure reports, public |

Open reports: `setup-dotnet` issue 807, and `dependency-review-action` issue 1169, where a license shows as unknown. [VERIFIED: GitHub API] Not needed: `actions/cache`, and wrapper actions for the scanners. Leave the caching options of the setup actions off, which also avoids cache poisoning findings. [ASSUMED]

### Tools downloaded as release files in CI

Pin the version and the SHA-256, and stop if the hash differs. [VERIFIED: GitHub release assets. The first three also match the checksum files their projects publish]

| Tool | Linux file | SHA-256 |
|---|---|---|
| gitleaks 8.30.1 | `linux_x64.tar.gz` | `551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb` |
| betterleaks 1.10.1 | `linux_x64.tar.gz` | `c174b42d7aa60caf58c0c3e555c0e4bed01fe6b0d99a412bce777b5af4ce913e` |
| actionlint 1.7.12 | `linux_amd64.tar.gz` | `8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8` |
| zizmor 1.33.1 | `zizmor-x86_64-unknown-linux-gnu.tar.gz` | `3e6a301c7a820a2501915f5a9de8c0486da82bdec7965f068477538a98743d43` |

betterleaks for the PC (D-43): `windows_x64.zip`, SHA-256 `53d4b37635a999992fb8e1d79f8215279315cbb3b4139314289b69407e79143d`.

### Runtime and image

| Item | Finding |
|---|---|
| Node.js 24.24.0 | Released 2026-12-07, LTS, security release, npm 11.21.3. Exactly 15 days old on 2026-12-22 [VERIFIED: nodejs.org release index] |
| SQL Server image | Tag `2025-CU11-GDR1-ubuntu-24.04` still points to the approved digest `sha256:8b39805405ae65bd6342cc9e848ee8fe33f7af819b85899654610c368ebfb901`. Engine 17.0.5075.4, built 2026-12-05, amd64, about 478 MB compressed, edition `developer`, no built-in health check [VERIFIED: mcr.microsoft.com manifest and config] |
| Digest trap | The registry answers with a different digest (`aae5822b...`) when asked for the older Docker format. Both describe the same tag. Pin the approved one [VERIFIED: mcr.microsoft.com] |
| Runner labels | Use `ubuntu-24.04`, not `ubuntu-latest`, which now means 26.04. For Windows use `windows-2025-vs2026` [VERIFIED: actions/runner-images README] |
| Cost | Standard GitHub machines are free for public repos [CITED: docs.github.com/billing/concepts/product-billing/github-actions] |

### Alternatives considered

| Instead of | Could use | Why not |
|---|---|---|
| `services:` container | `Testcontainers.MsSql` | Needs Docker wherever tests run. Off the list (D-52) |
| Real SQL Server in tests | EF in-memory provider | Not a relational database, no transactions, and Microsoft strongly advises against it. It cannot prove migrations or `rowversion` [CITED: learn.microsoft.com/ef/core/testing/choosing-a-testing-strategy] |
| Real SQL Server in tests | SQLite | It has no database-made concurrency tokens and no idempotent scripts, and many schema changes are not supported [CITED: learn.microsoft.com/ef/core/providers/sqlite/limitations] |
| Four scanner actions | Release files | Fewer things to trust and approve |

**Installation:** none until 2026-12-23 for the 10.0.16 family (D-39). All 10.0.16 packages were created on 2026-12-08. [VERIFIED: NuGet registry]

## Package Legitimacy Audit

No new package is proposed. The packages were approved by the owner from the checks in `research/STACK.md`. This session read registry data for the full NuGet tree. The `package-legitimacy` helper was not run, so no OK, SUS or SLOP verdict is claimed.

| Set | Result | Source |
|---|---|---|
| NuGet tree: server 76, tests 70, tools 2 (estimate, before pruning) | All MIT or Apache-2.0 except the three below. OSV lists no advisory for any | [VERIFIED: NuGet registry and OSV] |
| `Microsoft.Data.SqlClient.SNI.runtime` 6.0.3 | Microsoft license file. Exception by name (D-38) | [VERIFIED: NuGet registry] |
| `Microsoft.Identity.Client.NativeInterop` 0.20.6 | Microsoft license file. Exception by name, not published (D-38) | [VERIFIED: NuGet registry] |
| `System.Collections.Immutable` 1.5.0 | License given only as a link, and marked as legacy. Comes through ArchUnitNET. .NET 10's package pruning should drop it | Pruning is [ASSUMED]. Check the first real lock file, and ask the owner if it is still there |
| `nuget-license` 4.0.19 | Bundles `System.Text.Json` 10.0.15, inside the affected range of GHSA-jhxf-6qff-p2jg, fixed in 10.0.16 | [VERIFIED: package metadata and GitHub advisory]. Owner decision 4 |

**Packages removed due to a SLOP verdict:** none checked. **Packages flagged as suspicious:** none checked. The first real restore is the true test: run the license, age and audit gates on the lock files before committing them.

## Architecture Patterns

### System Architecture Diagram

```
Pull request
   |
   +--> hygiene.yml --> secrets | commit title | workflow lint | dependency review --> "hygiene" --+
   |                                                                                              |
   +--> ci.yml                                                                                    v
         +--> web (Ubuntu): types, lint, tests, build, npm gates, Playwright --+            Ruleset on main
         +--> server (Ubuntu + SQL container): build, tests, coverage, NuGet --+--> "gate   (both checks needed,
         +--> published-app (Windows, if approved): D-38 --------------------- +    result" squash only)

Browser --HTTPS--> security headers --> error handler --> routing --> default deny
                                                             |
                     +------------------+--------------------+-------------------+
                     v                  v                    v                   v
               static files        /health              /api/v1/*         unknown /api path
               (allowed)           (allowed)            (named policy)    (404 as JSON)
                                      |                    |
                                      +----> SQL Server <--+

Server tests --> TestDatabase guard --> server from configuration
                                          PC: shared LocalDB, Windows sign-in
                                          CI: container, SQL sign-in
```

### Recommended Project Structure

```
OLMCP.Server/
  Features/            # one folder for each slice
  Domain/              # entities, no web or EF types
  Data/                # AppDbContext, migrations
  Shared/              # clock, errors, security headers, health
OLMCP.Server.Tests/
  Unit/ Integration/ Architecture/   # folders below mirror Features/
  Support/             # TestDatabase, app factory, fake sign-in, sample entity
olmcp.client/src/
  assets/ components/ hooks/ types/ utils/ ui/ lib/
  core/api/ core/routes/ layouts/
  modules/public/ modules/admin/     # each: components, hooks, services, pages
olmcp.client/e2e/      # Playwright
tools/gates/           # Node scripts and their tests, no packages
tools/hooks/           # pre-commit
.github/workflows/     # ci.yml, hygiene.yml
Directory.Build.props  Directory.Packages.props  global.json  nuget.config
```

D-40 and API-03 differ from STACK.md, which puts tests by kind. Both work together: kind first, then folders that mirror the features. Create a client folder only when it holds a file, because git does not keep empty folders.

### Pattern 1: Temporary test databases on the shared instance

**Why a guard is needed.** `EnsureDeleted` runs `ALTER DATABASE [name] SET SINGLE_USER WITH ROLLBACK IMMEDIATE`, then `DROP DATABASE [name]`. The name is whatever the connection holds. It never checks who made the database. [VERIFIED: dotnet/efcore v10.0.16, `SqlServerDatabaseCreator.cs` and `SqlServerMigrationsSqlGenerator.cs`]

**Rules for the guard**

1. The configured server setting must not name a database. If it does, stop.
2. The name is made in code: a fixed prefix, a UTC time and a random GUID. It must match one exact pattern.
3. If a database with that name already exists, stop. Never reuse or replace it.
4. Before creating, write a record file. After creating, add the creation date that SQL Server reports. The record also holds the process id, the process start time and a hash of the server name, never the name itself.
5. Drop only when all of these hold: the name matches the pattern, a record exists, the server hash matches, and the live creation date equals the recorded one.
6. Never list databases by prefix and drop what is found. The record is the only source.
7. `EnsureDeleted` and `EnsureCreated` are banned everywhere else through `BannedSymbols.txt`. The guard is the one place with an explained exception.
8. No code calls `SqlLocalDB` to stop, delete, create or share anything.

The creation date can be read without writing SQL: `SqlConnection.GetSchema("Databases", [name])` returns `database_name`, `dbid` and `create_date`. [CITED: learn.microsoft.com/sql/connect/ado-net/sql-server-schema-collections]

**One honest limit.** Creating, checking and dropping a database all connect to SQL Server's own `master` database. EF does this too. The tests read a list entry there and send create and drop commands. They never open another project's database.

**Cleanup after a crash.** At the start of a run, read the record files. Skip any whose process is still running: compare both id and start time, because ids are reused. For the rest, apply rule 5 and drop. If the crash came between "create" and "record the date", do not drop. Print the name and ask the owner.

**Where records live.** In a folder under the user's local application data, found at run time. A folder inside the repo could be lost by `git clean`, and the leftover database would then have no record.

**Parallel runs.** Unique names keep runs apart. Use one database for the whole test run through an xUnit assembly fixture, and a second one only where a test changes the schema. Assembly fixtures are shared by tests that run at the same time. [CITED: xunit.net/docs/shared-context] So each test uses its own rows. Create databases one at a time inside a run. Across runs, retry a few times on error 1807, "Could not obtain exclusive lock on database". [CITED: learn.microsoft.com, MSSQLSERVER_1807] That this happens on `model` when two creates overlap is [ASSUMED].

**Load on the other project.** LocalDB has the limits of SQL Server Express: about 1,410 MB of cache for the whole instance and 50 GB for each database. [CITED: learn.microsoft.com, editions of SQL Server 2025] Few and small databases keep the other project comfortable.

**Never fall back to the development database.** The tests run the app in an environment named `Testing`, not `Development`, so the server project's user secrets are not loaded. [ASSUMED: default host behaviour. Prove it with a test] The fixture also checks that the app's connection names the temporary database before the first test runs.

```csharp
// Support/TestSqlSettings.cs. Source: project design. Not compiled yet.
public sealed record TestSqlSettings(string Server, string? User, string? Password)
{
    public static TestSqlSettings Load()
    {
        var section = new ConfigurationBuilder()
            .AddUserSecrets<TestSqlSettings>(optional: true)
            .AddEnvironmentVariables()
            .Build()
            .GetSection("TestSql");

        var server = section["Server"];
        if (string.IsNullOrWhiteSpace(server))
            throw new InvalidOperationException("Set TestSql:Server in the test project's user secrets.");

        return new(server, section["User"], section["Password"]);
    }

    public string For(string database)
    {
        var builder = new SqlConnectionStringBuilder { DataSource = Server, InitialCatalog = database };
        if (string.IsNullOrEmpty(User))
        {
            builder.IntegratedSecurity = true;
        }
        else
        {
            builder.UserID = User;
            builder["Password"] = Password;
            // The CI container has its own self-signed certificate.
            builder.TrustServerCertificate = true;
        }
        return builder.ConnectionString;
    }
}
```

```csharp
// Support/TestDatabase.cs, the part that matters most.
private static readonly Regex OwnName =
    new(@"^OLMCP_Test_\d{14}_[0-9a-f]{32}$", RegexOptions.CultureInvariant);

public static async Task DropAsync(TestSqlSettings settings, DatabaseRecord record)
{
    if (!OwnName.IsMatch(record.Name)) throw new InvalidOperationException("Not a test database name.");
    if (record.ServerHash != Hash(settings.Server)) throw new InvalidOperationException("Wrong server.");
    if (record.CreatedAt is null) throw new InvalidOperationException("No creation date on record.");

    var live = await FindCreationDateAsync(settings, record.Name);
    if (live is null) { record.Delete(); return; }
    if (live != record.CreatedAt) throw new InvalidOperationException("Created by someone else.");

    var options = new DbContextOptionsBuilder().UseSqlServer(settings.For(record.Name)).Options;
    await using var context = new DbContext(options);
#pragma warning disable RS0030 // The only allowed drop. The checks above prove we made it.
    await context.Database.EnsureDeletedAsync();
#pragma warning restore RS0030
    record.Delete();
}
```

**Tests for the guard, written first:** refuses a name outside the pattern, a missing record, another server and a different creation date. Keeps a record whose process is alive. Cleans up after a finished process. Two runs at once do not collide. The refusal tests need no database, so they are safe on the PC.

### Pattern 2: The same tests in CI with a service container

Service containers need an Ubuntu machine on GitHub. A fresh container is made for the job and destroyed when the job ends. [CITED: docs.github.com, use-docker-service-containers]

**Password.** A service's `env` can read the `github` and `env` contexts, but no step has run yet, so a step cannot create the password. [CITED: docs.github.com, contexts] Build it from the run number and attempt: it is new on each run, and no value is stored in the repo. It meets the policy with upper case, lower case, digits and a symbol. It can be guessed, and that is acceptable: the database is empty, lives for minutes, and sits on a machine that takes no outside connections [ASSUMED].

**Scanners.** The gitleaks generic rule needs at least 10 plain characters after the word "password". Here only `Ci-` comes before `${{`, so by reading the rule it should not match. [VERIFIED: gitleaks v8.30.1 `gitleaks.toml`] gitleaks 8.30.1 was also run on this research file, which contains the example, and found nothing. [VERIFIED: local gitleaks run, exit 0] betterleaks is not installed yet, so it is untested. Run both on the real workflow file before the first commit.

```yaml
# Source: docs.github.com workflow syntax. Not run yet.
server:
  runs-on: ubuntu-24.04
  timeout-minutes: 15
  permissions:
    contents: read
  services:
    sql:
      # 2025-CU11-GDR1-ubuntu-24.04
      image: mcr.microsoft.com/mssql/server@sha256:8b39805405ae65bd6342cc9e848ee8fe33f7af819b85899654610c368ebfb901
      env:
        ACCEPT_EULA: "Y"
        MSSQL_PID: Developer
        MSSQL_MEMORY_LIMIT_MB: "2048"
        MSSQL_SA_PASSWORD: Ci-${{ github.run_id }}-${{ github.run_attempt }}
        SQLCMDPASSWORD: Ci-${{ github.run_id }}-${{ github.run_attempt }}
      ports:
        - "1433"
      options: >-
        --health-cmd "/opt/mssql-tools18/bin/sqlcmd -C -b -S localhost -U sa -Q 'SELECT 1'"
        --health-interval 5s
        --health-timeout 5s
        --health-start-period 10s
        --health-retries 24
  env:
    TZ: America/New_York
    TESTINGPLATFORM_TELEMETRY_OPTOUT: "1"
  steps:
    - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      with:
        persist-credentials: false
    - uses: actions/setup-dotnet@0f4a354dd5547a28c70b7853dbd95d5b67886e73 # v6.1.0
      with:
        global-json-file: global.json
    - run: dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode
    - run: dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-restore -c Release
    - run: dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-build -c Release --minimum-expected-tests 1
      env:
        TestSql__Server: 127.0.0.1,${{ job.services.sql.ports['1433'] }}
        TestSql__User: sa
        TestSql__Password: Ci-${{ github.run_id }}-${{ github.run_attempt }}
```

`sqlcmd` reads `SQLCMDPASSWORD`, so the password is not on the command line. [CITED: learn.microsoft.com, sqlcmd utility] The path `/opt/mssql-tools18/bin` is right for current images. [CITED: learn.microsoft.com, SQL Server container quickstart] The runner waits for a healthy container before the steps start. [ASSUMED] Testcontainers uses the same `SELECT 1` readiness idea. [VERIFIED: testcontainers-dotnet 4.17.0 source]

**Startup time:** about 30 to 90 seconds, mostly the download. [ASSUMED] The settings above allow about 2 minutes after the download. Measure the first run.

**License:** the image runs Developer edition, which is for development and testing, not production. [CITED: learn.microsoft.com, editions of SQL Server 2025] It was approved in D-41.

**Real differences between the two places**

| Topic | PC: LocalDB | CI: container | What to do |
|---|---|---|---|
| Sign-in | Windows | `sa` with a password | The fixture handles it. No test may depend on it |
| Platform | Windows only. The client says "LocalDB is not supported on this platform." elsewhere [VERIFIED: SqlClient v6.1.8 resources] | Linux | Server comes from settings, never from code |
| Collation | `SQL_Latin1_General_CP1_CI_AS`, fixed [CITED: learn.microsoft.com, LocalDB] | Same by default [CITED: SQL Server container quickstart] | None. The host's collation is unknown |
| Edition | Express limits | Developer, with every feature | CI may accept a feature the PC refuses. Both must pass |
| Exact build | Not read. The owner's instance is 2025 | 17.0.5075.4 | A test checks that the major version is 17 |
| Encryption | Local connection | On by default since client version 4.0, with a self-signed certificate | Trust the certificate only when a SQL user is set, so only in CI |
| Client library path | Windows native library | Managed code. The native package has only Windows files [VERIFIED: package contents] | This is why D-38 needs Windows |
| First connection | Can be slow while the instance starts [CITED: learn.microsoft.com, LocalDB] | Ready when healthy | Longer connect timeout in tests |

`rowversion` works the same in both. SQL Server changes the value on every update. [CITED: learn.microsoft.com, rowversion]

### Pattern 3: `ci.yml` and `gate result`

```yaml
name: ci
on:
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened, ready_for_review]
  push:
    branches: [main]
permissions: {}
concurrency:
  group: ci-${{ github.event_name == 'pull_request' && github.event.pull_request.number || github.sha }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
jobs:
  # server, web, and published-app if approved
  gate-result:
    name: gate result
    if: ${{ always() }}
    needs: [server, web]
    runs-on: ubuntu-24.04
    timeout-minutes: 5
    permissions: {}
    steps:
      - name: Every job must succeed
        env:
          RESULTS: ${{ join(needs.*.result, ' ') }}
        run: |
          echo "$RESULTS"
          for result in $RESULTS; do
            [ "$result" = "success" ] || exit 1
          done
```

GitHub counts `success`, `skipped` and `neutral` as passing. [CITED: docs.github.com, troubleshooting required status checks] So a skipped or cancelled job must be turned into a failure here. Add each new job to `needs`. A small test can compare the job list with `needs`, so none is forgotten.

Run steps in this order inside `web`: `npm ci --ignore-scripts`, license and age gates, `npm audit`, type check, lint, format check, component tests with coverage, build, Playwright.

### Pattern 4: `hygiene.yml` and the commit hook

One job named `hygiene`, with these steps:

1. Checkout with full history (`fetch-depth: 0`).
2. Download the four tools, check each SHA-256, unpack.
3. `gitleaks git --redact --log-opts="<base>..<head>"`, then the same with betterleaks. Both exit 1 on a finding, and both offer `--staged`, `--log-opts` and `--redact`. [VERIFIED: v8.30.1 and v1.10.1 source] Pass the SHAs through `env`, not directly into the script. For a push to `main`, use the event's `before` and `after`. If `before` is all zeros, scan everything.
4. Commit check. With squash merges, the PR title becomes the commit title, so check the PR title and each commit subject. A short Node script with a pattern is enough.
5. `actionlint`. `zizmor --offline .github/workflows`. zizmor returns 11 to 14 when it finds something. [VERIFIED: zizmor v1.33.1 docs]
6. On PRs only: dependency review.

**Do not turn on betterleaks validation.** It sends findings to live services. It is off by default. [VERIFIED: betterleaks v1.10.1 source]

**Dependency review settings:** `fail-on-severity: low`, `fail-on-scopes: runtime, development, unknown` (the default covers runtime only), and `allow-licenses` with the six allowed names. MPL-2.0 packages from D-05 go in `allow-dependencies-licenses` by package name. When it cannot find a license, it reports it but does not fail. [CITED: dependency-review-action v5.0.1 README]

**It is nearly blind for NuGet.** GitHub's dependency graph reads `.csproj`, `packages.config` and similar files for NuGet, and `packages.lock.json` is not on its list. [CITED: docs.github.com, dependency graph supported ecosystems] With central versions, the version is not in the `.csproj` either. So our own gates are the real check, and Dependabot alerts for NuGet may be incomplete too. [ASSUMED] NuGet audit covers that gap.

**Commit hook (SAFE-01).** Keep `tools/hooks/pre-commit` in the repo, and turn it on with `git config core.hooksPath tools/hooks` for this repo only. It runs `betterleaks git --staged --redact` and stops the commit on any finding, or if betterleaks is missing. Scanners miss names and paths, so also check staged text against a private word list kept outside git.

### Pattern 5: Request pipeline

**Default deny.** Set both the default and the fallback policy to deny. An endpoint with no declared policy is then refused. Static files, the page fallback, `/health` and the unknown `/api` route need an explicit `AllowAnonymous`.

**A sign-in scheme is still needed.** With no scheme, a denied request throws `InvalidOperationException` and becomes a 500. [VERIFIED: aspnetcore v10.0.16, `AuthenticationService.cs` and `AuthorizationMiddlewareResultHandler.cs`] Register a tiny scheme that never signs anyone in. The base class then answers 401. [ASSUMED] The real sign-in replaces it in a later phase.

```csharp
// Source: aspnetcore v10.0.16 behaviour, project design. Not compiled yet.
public sealed class NoSignInHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override Task<AuthenticateResult> HandleAuthenticateAsync() =>
        Task.FromResult(AuthenticateResult.NoResult());
}

var deny = new AuthorizationPolicyBuilder().RequireAssertion(_ => false).Build();
builder.Services.AddAuthentication("None").AddScheme<AuthenticationSchemeOptions, NoSignInHandler>("None", null);
builder.Services.AddAuthorizationBuilder().SetDefaultPolicy(deny).SetFallbackPolicy(deny);

app.MapStaticAssets().Add(e => e.Metadata.Add(new AllowAnonymousAttribute()));
app.MapHealthChecks("/health", new() { ResponseWriter = HealthResponse.WriteAsync }).AllowAnonymous();
app.MapControllers();
app.Map("/api/{**path}", () => Results.Problem(statusCode: 404)).AllowAnonymous();
app.MapFallbackToFile("/index.html").AllowAnonymous();
```

**Endpoint test (ROLE-08).** Read every endpoint from `EndpointDataSource`. Each must have a named policy or be on a short list of public routes in the test. A bare `[Authorize]` fails. Add an undeclared endpoint in the test app and expect a refusal at run time.

**Health.** Write a small `IHealthCheck` that calls `CanConnectAsync` with a short timeout. The ready-made EF check needs an extra package. Return only `{"app":"ok","database":"ok"}` or `"unavailable"`, with 200 or 503. Test with a wrong server that no name or version appears.

**CSP.** Start from the policy in ARCHITECTURE.md: `default-src 'none'`, `'self'` for scripts, styles, fonts, images, connections and forms, and `'none'` for `base-uri`, `frame-ancestors` and `object-src`. Set Vite's `assetsInlineLimit` to 0. The development server injects inline code, so the policy is tested on the built client, not under `vite dev`. [ASSUMED]

**HTTPS and HSTS.** `UseHsts` skips `localhost`, `127.0.0.1` and `[::1]`. [CITED: learn.microsoft.com, enforcing SSL] A test on `localhost` would therefore see no header. Use a made-up host such as `parish.example.test`. If the host's proxy ends HTTPS, the app needs forwarded headers first, so host answer 3 matters.

**Order:** error handler, HSTS, HTTPS redirect, security headers, static files, routing, authentication, authorization, endpoints. Set the headers early enough that errors carry them too, and test that.

### Pattern 6: Errors and save conflicts

- `AddProblemDetails` with a customizer that removes the framework's own trace fields and adds one `referenceId`. Make the ID random and short, and write it to the log beside the full error.
- The server error text is D-51, word for word. The status codes of bad requests must be kept. In .NET 10 they can become 500 if the handler does not pass them on. [CITED: learn.microsoft.com, ASP.NET Core error handling]
- `DbUpdateConcurrencyException` becomes 409 with the second D-51 text. EF throws it when the row changed since it was read. [CITED: learn.microsoft.com/ef/core/saving/concurrency]
- **Sample for API-08:** a test-only entity with `IsRowVersion()`, a test-only context and a test-only controller, added to the app by the test factory. The app keeps only the general parts. Use a separate temporary database, because `EnsureCreated` does nothing when tables already exist.
- **Migrations (API-02):** one empty first migration for `AppDbContext`, applied to a temporary database. Also assert that `HasPendingModelChanges()` is false.
- **Logs.** `Serilog.AspNetCore` 10.0.0 with a daily file, a size limit, and `retainedFileCountLimit`. The file sink's defaults are 1 GB for each file and 31 files. [CITED: serilog-sinks-file README] That is too much for this host. Suggest 10 MB and 14 days. Log the request path without its query text, no headers, no bodies, and do not turn on EF's sensitive data logging. Test that a planted fake value never reaches the log.

### Pattern 7: Clock

- One `ParishClock` over `TimeProvider`, with `Today` in `Asia/Manila`. Refuse to start if the zone cannot be found.
- Ban `DateTime.Now`, `DateTime.UtcNow`, `DateTime.Today`, `DateTimeOffset.Now`, `DateTimeOffset.UtcNow` and `TimeZoneInfo.Local` through `BannedSymbols.txt`.
- `FakeTimeProvider` has `SetLocalTimeZone`, so a test can give the "server" another zone on any machine. [CITED: learn.microsoft.com, FakeTimeProvider]
- Test Manila times 00:30, 04:30, 07:59, 08:00 and 23:59. Those before 08:00 fall on the previous UTC date, which is where bugs show.
- CI also sets `TZ` for the whole server job, as shown above.

### Pattern 8: Rules that must be seen to fail

| Rule | Proof |
|---|---|
| Slices stay apart | ArchUnitNET `Slices().Matching(...).Should().NotDependOnEachOther()`. Use its `HasNoViolations(architecture)` with xUnit's own assert, because the xUnit helper package is not approved [CITED: archunitnet.readthedocs.io guide]. Point the same rule at two planted fake slices in the test project and expect a violation |
| Banned calls | List `BannedSymbols.txt` under `AdditionalFiles`, with `RS0030` as an error. CONTEXT.md notes a report that it did not work in one project, so build a tiny file with a banned call once and record the failure |
| Warnings | `TreatWarningsAsErrors`, plus a trial PR |

With no slices yet, the real rule would pass on nothing. The planted pair is what proves it.

### Pattern 9: Client

- Convert to strict TypeScript, with `noEmit` and the `tsc` type check as its own step, because Vite does not check types. Vite's own 8.4.1 template is a good base for `tsconfig.app.json`. It does not set `strict`, so add `strict` and `noUncheckedIndexedAccess`. [VERIFIED: vite v8.4.1 `template-react-ts`. `noUncheckedIndexedAccess` is a proposal]
- `@vitejs/plugin-react` 6.3.1 needs `vite` ^8. Its other peers are optional. [VERIFIED: npm registry]
- Oxlint: `oxlint --type-aware --deny-warnings`. The type-aware part uses `oxlint-tsgolint`. [CITED: oxc.rs type-aware linting] The docs now suggest a newer helper, `tsrs`. It is not approved, so ignore it. The `--deny-warnings` flag is [ASSUMED]. Check `oxlint --help`.
- Vitest browser mode with Chromium. Set `coverage.include` to `src/**/*.{ts,tsx}`, or files without tests are not counted. Thresholds `lines: 85, branches: 80` are built in. [CITED: vitest.dev] Import `expect` from `vitest`, because of issue 12388. Make its port a setting, since other projects share the PC.
- **Minimal page.** There is no designed screen in this phase. A plain page with one heading and a `main` landmark is enough for TEST-03 to TEST-05. Mark it as a placeholder.
- **Playwright.** One journey at 1280 px and one at phone width: the page loads, no axe violation, an empty console, no CSP report. Run it against the real server with the built client. The page needs no database. Point the app at a port that refuses connections, never at the development database. `/health` is covered by the server tests.
- In CI, install only Chromium: `npx playwright install --with-deps chromium`.

**The web build must reach the server.** Without the `.esproj` reference, publishing no longer copies the client (D-44). `MapStaticAssets` finds files at build time. [CITED: learn.microsoft.com, map static files] So build the client first, into `OLMCP.Server/wwwroot`, then build the server. Add `OLMCP.Server/wwwroot/` to `.gitignore`.

**F5 (D-44).** SpaProxy needs only `SpaRoot`, `SpaProxyLaunchCommand` and `SpaProxyServerUrl` in the server project, not a project reference. [VERIFIED: SpaProxy 10.0.16 build targets] Keep the `.esproj` in `OLMCP.slnx`, set `ShouldRunNpmInstall` to `false` so Visual Studio does not run an unlocked `npm install`, and let CI build the two `.csproj` files by path. The owner checks F5 by hand.

### Pattern 10: Repository settings

**Owner only:** create the empty public repo with no starter files, approve the first push, approve the settings, merge PRs.

**Scriptable with `gh api` after a yes** [VERIFIED: GitHub REST API description]:

| Setting | Call |
|---|---|
| Squash only, delete merged branches | `PATCH /repos/{owner}/{repo}` with `allow_squash_merge`, `allow_merge_commit`, `allow_rebase_merge`, `delete_branch_on_merge` |
| Secret scanning and push protection | Same call, `security_and_analysis.secret_scanning` and `secret_scanning_push_protection` |
| Private vulnerability reports | `PUT .../private-vulnerability-reporting` |
| Dependabot alerts, then security updates | `PUT .../vulnerability-alerts`, `PUT .../automated-security-fixes` |
| Full-SHA pins | `PUT .../actions/permissions` with `sha_pinning_required: true` and selected actions |
| Read-only token | `PUT .../actions/permissions/workflow` |
| Fork approval | `PUT .../actions/permissions/fork-pr-contributor-approval` with `all_external_contributors` |
| Ruleset | `POST .../rulesets` |

```json
{
  "name": "Protect main",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": { "ref_name": { "include": ["refs/heads/main"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
      "allowed_merge_methods": ["squash"],
      "required_approving_review_count": 0,
      "dismiss_stale_reviews_on_push": false,
      "require_code_owner_review": false,
      "require_last_push_approval": false,
      "required_review_thread_resolution": true } },
    { "type": "required_status_checks", "parameters": {
      "strict_required_status_checks_policy": true,
      "required_status_checks": [
        { "context": "gate result", "integration_id": 15368 },
        { "context": "hygiene", "integration_id": 15368 } ] } }
  ]
}
```

15368 is the id of GitHub Actions, so no other app can report these checks. [VERIFIED: `gh api apps/github-actions`]

**Order for the first day**

1. Scan the whole history with gitleaks and betterleaks, and search for names, emails and paths. Commit author emails become public too. Show the owner.
2. Owner creates the repo. Owner says yes to pushing.
3. Push `main`. Apply the settings and the ruleset straight away.
4. Push the phase branch and open a PR. `pull_request` runs use the workflow files in the PR, so both checks run although `main` has no workflows yet. [ASSUMED]
5. Read all settings back and record them.

The API takes a check by name, so the ruleset can exist before the first run. [ASSUMED] The docs also say a required check must have passed in the repo within the past seven days. [CITED: docs.github.com, troubleshooting required status checks] The first PR run meets that. If the ruleset call is refused, let the first PR run once, then apply it before merging. After that, a direct push to `main` is refused, so step 3 must come first.

**Trial PRs (criterion 2).** One draft PR for each, opened after the gates pass, closed without merging, with the link and failing step recorded:

| Trial | How |
|---|---|
| Fake secret | A random value on a line such as `api_key = "..."`. It must match a default gitleaks rule but no real provider format, or GitHub's push protection stops the push first |
| License | Remove the `graceful-fs` override so 4.2.12 (BlueOak-1.0.0) enters the lock file. No GPL package is needed |
| Too new | Lock any version younger than 15 days on that date |
| Warning | An unused variable in C# |
| Coverage | A new class with branches and no tests |

Also show that GitHub blocks the merge button, and that a skipped job fails `gate result`.

### Pattern 11: Locking and supply chain gates

**NuGet**

- `Directory.Packages.props` with central versions and transitive pinning. Floating versions are refused by default (NU1011).
- `RestorePackagesWithLockFile` in `Directory.Build.props`, and `--locked-mode` in CI. A mismatch gives NU1004.
- `global.json` with SDK 10.0.405, `rollForward: disable` and the test runner `Microsoft.Testing.Platform`. A different SDK can change the lock file.
- Use `RuntimeIdentifiers` (plural) with `win-x64` in the server project. The lock file then covers the publish, and Ubuntu can still build and test. The singular form would force Windows output. [ASSUMED]
- `NuGetAuditMode` `all` with warnings as errors. A new advisory can then break an unrelated PR. SUP-06 wants that.
- `nuget.config` clears all sources and adds only nuget.org.
- A standalone publish also downloads the .NET runtime pack, which the lock file does not list. The SDK version fixes it. [ASSUMED]

[CITED: learn.microsoft.com/nuget, central package management, lock files and auditing]

**npm**

- `.npmrc`: `min-release-age=15`, `save-exact=true`, `engine-strict=true`, `ignore-scripts=true`, `allow-git=none`, `allow-remote=none`.
- `npm ci` does not check ages again, so CI needs its own check. [CITED: npm 11.21.3 docs]
- `npm audit` fails on any known problem by default. [CITED: npm docs]

**Small scripts in `tools/gates/`**, in Node with its built-in test runner, so no package is added:

| Script | Reads | Fails when |
|---|---|---|
| License gate (npm) | `package-lock.json` | A license is missing, not allowed, or not a named exception |
| Age gate | Both kinds of lock file, plus registry dates | A version is under 15 days old and not on the exception list, or no date is found |
| Coverage gate | coverlet's report | Lines under 90%, branches under 85%, 0%, or the server assembly is missing |
| Commit gate | Title and subjects | Not a Conventional Commit |

One tracked exception file holds package, exact version, reason and ruling number. It covers D-05, D-24 and D-38. Pass registry failures as failures, with a few retries.

**NuGet licenses** use the approved `nuget-license` tool after restore, on the two `.csproj` files. Use its override file for the two D-38 packages, because an override is tied to an exact version, and the ignore list is not. [VERIFIED: nuget-license 4.0.19 source]

**Why a coverage script.** coverlet.MTP takes one number for all measures, so 90 and 85 cannot both be set. [VERIFIED: coverlet v10.1.1 source] Write a config file that includes only the server assembly. This also avoids open issue 2071, where automatic filters can hide the app under test.

### Pattern 12: D-38, the published app without the banned file

`Microsoft.Data.SqlClient` 6.1.8 brings `Microsoft.Identity.Client.NativeInterop` through its Microsoft sign-in support. The maintainers will not change that in 6.1. [VERIFIED: NuGet registry, dotnet/SqlClient issue 4844] The client uses it only when signing in with a Microsoft account. Windows and SQL sign-in should never load it. That is a reading of the source, and the test must prove it.

```xml
<!-- Server project. Keeps the library out of the output. Version 0.20.6 is set centrally. -->
<PackageReference Include="Microsoft.Identity.Client.NativeInterop" ExcludeAssets="all" />
```

A direct reference overrides the flags of an indirect one. [VERIFIED: NuGet.Client source] `Publish="false"` would not work, because it counts only when every path to the package has it.

**The test:** publish self-contained for `win-x64` to a temporary folder. Assert that no `msalruntime*` file and no `Microsoft.Identity.Client.NativeInterop.dll` is there. Start the program on a free port against a temporary database. Expect `/health` to say the database is ok. Stop only that process. If it fails, stop and ask the owner (D-38).

**Where it can run**

| Place | Proves | Limits |
|---|---|---|
| Owner's PC | Everything, with the real Windows client path | Only when run |
| GitHub Windows machine with its built-in LocalDB | Everything, on every PR | No service containers there. Visual Studio 2026 lists its LocalDB part as "SQL Server Express 2025 LocalDB" [CITED: learn.microsoft.com, Visual Studio component list], and the Windows image includes that part [VERIFIED: runner-images Windows2025-VS2026 README]. The engine build is not listed. Older images had slow first starts (issues 7720 and 8164), so allow a long timeout and create a separate instance for the job |
| GitHub Ubuntu machine | Only that the files are absent | It cannot start a Windows program. A Linux build uses a different client path |
| Real host | Everything | Not before Phase 3 |

Mark the test with a trait and skip it on Linux with `Assert.SkipUnless`. If the Windows job is approved, it must fail when the test is skipped, and it must be in `needs`.

### What would need Docker on the PC

| Item | Where it appears | Without Docker |
|---|---|---|
| Server integration tests | D-41, D-50 | Solved: Pattern 1 |
| Playwright against SQL Server, run locally | CI-02 step 7, ROADMAP Phase 2 | Same fixture idea on LocalDB. CI keeps the container |
| Migration rehearsal, run locally | PROJECT.md line 87, PRD line 465 | A temporary LocalDB database. The CI rehearsal stays |
| Fake mail server | MAIL-04, Mailpit container in STACK.md | Mailpit 1.34.1 has a plain Windows program [VERIFIED: GitHub release assets]. Needs approval later |
| ZAP scan, run locally | CI-10, CI-11, SEC-11 | ZAP 2.17.1 has Windows and cross-platform downloads that can run from the command line [VERIFIED: GitHub release assets]. Or run it only in CI |

The other local checks are plain programs: gitleaks, betterleaks, actionlint, zizmor, nuget-license, Oxlint, Playwright. Do not use tools that replay GitHub workflows locally, since they need Docker.

**For Phase 2, not now:** `zaproxy/action-baseline` runs a ZAP container on GitHub. [VERIFIED: action source] D-52 names only the SQL Server container there. Ask the owner when Phase 2 is planned.

### Anti-Patterns to Avoid

- **Dropping databases by name prefix.** Another copy of the project may be running. Use the records.
- **Using the development connection as a default in tests.** Fail instead.
- **`pull_request_target`.** It runs with trusted rights on outside code.
- **`continue-on-error` or `|| true` on a gate.**
- **A gate with no proof that it fails.**
- **More gates than the 48 requirements ask for.** CodeQL, ZAP, Lighthouse, size budgets and the merge script are Phase 2.

## Don't Hand-Roll

| Problem | Do not build | Use |
|---|---|---|
| Save conflicts | A version number of our own | `rowversion` with `IsRowVersion()` |
| Error format | A custom shape | `ProblemDetails` |
| Fake clock | An `IClock` family | `TimeProvider`, `FakeTimeProvider` |
| Time zones | Adding 8 hours | `TimeZoneInfo` with `Asia/Manila` |
| Access checks | Checks inside controllers | Policies with a deny fallback |
| Secret patterns | A long list of our own | gitleaks and betterleaks defaults, plus the private word list |
| Slice rules | Text search | ArchUnitNET |
| Creating and dropping databases | SQL text | EF's own calls behind the guard |

**Key insight:** write code only where no approved tool does the job: the database guard and four short scripts.

## Runtime State Inventory

This is a starter conversion, not a rename. Nothing is in use yet.

| Category | Items found | Action |
|---|---|---|
| Stored data | None by this project, going by CONTEXT.md. LocalDB was not opened to check, as instructed | None |
| Live service config | None. No GitHub repo yet | Created in this phase |
| OS-registered state | The .NET development certificate may exist | The owner's choice if it needs trust again |
| Secrets and env vars | User secrets to be added for the server and the test project | Owner supplies the instance name. It stays out of git |
| Build artifacts | `bin/` and `obj/` from the starter, and the starter `package-lock.json` | Delete before the first locked restore. Do not commit the lock file |

## Common Pitfalls

### Pitfall 1: Endless gate work
**What goes wrong:** the phase grows and no feature ships. **How to avoid:** one failing proof for each gate, then move on. **Warning sign:** more than 8 plans.

### Pitfall 2: A test drops a real database
**Why:** EF drops whatever the connection names. **How to avoid:** Pattern 1. Write the refusal tests before any code that can drop. **Warning sign:** a drop call outside the guard.

### Pitfall 3: A skipped job looks green
**Why:** GitHub treats skipped as passing. **How to avoid:** `always()` and a check on every result. Prove it with a trial.

### Pitfall 4: A deny answer turns into a 500
**Why:** no sign-in scheme is registered. **How to avoid:** the small scheme in Pattern 5, and a test that expects 401.

### Pitfall 5: Tests pass because they ran nothing
**Why:** a filter matches no tests, or architecture rules match no types. **How to avoid:** `--minimum-expected-tests`, planted bad slices, and a coverage gate that fails at 0%.

### Pitfall 6: Dependency review gives false comfort
**Why:** it does not read NuGet lock files. **How to avoid:** treat our own gates as the authority.

### Pitfall 7: The published site has no pages
**Why:** the `.esproj` reference used to copy them. **How to avoid:** build the client into `wwwroot` first, and assert that `/` returns the page.

### Pitfall 8: Push protection stops the trial
**Why:** the fake secret looks like a real provider's. **How to avoid:** use a generic value.

### Pitfall 9: Public logs and history
**Why:** CI logs, artifacts, closed PRs and commit emails are public. **How to avoid:** `--redact`, no connection details in errors, and the check before the first push.

### Pitfall 10: The date rule on the packages
**Why:** 10.0.16 must not be restored before 2026-12-23. **How to avoid:** make that the first check of the first plan that restores.

## Code Examples

The main examples sit with their patterns: settings and guard (1), service container (2), `gate result` (3), deny by default (5), ruleset (10) and D-38 (12). They come from the cited sources and this project's design. None has been compiled or run.

```json
// global.json
{
  "sdk": { "version": "10.0.405", "rollForward": "disable" },
  "test": { "runner": "Microsoft.Testing.Platform" }
}
```

```text
// BannedSymbols.txt
P:System.DateTime.Now;Use ParishClock or TimeProvider.
P:System.DateTime.UtcNow;Use TimeProvider.
P:System.DateTime.Today;Use ParishClock.
P:System.DateTimeOffset.Now;Use TimeProvider.
P:System.DateTimeOffset.UtcNow;Use TimeProvider.
P:System.TimeZoneInfo.Local;Use ParishClock.
M:Microsoft.EntityFrameworkCore.Infrastructure.DatabaseFacade.EnsureDeleted;Only TestDatabase may drop.
M:Microsoft.EntityFrameworkCore.Infrastructure.DatabaseFacade.EnsureDeletedAsync(System.Threading.CancellationToken);Only TestDatabase may drop.
```

Add the raw SQL methods (`FromSql`, `SqlQuery`, `ExecuteSql` and their variants) too, which enforces the no inline SQL rule. Take each exact ID from the build, because a wrong ID may be ignored without a warning. [ASSUMED]

## State of the Art

| Old | Current | Effect here |
|---|---|---|
| `xunit` 2 with VSTest | `xunit.v3` on Microsoft.Testing.Platform | `dotnet test` takes `--project` and new filters |
| ESLint with typescript-eslint | Oxlint with tsgolint | D-37 |
| Branch protection rules | Rulesets | API payload above |
| LocalDB 2019 with Visual Studio 2022 | LocalDB 2025 with Visual Studio 2026 | Makes the Windows CI option possible |
| `SA_PASSWORD` | `MSSQL_SA_PASSWORD` | The old name is deprecated |

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|---|---|---|
| A1 | Runner waits for a healthy container before steps | Pattern 2 | Add a wait step |
| A2 | Container starts in 30 to 90 seconds | Pattern 2 | Raise the retries |
| A3 | betterleaks does not flag the workflow password line | Pattern 2 | Add a narrow, explained exception |
| A4 | `Testing` does not load the server's user secrets | Pattern 1 | The name check still stops the run |
| A5 | Overlapping creates cause error 1807 on `model` | Pattern 1 | The retry is harmless |
| A6 | The base sign-in handler answers 401 | Pattern 5 | Override one method |
| A7 | `RuntimeIdentifiers` keeps Ubuntu builds working in locked mode | Pattern 11 | Separate lock handling for the publish |
| A8 | Pruning removes `System.Collections.Immutable` 1.5.0 | Audit | Ask the owner about its license |
| A9 | The ruleset accepts check names before they have run | Pattern 10 | Apply it after the first PR run |
| A10 | PR workflows run although `main` has none | Pattern 10 | Put the workflows on `main` in the first push |
| A11 | Oxlint flag names, and unused-disable reporting | Pattern 9 | Read `--help` |
| A12 | Vite's development server cannot meet the strict CSP | Pattern 5 | None. The built client is what counts |
| A13 | Runtime packs are not in the lock file | Pattern 11 | None. The SDK version fixes them |
| A14 | GitHub's machines accept no outside connections | Pattern 2 | Bind the port to the loopback address |
| A15 | Dependabot alerts for NuGet are incomplete with central versions | Pattern 4 | None. NuGet audit still runs |

## Open Questions (RESOLVED)

These are answered. They keep their first numbers, because other parts of this file point at them. Numbers 1, 2 and 4 still wait, so they are in the next section.

3. **D-50 text.** RESOLVED: D-52 replaces the container parts of D-41 and D-50, and the D-50 row in `.planning/PROJECT.md` points to it. Every plan of this phase says: no Docker on this PC.
5. **Draft PRs.** RESOLVED: CI-05 belongs to Phase 2. In Phase 1 a draft runs the full CI, which is simple and free. Plan 12, Task 1 has no shortcut for drafts.
6. **Fork and Dependabot PRs.** RESOLVED: both get a read-only token and no secrets. [CITED: docs.github.com, Dependabot on Actions] Phase 1 needs no secrets, so both work. Plan 12, Task 1 allows reading only.
7. **Code owner review.** RESOLVED: REPO-04 asks for no more than this. With 0 approvals, `CODEOWNERS` only informs. Plan 12, Tasks 2 and 3 set it up that way.
8. **Coverage of an almost empty app.** RESOLVED: the limits of D-14 stay as they are, and nobody adds an exclusion without asking the owner. Start-up code stays thin and is tested through the app factory. Plan 09, Task 3 and Plan 11, Task 3 measure it.
9. **Definition of Done items that do not apply yet,** such as design match and skeletons. RESOLVED: PRD section 12.3 says that such an item is ticked with a short reason beside it. Plan 12, Task 2 puts that sentence in the template.
10. **Age of Node 24.24.0.** RESOLVED: it counted as 15 days on 2026-12-22 by date, and the owner approved it for CI in D-54.

## Waiting Items (not resolved)

Each one waits for someone, and has the place where it is closed. No plan guesses the answer.

1. **Host answers.** WAITING for host support, through the owner. All eight say "Waiting". Answers 1 to 3 are needed before Phase 1 is done (D-49). Plan 14, Task 3 closes this. The host's SQL Server version is question 5 of the message. It decides EF's compatibility level, and Phase 3 needs it. Asking for the host's collation too is only a suggestion. Plan 14, Task 3 puts it to the owner.
2. **LocalDB instance name.** WAITING for the owner, who puts it in user secrets. It was not looked up or written here. Plan 06, Task 2 closes this.
4. **REQUIREMENTS CI-02 step 7** says "SQL Server 2025 container". The CI half is settled by D-52. How that step runs on the PC is WAITING for the planning of Phase 2, because CI-02 belongs to that phase.

## Environment Availability

Checked by listing or taken from CONTEXT.md. Nothing was started.

| Dependency | Needed by | Available | Version | Fallback |
|---|---|---|---|---|
| .NET SDK | All server work | Yes | 10.0.405 | - |
| Node.js / npm | Client, scripts | Yes | 24.21.0 / 11.19.0 | - |
| SQL Server LocalDB | Server tests on the PC | Yes, not opened | 2025 | CI container |
| GitHub CLI | Settings | Yes | - | Web pages |
| gitleaks | History scan | Yes | 8.30.1 | - |
| betterleaks | SAFE-01 | **No** | - | gitleaks until approved. SAFE-01 is not met without it |
| actionlint, zizmor | CI-08 | Not checked on the PC | - | Run in CI only |
| Playwright Chromium | Browser tests | Not checked | - | CI only |
| Docker | Not used on the PC (D-52) | Not relevant | - | - |
| GitHub repo | Gates, trials | **No** | - | None. The owner creates it |

**Blocks the end of the phase:** the GitHub repo, the first push and the host answers. **Does not block the start:** all code and local tests.

Suggested plan order, so waiting on the owner costs little: (1) build files, locks and starter clean-up, (2) database guard and fixture, (3) pipeline: deny, health, errors, headers, logs, (4) clock, save conflict, architecture rules, (5) client and browser tests, (6) gate scripts and D-38 test, (7) workflows, hook and templates, (8) repo, ruleset, trials and records.

## Validation Architecture

### Test Framework

| Property | Value |
|---|---|
| Server | `xunit.v3.mtp-v2` 4.0.4, `coverlet.MTP` 10.1.1 |
| Client | Vitest 5.1.2 in Chromium, Playwright 1.65.2, axe-core 4.14.1 |
| Scripts | Node's built-in test runner |
| Config files | None yet. See Wave 0 |
| Quick, server | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --filter-namespace "OLMCP.Server.Tests.Unit*"` |
| Quick, client | `npm --prefix olmcp.client run test` (script: `vitest run`) |
| Quick, scripts | `node --test tools/gates/` |
| Full | `dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj`, client tests with coverage, `npm --prefix olmcp.client run e2e`, all gates |

### Phase Requirements to Test Map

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

### Sampling Rate

- **Per task commit:** the quick command for the part that changed.
- **Per wave merge:** the full set.
- **Phase gate:** full set green, both checks green on the PR, five trial PRs recorded, settings read back.

### Wave 0 Gaps

- [ ] `OLMCP.Server.Tests` project with `Support/` (settings, guard, app factory)
- [ ] `global.json`, `Directory.Build.props`, `Directory.Packages.props`, `nuget.config`
- [ ] Vitest and Playwright settings, and `package.json` scripts
- [ ] `tools/gates/` with its first failing tests
- [ ] User secrets for the test project, from the owner

## Security Domain

### ASVS categories (level 1, block on high)

| Category | Applies | Control in this phase |
|---|---|---|
| V2 Authentication | No sign-in yet | A scheme that signs nobody in |
| V3 Session | No | No cookies are set. A test can assert it |
| V4 Access control | Yes | Deny by default, endpoint test |
| V5 Input validation | Little | No real input. `ProblemDetails` for bad requests |
| V6 Cryptography | Little | HTTPS and HSTS only. No keys of our own |

Errors, logging and configuration are also in play: reference IDs, clean logs, CSP, and `AllowedHosts` set to real hosts in production settings kept out of git.

### Threats

| Pattern | STRIDE | Mitigation |
|---|---|---|
| Undeclared endpoint | Elevation of privilege | Deny fallback, test |
| Error or health text reveals details | Information disclosure | Fixed text, tests |
| Script injection | Tampering | Strict CSP |
| Changed action or package | Tampering | SHA pins, lock files, age rule, hashes |
| Outside PR abuses CI | Elevation of privilege | Read-only token, approval for all outsiders, no `pull_request_target` |
| Text from a PR title run as a command | Tampering | Pass through `env`, zizmor |
| Secret in a public repo | Information disclosure | Hook, two scanners, push protection |
| Tests harm the shared instance | Tampering, denial of service | Guard, few databases |
| Merge around the checks | Tampering | Empty bypass list. The owner is an admin and could still edit the ruleset |

**SEC-01.** The 2026 CWE Top 25 page lists: CWE-79, 78, 89, 306, 284, 94, 22, 502, 416, 862, 20, 787, 918, 287, 434, 122, 288, 269, 121, 125, 200, 863, 693, 77 and 98. The order is as read from the page and was not checked against the ranking. [CITED: cwe.mitre.org/top25/archive/2026] For this phase, review 79, 89, 200, 284, 306, 693, 862 and 863 closely, and record the rest as not applicable with a reason. Open findings go in a private advisory (D-45).

## Sources

### Primary
- GitHub API: releases, commits, licenses, advisories, REST description, app id
- Microsoft container registry: tag, digest and image settings
- Source code at the exact tags: EF Core 10.0.16, ASP.NET Core 10.0.16, SqlClient 6.1.8, coverlet 10.1.1, gitleaks 8.30.1, betterleaks 1.10.1, zizmor 1.33.1, nuget-license 4.0.19, Vite 8.4.1
- NuGet and npm registries, OSV, nodejs.org release index
- `actions/runner-images` README files, images of 2026-12-13

### Secondary
- docs.github.com: rulesets, required checks, service containers, contexts, dependency graph, push protection
- learn.microsoft.com: LocalDB, containers, SQL Server 2025 editions, EF Core testing and concurrency, ASP.NET Core security and errors, NuGet
- oxc.rs, vitest.dev, archunitnet.readthedocs.io, xunit.net, Serilog README files, cwe.mitre.org

### Tertiary
- Items marked [ASSUMED], listed in the Assumptions Log

## Metadata

**Confidence**
- Versions, SHAs, digests: HIGH. Read from the source on 2026-12-22.
- Test databases and CI container: MEDIUM. Built from documented behaviour, not run.
- Pipeline and gates: MEDIUM. Same reason.
- First-day order on GitHub: MEDIUM. Two steps are assumptions with a fallback.

**Not verified:** any build, test, publish or workflow run. The LocalDB instance was not opened. The real lock files do not exist yet.

**Research date:** 2026-12-22. **Valid until:** 2027-01-05 for versions and advisories, 2027-01-21 for the rest. Check advisories again on the day of the first restore.
