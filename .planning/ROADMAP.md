# Roadmap: Our Lady of Mt. Carmel Parish (OLMCP)

*Created: 2026-12-22T22:01:40-06:00 · Updated: 2026-12-31T19:24:51-06:00*

## Overview

The work starts with the checks that protect every later change. Then comes the first visible result: both designed layouts, with the deploy built and tested. Sign-in follows, once roles, the audit record and email exist to support it. Then the app goes to the real host for the first time (D-337). After that, staff get their tools one area at a time: users, parish information, Mass times, news and bulletins. The home page and dashboard come near the end, because they read from every other area. The last phase proves that the live site can be watched, restored and rolled back.

The owner approved these 12 phases and their order (D-34). All 231 v1 requirements are mapped, each to one phase.

## Rules for Every Phase

- **Quality rules carry forward.** The SEC, A11Y and TEST requirements and the Definition of Done (PRD section 12.3) apply to every later phase after the phase that first delivers them.
- **The `design/` folder is not in git (D-13).** Each phase with screens first commits a UI contract that holds every value it needs. The owner approves the contract for a screen that has no design before that screen is built (D-25).
- **Each phase works on its own branch (D-35).** It reaches `main` only through a pull request that the owner approves.
- **Owner questions come first.** Each phase lists the open questions from `research/SUMMARY.md` by number. The owner answers them before that phase is planned. Nobody answers them for the owner. Question 9 is already answered by D-35.
- **Packages wait for a yes.** No package version is approved yet. Each one is checked and approved before it is added (SUP-04).

## Phase Names in the Research

The PRD and the research files use older phase numbers. This table converts them.

| PRD phase | Research label | Roadmap phase |
|---|---|---|
| PRD 1 | 1a | 1. Core gates |
| PRD 1 | 1b | 2. Extra gates |
| PRD 2 | 2 | 3. Design system, shells and early deploy |
| PRD 3 | 3a | 4. Roles data, audit writer and email |
| PRD 3 | 3b | 5. Sign-in |
| PRD 4 | 4 | 6. Users, roles and audit screens |
| PRD 5 | 5 | 7. Parish information, pages and uploads |
| PRD 6 | 6 | 8. Mass schedule |
| PRD 7 | 7 | 9. News and bulletin board |
| PRD 8 | 8 | 10. Weekly bulletins |
| PRD 9 | 9 | 11. Home and dashboard |
| PRD 10 | 10 | 12. Launch |

## Phases

**Phase Numbering:**
- Whole numbers (1, 2, 3): planned work
- Decimal numbers (2.1, 2.2): urgent work inserted later, marked INSERTED

- [x] **Phase 1: Core gates** - An empty app passes every core check, and `main` is protected (completed 2026-12-24)
- [x] **Phase 2: Extra gates** - The merge script, full CI, security scans and deploy package are ready (completed 2026-12-26)
- [x] **Phase 3: Design system, shells and early deploy** - Both designed layouts work, and the deploy is ready for the host (completed 2026-12-30)
- [x] **Phase 4: Roles data, audit writer and email** - The three things sign-in depends on are in place (completed 2026-12-31)
- [ ] **Phase 5: Sign-in** - Staff sign in safely with a second step, and can recover access
- [ ] **Phase 6: Users, roles and audit screens** - The first deploy to the real host, then the IT Admin controls access with no code change
- [ ] **Phase 7: Parish information, pages and uploads** - Staff edit parish details, pages and photos
- [ ] **Phase 8: Mass schedule** - Visitors see the right Mass times, holy days included
- [ ] **Phase 9: News and bulletin board** - Staff publish news and notices that show and hide on time
- [ ] **Phase 10: Weekly bulletins** - Staff publish the weekly PDF, and visitors download it
- [ ] **Phase 11: Home and dashboard** - The home page and dashboard come together on real data
- [ ] **Phase 12: Launch** - The site is live, watched and recoverable

## Phase Details

### Phase 1: Core gates
**Goal**: An empty app on the approved stack passes every core check, and `main` is protected from the day the public repo exists.
**Depends on**: Nothing
**Requirements**: API-01, API-02, API-03, API-04, API-05, API-06, API-08, API-09, ROLE-08, WEB-01, WEB-02, WEB-03, CI-01, CI-04, CI-06, CI-07, CI-08, GATE-01, GATE-06, REPO-01, REPO-02, REPO-03, REPO-04, REPO-05, SUP-01, SUP-02, SUP-03, SUP-04, SUP-05, SUP-06, SUP-07, SAFE-01, SAFE-02, SAFE-03, TEST-01, TEST-02, TEST-03, TEST-04, TEST-05, TEST-06, TEST-08, CODE-01, CODE-02, SEC-01, SEC-03, SEC-04, SEC-08, HOST-01
**Success Criteria** (what must be TRUE):
  1. Every pull request to `main` runs `gate result` and `hygiene`. GitHub refuses the merge while either one is missing or failing.
  2. Trial pull requests prove that the checks work. Each of these fails: a planted fake secret, a license that is not allowed, a locked package that is too new and has no approval, a compiler warning, and test coverage below the limit.
  3. `/health` says whether the app and its database work, and reveals no versions or names. An endpoint with no declared policy fails a test and refuses access. A production error shows only a reference ID.
  4. With the server set to another time zone and a controlled clock, tests show that "today" still follows `Asia/Manila`. When two people save the same item, a test shows that the second save is refused with a clear message.
  5. The starter samples are gone. What remains is strict TypeScript in the agreed folders, on approved and locked packages, served only over HTTPS with a strict Content Security Policy. The host's limits and support's answers are recorded without server names.
**Plans:** 15/15 plans complete

Plans:
**Wave 1**
- [x] 01-01-PLAN.md: Commit guard: a secret or a private detail cannot be committed (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-PLAN.md: Pinned server build, default deny and a safe `/health` through every layer (wave 2)
- [x] 01-04-PLAN.md: Gate scripts for titles, coverage, client folders and workflows (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-03-PLAN.md: Age and license gates for npm and NuGet (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 01-05-PLAN.md: Banned calls, the parish clock and slice rules, each seen to fail (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 01-06-PLAN.md: Safe temporary test databases, first migration and real database health (wave 5)
- [x] 01-09-PLAN.md: Client in strict TypeScript on approved, locked packages, with tests (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 01-07-PLAN.md: Endpoint policy test, strict headers and HTTPS only (wave 6)
- [x] 01-10-PLAN.md: New tab icon and F5 in Visual Studio. Waits for the owner's yes to the icon (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 01-08-PLAN.md: Error answers with a reference ID, and save conflicts (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 01-15-PLAN.md: Log files that stay small and hold nothing private. Runs between plans 08 and 11 (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 01-11-PLAN.md: Built app in a browser, published app without the banned file, server coverage (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 01-12-PLAN.md: CI workflows, CODEOWNERS, PR template and planned GitHub settings (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 01-13-PLAN.md: Security and package records, full history scan. Waits for the owner to create the repo and answer (wave 11)

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 01-14-PLAN.md: First push, protected `main`, trial pull requests. Waits for the host's answers (wave 12)

**Research**: Already covered. It needs exact version checks, not more research.

**Owner questions before planning**: all answered on 2026-12-22, in D-37 to D-46.

**Waits for**:
- Owner: create the public GitHub repo (D-47). The ruleset, dependency review and push protection need it. The first push also needs the owner's instruction (SAFE-03).
- Host support: answered on 2026-12-23. See `phases/01-core-gates/01-HOST-QUESTIONS.md` (D-85).

**Notes**:
- The starter template in `OLMCP.Server` and `olmcp.client` is not committed. This phase replaces or converts it. The known gaps are in the Context section of `PROJECT.md`. Do not commit its `package-lock.json` as it stands: it holds packages that are too new.
- betterleaks is not installed on the owner's machine yet, and SAFE-01 needs it.
- The build, test, lint and license steps of CI-02 run from this phase. The full CI run is finished in the next one (D-123).
- The biggest risk here is endless gate work. Bring package approvals to the owner as one table.

### Phase 2: Extra gates
**Goal**: Every remaining check is on before the first phase that needs it, and each green `main` build leaves a package that is ready to deploy.
**Depends on**: Phase 1
**Requirements**: CI-02, CI-03, CI-05, CI-09, CI-10, CI-11, CI-12, GATE-02, GATE-03, GATE-04, GATE-05, TEST-07
**Success Criteria** (what must be TRUE):
  1. The merge script squash-merges a good pull request at the exact commit it checked. Tests show that it refuses each bad case: a check that failed, is missing or is still running, a branch that is out of date, or a box that is not ticked.
  2. A full pull request runs all ten CI steps, with Playwright against a SQL Server 2025 container. It fails when a size budget or a Lighthouse score is missed.
  3. A green `main` build produces one package named with its commit SHA. It holds the app, the web build and a safe-to-repeat migration script, and it has passed a secret scan.
  4. A draft pull request runs the fast mode, and a docs-only one runs the docs mode. Leaving draft starts the full mode.
  5. CodeQL and the ZAP baseline scan report on a pull request and every week. The weekly run covers every browser engine. Dependabot is set to group its updates and to wait 15 days, except for security fixes.
**Plans:** 36/36 plans complete

Plans:
**Wave 1**
- [x] 02-01-PLAN.md: Dependabot settings, the license and the readme, with one new repo setting (wave 1)
- [x] 02-02-PLAN.md: A steady time zone test, and a ban on the server's own time zone (wave 1)
- [x] 02-03-PLAN.md: One private fix with a test (wave 1)
- [x] 02-04-PLAN.md: A console message fails any client test, and no style file outside `src` (wave 1)
- [x] 02-05-PLAN.md: The mode of a run and its result, as two tested scripts (wave 1)
- [x] 02-06-PLAN.md: Check of the .NET runtime packs, and rulings with three digits (wave 1)
- [x] 02-07-PLAN.md: Size limits and Lighthouse limits, as two tested scripts (wave 1)
- [x] 02-08-PLAN.md: The migration script, its new part and the run-twice check (wave 1)
- [x] 02-09-PLAN.md: The package content check and the notices file (wave 1)
- [x] 02-10-PLAN.md: Workflow rules for images, local calls and the final jobs (wave 1)
- [x] 02-11-PLAN.md: The merge script's refusals (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-12-PLAN.md: The small early pull request, merged by the owner (wave 2)
- [x] 02-13-PLAN.md: Draft, docs and full mode in CI, and a job of its own for the browser tests (wave 2)
- [x] 02-14-PLAN.md: One script that counts the findings of ZAP and CodeQL (wave 2)
- [x] 02-15-PLAN.md: The merge script itself (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 02-16-PLAN.md: A safe way to change the rule on `main`, after Plan 12 has used the settings tool (wave 3)
- [x] 02-17-PLAN.md: A skipped test fails, and one second try is shown (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 02-18-PLAN.md: Size limits and runtime packs checked in CI (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 02-19-PLAN.md: Browser tests against SQL Server in CI (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 02-20-PLAN.md: The package that is ready to deploy (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 02-21-PLAN.md: The ZAP scan of the published app (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 02-22-PLAN.md: The weekly run in every browser (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 02-23-PLAN.md: Lighthouse, after the owner approves the package (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 02-24-PLAN.md: The first full run on GitHub, and trials that show each gate at work (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 02-25-PLAN.md: CodeQL, and ZAP details in the Security tab (wave 11)

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 02-28-PLAN.md: The CodeQL result becomes a required check, and made-up findings show the way of an accepted one (wave 12)

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 02-29-PLAN.md: The 12 CodeQL findings are fixed in the code (wave 13)
- [x] 02-32-PLAN.md: An accepted finding covers only what the owner approved (wave 13)
- [x] 02-35-PLAN.md: The scripts that start the app stop it on every signal (wave 13)

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 02-30-PLAN.md: Fresh checks and the shown title in the merge script (wave 14)
- [x] 02-33-PLAN.md: ZAP reports everything (wave 14)
- [x] 02-34-PLAN.md: Files that do not belong are refused in the package and at commit (wave 14)

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 02-31-PLAN.md: Whose commits, and which merge rules (wave 15)

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 02-36-PLAN.md: The console check, the health log and the outcome of every finding (wave 16)

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 02-26-PLAN.md: The real findings, and the owner's merge with the script (wave 17)

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 02-27-PLAN.md: The package, the rule, the docs mode, Dependabot and the weekly run, checked from `main` (wave 18)

**Research**: Already covered. It needs exact version checks, not more research.

**Owner questions before planning**:
- 18: answered, a short checklist for Dependabot pull requests (D-117)
- 19: answered, the middle of five runs blocks (D-120)
- 20: answered, decided in Phase 5 (D-128)

**Waits for**: nothing from outside.

**Notes**:
- Lighthouse has only an almost empty site to measure here. Its limits start to matter when the public pages arrive.
- Do not use `@lhci/cli`. Its licenses do not fit SUP-05.
- Early tasks: make `TheAppDoesNotStartWithoutTheParishTimeZone` steady (D-115), and fix the private finding of the last Phase 1 check (D-116). Its details are in the owner's private file, not in the repo.
- A skipped client or script test must fail CI (D-84). Today only skipped server tests do.
- The .NET runtime packs need a license, age and advisory check (D-90).
- Small tests to add (D-108): a CSS file outside `src` is refused, and a client test fails on any console message without setup in each file.
- Look at whether `TimeProvider.LocalTimeZone` must join the banned calls (D-108).

### Phase 3: Design system, shells and early deploy
**Goal**: Visitors and staff see the designed layouts on any screen, and the deploy is built and tested, ready for the host.
**Depends on**: Phase 2
**Requirements**: WEB-04, WEB-05, WEB-06, WEB-07, WEB-08, WEB-09, NET-01, NET-02, NET-04, LOAD-01, LOAD-03, LOAD-04, UI-01, UI-02, UI-03, A11Y-01, A11Y-02, A11Y-03, A11Y-04, A11Y-05, ADM-01, PUB-13, PUB-14, PUB-19
**Success Criteria** (what must be TRUE):
  1. The public and admin shells match the design on phone, tablet and desktop, from 320 to 1920 px, with no sideways scroll. The admin shell shows a sidebar on desktop, an icon strip on tablet and a header menu on phones.
  2. Every control in both shells works by keyboard, with the approved focus ring in view. A manual screen reader check is recorded, and axe finds no violations.
  3. An unknown address shows a "page not found" page in the public layout. Each public page that exists sends its own title, description and share image from the server.
  4. Loading states show skeletons that match the final layout. A link starts loading its page on hover, focus or touch. A test proves that the public bundle holds no admin code.
  5. The deploy workflow, its checks and the rules for files that must be kept are built and tested without a host. An app with no settings shows visitors only a "Coming soon" page, while the owner can open the unfinished site with a code. The first deploy itself is in Phase 6 (D-337).
**Plans:** 33/33 plans complete

Plans:
**Wave 1**
- [x] 03-01-PLAN.md: One address through every layer, "page not found" with status 404, and the home page on demand (wave 1)
- [x] 03-02-PLAN.md: The smaller memory mode, a `web.config` that hides the private folders, and the font exceptions (wave 1)
- [x] 03-03-PLAN.md: The fetch client with typed errors, and three lint rules (wave 1)
- [x] 03-04-PLAN.md: Find, download and check the stored package (wave 1)
- [x] 03-05-PLAN.md: The `production` environment in the settings script (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 03-06-PLAN.md: The lock is off in all present runs, and one helper for all browser tests (wave 2)
- [x] 03-07-PLAN.md: The size check knows the start files and finds admin code in public files (wave 2)
- [x] 03-08-PLAN.md: The approved packages, the design tokens and a check of the built stylesheet (wave 2)
- [x] 03-09-PLAN.md: The Web Deploy runner, the judge of the dry listing and the offline page (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 03-10-PLAN.md: Buttons, panel and skeleton parts (wave 3)
- [x] 03-11-PLAN.md: Logo mark, ridgeline, the arch drawing and the share picture (wave 3)
- [x] 03-12-PLAN.md: Focus after a page change, spoken messages, menus and screen ranges (wave 3)
- [x] 03-13-PLAN.md: The preview pass, its settings and the counter of wrong tries (wave 3)
- [x] 03-14-PLAN.md: The deploy script with its four actions and the health wait (wave 3)
- [x] 03-15-PLAN.md: The keep rules, proven with the real Web Deploy in CI (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 03-16-PLAN.md: "Not ready" and "page not found" pages, and the scroll place after a link and after Back (wave 4)
- [x] 03-17-PLAN.md: The deploy workflow and its checks (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 03-19-PLAN.md: Titles, descriptions and share cards of all addresses from the server (wave 5)
- [x] 03-34-PLAN.md: The load error, the 15 second limit and links that load early (wave 5)
- [x] 03-35-PLAN.md: The owner's yes or no for an early push, and the results of the checks on GitHub (wave 5, needs the owner)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 03-18-PLAN.md: The public header and footer (wave 6)
- [x] 03-20-PLAN.md: The admin layout with sidebar, strip and phone menu (wave 6)
- [x] 03-21-PLAN.md: The welcome area of the home page (wave 6)
- [x] 03-23-PLAN.md: The lock and the "Coming soon" page (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 03-22-PLAN.md: The bottom menu and the More sheet (wave 7)
- [x] 03-24-PLAN.md: All admin pages and the admin messages (wave 7)
- [x] 03-25-PLAN.md: The code page, and browser tests with the lock on (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 03-26-PLAN.md: Skeletons, the first load and the start message (wave 8)
- [x] 03-27-PLAN.md: Log lines that measure the host, and the command that makes a preview code (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 03-28-PLAN.md: Every screen at every size: width, targets, look and fonts (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 03-29-PLAN.md: axe and keyboard on every page (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 03-30-PLAN.md: The launch check for unfinished pages, and all limits checked again (wave 11)

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 03-31-PLAN.md: The owner looks at it, uses it by keyboard and listens to it (wave 12, needs the owner)

The reviews and the merge come after the last plan: `03-MERGE-STEPS.md` (D-316). The two deploy plans moved to Phase 6 (D-337).

**UI hint**: yes

**Research**: **Deeper research needed.** Host facts, and Web Deploy rules that keep needed files.

**Owner questions before planning**:
- 21 (part): React Router and TanStack Query. Answered: approved (D-260)
- 23: whether pictures of the design may be saved in the public repo. Answered: no (D-261)
- 24: keeping older deploy packages longer than 90 days (at the latest before phase 12)
- R3-IN-03 of Phase 2: when the first page is loaded on demand, do the files of the public home page count as part of its first load, for the size limit of TEST-07? Answered: yes (D-262)
- The 12 questions of the Phase 3 research. Answered: D-299 to D-310

**Waits for**:
- Owner: which data center the parish account is in. Answered: United States (D-264).
- Owner: UI contracts for the skeletons and the "page not found" page, because none has a design (D-25). Answered: approved (D-272 to D-298).

**Notes**:
- Commit one design contract first, with every token, size, label and layout rule, including the changes in D-07, D-09 and D-21.
- Files that the app writes, such as logs, sit inside the site folder. Visitors must be blocked from them.
- Eight requirements stay open after this phase: NET-01 until Phase 5 finishes it (D-310), NET-02 until the first real public and admin calls are proven separate (D-319), WEB-07 until all shared parts exist (D-312), LOAD-03 and LOAD-04 until the first page reads real data (D-392), A11Y-03 until there are saves, cancels and deletes (D-344), WEB-09 until the first email, and PUB-19 until the news posts of Phase 9 (D-397). LOAD-02 moved to Phase 7 (D-391). Their status in `REQUIREMENTS.md` is "Deferred", and the phase that finishes one sets it back to "Pending" first.

### Phase 4: Roles data, audit writer and email
**Goal**: The three things that sign-in depends on are in place: roles stored as data, a safe record of changes, and email that is ready to send.
**Depends on**: Phase 3
**Requirements**: ROLE-01, ROLE-02, ROLE-05, ROLE-14, AUDIT-01, AUDIT-03, AUDIT-04, MAIL-03, MAIL-04, MAIL-05, SEC-02, SEC-10
**Success Criteria** (what must be TRUE):
  1. The IT Admin and Parish Admin roles and the ten starting permissions are stored in the database. Tests show that the IT Admin always has every permission, and that no code decides access by role name, except to protect IT Admin accounts.
  2. A change and its audit entry are saved together or not at all, shown by a test that forces a failure. Audit entries never hold passwords, codes, tokens or access links. App logs never hold passwords, codes, tokens or full email addresses.
  3. Every email has a plain-text version, and tests on the PC show it with a fake mail server. The test email from the real host is in Phase 6 (D-338).
  4. A slow or failing mail server does not hold up the web request. A failed message is retried a limited number of times, then logged without its code, link or full address. Development and tests never send real email.
  5. The owner has approved a written threat model for sign-in.
**Plans**: 15/15 plans complete, built one at a time. All but the last can be built while the owner is away
Plans:
**Wave 1**
- [x] 04-01-PLAN.md: The two roles and the ten permissions in the database, and the list of permissions of a role (wave 1)
- [x] 04-02-PLAN.md: Code that asks for a role by name does not build (wave 1)
- [x] 04-03-PLAN.md: The app log never holds an address, a code, a long token or a link (wave 1)
- [x] 04-04-PLAN.md: The layouts and texts of all six emails, in two versions (wave 1, the owner looks at them at the end of the phase)
- [x] 04-05-PLAN.md: The tool script installs the test inbox, on the PC and in CI (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 04-06-PLAN.md: The audit table, and what an entry may keep (wave 2)
- [x] 04-07-PLAN.md: The mail settings, when the app may send, and safe links (wave 2)
- [x] 04-08-PLAN.md: Tests can start, read and stop the test inbox (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 04-09-PLAN.md: The table of waiting emails, saved together with the change (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 04-10-PLAN.md: A change without its audit entry is refused, and both are saved together or not at all (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 04-11-PLAN.md: Each waiting email is sent once, with a limited number of tries (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 04-12-PLAN.md: The limit for an hour, codes first, and old rows removed after 30 days (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 04-13-PLAN.md: The worker in the background, off in tests, and the checks of the phase so far (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 04-14-PLAN.md: The threat model (wave 8, the owner approves it before Phase 5 is planned)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 04-15-PLAN.md: The mail package and the real sender, proven with the test inbox (wave 9, the version is D-431)

**Research**: Start the threat model research here, because the sign-in phase depends on it.

**Owner questions before planning**: all answered on 2026-12-30: 22 (part, MailKit) in D-415, 29 in D-409 and 32 in D-403. All rulings of the discussion are D-403 to D-430, in `04-CONTEXT.md`.

**Notes**:
- Nothing signs in yet, so this phase proves the audit writer with tests. Real entries for sign-ins, lockouts and role changes follow in phases 5 and 6.
- This phase makes the layouts of all emails (D-422). Nobody reads replies, and the footer says so (D-427).
- First real data. Tests must show that every record type has a row version and that no date is stored as text (D-108).
- The step that compares a person's row version with the saved one is only in test code. It becomes one shared, named step with the first item that staff can edit, and the only exception to the write scan `TrackerWriteTests` (D-458).

### Phase 5: Sign-in
**Goal**: Staff can sign in safely with a password and a second step, stay signed in, and get back in when something goes wrong.
**Depends on**: Phase 4
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09, AUTH-10, AUTH-11, AUTH-12, AUTH-13, AUTH-14, AUTH-15, AUTH-16, AUTH-17, AUTH-18, AUTH-19, AUTH-20, AUTH-21, ACCT-01, ACCT-09, NET-03, UI-04, UI-05, UI-06, SEC-05, SEC-06, SEC-07, SEC-09
**Success Criteria** (what must be TRUE):
  1. A one-time setup step creates the first IT Admin, with no password in git, code or logs. That person signs in with a password and an emailed code, then must set up an authenticator app and recovery codes. No public sign-up exists.
  2. The authenticator app and recovery codes work while email is down. After 60 seconds a user can ask for a new emailed code, and the old code stops working.
  3. "Remember me" keeps a user signed in for 90 days with no new code, through app restarts and deploys. Without it, the session ends with the browser or after 12 hours. Two tabs that refresh together sign no one out. Reusing an old token after the 30-second grace time ends that whole session family.
  4. A user can reset a forgotten password with a single-use emailed link, which ends every other session, and can sign out of one device or all of them. Form errors show before a request is sent, and a test proves that client and server rules agree.
  5. Tests show the defenses hold. Five wrong tries lock the account for 15 minutes. No reply reveals whether an email address exists. A faked address header does not change a rate limit. Page scripts cannot read the sign-in cookies, and a request without anti-forgery protection is refused.
**Plans**: TBD
**UI hint**: yes

**Research**: **Deeper research needed.** Threat model details, token rotation, and reply timing that could reveal accounts.

**Owner questions before planning**:
- 21 (part): React Hook Form and the QR code package
- 25: where the sign-in keys live. The host is not there to test it, so the choice is checked on the first deploy in phase 6
- 20: a weekly check that changes the code on purpose to see if tests notice, for permissions, dates, sessions and special dates only (D-128)
- 26: how to stop the only IT Admin from being locked out for good
- 27: whether strangers' wrong tries may block a person on a browser they already use
- 28: recovery codes stored only as hashes, and authenticator keys encrypted
- 30: 10 minutes for the access cookie, and 10 minutes for "password asked recently"
- 31: how the first IT Admin is made

**Waits for**:
- Nothing from the host: forwarded headers stay untrusted (SEC-09, D-85). The first deploy in phase 6 shows whether there is a proxy.
- Owner: UI contracts for the sign-in, code, reset password and authenticator screens, because none has a design (D-25).

**Notes**:
- Do not use Identity's ready-made emailed code. It does not meet AUTH-03 to AUTH-05.
- With the first real API routes, ask the owner what a wrong method answers, 404 or 405 (D-104).
- With the rate limits, decide the last private finding of Phase 1 (D-101).
- Question 31's suggested answer sends "a normal invitation", but invitations arrive in phase 6 (ACCT-03). If the owner picks it, this phase must build the "set your password" link first.
- This is the riskiest phase. The research suggests this plan order: password and emailed code, sessions, reset and first IT Admin, then authenticator and recovery codes.

### Phase 6: Users, roles and audit screens
**Goal**: The app runs on the real host behind "Coming soon". The IT Admin decides who may do what, with no code change, and can see who did what.
**Depends on**: Phase 5
**Requirements**: ROLE-03, ROLE-04, ROLE-06, ROLE-07, ROLE-09, ROLE-10, ROLE-11, ROLE-12, ROLE-13, ACCT-02, ACCT-03, ACCT-04, ACCT-05, ACCT-06, ACCT-07, ACCT-08, USER-01, USER-02, USER-03, USER-04, AUDIT-02, ADM-02, API-07, MAIL-01, MAIL-02, DEP-01, DEP-02, DEP-03, DEP-04, DEP-05, DEP-06, DEP-07, DEP-08, DEP-09, DEP-11, DEP-12
**Success Criteria** (what must be TRUE):
  1. An admin invites a person by name, email and role. That person sets their own password through a single-use link that lasts 72 hours. The admin can resend or cancel the invitation.
  2. The IT Admin creates a custom role, chooses what it may do and assigns a user to it. That user's access and menu change on the next request, with no code change. A role that still has users cannot be deleted.
  3. A Parish Admin cannot change an IT Admin account or hand out more power than they have, even by calling the API directly. The last active IT Admin cannot be deactivated, deleted or moved to another role. One test checks every endpoint against every seeded role, an anonymous caller, and a custom role holding one permission at a time.
  4. An authorized admin can search users, see their status, and deactivate one, which ends all of that person's sessions at once. Every user can update their own details, and a new email address counts only after it is confirmed.
  5. Authorized staff can read the audit log page by page. No screen or staff endpoint can edit or delete an entry.
  6. The owner starts `deploy.yml` by hand with the SHA of a `main` build that passed. The app then answers `/health` on the real host with its database working. A second deploy leaves the files that must be kept in place. Visitors to the domain see only a "Coming soon" page, while the owner can open the unfinished site. This comes first in the phase (D-337).
  7. A test email sent from the real host reaches outside inboxes with a plain-text version, and passes SPF, DKIM and DMARC. The domain's older email records still work. It follows right after the first deploy (D-338).
**Plans**: 2 of them written, the rest TBD

Plans:
- [ ] 06-01-PLAN.md: What the first deploy needs, the settings on GitHub and the host, and the first deploy (needs the owner)
- [ ] 06-02-PLAN.md: The measurements of the host, and a second deploy that keeps the files (needs the owner)

**UI hint**: yes

**Research**: Standard patterns. A light pass is enough.

**Owner questions before planning**:
- B-40, B-45 and B-54 of the backlog: how the first deploy behaves

**Waits for**:
- Owner: buys the hosting (Basic, United States data center) and the domain before this phase starts (D-339).
- Owner: put the Web Deploy secrets in the `production` environment (DEP-05), and apply the migration script by hand (DEP-07).
- Host support: how the 256 MB is measured. Support offered no private folder, and an account cannot move to Asia (D-85).
- Owner: whether any parish mailbox on the domain lives with another provider, and which SPF, DKIM and DMARC records exist. Keep the answers out of git.
- Host support: the daily email limit, not answered. The known limits are 50 an hour and 10 recipients a message (D-85).
- Owner: a sending mailbox on the host's email service (MAIL-01).
- Owner: UI contracts for the users and roles, audit log, profile and accept invitation screens, because none has a design (D-25).

**Notes**:
- On the role screen, a change of the permissions alone also compares the version of the role (D-462, with D-458).
- Role changes ask for the password again (AUTH-17, built in phase 5).
- Every new endpoint from here on needs its entry in the ROLE-09 test.
- The order (D-337, D-338): the first deploy, the second deploy, the test email, a check of sign-in on the real host, then the screens. The two deploy plans were written before phases 4 and 5: bring them up to date first.
- On the first deploy, measure memory, idle time, the proxy, self-contained hosting, the database version, folders that survive a deploy, and the time to first byte from the Philippines. Phase 5 was built for the careful case, so compare its choices with the results. Record them without server names, and keep those names out of the public deploy log.
- The first deploy puts the unfinished site on the real domain, so the "Coming soon" page (D-36) must be on from that first deploy. Phase 12 turns it off at launch.

### Phase 7: Parish information, pages and uploads
**Goal**: Staff keep the parish's details, pages and photos correct, and visitors see each saved change.
**Depends on**: Phase 6
**Requirements**: INFO-01, INFO-02, INFO-03, INFO-04, INFO-05, INFO-06, INFO-07, INFO-08, IMG-01, IMG-02, IMG-03, IMG-04, PUB-10, PUB-12, PUB-15, PUB-16, PUB-17, PUB-18, PUB-20, NEWS-03, NEWS-04, LOAD-02
**Success Criteria** (what must be TRUE):
  1. A staff member edits the parish details in the Philippine address format, sees the preview change while typing, and saves. The change then appears on the public site, with working phone and email links. The page shows unsaved changes, and who last saved and when. Bracketed placeholders stay until the parish supplies the real values.
  2. In "Pages and Links", staff can edit Plan a Visit, About, Privacy, the four sacrament pages, Mass Intentions and Give, and visitors can read each one. The Facebook link shows only when staff have set it.
  3. Changing payment details on the Give page asks for the password again and emails the IT Admin. Visitors see the bank details, QR image and optional link that staff entered. The site never handles money.
  4. Staff upload a JPEG, PNG or WebP photo of up to 10 MB, and either describe it or mark it as decorative. Visitors get a resized copy with no location data. A file that is too large or is not a real photo is refused with a clear message.
  5. Staff can format text by keyboard and screen reader. Scripts and styles in the text do not survive a save. A page marked as Filipino is announced as Filipino.
**Plans**: TBD
**UI hint**: yes

**Research**: **Deeper research needed.** The editor under the strict security policy, and proof that Cloudinary removes location data from the original photo.

**Owner questions before planning**:
- 21 (part): Tiptap, the story editor
- 22 (part): HtmlSanitizer
- 33: who writes the Privacy page and answers privacy requests
- 34: rules for names of the sick and photos of children
- 35: what happens with photos over 25 megapixels
- 36: our own small Cloudinary client, or the official package
- 37: which address parts are optional

**Waits for**:
- Owner: a Cloudinary account, with PDF delivery turned on. Phase 10 needs the PDF part.
- Parish: a named person for privacy, and a standard notice from the diocese, before the Privacy page is written.
- Owner: UI contracts for "Pages and Links", the public information pages, and the phone layout of the parish information editor (D-25).

**Notes**:
- Never open a photo inside the app. One very large photo can need about 200 MB as raw pixels, and the plan allows 256 MB. Stream uploads and let Cloudinary resize.
- The editor and text cleaner built here are reused for news.
- LOAD-02 (D-391): a picture further down a page loads only when a visitor comes near it. Show it in a test on the first page that has one.

### Phase 8: Mass schedule
**Goal**: Visitors always see the right Mass times, holy days included, and staff can keep them right.
**Depends on**: Phase 6
**Requirements**: MASS-01, MASS-02, MASS-03, MASS-04, MASS-05, MASS-06, MASS-07, MASS-08, MASS-09, MASS-10, MASS-11, PUB-02, PUB-03, PUB-04, PUB-05, TEST-09
**Success Criteria** (what must be TRUE):
  1. The Next Mass bar shows the next visible Mass from now in Manila time, whether it is today, tomorrow or later. Tests cover the hours between midnight and 8 AM in Manila, and a server in another time zone.
  2. Staff can add, edit, delete, show and hide regular times for a set of days, including "first week of the month only". They can do the same for special times that cover one date or several days in a row. The counts always match the rows.
  3. For each special date, staff choose to add, replace all, drop only the ticked times, or show "No Mass today" with a note. Tests cover Christmas Day, Simbang Gabi and Good Friday. If every special time is hidden, the regular times return and staff see a warning.
  4. Visitors see the week as seven days on desktop and tablet, and as four tabs on phones. They can filter it by keyboard and open a full page of regular and special times. Hidden times never leave the public API.
  5. The 11 sample Mass times load in development and tests only. A check shows that production never loads them.
**Plans**: TBD
**UI hint**: yes

**Research**: **Deeper research needed.** The parish's real calendar and the date model. This is mostly questions for people, not web research.

**Owner questions before planning**:
- 38: the exact lists of Mass types, languages and places
- 39: whether the home page week shows real dates or a typical week
- 40: when "First Friday only" shows in the week
- 41: whether Next Mass includes chapels, and what shows once a Mass has started
- 42: midnight Mass and times that pass midnight
- 43: where Holy Week services show on phones
- 44: "Vigil Mass" or "Anticipated Mass"

**Waits for**:
- Parish office: the holy day list, fiesta date, chapels and Mass types. No public source is good enough. Ask early.
- Owner: UI contracts for the full schedule page and the phone layout of the schedule editor (D-25).

**Notes**:
- This phase is the core value and has the most special cases. Give it the most test effort.
- Design the date model again at the start. The one in the research has no dropped times and no date ranges (D-28, D-29).
- It needs no uploads, so it could swap places with phase 7 if one is waiting for outside facts. That is the owner's call.

### Phase 9: News and bulletin board
**Goal**: Staff publish news and notices, and visitors see only what is ready and still current.
**Depends on**: Phase 7
**Requirements**: NEWS-01, NEWS-02, NEWS-05, NEWS-06, BOARD-01, BOARD-02, BOARD-03, BOARD-04, PUB-06, PUB-07, PUB-08
**Success Criteria** (what must be TRUE):
  1. Staff can create, edit, search, publish and unpublish posts, and save drafts. Visitors see the newest published post as the lead story, a list of all news, and a page for each post. A post with no cover photo shows the default illustration.
  2. Visitors cannot reach a draft, or a post with a future publish date, through a page or the API. The future post appears by itself on its date in Manila time.
  3. Staff can create, edit, pin and delete notices. Visitors see only current notices, with pinned ones first.
  4. A notice stays up for the whole of its end date in Manila time, then hides by itself. An end date before the start date is refused.
**Plans**: TBD
**UI hint**: yes

**Research**: Standard patterns. A light pass is enough.

**Owner questions before planning**:
- 45: photos in drafts, which anyone with the exact address could open

**Waits for**:
- Owner: UI contracts for the news list, the post page and the phone layout of the news and bulletin board editor (D-25).

**Notes**:
- This phase completes parts of earlier requirements for news and notices: share details (PUB-19), the English or Filipino mark (INFO-08, PUB-20) and paging (API-07).
- The answer to question 34 (names and photos) also applies here.

### Phase 10: Weekly bulletins
**Goal**: Staff publish the weekly bulletin as a PDF, and visitors can download this week's and past ones.
**Depends on**: Phase 7
**Requirements**: BULL-01, BULL-02, BULL-03, BULL-04, PUB-09
**Success Criteria** (what must be TRUE):
  1. Staff can upload a bulletin PDF with its date and week label, then list, download, replace and delete bulletins.
  2. Staff mark one bulletin as current, and visitors download that PDF from the Weekly Bulletin panel on the home page.
  3. "Past bulletins" opens an archive where visitors can find and open older ones.
  4. A file that is not really a PDF, or is larger than 10 MB, is refused with a clear message, even when its name ends in `.pdf`.
**Plans**: TBD
**UI hint**: yes

**Research**: Standard patterns. A light pass is enough. Test the PDF page count early.

**Owner questions before planning**:
- 46: showing the file size beside "Download PDF"
- 47: how long past bulletins stay public, since they can hold names. Ask the parish.

**Waits for**:
- Owner: PDF delivery turned on in Cloudinary. The free plan blocks it by default.
- Parish: an answer to question 47.
- Owner: UI contracts for the bulletins screen and the public archive (D-25).

**Notes**:
- A replaced PDF must not keep showing the old file from a cache.

### Phase 11: Home and dashboard
**Goal**: Visitors find the next Mass and current news within seconds on the home page, and staff see at a glance what needs attention.
**Depends on**: Phase 7, Phase 8, Phase 9, Phase 10
**Requirements**: PUB-01, PUB-11, ADM-03, ADM-04, ADM-05
**Success Criteria** (what must be TRUE):
  1. The home page matches the design on desktop, tablet and phone, including the phone's bottom navigation. It passes the Definition of Done in section 16 of the design spec.
  2. Every link and button on the site goes somewhere real. Links that staff have not set are hidden, and the map image opens a map service.
  3. Each number on the dashboard equals the count on its management page, and changes when the data changes.
  4. "Needs attention" lists missing holy day times, notices about to end and unpublished drafts, all from real data. "Today on the site" shows the right date in Manila.
**Plans**: TBD
**UI hint**: yes

**Research**: Standard patterns. A light pass is enough.

**Owner questions before planning**:
- 48: which days "Needs attention" watches, and how early it warns

**Waits for**:
- Parish office: a check of the list of days in question 48.

**Notes**:
- Earlier phases build their own home page sections: parish information, schedule, news, notices and bulletin. This phase finishes the page as a whole.
- The dashboard and the public site must use the same rule for "today".

### Phase 12: Launch
**Goal**: The site is live, watched and recoverable, and each of those claims has been tested.
**Depends on**: Phase 11
**Requirements**: DEP-10, OPS-01, OPS-02, OPS-03, OPS-04, OPS-05, HOST-02, HOST-03, SEC-11
**Success Criteria** (what must be TRUE):
  1. The owner puts an earlier package back on the live site by following the written steps, and `/health` is good again.
  2. A database restore has been done once from the written steps, and its result is recorded.
  3. Under a load test, the app stays below 200 MB and runs within the plan's 256 MB.
  4. The daily job removes audit entries older than 2 years, and expired codes, links and sessions after 30 days. Running it twice does no harm, and a wrong key is refused. If it stops, nothing the public sees changes, and staff see a notice on the dashboard after 3 days.
  5. A ZAP scan signed in as staff is finished, and every finding has a recorded outcome.
**Plans**: TBD

**Research**: **Deeper research needed.** A load test that matches how the host measures memory.

**Owner questions before planning**:
- 24: keeping older deploy packages longer than 90 days (D-126). A rollback needs a package that still exists.

**Waits for**:
- Parish: the real parish details, giving details and photos that replace the bracketed placeholders.
- Host support: how the 256 MB is measured, already asked for in phase 3.
- Owner: the maintenance key, stored in a `main`-only environment (OPS-01).

**Notes**:
- GitHub turns off scheduled runs after 60 days with no repo activity. OPS-05 is there to notice this.
- Launch checklist: check that the weekly run of Phase 2 is still on, and decide how to notice when GitHub turns it off (D-142).
- Launch checklist: no page still says "This page is not ready yet." (D-248).
- The notice in OPS-05 is a small addition to a designed screen, so it needs the owner's approval first (WEB-05).

## Requirements That Reach Across Phases

Each requirement belongs to one phase. The ones below keep growing after that phase, or start before it. Plans must not count them as finished too early.

| Requirement | Belongs to | Also needs work in |
|---|---|---|
| CI-02 | 2 | 1: build, test, lint and license steps |
| API-03 | 1 | 4 to 11: each new feature folder |
| API-08 | 1 | 6 to 10: each item that staff can edit |
| API-09 | 1 | 4 to 10: each saved date |
| SEC-01 | 1 | Every phase: its own review and record |
| SEC-03 | 1 | 3: the admin pages. 5 to 11: each new page |
| PUB-14, PUB-19 | 3 | 7 to 11: each new public page. News posts in 9 |
| A11Y-03 | 3 | Every phase with save, cancel or delete |
| AUDIT-01 | 4 | 5: sign-ins and lockouts. 6: role changes. 7 to 10: content changes |
| ROLE-06 | 6 | 7 to 10: each new content area |
| AUTH-08, AUTH-12 | 5 | 6: email change and password change on the profile page |
| AUTH-17 | 5 | 6: role changes. 7: payment details |
| SEC-07 | 5 | 6: invitations and email change links |
| ROLE-09 | 6 | 7 to 12: each new endpoint |
| API-07 | 6 | 9: news. 10: bulletins |
| INFO-08, PUB-20 | 7 | 9: news posts and notices |
| TEST-09 | 8 | 9 and 10: any new sample content |
| PUB-11 | 11 | 3 to 10: add no dead links on the way |
| OPS-03 | 12 | 9: notices hide by query, not by the daily job |
| DEP-10 | 12 | 4 to 11: each migration stays compatible with the release before it |

## Progress

**Execution Order:**
Phases run in number order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Core gates | 15/15 | Complete    | 2026-12-24 |
| 2. Extra gates | 36/36 | Complete    | 2026-12-26 |
| 3. Design system, shells and early deploy | 33/33 | Complete    | 2026-12-30 |
| 4. Roles data, audit writer and email | 15/15 | Complete    | 2026-12-31 |
| 5. Sign-in | 0/TBD | Not started | - |
| 6. Users, roles and audit screens | 0/2 written | Not started | - |
| 7. Parish information, pages and uploads | 0/TBD | Not started | - |
| 8. Mass schedule | 0/TBD | Not started | - |
| 9. News and bulletin board | 0/TBD | Not started | - |
| 10. Weekly bulletins | 0/TBD | Not started | - |
| 11. Home and dashboard | 0/TBD | Not started | - |
| 12. Launch | 0/TBD | Not started | - |
