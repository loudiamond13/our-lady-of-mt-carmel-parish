# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-23T04:09:18-06:00*

Questions, approvals and manual checks parked while the owner is away. Nothing here is decided. Each answer becomes a dated ruling in `PROJECT.md`.

## Waiting for an answer

### B-1: Seven open security findings from Plans 01-01, 01-03 and 01-04

- **What:** 7 findings: 2 about the commit checks, 2 about the repo gates and 3 about the package gates. D-45 keeps the details out of public files. They are in `.gsd/owner-private-findings.md` on the owner's PC, which git ignores, with options and a recommendation for each.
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

### B-6: Should the commit title check skip merge commits?

- **What:** Plan 01-04 says to check every commit, so it does. GitHub's "Update branch" button makes a merge commit whose title does not follow the rule. The check would then fail that pull request.
- **A (recommended):** skip merge commits. Why: GitHub writes those titles, and a squash merge drops them.
- **B:** keep checking them, and update branches by rebase only.
- **Needed before:** Plan 12, which runs this check on GitHub.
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

## Good to know

- Until Plan 01-09, the client does not run, build or lint, and the client half of F5 does not work. Do not run `npm install` in `olmcp.client`. Opening the solution in Visual Studio may run it.
- `nuget-license` 4.0.21 is out. Nobody has checked it, and the project stays on 4.0.20 (D-56).
