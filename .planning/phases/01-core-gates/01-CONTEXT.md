# Phase 1: Core gates - Context

*Created: 2026-12-22T23:05:00-06:00 · Updated: 2026-12-22T23:42:18-06:00*

**Gathered:** 2026-12-22
**Status:** Ready for planning

<domain>
## Phase Boundary

An empty app on the approved stack passes every core check, and `main` is protected from the day the public repo exists. No visitor feature, no designed screen, no sign-in and no deploy.

The merge script, CodeQL, ZAP, Lighthouse, size budgets, Dependabot grouping and the deploy package belong to Phase 2. Design tokens, layouts and the first deploy belong to Phase 3.

</domain>

<decisions>
## Implementation Decisions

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
- **D-50:** The development database is this project's own database on the owner's existing SQL Server 2025 LocalDB instance. **Another project uses the same instance.** Create and change only this project's database. Never stop, delete or reconfigure the instance, and never open, change or drop its other databases. Ask the owner for the instance name if it is not known: it stays out of tracked files. Keep the connection string in user secrets. It uses Windows sign-in, so there is no password. For automated tests, see D-52.

- **D-52 (owner, 2026-12-22):** No Docker on the owner's PC. This replaces the container parts of D-41 and D-50. On the PC, the server tests create their own temporary databases on the same shared LocalDB instance as the development database. They must never open, change or drop a database they did not create, and must never stop or reconfigure the instance. The instance name stays out of tracked files. On GitHub's machines only, the tests may use a throwaway SQL Server 2025 container. The same tests run in both places and get their connection from configuration. `Testcontainers.MsSql` is off the approved list.

### Answers after the research (owner, 2026-12-22)

- **D-53:** Use only these GitHub Actions, pinned to the commits in `01-RESEARCH.md`: checkout v7.0.1, setup-dotnet v6.1.0, setup-node v7.2.0, dependency-review-action v5.0.1. No `upload-artifact`.
- **D-54:** Node.js 24.24.0 in CI. The owner's PC stays on 24.21.0.
- **D-55:** The D-38 connection test runs on the PC and in a small Windows job on GitHub that uses the LocalDB already on that image. Confirm its SQL Server version on the first run.
- **D-56:** `nuget-license` 4.0.20 now, under D-24. Not 4.0.19.
- **D-57:** One trial pull request with a clearly fake secret, public for good. The commit check may be skipped for that one trial commit only.
- **D-58:** HSTS of 1 day, no subdomains, no preload.
- **D-59:** betterleaks 1.10.1 and the Chromium for Playwright 1.65.2 may be installed on the PC. Check the betterleaks SHA-256 first.
- **D-60:** `Microsoft.VisualStudio.JavaScript.Sdk` 1.0.6165494 is a license exception by name, only for `olmcp.client.esproj` in Visual Studio on the PC. It must never be used in CI, the server build or the published app.
- **D-61:** Create a browser tab icon to replace the template's. Show it to the owner and wait for a yes before committing it.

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
| `nuget-license` tool | 4.0.20 (D-56) |
| SQL Server 2025 image (GitHub's machines only, D-52) | `2025-CU11-GDR1-ubuntu-24.04`, pinned by the digest in STACK.md 2.5 |
| gitleaks / actionlint / zizmor | 8.30.1 / 1.7.12 / 1.33.1 |

BannedApiAnalyzers was checked on 2026-12-22: released 2026-07-02, MIT, no OSV advisories, not deprecated, no dependencies. An open report from 2023 says it did not work in one project, so prove that a banned call fails the build.

### Still needs a yes during the phase
- Creating the repo, the first push, the repo settings and the ruleset.

### Claude's Discretion
- Script and workflow layout, log retention and format, port numbers, and how the trial pull requests are built, inside the rulings and requirements above.
- Which small sample proves the save conflict and clock rules without adding a real feature.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Rulings and scope
- `.planning/PROJECT.md`: rulings D-01 to D-61, approved numbers P-01 to P-15. The newest ruling wins
- `.planning/REQUIREMENTS.md`: exact wording of the 48 Phase 1 requirements
- `.planning/ROADMAP.md`, "Phase 1: Core gates": goal, success criteria and notes
- `OLMCP-PRD.md` sections 8 to 12: backend, security, CI, hosting, and the Definition of Done (12.3) for the PR template. The rulings change API-03, DEP-06 and CI-08

### Research
- `.planning/research/STACK.md`: version evidence, license notes, memory settings (6), setup files (9), and what was not verified (12)
- `.planning/research/ARCHITECTURE.md`: slices, default deny, clock, save conflicts and health check. Its test layout is overruled by D-40
- `.planning/research/PITFALLS.md`: Pitfall 1 (endless gate work), Pitfall 13 (public leaks) and the CI notes
- `.planning/research/SUMMARY.md`: "Where the researchers disagree" and "Phase 1a: Core gates"

### Client folders
- `design/React.ts File Structure.txt`: folder contract for WEB-02. Not in git (D-13): read it in the main working folder, and copy what a plan needs into the plan

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `OLMCP.slnx`, `OLMCP.Server/OLMCP.Server.csproj` and `OLMCP.Server/Program.cs`: starter server on .NET 10. Convert them
- `olmcp.client/vite.config.js`: the development certificate and proxy setup are useful. Convert to TypeScript and point the proxy at `/api` and `/health`
- `.gitignore` already covers build output, secrets, database files and `design/`

### Established Patterns
- None yet. This phase sets them.

### Integration Points
- All starter files are untracked. Commit only what survives, staged by path
- Do not commit the starter `package-lock.json`. It holds packages that are too new
- Remove the weather sample, `App.css`, `index.css` content beyond Tailwind's entry, sample images, `eslint.config.js` and the starter readme and changelog files
- `SpaProxy` has the floating version `10.*-*`, which SUP-03 forbids
- The server project references `olmcp.client.esproj`. D-44 needs CI to build without it

### Machine facts, checked 2026-12-22
- SDK 10.0.405, gitleaks 8.30.1, npm 11.19.0 and the GitHub CLI are present. Docker is installed but was not running. LocalDB is SQL Server 2025. betterleaks is missing

</code_context>

<specifics>
## Specific Ideas

- F5 in Visual Studio must still start both the server and the client.
- Bring approvals to the owner as one table, in plain words, not one at a time.

</specifics>

<deferred>
## Deferred Ideas

None. The discussion stayed within the phase scope. Research questions 18 to 20 wait for Phase 2.

</deferred>

---

*Phase: 01-core-gates*
*Context gathered: 2026-12-22*
