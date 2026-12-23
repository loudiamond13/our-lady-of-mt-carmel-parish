# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-23T10:32:00-06:00*

Questions, approvals and manual checks parked while the owner is away. Nothing here is decided. Each answer becomes a dated ruling in `PROJECT.md`.

## Waiting for an answer

### B-1: Eight open security findings from Plans 01-01 and 01-03 to 01-05

- **What:** 8 findings: 2 about the commit checks, 2 about the repo gates, 3 about the package gates and 1 about the code rules. D-45 keeps the details out of public files. They are in `.gsd/owner-private-findings.md` on the owner's PC, which git ignores, with options and a recommendation for each.
- **Needed before:** Plan 12 (the GitHub scan) and Plan 13 (the first push).
- **Blocks now:** nothing. The checks work, and there is no remote.

### B-2: Host support answers 1 to 3

- **What:** send the questions in `phases/01-core-gates/01-HOST-QUESTIONS.md` to the host and record the answers (D-49).
- **Needed before:** Phase 1 can be closed.
- **Blocks now:** nothing.

### B-3: Who may read the API description on a developer's PC?

- **What:** Plan 01-02 asked for a declared rule but did not say which. The code lets anyone read it. It exists in Development only, never on the live site.
- **A (recommended):** keep it. It works as the starter did.
- **B:** refuse everyone until sign-in exists.
- **C:** keep it now, and ask for an IT Admin sign-in once sign-in exists.
- **Blocks now:** nothing.

### B-4: How is a package's age counted?

- **What:** the rule says at least 15 days. D-39 allowed the 10.0.16 packages from 2026-12-23, which is 15 calendar days but a few hours short of 15 full days. Plan 01-03 as written counts to the second.
- **A (recommended):** keep 15 full days, as Plan 01-03 says. Why: it is the stricter reading, and the wait is never more than one extra day.
- **B:** count calendar days, as D-39 did.
- **Until answered:** Plan 01-03 is built as written.
- **Blocks now:** the age check fails until 2026-12-23 17:57:48 UTC, for the 42 packages at 10.0.16 only. It is run again after that.

### B-5: Test tools that can send usage data to Microsoft

- **What:** the approved test package brings Microsoft's usage reporting with it. It is planned to be off in GitHub's runs. A test run started by hand or in Visual Studio may still send it.
- **A (recommended):** the project's own scripts turn it off for their own run. No PC setting changes.
- **B:** leave runs started by hand as they are.
- **Blocks now:** nothing.

### B-7: Keep the places where the repo gates are stricter than the plan?

- **Workflow gate:** also refuses `read-all` and `write-all` on a job, a folder with no `ci.yml`, and keys such as `Uses:` in another letter case.
- **Title check:** needs both commit ids, and a pull request title that is set but empty fails.
- **Client folder gate:** treats `.mjs` and `.cjs` as JavaScript, `.sass` as SCSS and `.spec` as `.test`.
- **A (recommended):** keep them. Why: each one closes a way around a rule you already approved.
- **B:** drop the ones you name.
- **Blocks now:** nothing.

### B-8: Keep the places where the package gates are stricter than the plan?

- **Age gate:** also fails a client package that would be downloaded from an address other than the normal one for its name and version.
- **License gate:** also fails a workflow line such as `dotnet build` that names no `.csproj`, because it would build the client project too (D-60).
- **NuGet gate:** checks each license again itself, and fails when a locked package was not looked at.
- **A (recommended):** keep them. Why: each one closes a way around a rule you already approved.
- **B:** drop the ones you name.
- **Blocks now:** nothing.

### B-9: May the parts of one feature area share code?

- **What:** the test that keeps features apart treats every folder under `Features` as its own part. So `Features/News/PublishPost` may not use a type in `Features/News`. Also, a type placed directly in `Features` belongs to no part, so it could link two parts without being seen.
- **A (recommended):** let a part use shared code in its own area folder, keep the parts beside each other apart, and report types placed directly in `Features`. Why: the researched layout puts shared code there.
- **B:** keep the strict rule. Shared code goes to `Shared` or `Domain`.
- **C:** treat each top folder under `Features` as one part.
- **Needed before:** the first feature that has an area folder.
- **Blocks now:** nothing.

### B-18: The short titles of error answers

- **What:** an error answer also carries a short title in the framework's own words, such as "Conflict", "Not Found" or "An error occurred while processing your request." No screen shows them yet, but a visitor's browser receives them.
- **A (recommended, built today):** keep them for now, and approve the wording of messages when the first real form is built. Why: nobody sees them yet.
- **B:** remove the titles.
- **C:** give your own wording now.
- **Needed before:** the first real form.
- **Blocks now:** nothing.

### B-19: A reference on errors that are not server errors

- **What:** the plan put a reference on every error answer. For a missing page or a refused save it is not in the log, so nobody can look it up.
- **A (recommended):** a reference on server errors only. Why: the office never gets a reference that leads nowhere.
- **B:** keep it on every error answer, as built today.
- **C:** log every error answer, so each reference can be found. The log grows faster.
- **Needed before:** Phase 1 is closed.
- **Blocks now:** nothing.

### B-20: Two checks by hand at the end of Phase 1

- **What:** Plan 01-10 leaves two checks that only you can do. Neither has been tried.
- **1. F5:** open `OLMCP.slnx` in Visual Studio, set `OLMCP.Server` as the startup project and press F5.
  - Expect: the server and the client both start. The page shows the heading Our Lady of Mt. Carmel and the new tab icon, with no console error. Stopping the debugger stops both.
  - F5 has never been tried with the security headers (Plan 01-07) or the explicit routing step (Plan 01-08).
  - Visual Studio no longer installs client packages. On a new copy, run `npm ci` in `olmcp.client` first.
- **2. The development database:** first check that your connection string names a new database that does not exist yet. Then run `dotnet ef database update --project OLMCP.Server` once in the project folder.
  - Expect: it ends with Done, `/health` in the running app says the database is ok, and your other databases are unchanged.
  - If `dotnet ef` is not found, run `dotnet tool restore` first.
- **If the database does not start:** a Claude session may have started it. Wait some minutes after its last test run and try again.
- **Needed before:** Phase 1 is closed.
- **Blocks now:** nothing.

## Answered

- **B-6, merge commits:** skipped by the title check (D-63).
- **B-12, client lock file:** one exception, only to rewrite that file (D-64).
- **B-13, extra checks in the GitHub settings tool:** kept (D-65).
- **B-14, automation and pull requests:** may not approve them (D-66).
- **B-15, tab icon:** approved (D-62).
- **B-10, private database settings:** both are set, and the instance name is in the private word list.
- **B-11, record of a test database that was never made:** removed without asking (D-68).
- **B-16, test database that the clean-up may not remove:** one skipped test names it (D-69).
- **B-17, what other sites learn from a followed link:** nothing (D-70).

## Good to know

- The client builds and passes its tests. Nobody has run F5 or the client's own dev server yet, and no test covers them. See B-20.
- `nuget-license` 4.0.21 is out. Nobody has checked it, and the project stays on 4.0.20 (D-56).
