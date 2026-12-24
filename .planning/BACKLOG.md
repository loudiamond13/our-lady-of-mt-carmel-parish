# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-24T00:20:21-06:00*

Questions, approvals and manual checks parked while the owner is away. Nothing here is decided. Each answer becomes a dated ruling in `PROJECT.md`.

## Waiting for an answer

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

### B-20: Two checks by hand at the end of Phase 1

- **What:** Plan 01-10 leaves two checks that only you can do. The owner did both on 2026-12-23. F5 works, and `/health` says the database is ok.
- **1. F5 (done):** open `OLMCP.slnx` in Visual Studio, set `OLMCP.Server` as the startup project and press F5.
  - Expect: the server and the client both start. The page shows the heading Our Lady of Mt. Carmel and the new tab icon, with no console error. Stopping the debugger stops both.
  - Visual Studio no longer installs client packages. On a new copy, run `npm ci` in `olmcp.client` first.
- **2. The development database (done):** first check that your connection string names a new database that does not exist yet. Then run `dotnet ef database update --project OLMCP.Server` once in the project folder.
  - Expect: it ends with Done, `/health` in the running app says the database is ok, and your other databases are unchanged.
  - If `dotnet ef` is not found, run `dotnet tool restore` first.
- **If the database does not start:** a Claude session may have started it. Wait some minutes after its last test run and try again.
- **State:** done. Nothing is left to do.

### B-23: Merge the Phase 1 pull request

- **What:** https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/1 is green. `gate result` and `hygiene` pass on its last commit. The merge is yours, and no session may do it. The merge script comes in Phase 2, so this one is done on GitHub. Only a squash merge is possible, and the pull request title becomes the commit title.
- **A (recommended):** answer B-24 first, then merge. Why: a fix would still go on the same branch and be checked by the same pull request.
- **B:** merge now, and handle B-24 in Phase 2.
- **C:** keep it open until B-24 and B-25 are both done.
- **After the merge:** a session checks that `ci` and `hygiene` pass on `main`, then marks CI-01, CI-07 and CI-08.
- **Blocks now:** closing Phase 1.

### B-24: One private finding about the checks

- **What:** one finding was found while Plan 01-14 was finished. The repo is public, so it is not described here (D-45). Ask the session to tell you. No secret is known to be exposed.
- **A (recommended):** fix it on the phase branch before the merge, with a failing test first.
- **B:** merge now and fix it in Phase 2. It stays private until then.
- **C:** accept it, and record it as accepted.
- **Blocks now:** one requirement is not marked yet.

### B-25: Read the package and security records

- **What:** the validation plan of Phase 1 has one check left that only you can do. Read `phases/01-core-gates/01-PACKAGE-RECORD.md` and `01-CWE-REVIEW.md`, and say that they are right. The review was written before the finding of B-24.
- **A (recommended):** read them before the merge.
- **B:** read them after the merge. Phase 1 stays open until then.
- **Blocks now:** nothing else.

## Answered

- **B-1, open security findings:** seven are fixed, two are accepted (D-80).
- **B-2, host support's answers:** recorded, and the app is built for the cautious case (D-85).
- **B-6, merge commits:** skipped by the title check (D-63).
- **B-12, client lock file:** one exception, only to rewrite that file (D-64).
- **B-13, extra checks in the GitHub settings tool:** kept (D-65).
- **B-14, automation and pull requests:** may not approve them (D-66).
- **B-15, tab icon:** approved (D-62).
- **B-10, private database settings:** both are set, and the instance name is in the private word list.
- **B-11, record of a test database that was never made:** removed without asking (D-68).
- **B-16, test database that the clean-up may not remove:** one skipped test names it (D-69).
- **B-17, what other sites learn from a followed link:** nothing (D-70).
- **B-18, the short titles of error answers:** they stay for now, and the owner approves message wording with the first real form (D-72).
- **B-19, a reference on smaller errors:** only server errors carry one (D-73).
- **B-21, code that server coverage counts:** all but code marked as written by a tool (D-78).
- **B-22, key files of the published app test:** the test stays as it is (D-79). The files are not deleted without a yes.

## Good to know

- The client builds and passes its tests. The owner ran F5 on 2026-12-23 and it works. No test covers it.
- `nuget-license` 4.0.21 is out. Nobody has checked it, and the project stays on 4.0.20 (D-56).
