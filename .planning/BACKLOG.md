# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-23T05:04:38-06:00*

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

### B-9: May the parts of one feature area share code?

- **What:** the test that keeps features apart treats every folder under `Features` as its own part. So `Features/News/PublishPost` may not use a type in `Features/News`. Also, a type placed directly in `Features` belongs to no part, so it could link two parts without being seen.
- **A (recommended):** let a part use shared code in its own area folder, keep the parts beside each other apart, and report types placed directly in `Features`. Why: the researched layout puts shared code there.
- **B:** keep the strict rule. Shared code goes to `Shared` or `Domain`.
- **C:** treat each top folder under `Features` as one part.
- **Needed before:** the first feature that has an area folder.
- **Blocks now:** nothing.

### B-10: Set the two private database settings (Plan 01-06, Task 2)

- **What:** the server tests need the name of your LocalDB instance. They make their own short-lived databases there and remove only those. They never open another project's databases. No agent may do this step for you.
- **When:** any time now. Task 1 of Plan 01-06 is committed, and both projects have the ids that these commands need.
- **Step 1:** in the project folder, run `dotnet user-secrets set "TestSql:Server" "your instance address" --project OLMCP.Server.Tests`
- **Step 2:** pick a new database name for this project that does not exist on the instance yet. Then run `dotnet user-secrets set "ConnectionStrings:AppDb" "your connection string with Windows sign-in" --project OLMCP.Server`
- **Step 3:** check that the instance name is on its own line in your private word list. `git config olmcp.privateWords` shows where the list is.
- **Then:** say "set". Do not paste the values in the chat. Both stay on your PC, outside the repo, and there is no password.
- **Blocks now:** Task 3 of Plan 01-06 (first migration and the health test on a real database) and the plans that build on it.

### B-11: What to do with a record of a test database that was never made

- **What:** the tests write a record before they make a database. If the create fails, or a run is stopped at the wrong moment, a record with no creation date can stay behind while the server has no database of that name.
- **A (recommended):** remove such a record without asking. Why: nothing is dropped, and you are not asked about a database that is not there.
- **B:** keep it, as planned and built today. Every run names it until you delete the record file.
- **Needed before:** nothing waits for it. Best answered with B-10, because Task 3 of Plan 01-06 is the first to use it.
- **Blocks now:** nothing.

### B-12: How to write the client's package lock file (Plan 01-09)

- **What:** our npm settings refuse packages from outside the npm registry (`allow-remote=none`). With that setting, npm 11.19.0 also refuses to write the lock file, because it opens the archive of one Tailwind package to list what is packed inside it. Normal installs are not affected.
- **Already done, needs your OK:** the agent turned the setting off for one command, to write the lock file. It did not ask first. Before that, all npm packages passed the license, age and advisory checks on a list made without opening any archive. Checked afterwards: all 176 addresses in the lock file are on the npm registry, and the 6 packed-in packages passed the checks too. The settings file itself is still strict.
- **A (recommended):** keep the settings strict, and allow this one exception only when the lock file is rewritten, after the checks pass. Why: every install stays strict.
- **B:** remove the setting. Simpler, but installs lose that protection.
- **C:** look for an npm version without this problem. That is a tool change, so it needs its own check and your yes.
- **Needed before:** the next change to a client package. Dependabot in Phase 2 may meet the same refusal. Nobody has tested that.
- **Blocks now:** nothing.

### B-13: Keep the places where the GitHub settings tool does more than the plan?

- **Before it adds the rule for `main`:** it looks first. It never makes a second rule of that name. If one exists and differs, it stops and changes nothing.
- **When it checks:** extra rules, extra checks, extra merge ways and extra allowed actions also fail. An account without admin rights gives "could not read", not a pass.
- **When it calls GitHub:** it starts the `gh` program from a new empty folder, so a planted program in the project folder cannot run in its place.
- **A (recommended):** keep them. Why: each one stops a silent pass or a change you did not ask for.
- **B:** let the tool update an existing rule of that name to the planned one, and keep the rest.
- **C:** drop the ones you name.
- **Needed before:** Plan 14, which uses the tool on the real repo.
- **Blocks now:** nothing.

### B-14: Should GitHub's automation be stopped from approving pull requests?

- **What:** GitHub has a switch that lets its automation (Actions) create and approve pull requests. The plan only asks for a read-only key for the automation, so the tool does not set or check this switch. It is probably off for a new repo, but nobody has confirmed that.
- **A (recommended):** add "off" to the planned settings and check it. Why: it is one line, and a later change would then show up.
- **B:** leave it as GitHub sets it.
- **Needed before:** Plan 14.
- **Blocks now:** nothing.

### B-15: Is the new browser tab icon fine?

- **What:** a new icon is drawn (D-61): a gold cross above a white mountain, in a navy circle. The white is my choice, because the ruling names no color for the mountain. The picture is `.gsd/01-10-icon-preview.png`, and the icon itself is `olmcp.client/public/favicon.svg`. Neither is in git.
- **Look at:** can you tell the cross and the mountain apart at the smallest size? Are you happy for the public to see it until the parish has its own?
- **A (recommended):** say "approved". Why: both shapes can be told apart at 16 px, and the template's logo must not ship.
- **B:** say what to change, and you get a new picture.
- **Needed before:** the icon is committed (Plan 10). The browser tests of Plan 11 need it in git.
- **Blocks now:** only the icon's own commit.

## Good to know

- The client now builds and passes its tests. Nobody has run F5 or the client's own dev server yet, and no test covers them. Plan 10 is the place to check both.
- Until Plan 10 changes the client project file, opening the solution in Visual Studio may run `npm install`.
- `nuget-license` 4.0.21 is out. Nobody has checked it, and the project stays on 4.0.20 (D-56).
