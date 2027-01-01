# Our Lady of Mt. Carmel Parish (OLMCP)

*Created: 2026-12-22T21:20:00-06:00 · Updated: 2026-12-31T19:24:51-06:00*

## What This Is

A web app for a Catholic parish in the Philippines, with two faces. The public site gives Mass times, news, the bulletin board, the weekly bulletin and contact details. The admin portal lets parish staff manage that content, users and roles without a developer.

## Core Value

A parishioner can find the next Mass and current parish news within seconds on a phone, and parish staff can keep that information correct without a developer.

## Sources and Authority

| Source | Decides |
|---|---|
| Rulings in this file (D-xx) | Everything they cover. The newest ruling wins |
| `OLMCP-PRD.md` | Requirements, with stable IDs such as `AUTH-01` |
| `design/OLMC-Parish-Design-Spec-for-GSD-Core.md` and `design/OLMC-Parish-Screens-v2.html` | How the designed screens look, read and behave |
| `design/React.ts File Structure.txt` | Frontend folders |

**The `design/` folder is not in git (D-13).** It exists only in the owner's main working folder. CI, fresh clones and separate git worktrees do not have it. So:

- Read it from the main working folder when planning.
- Copy every value a phase needs (tokens, copy, sizes, layout rules) into that phase's committed UI contract.
- No build, test or CI step may depend on a file in `design/`.

If the spec and the screens disagree, or something is missing, ask the owner. Do not guess.

## Users

| User | Needs |
|---|---|
| Parishioner or visitor (no account) | Mass times, news, notices, weekly bulletin, how to reach the parish |
| Parish Admin | Keep public content current; manage staff accounts, except IT Admins |
| IT Admin (the owner) | Everything: users, roles, permissions and content |
| Custom role user | Only what the IT Admin granted to that role |

## Requirements

The full wording is in `OLMCP-PRD.md`. The groups below are hypotheses until shipped.

### Validated

- ✓ The core checks, the empty app they run on, and a protected `main`: Phase 1.
- ✓ The merge script, the full CI, the CodeQL and ZAP scans, the weekly run and the deploy package: Phase 2. The two Monday timers ran and passed on 2026-12-28 (D-225, D-231).
- ✓ The design system, both page shells and the prepared deploy: Phase 3.
- ✓ The roles data, the audit writer, the email sending and the approved threat model: Phase 4. AUDIT-01 stays open until the staff actions of Phases 5 to 10 are recorded.

The exact IDs are ticked in `REQUIREMENTS.md`. The groups below stay active until all their IDs are done.

### Active

- [ ] Public site: home, schedule, news, bulletin board, bulletin archive, parish information (PUB-01 to PUB-14)
- [ ] Data-driven roles with default-deny access and protected IT Admin accounts (ROLE-01 to ROLE-12)
- [ ] Invitation-only accounts and profiles (ACCT-01 to ACCT-09)
- [ ] Two-step sign-in, sessions and password reset (AUTH-01 to AUTH-14, plus D-15 to D-18 and D-31)
- [ ] Reliable, safe email (MAIL-01 to MAIL-05)
- [ ] Admin shell and dashboard on real data (ADM-01 to ADM-05)
- [ ] Parish information editing with live preview (INFO-01 to INFO-05)
- [ ] "Pages and Links" admin page for the remaining public content (D-08), including Give and Mass Intentions (D-30, D-33)
- [ ] Mass schedule: regular, special, multi-day and first-week entries (MASS-01 to MASS-11)
- [ ] News and bulletin board (NEWS-01 to NEWS-05, BOARD-01 to BOARD-04)
- [ ] Weekly bulletin PDFs (BULL-01 to BULL-04)
- [ ] User and role management, and an append-only audit log (USER-01 to USER-04, AUDIT-01 to AUDIT-04)
- [ ] Frontend structure, one API client, skeletons, prefetch, responsive layout, WCAG 2.2 AA, images (WEB, NET, LOAD, UI, A11Y, IMG)
- [ ] .NET API in vertical slices with SQL Server (API-01 to API-09)
- [ ] Security, merge gate, CI, deploy, supply chain and hosting (SEC, GATE, CI, DEP, OPS, REPO, SUP, SAFE, HOST)
- [ ] Tests, coverage, budgets and clean code (TEST, CODE)

### Out of Scope

- Public sign-up: excluded by the owner
- Paid tools, services or licenses: excluded, beyond the hosting and the domain, which the owner buys before Phase 6 (D-339)
- Automatic deploys on merge: excluded by the owner
- Database migrations at app startup: excluded by the owner
- Online donation processing (the Give page only shows how to give, D-30), parishioner accounts, newsletters, comments, sacrament registration, native apps: never requested
- A translated site: v1 is in English (D-06). Staff may still write content in any language
- An embedded map: it shares visitor data and loosens the Content Security Policy (D-19)
- Staff-editable categories, Mass types and locations: fixed lists in v1 (D-22)

## Context

- **The parish is in the Philippines.** Its time zone is `Asia/Manila` (UTC+8), which has no daylight saving time. The build machine and the host may use other time zones, so "today" must never come from the server's own clock setting.
- **No live site exists and there is no fixed launch date.** The domain and the hosting are not bought yet (D-339). The domain name stays out of git.
- **Existing code is only the Visual Studio starter template:** `OLMCP.Server` (.NET 10 with the weather sample) and `olmcp.client` (React 19 and Vite 8). It is not committed yet. Phase 1 must deal with these gaps:
  - The client is JavaScript. WEB-01 requires strict TypeScript.
  - `Microsoft.AspNetCore.SpaProxy` uses the floating version `10.*-*`. SUP-03 forbids that.
  - There is no central package file and no NuGet lock file.
  - The template's npm packages, including `@vitejs/devtools`, have not been through the SUP-04 check.
  - The sample controller, page, styles and images must be removed.
- **Hosting is SmarterASP.NET Basic:** 256 MB of memory, one SQL Server database, 1 GB of database space, no scheduled tasks. There is no room for a staging database, so CI containers are the only rehearsal for migrations.
- **Tools on the owner's machine:** gitleaks, Docker and the GitHub CLI were found. betterleaks was not found and is needed for SAFE-01.
- **Email code strength:** NIST SP 800-63B-4 does not accept email as a second step. D-15 adds an authenticator app for that reason.

## Constraints

- **Tech stack**: .NET 10, ASP.NET Core controllers, EF Core, SQL Server 2025, React, strict TypeScript, Vite, Tailwind CSS, `lucide-react`, zod. No axios. Stated by the owner.
- **Design**: the design is a strict contract. Improvements are proposed first, never made silently.
- **Budget**: free only, beyond the hosting and the domain, which the owner buys before Phase 6 (D-339).
- **Licenses**: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC and 0BSD, plus the named exceptions in D-05. Never GPL, AGPL, SSPL or commercial.
- **Packages**: each exact version is checked and at least 15 days old, and the owner approves it before it is added. D-24 covers urgent fixes.
- **Memory**: under 200 MB under load, because Basic restarts apps at 256 MB.
- **Privacy**: the repo is public from day one. No secrets, real names, emails, server or database names, domain names or parish data in any tracked file.
- **SQL**: no inline SQL in application code. No new database triggers without the owner's approval.
- **Process**: test-driven, zero warnings, files staged by path, no push or merge to `main` without the owner's instruction.

## Approved Numbers

Approved by the owner on 2026-12-22 (D-14).

| ID | Setting | Value |
|---|---|---|
| P-01 | Invitation link lifetime | 72 hours |
| P-02 | Password reset link lifetime | 30 minutes |
| P-03 | Email change link lifetime | 24 hours |
| P-04 | Password length | **At least 8 characters** (the PRD proposed 12). Any characters allowed, common passwords refused, no forced expiry |
| P-05 | Lockout | 15 minutes after 5 wrong passwords or codes |
| P-06 | Sign-in rate limit | 10 attempts a minute for each address |
| P-07 | Emailed codes and links | 1 a minute and 5 an hour for each account |
| P-08 | Backend coverage | 90% of lines, 85% of branches |
| P-09 | Frontend coverage | 85% of lines, 80% of branches |
| P-10 | First-load JavaScript, compressed | Public 150 KB, admin 250 KB |
| P-11 | Lighthouse on mobile | Performance 90, accessibility 100, best practices 95, SEO 95 |
| P-12 | App memory under load | Under 200 MB |
| P-13 | Photo upload | 10 MB; JPEG, PNG or WebP |
| P-14 | Bulletin PDF upload | 10 MB. Check the storage service's own limit |
| P-15 | Session without "Remember me" | Ends when the browser closes, or after 12 hours |

## Key Decisions

All rulings were made by the owner on 2026-12-22, unless the ruling gives another date. D-28 to D-36 came after the research, and D-37 to D-51 came from the Phase 1 discussion, and D-52 to D-61 from the Phase 1 research and planning. "Research N" is the question number in `research/SUMMARY.md`. D-117 to D-137 came from the Phase 2 discussion, and D-138 to D-153 from its research and planning, and D-154 to D-243 from its execution. D-244 to D-271 came from the Phase 3 discussion, and D-403 to D-425 from the Phase 4 discussion. Its questions 21 to 48 are still open, except 23, 29, 32, the React Router and TanStack Query part of 21, and the Serilog and MailKit parts of 22, and are asked in the phase that needs them. All outcomes are pending.

| ID | Decision | Answers | Rationale |
|---|---|---|---|
| D-01 | Use gsd-core 1.25.0 although it is 10 days old | PRD 1.2 | One-time exception. A planning tool that never ships in the app |
| D-02 | Skip codebase mapping | - | Only the starter template exists |
| D-03 | Hosting is the Basic plan | Q-04 | What the owner has. P-12 applies |
| D-04 | The repo is public from the start | Q-02 | Every free GitHub check and protected deploy secret works |
| D-05 | License exceptions by name: `axe-core` and `@axe-core/playwright` (tests only), `lightningcss` (build only), Red Hat Display and Red Hat Text (shipped with their notice) | Q-03 | Needed by the required tools and design. All are free |
| D-06 | Time zone `Asia/Manila`. The site's own text is in English | Q-06, Q-24 | The parish is in the Philippines |
| D-07 | Focus ring is `#2446E0` on light surfaces and gold `#FFC857` on navy. Input border is `#7886A6` | Q-07 | The designed colors miss the 3:1 contrast that WCAG AA needs |
| D-08 | Add one admin destination, "Pages and Links", built from existing components | Q-08 | All public content must be editable |
| D-09 | Philippine address format: street, barangay, city or municipality, province, ZIP code. Phones accept +63 mobile and landline formats | - | Replaces the design's US "State and ZIP" field |
| D-10 | Each special date has a "replaces regular times" choice | Q-10 | Fits both Christmas Day (replace) and Simbang Gabi (add) |
| D-11 | A regular entry holds a set of days, plus an optional "first week of the month only" choice | Q-10 | Supports "Mon to Fri" and "First Friday only". It means the first time that weekday occurs in the month |
| D-12 | Bulletin PDFs are stored in Cloudinary, with PDF delivery turned on by the owner. The API client lives in `core/api/`, with separate `services/` for public and admin. Folders are followed exactly, sample items are examples only, and tests sit beside their files | Q-01, Q-11, Q-12 | One place for uploads, safe from deploys. Keeps admin code out of the public site |
| D-13 | Commit `.planning/` and the PRD. Keep `design/` out of git | Q-13 | Decisions stay recorded. The owner asked for the design folder to be ignored |
| D-14 | P-01 to P-15 are approved, with the password minimum changed to 8 | Section 13 | Owner's choice |
| D-15 | Add an authenticator app with recovery codes, required for IT Admins and optional for others | S-03, Q-16 | A stronger second step that also works when email is down |
| D-16 | "Send a new code" is available after 60 seconds, and a new code cancels the old one | Q-16 | Shared-hosting email can be slow |
| D-17 | "Remember me" lasts 90 days from sign-in, with no code while that session is valid. Signing out ends it. Role changes and other sensitive actions ask for the password again | Q-17 | Convenient, with a fixed end |
| D-18 | Sign-in is held in `HttpOnly` cookies on one shared origin | Q-18 | Scripts can never read them |
| D-19 | Plan a Visit, About, Privacy and the four sacraments are pages that staff edit. Give Online and Directions are web addresses that staff set, hidden while empty. The map is an image that links to a map service | Q-09 | No dead controls, no shared visitor data |
| D-20 | A Parish Admin may assign only roles with no more permissions than their own. IT Admins are visible to them but read-only. Each user has one role | Q-19 | Prevents handing out more power than one has |
| D-21 | The name shown everywhere is "Our Lady of Mt. Carmel", with "Parish" where the design has it | Q-15 | Approved change to the design's "Mount" |
| D-22 | Seed the 11 public Mass times in development only, with Saturday Confession shown. All counts come from data. Categories, Mass types and locations are fixed lists. A post with a future publish date stays hidden until that date | Q-20, Q-21, Q-22 | Removes the conflicts in the sample data |
| D-23 | Audit entries are kept for 2 years, then removed by the daily job. Staff can never delete them. Expired codes, links and sessions are removed after 30 days | Q-23 | Useful history that fits a 1 GB database |
| D-24 | A version younger than 15 days may be used if it fixes a known vulnerability and the owner approves that case | Q-25 | A known hole is worse than a new release |
| D-25 | Screens without a design get a UI contract in their phase, which the owner approves before building | Q-14 | Work can start now |
| D-26 | Suggestions approved: S-01, S-02 and S-04 to S-12 | Section 16 | S-09 means betterleaks also runs in CI, which changes CI-08 |
| D-27 | Commits in this repo use the owner's GitHub no-reply address | - | Keeps the personal address out of public history |
| D-28 | Extends D-10. For each special date staff choose: add, replace all, drop only the ticked regular times, or "No Mass today" with a note. "Replace all" also covers Confession and Adoration. If every special time is hidden, regular times return and staff are warned | Research 1 | Simbang Gabi can drop only some Masses, and Good Friday has none |
| D-29 | A special entry may cover several days in a row, with a first date and an optional last date | Research 2 | One entry for Simbang Gabi instead of nine |
| D-30 | Changes D-19. Give Online opens a "Give" page that staff edit: bank details, QR image and an optional outside link. Changing payment details asks for the password again and emails the IT Admin. The site never handles money | Research 6 | GCash and bank details have no web address |
| D-31 | Keep rotating tokens (AUTH-10), with a 30-second grace time | Research 5 | The owner's original requirement. The grace time protects people with two tabs open |
| D-32 | Staff mark news, notices and pages as English or Filipino. English is the default | Research 7 | WCAG AA needs it for screen readers |
| D-33 | Add a Facebook link, a second phone number and a "Mass Intentions" page with no form | Research 8 | Common on Philippine parish sites |
| D-34 | 12 phases: the PRD's order, with phases 1 and 3 each split in two, and the work moved as listed in `research/SUMMARY.md` | Research 3 and 4 | Smaller steps, and the early deploy becomes possible |
| D-35 | Each phase works on its own branch and merges only through a pull request | Research 9 | Fits the merge gate |
| D-36 | Until launch, visitors to the domain see only a "Coming soon" page, and search engines are told not to list the unfinished site. The owner can still open it to test. The 12-phase roadmap is approved | Roadmap review | The early deploy must not look like the real site |
| D-37 | Oxlint checks the client code, with TypeScript 7.0.2 | Research 10 | Fewest packages, and no new license exceptions |
| D-38 | License exceptions by name: `Microsoft.Data.SqlClient.SNI.runtime` and `Microsoft.Identity.Client.NativeInterop`. The second one stays out of the published app, and a Phase 1 test proves the app still connects without it | Research 11 | Free Microsoft terms. The second file may not be shared |
| D-39 | Use 10.0.16 for the whole Microsoft .NET package family, from 2026-12-23 | Research 12 | 10.0.15 has a known hole. No age exception is needed from that date |
| D-40 | Changes API-03. Server tests live in a separate test project whose folders mirror the features | Research 13 | Owner's choice |
| D-41 | The Phase 1 test and checking tools are approved at the exact versions listed in `phases/01-core-gates/01-CONTEXT.md` | Research 14 | All free and checked on 2026-12-22 |
| D-42 | The Phase 1 client packages are approved at the exact versions listed in the same file. `graceful-fs` is held at 4.2.11. The D-05 exception for `lightningcss` covers its platform packages | - | Three starter packages are too new |
| D-43 | betterleaks 1.10.1 now, version 2 later. The owner says yes again before it is installed | Research 15 | 2.0.3 is too new |
| D-44 | Remove the starter's devtools. Keep the client `.esproj` for Visual Studio only, outside CI. Pin `Microsoft.AspNetCore.SpaProxy` to 10.0.16 so F5 still starts both parts | Research 16 | Fewer packages, same way of working |
| D-45 | Security holes that are not fixed yet go in a private GitHub advisory. Public files say only how many are open | Research 17 | The repo is public |
| D-46 | `Serilog.AspNetCore` 10.0.0 is approved for log files | Research 22, Serilog part | .NET has no built-in file logger |
| D-47 | The owner creates the public GitHub repo. The first push still needs the owner's yes, after a scan of the full history | - | Copies of a public repo cannot be recalled |
| D-48 | Changes DEP-06. The app is always published standalone (self-contained) for `win-x64`. Each .NET security fix therefore needs a new build and a deploy by the owner | HOST-01 | The host's .NET version no longer matters |
| D-49 | Changes the timing of HOST-01. Planning goes ahead now. Support's answers on idle timeout, email limits and proxy addresses must be recorded before Phase 1 is done | HOST-01 | Nothing in Phase 1 runs on the host |
| D-50 | The development database is this project's own database on the owner's existing SQL Server 2025 LocalDB instance, which another project also uses. For automated tests, see D-52 | - | Owner's choice. No Docker needed for daily work, and no password |
| D-51 | The wording of the server error and save conflict messages is approved, as written in `phases/01-core-gates/01-CONTEXT.md` | API-05, API-08 | Owner approves all wording |
| D-52 | Changes D-41 and D-50. No Docker on the owner's PC. There, the server tests use temporary databases of their own on the same shared LocalDB instance as the development database. On GitHub's machines only, the tests may use a throwaway SQL Server 2025 container, with the image approved in D-41. `Testcontainers.MsSql` is off the approved list, because the same tests must also run without Docker | - | Owner's choice (2026-12-22). Nothing extra to run on the PC, and CI still tests on SQL Server 2025 |
| D-53 | GitHub Actions approved: `actions/checkout` v7.0.1, `actions/setup-dotnet` v6.1.0, `actions/setup-node` v7.2.0 and `actions/dependency-review-action` v5.0.1, each pinned to the commit listed in `phases/01-core-gates/01-RESEARCH.md`. `upload-artifact` is not approved | CI-08 | All by GitHub, MIT, at least 15 days old |
| D-54 | CI uses Node.js 24.24.0. The owner's PC stays on 24.21.0 until the owner updates it | - | Security release |
| D-55 | The D-38 connection test runs on the owner's PC and in a small Windows job on GitHub that uses the LocalDB already on that image. Confirm its SQL Server version on the first run | D-38 | A later package update cannot break the connection unseen |
| D-56 | `nuget-license` 4.0.20 replaces 4.0.19 now, as an urgent security fix under D-24 | D-24, D-41 | 4.0.19 bundles a library with a high-severity flaw. 4.0.20 was 11 days old on 2026-12-22 |
| D-57 | The secret check is proven with a trial pull request that holds a clearly fake value and stays public. The agent may skip the commit check for that one trial commit only, and for nothing else | - | Shows the real GitHub check failing |
| D-58 | HSTS starts at 1 day, with no subdomains and no preload. Raise it after launch, with the owner's yes | SEC-04 | Easy to undo |
| D-59 | Installs on the owner's PC approved: betterleaks 1.10.1 (this is the second yes that D-43 asks for) and the Chromium that Playwright 1.65.2 downloads | D-43 | Scans and browser tests run before a push |
| D-60 | License exception by name: `Microsoft.VisualStudio.JavaScript.Sdk` 1.0.6165494, used only by `olmcp.client.esproj`. It is free, but its Microsoft license is not open source and allows use only with Visual Studio or VS Code. Visual Studio on the PC only: never in CI, the server build or the published app | D-44, D-05 | The client stays visible as a project in Visual Studio |
| D-61 | Phase 1 creates a browser tab icon to replace the template's. The owner sees it and says yes before it is committed | - | Owner's choice |
| D-62 | The new browser tab icon is approved: a gold cross above a white mountain, in a navy circle (owner, 2026-12-23). It stays until the parish has its own | D-61 | Owner's choice |
| D-63 | The commit title check skips merge commits (owner, 2026-12-23). The pull request title and all other commits are still checked | B-6 | GitHub writes those titles, and a squash merge drops them |
| D-64 | `.npmrc` keeps `allow-remote=none`. Only the one command that rewrites the client lock file may turn it off, after the license, age and advisory checks pass (owner, 2026-12-23). The one use in Plan 01-09 is accepted | B-12 | Every install stays strict |
| D-65 | The GitHub settings tool keeps its extra checks: it never repeats or overwrites a rule, `--check` also fails on extras, and `gh` starts in a new empty folder (owner, 2026-12-23) | B-13 | No silent pass and no unasked change |
| D-66 | GitHub Actions may not create or approve pull requests. The settings tool sets this and checks it (owner, 2026-12-23) | B-14 | A later change shows up |
| D-67 | Development and the automated tests use another LocalDB instance of the owner than the one chosen for D-50 (owner, 2026-12-23). Its name stays out of git. All other limits of D-50 and D-52 stay | D-50, D-52 | Owner's choice |
| D-68 | The clean-up of test databases removes the record of a database that was never made, without asking (owner, 2026-12-23). Only when the record is clearly ours, its test run has finished, and the server confirms that there is no such database. In every other case the record stays. Nothing is dropped on this path | D-50, D-52 | Nothing is lost, and the owner is not asked about a database that is not there |
| D-69 | A test database that the clean-up may not remove is named by one skipped test, and the run still passes (owner, 2026-12-23). Any other skipped test still counts as a failure where a plan says so | D-50, D-52, D-68 | The owner sees it, and one leftover does not stop all work |
| D-70 | When a visitor follows a link from the parish site, the other site learns nothing about where they came from (`Referrer-Policy: no-referrer`) (owner, 2026-12-23) | SEC-03 | The most private choice, and nothing on the site needs more |
| D-71 | The endpoint test keeps a short, hand-written list of the access rules that an endpoint may name (owner, 2026-12-23). A new rule needs a line in that test | ROLE-08 | A new rule is a visible change, the same way as a new public route |
| D-72 | The short titles of error answers stay in the framework's standard words for now. The owner approves the wording of messages when the first real form is built (owner, 2026-12-23) | API-05, D-51 | No screen shows them yet |
| D-73 | Only a server error carries a reference. A missing page, a refused save and bad input carry none (owner, 2026-12-23) | API-05 | Every reference that staff receive can be found in the log |
| D-74 | The log keeps at most 200 characters of a request's address and method (owner, 2026-12-23) | SEC-08, D-46 | A visitor cannot fill the files with long requests |
| D-75 | The app writes its log to the console in Development only (owner, 2026-12-23) | D-46 | You see it while working, and the host collects nothing extra |
| D-76 | Of the database commands, only the failed ones are logged (owner, 2026-12-23) | D-46 | The files stay small and easy to read |
| D-77 | When the log files cannot be written, the app runs on and puts a note on its error output (owner, 2026-12-23) | D-46 | There is something to find |
| D-78 | Server coverage leaves out code marked as written by a tool. Migrations still count (owner, 2026-12-23) | TEST-06, D-14 | The number shows how well our own code is tested |
| D-79 | The published app test stays as it is, although each run leaves a small key file on the PC (owner, 2026-12-23) | D-38, D-48 | The files are harmless and can be removed later, on the owner's yes |
| D-80 | The nine open security findings on the safety checks: seven are fixed before Plan 12, two are accepted (owner, 2026-12-23) | D-45, SEC-01 | Done 2026-12-23: all seven are fixed, each with a check that was seen to fail first |
| D-81 | One line of sample code in the old research notes is reworded in the local history before the first push. A backup is kept outside the repo (owner, 2026-12-23) | SAFE-01, Plan 13 | A scanner takes the line for a password. It holds no secret. The scan keeps its full strength, and nothing is public yet. Done 2026-12-23: only that line differs, and both scanners pass |
| D-82 | One more open finding on the safety checks is fixed now (owner, 2026-12-23) | D-45, D-80, CI-08 | Done 2026-12-23: `hygiene` also refuses scanner settings files. The check was seen to fail first |
| D-83 | `hygiene` runs again when the title of a pull request is edited (owner, 2026-12-23) | CI-08 | The title becomes the commit title on `main`. Done 2026-12-23, first run on GitHub in Plan 14 |
| D-84 | From Phase 2 on, a skipped client or script test fails CI, like a skipped server test (owner, 2026-12-23) | TEST-06, Phase 2 | A skipped test cannot stay unnoticed |
| D-85 | Support's answers are recorded as given, and the app is built for the cautious case: it may stop when idle, forwarded headers are not trusted, and email stays within 50 an hour and 10 recipients a message. Phase 3 measures the rest on the first deploy. This meets D-49 (owner, 2026-12-23) | HOST-01, SEC-09, D-49 | Support was unclear on idle time and the proxy. The cautious case works either way |
| D-86 | The parish site has its own hosting account, separate from the owner's other site. Both use the Basic plan (owner, 2026-12-23) | D-03, HOST-01 | Facts seen on the other site are signs, not proof |
| D-87 | The commit hook and `hygiene` refuse every file that the secret scans cannot read, except `.png`, `.ico` and `.woff2` files (owner, 2026-12-23) | SAFE-01 | A secret in such a file would go unseen. Done 2026-12-23 |
| D-88 | Two trials of Plan 14 name `@types/react` 19.3.4 (too new, run by 2026-12-28) and `graceful-fs` 4.2.12 (license not allowed) in the lock file. npm's age and remote settings may be off only for the two commands that write those lock files, with nothing installed. This does not approve the packages (owner, 2026-12-23) | SUP-04, D-57 | The checks must be seen to refuse them |
| D-89 | License exceptions by name, for tests only and never handed out: the SQL Server container image (Microsoft terms) and FFmpeg from the Playwright download (LGPL-2.1) (owner, 2026-12-23) | D-05, D-41 | Both are free. Playwright's Windows helper is MIT and needs no exception |
| D-90 | Phase 2 adds a check for the .NET runtime packs that a self-contained publish brings in: license, age and advisories (owner, 2026-12-23) | SUP-04, D-48, Phase 2 | No lock file lists them, so today's checks miss them |
| D-91 | Publishing, each push scanned first: push `main` once, turn on the planned settings and the rule for `main`, push the Phase 1 branch, open its pull request and push to it until Phase 1 closes, and open six trial pull requests that are closed without merging. The merge stays the owner's (owner, 2026-12-23) | SAFE-03, D-47, GATE-01 | The checks run only on GitHub |
| D-92 | The new GitHub repo held one readme commit. The one push of `main` replaces it with a forced push. No other forced push is allowed (owner, 2026-12-23) | D-91, D-47 | Only a two-line readme is lost |
| D-93 | The project keeps SHA-1 commit ids. The first GitHub repo used SHA-256, so the owner deleted it and an empty one was made in its place. `main` is pushed normally, and no forced push is allowed. Replaces D-92 (owner, 2026-12-23) | D-91, D-92 | Git cannot push between the two formats, and SHA-1 works with all our tools |
| D-94 | GitHub's dependency review also allows `Microsoft.Identity.Client.NativeInterop`, already approved in D-38. A test keeps GitHub's list in step with `tools/gates/package-exceptions.json` (owner, 2026-12-23) | D-38, SUP-01, Plan 14 | GitHub cannot read its license. GitHub's list goes by name only, and our own check still allows only the exact version |
| D-95 | The low OpenSSF scores of `totalist`, `mrmime`, `estree-walker` and `@jridgewell/resolve-uri` are accepted. The warnings stay on (owner, 2026-12-23) | SUP-01, Plan 14 | A score rates how a project is run. The review found no known security hole, and a new low score still shows |
| D-96 | Anyone may read the API description, in Development only (owner, 2026-12-24) | B-3 | It works as the starter did, and the live site never has it |
| D-97 | A package's age counts in full days, to the second (owner, 2026-12-24) | B-4, SUP-02, D-39 | The stricter reading, and the wait is never more than one extra day |
| D-98 | The project's own scripts turn off Microsoft's usage reporting for their own run. No PC setting changes (owner, 2026-12-24) | B-5 | `tools/server-tests.mjs` does it by hand, and `ci.yml` on GitHub. A run from Visual Studio is not covered |
| D-99 | The repo gates and package gates stay stricter than the plans (owner, 2026-12-24) | B-7, B-8 | Each one closes a way around an approved rule |
| D-100 | A feature part may use shared code in its own area folder. Parts beside each other stay apart, and types placed directly in `Features` are reported (owner, 2026-12-24) | B-9, API-03 | The researched layout puts shared code there |
| D-101 | Five of the six private findings are fixed before the merge, and the sixth waits for the feature it belongs to (owner, 2026-12-24) | B-24, SAFE-01, D-45 | A fix is cheapest before the first feature |
| D-102 | Unit tests end in `.test`. A `.spec` file under `src` is refused (owner, 2026-12-24) | B-26 | Only `.test` files run there, and `.spec` stays for the browser tests |
| D-103 | When the database check fails, the log gets the kind of error and the SQL error number only (owner, 2026-12-24) | B-27 | It is the first thing needed when the database is down, and it reveals no name |
| D-104 | A missing file answers 404. What a wrong method answers is decided in the first feature phase (owner, 2026-12-24) | B-28 | Browsers and search engines understand 404 |
| D-105 | The heading and the tab title say Our Lady of Mt. Carmel Parish. The approved icon stays (owner, 2026-12-24) | B-29, D-21, D-62 | The design is the contract |
| D-106 | Three risks are accepted: a skipped local check, a package registry that is down, and the owner's account changing the rule on `main` (owner, 2026-12-24) | B-30, T-01-04, T-01-11, T-01-52 | Each is small, and the fix would cost more than it gives |
| D-107 | API-03, API-08, API-09, SEC-01 and SEC-03 are ticked with the rest of Phase 1, and later phases keep adding to them (owner, 2026-12-24) | B-31 | Their base is built and tested. `ROADMAP.md` lists the later phases |
| D-108 | The small missing tests go into the plans of Phase 2 and of the first phase with real data (owner, 2026-12-24) | B-32 | Nothing uses them yet |
| D-109 | Phase 1 is merged after B-24 is fixed and the owner has read both records (owner, 2026-12-24) | B-23, B-25 | The same pull request checks the fixes |
| D-110 | The private details check allows GitHub's own no-reply address, that one exact address only (owner, 2026-12-24) | B-33 | A merge on GitHub is recorded with it, and it says nothing about anyone |
| D-111 | The database check asks the database every time, gives up after three seconds and keeps the reason in the log. Fixed before the merge (owner, 2026-12-24) | B-35 | It could say ok for a database that had stopped answering |
| D-112 | The package record, the security review and the 18 judged rules of Phase 1 are read and accepted (owner, 2026-12-24) | B-25, B-34 | The last check that only the owner could do before the merge |
| D-113 | A session may merge pull request 1 for the owner, once its checks are green. This one merge only (owner, 2026-12-24) | B-23, D-91, D-109 | The owner had read the records and asked for it |
| D-114 | The private finding of the check after the merge is fixed first on the Phase 2 branch, then checked again, and then Phase 1 is closed. The fix reaches `main` with Phase 2 (owner, 2026-12-24) | D-45, D-111 | It is small, and the app is not online yet |
| D-115 | The server test that can fail on a busy PC is made steady early in Phase 2 (owner, 2026-12-24) | B-36 | A false alarm could block a merge |
| D-116 | The private finding of the last Phase 1 check is fixed early in Phase 2, with a test (owner, 2026-12-24) | B-37, D-45 | It is one line and a test |
| D-117 | A Dependabot pull request gets a short checklist from the owner, who ticks it. The merge script accepts that shorter list for these pull requests only (owner, 2026-12-24) | Phase 2 question 18, GATE-03 | The owner still approves each update |
| D-118 | The merge script shows the title, commit and check results, and merges only after the owner types the pull request number. There is no way to skip this (owner, 2026-12-24) | GATE-02, GATE-04 | A merge is always the owner's act |
| D-119 | The code gets the MIT license, with the owner's GitHub username in the copyright line. A readme note leaves out the parish's name, logo, photos and texts. The owner sees both texts first (owner, 2026-12-24) | CI-09 | CodeQL is free only for code under an open source license |
| D-120 | Lighthouse runs five times, and the middle performance score must be at least 90 (owner, 2026-12-24) | Phase 2 question 19, TEST-07 | One slow run cannot block good work |
| D-121 | Every ZAP and CodeQL finding blocks a merge. A harmless one goes on a list with a reason, after the owner says yes (owner, 2026-12-24) | CI-09, CI-10 | It matches the zero warnings rule |
| D-122 | Details of ZAP and CodeQL findings go to GitHub's Security tab, and the public log shows only the count. If the public can see the alerts there, the owner is asked again (owner, 2026-12-24) | D-45, CI-09, CI-10 | The repo is public |
| D-123 | The CI jobs stay side by side and together run all ten steps. Changes the wording of CI-02 (owner, 2026-12-24) | CI-02 | Less waiting, and every failure shows at once |
| D-124 | A draft skips only Playwright, Lighthouse, ZAP, CodeQL and the Windows job. It never counts as a pass for merging (owner, 2026-12-24) | CI-05 | Real mistakes show early |
| D-125 | A pull request is docs-only when every changed file ends in `.md`. Secret scans and the title check still run, and it may be merged (owner, 2026-12-24) | CI-05 | No settings file or script can slip through |
| D-126 | Deploy packages are kept for 90 days. Keeping some longer is decided in the launch phase (owner, 2026-12-24) | CI-03 | Nothing is live yet |
| D-127 | CI shows the new part of the database script on the run page of the pull request. The owner reads it there, and the merge is the approval (owner, 2026-12-24) | CI-03 | It is seen while it is easy to change |
| D-128 | A check that changes the code on purpose is decided in Phase 5, only for permissions, dates, sessions and special dates (owner, 2026-12-24) | Phase 2 question 20 | Almost none of that code exists yet |
| D-129 | The weekly run starts early on Monday, about 04:00 US Central time. GitHub's own email tells of a failure, and no public issue is opened (owner, 2026-12-24) | CI-11 | Nothing extra to build or to show |
| D-130 | Only collaborators may open pull requests. The setting is turned on early in Phase 2, then Dependabot is tested. If it is blocked, the owner decides (owner, 2026-12-24) | CI-12, REPO-03 | The owner does not want pull requests from others |
| D-131 | A browser test that fails is tried once more in CI. If it then passes, the merge is allowed, the run page names the test and it is recorded (owner, 2026-12-24) | TEST-07, CI-02 | Less waiting for chance failures |
| D-132 | The merge script accepts checks that passed at most 7 days ago (owner, 2026-12-24) | GATE-03 | New package holes are published all the time |
| D-133 | `lighthouse` 13.8.0 is approved, from 2026-12-24 22:02 UTC (owner, 2026-12-24) | SUP-04, TEST-07 | Apache-2.0. 13.7.0 has a known hole |
| D-134 | `actions/upload-artifact` v7.0.2 is approved. Changes D-53 (owner, 2026-12-24) | SUP-04, CI-03 | MIT, by GitHub |
| D-135 | The ZAP 2.17.1 image is approved, with a license exception by name: CI only, never handed out (owner, 2026-12-24) | SUP-04, CI-10, D-05 | ZAP is Apache-2.0. The image also holds GPL programs and Webswing, a commercial product that is not used |
| D-136 | `github/codeql-action` v4.39.7 is approved from 2026-12-29 18:03 UTC, once the license file is on GitHub. License exception by name for the CodeQL program: CI only (owner, 2026-12-24) | SUP-04, CI-09, D-05 | Older versions have a known hole. The program has GitHub's own terms |
| D-137 | License exception by name: the Firefox and WebKit browsers of Playwright, for weekly tests on GitHub's machines only, never handed out (owner, 2026-12-24) | CI-11, D-05, D-89 | Free. WebKit is the engine of Safari |
| D-138 | The public may see the notes that CodeQL puts on a pull request. Findings in `main` and the full alert list stay private. Adds to D-122 (owner, 2026-12-24) | D-122, CI-09 | They cover only new, unmerged code that is public anyway |
| D-139 | The rule on `main` also requires the CodeQL result. The settings tool gets one tested step that shows the old and the new rule and asks the owner before it changes it. Adds to D-65 (owner, 2026-12-24) | D-65, CI-09 | A merge on GitHub's own page cannot skip CodeQL |
| D-140 | Phase 2 has a small early merge: the license, the readme, the Dependabot settings and the setting of D-130. The rest follows in a second pull request. The owner still approves the texts and each merge (owner, 2026-12-24) | D-35, D-119, D-130 | The weekly run, Dependabot and the package work only from `main` |
| D-141 | For D-136, the license is on GitHub when it is on `main` (owner, 2026-12-24) | D-136, D-119 | GitHub shows a repo's license from there |
| D-142 | GitHub turns off the weekly run after 60 days with no activity. This is accepted, and a line on the launch checklist covers it (owner, 2026-12-24) | CI-11, D-129 | There is activity every week during the build |
| D-143 | The three boxes for a Dependabot pull request read: Versions checked, Licenses are fine, I approve (owner, 2026-12-24) | D-117, GATE-03 | Short to type, and the script looks for these exact words |
| D-144 | Two short SQL statements are allowed in `tools/gates/apply-migrations.mjs`, and nowhere else: one makes the empty test database, one lists the applied migrations. The tool runs only on GitHub's test machines and is never deployed (owner, 2026-12-24) | CI-03, D-126 | It proves that the migration script can run twice safely |
| D-145 | Phase 2 adds a site description, "Mass times, parish news, the weekly bulletin and contact details of Our Lady of Mt. Carmel Parish.", and a `robots.txt` that allows everything for now. Phase 3 hides the site from search engines until launch (owner, 2026-12-24) | TEST-07, D-36, D-120 | Without both, the search score limit of 95 cannot be met |
| D-146 | The early pull request of D-140 uses a small separate branch from `main` that holds only the early commits (owner, 2026-12-24) | D-140 | The pull request stays small and no history is rewritten |
| D-147 | One trial pull request may run Firefox and WebKit once before the first weekly run. It is closed without merging. Adds to D-137 (owner, 2026-12-24) | D-137, CI-11 | Problems show before the work is on `main` |
| D-148 | An accepted CodeQL finding is also dismissed in GitHub's Security tab, with the ruling number, after the owner's yes. The merge script stays strict. A trial pull request first tests that GitHub's own check then turns green. If it stays red, the owner is asked again (owner, 2026-12-24) | D-121, GATE-03, CI-09 | The merge rules are not loosened |
| D-149 | The ZAP job may write security findings, and nothing else, while it runs the pull request's code and the ZAP image. The key is not kept on disk and is not passed to ZAP. The rest risk is accepted: bad code might add or change findings (owner, 2026-12-24) | D-122, CI-10 | Without it the details do not reach the Security tab |
| D-150 | Accessibility, best practices and search must reach their limits in every one of the five Lighthouse runs. Only performance uses the middle score (owner, 2026-12-24) | D-120, TEST-07 | These scores hardly change between runs |
| D-151 | In the size limits, 1 KB is 1000 bytes (owner, 2026-12-24) | TEST-07 | The stricter reading |
| D-152 | On a Dependabot pull request, the three ticked lines of D-143 must be the first three lines of the text that are not empty, in the fixed order (owner, 2026-12-24) | D-117, D-143, GATE-03 | Text from another project can never count as approval |
| D-153 | The CodeQL job may write security findings, and nothing else, while it runs the pull request's code (the package restore and the counting script). The limits and the accepted rest risk are those of D-149 (owner, 2026-12-24) | D-149, CI-09 | Scanning twice would take about twice as long |
| D-154 | In the readme, "Only the owner opens pull requests." becomes "Pull requests from others are not accepted." With that change the texts of the license and the readme are approved, and both may be committed to the phase branch (owner, 2026-12-24) | D-119, D-130 | Dependabot opens pull requests too, so the old sentence was not true |
| D-155 | Plan 02-12 may send the planned repo settings to GitHub with `repo-settings.mjs --apply`. The only change is that only collaborators open pull requests. The rule on `main` stays as it is (owner, 2026-12-24) | D-130 | The setting must be on before Dependabot starts |
| D-156 | Plan 02-12 may push the branch `chore/license-and-dependabot`, open its pull request to `main`, and push fixes to it until its checks pass. Nothing else is pushed, and the owner merges it (owner, 2026-12-24) | D-140, D-146 | The early merge of D-140 needs it |
| D-157 | No publish holds `appsettings.Development.json`. One setting in `OLMCP.Server.csproj` keeps it out, also when someone publishes by hand (owner, 2026-12-24) | CI-03, 02-09 | The package can be downloaded by anyone signed in to GitHub |
| D-158 | `notices.mjs` also reads a short fixed list of packages from `node_modules`: Tailwind CSS and Vite. A test holds the list (owner, 2026-12-24) | D-05, D-90, 02-09, 02-18 | Parts of both ship, and the build list does not name them |
| D-159 | Three rules of the package step: only `migrations.sql` may be in the `database` folder, `licenses.json` is refused in `app/wwwroot`, and the notices fail when no .NET runtime pack is listed (owner, 2026-12-24) | CI-03, 02-09, 02-18 | A backup or a build list must not slip into the package |
| D-160 | Four things built in Phase 2 stay as they are: `console.createTask` and `console.timeStamp` are not watched, ignored submodules count as changes, the runtime pack check keeps its stricter rules, and the sample `CREATE TABLE` text stays in a test (owner, 2026-12-24) | D-90, D-125, D-144, 02-04 to 02-08 | The stricter rules refuse more, and the sample text never runs |
| D-161 | These stricter rules stay: the short list of allowed docker commands, the extra rules of the merge check, and the merge script showing a pull request without a terminal before it stops (owner, 2026-12-24) | D-118, D-135, 02-10, 02-11, 02-15 | None of them lets a session merge |
| D-162 | The workflow gate reads `podman` and `nerdctl` like docker. It refuses risky `options`, `ports` and `volumes` of containers and services, and today's health check options stay allowed. The options of `zap-baseline.py`, such as `--hook`, are left to the content test of plan 02-21 (owner, 2026-12-24) | D-135, 02-10 | Closes ways around the docker rule |
| D-163 | `apply-migrations.mjs` also compares the applied migrations with those in the project folder (owner, 2026-12-24) | CI-03, 02-08 | A missing migration shows at once |
| D-164 | The size check also counts scripts that `index.html` loads by itself. The score check ends with 2 when a Lighthouse report is not a mobile run (owner, 2026-12-24) | TEST-07, 02-07 | Both gaps could hide a slow page |
| D-165 | The merge check counts only real checkboxes, not ticks in a code block. Titles are also shown with direction marks and invisible characters escaped. The merge is refused when the title changed at the second read (owner, 2026-12-24) | D-118, 02-11, 02-15 | What the owner reads is what gets merged |
| D-166 | The findings check ends with 2 when a ZAP report names no site, and when a CodeQL report says its run did not succeed. An accepted ZAP entry is refused when its rule is not a number or its path does not start with `/` (owner, 2026-12-24) | D-121, D-122, 02-14 | A scan that did not work must not look clean |
| D-167 | Flaky browser tests are named on the run page also when another test failed. The client check fails on an empty `describe.todo` group. The script check fails and names a test file with no test (owner, 2026-12-24) | D-84, D-131, 02-17 | No test drops out unseen |
| D-168 | An `.editorconfig` sets LF for C# files and leaves the migrations alone, with the text in `02-13-SUMMARY.md`. The template test step of `hygiene.yml` also runs `tools/merge/merge-rules.test.mjs` (owner, 2026-12-24) | 02-11, 02-13 | The format check then works on Windows too |
| D-169 | The database password stays out of `TestResults/playwright.json`. `playwright.config.ts` sets it through `process.env` (owner, 2026-12-24) | 02-19 | A report must not hold a password |
| D-170 | The notices also name Rolldown, from the fixed list, and es-module-shims, whose notice is kept as a text file in `tools/gates/license-texts` (owner, 2026-12-24) | D-157 to D-159, 02-20, 02-27 | Small MIT pieces of both are in the script that ships |
| D-171 | The package is uploaded only from `main`: the condition also checks `github.ref` (owner, 2026-12-24) | D-134, 02-20, 02-27 | No other branch can make a package |
| D-172 | `lighthouse` 13.8.0 may be installed for development, with the 68 lock file entries of the check of 2026-12-24 (owner, 2026-12-24) | D-133, 02-23 | Free, licenses that fit, no known hole and no install script |
| D-173 | The ZAP job fails when the app stops before the scan does: `with-app.mjs` ends with 70 (owner, 2026-12-24) | 02-21 | A scan of a stopped app proves nothing |
| D-174 | The certificate step of `with-app.mjs` stays as it is: it makes a developer certificate when there is none (owner, 2026-12-24) | 02-21 | It works today |
| D-175 | The workflow gate refuses `entrypoint` and `command` on containers and services (owner, 2026-12-24) | D-135, D-162 | They start another program in an approved image |
| D-176 | The workflow gate refuses every line break in the `options` of a container (owner, 2026-12-24) | D-162 | A simpler rule, and no workflow of ours needs one |
| D-177 | A CodeQL report that does not say whether its run succeeded: look at the first real report in plan 02-25. If real reports always say it, a missing answer ends with 2. Until then it is counted as today (owner, 2026-12-24) | D-166, 02-25 | If CodeQL never writes it, a rule now would break every scan |
| D-178 | An open box inside a code block still stops the merge (owner, 2026-12-24) | D-165 | The stricter side, and easy to fix |
| D-179 | The findings check ends with 2 when a ZAP report has a site without a name (owner, 2026-12-24) | D-166 | A missing name means a broken report |
| D-180 | The merge check also finds an open box after a lone carriage return (owner, 2026-12-24) | D-165 | No open box goes unseen |
| D-181 | The script test check fails and names a test file that did not come to its end (owner, 2026-12-24) | D-167, D-169 | Lost tests must never look like a pass |
| D-182 | Pull request 8 was merged by the session on the owner's word, "merge pr8". The owner had not ticked the seven boxes, and nobody else did. This was for that pull request only (owner, 2026-12-24) | D-118, D-140, Plan 02-12 | The plan had the owner tick the boxes and merge on GitHub. D-118 stays as it is |
| D-183 | For Plan 24 only: the session may push the phase branch and open its pull request, first as a draft and then ready, may push fixes to it until every job is green but for ZAP and the package job that waits for it, and may open the six trial pull requests, which are closed without a merge and their branches deleted (owner, 2026-12-24) | Plan 02-24, Task 1 | The jobs can only be proven on GitHub. No merge is part of this |
| D-184 | `--update-rule` also refuses a planned rule that drops a protection or changes which branch the rule covers (owner, 2026-12-24) | Plans 02-16 and 02-27 | A typed yes must not loosen the rule by mistake |
| D-185 | Dependabot stays as it is for .NET packages. When such an update fails because of the lock file of the test project, the session makes the update on a branch of its own, and only when the owner asks (owner, 2026-12-24) | D-130, Plan 02-12 | A known limit of Dependabot, and no gate is loosened for it |
| D-186 | The notices also name esbuild (owner, 2026-12-24) | D-170 | One shipped line very likely comes from it |
| D-187 | The notices show version 0.12.2 for es-module-shims (owner, 2026-12-24) | D-170 | The last version before Vite took the code |
| D-188 | A test stops every new Rolldown version until its helper was read again (owner, 2026-12-24) | D-170 | The credits can not become wrong unseen |
| D-189 | A scan runs to its own end when the app stops, and then fails with 70 (owner, 2026-12-24) | D-173 | Stopping a Docker scan safely needs more code, for a rare case |
| D-190 | `--update-rule` keeps showing a looser setting inside a protection, and changes it only on a typed yes (owner, 2026-12-25) | D-184 | The owner sees every change before the yes |
| D-191 | `zizmor` skips its rule `self-repository` for the two lines that call our own workflow files, in `ci.yml` and `weekly.yml`, until `actionlint` can read the new form. No other line and no other rule is skipped (owner, 2026-12-25) | Plan 02-24 | The two checkers disagree, and both forms use the file of the same commit |
| D-192 | The private details check accepts the public support address of GitHub, that exact address only (owner, 2026-12-25) | Plan 02-24 | Dependabot signs its commits with it. Every other address is still a finding |
| D-193 | The low OpenSSF scores of `ansi-colors`, `atomically`, `debug`, `enquirer`, `escalade`, `get-caller-file` and `image-ssim` are accepted. The warnings stay on. Adds to D-95 (owner, 2026-12-25) | D-95, Plan 02-24 | They come with `lighthouse`, a development tool. The check of 2026-12-25 found no known security hole, and a new low score still shows |
| D-194 | The Firefox phone view stays without `isMobile` (owner, 2026-12-25) | CI-11, Plan 02-24 | All 11 tests pass as it is |
| D-195 | The private fix of D-116 goes to GitHub with the Phase 2 pull request (owner, 2026-12-25) | D-116, Plan 02-03 | The app is not online yet |
| D-196 | The private fix is finished in Phase 2, not put off to Phase 3. It goes to the Phase 2 pull request (owner, 2026-12-25) | D-116, D-195 | The first version failed a check on GitHub |
| D-197 | `github/codeql-action` v4.39.7 and the CodeQL program in it may be used now, before they are 15 days old. An exception for these packages only (owner, 2026-12-25) | D-24, D-136, SUP-04 | The version fixes a known hole, GHSA-r4rr-x8p7-qv2x |
| D-198 | The CodeQL scan stops at once when debug logging is on (owner, 2026-12-25) | D-122, CI-09 | In that mode the action offers its full results as a download that anyone signed in to GitHub can get |
| D-199 | For Plan 28 only: the session may push the branches `trial/zap` and `trial/codeql`, with the commits that are not on GitHub yet and the follow-up commits of the trials, and open their two pull requests. Both are closed without a merge and the branches deleted. Dismissing an alert needs its own yes (owner, 2026-12-25) | Plan 02-28, D-122, D-138, D-148 | It can only be seen on GitHub that findings block and stay private |
| D-200 | The CodeQL scan always looks at the whole code and reports everything, also on a pull request. It does not limit itself to the changed lines. On the branch `trial/codeql` only, the scan is limited to the planted file, and that change may be pushed there (owner, 2026-12-25) | D-121, D-122, CI-09, Plan 02-28 | GitHub sends no changes for many files of a large pull request. The action then drops their findings, and some rules skip those files. A CodeQL finding on a changed line can show as a public note |
| D-201 | For Plan 28 only: the session may dismiss the two made-up alerts of the trials on GitHub, number 2 of CodeQL and number 1 of ZAP, with the reason "used in tests" and only this ruling number as the comment, and close the public CodeQL note on trial 2. No other alert (owner, 2026-12-25) | D-199, D-148, Plan 02-28 | It shows how an accepted finding gets past the check of GitHub |
| D-202 | The Phase 2 branch is pushed now, and its later fixes until all checks are green. The code review and the security check run at the same time. Accepting a finding, dismissing an alert and the merge each still need their own yes (owner, 2026-12-25) | D-121, D-122, D-138, Plan 02-26 | All findings are seen together and fixed in one round. Real CodeQL findings may show as public notes |
| D-203 | The 12 CodeQL findings of the first full run are fixed in the code. None is accepted. If CodeQL still reports one after the fix, the owner is asked again (owner, 2026-12-25) | D-121, D-202, Plan 02-26 | All are in our own scripts and tests, not in the website. A fix needs no exception |
| D-204 | Three ZAP warnings are accepted, but only after D-205 is built. The public reasons are: HTTPS header (rule 10035, all pages): "The scan uses a local address, where .NET leaves this header out. Tests prove that a real address gets it." Caching advice (rule 10015, only the home page and `/robots.txt`): "Both are public and hold nothing private. Browsers must ask for a fresh copy each time." Modern web application (rule 10109, only the home page): "This only says that the page uses JavaScript." (owner, 2026-12-25) | D-121, D-122, D-205, Plan 02-26 | They are a false alarm of the local address, general advice and a remark |
| D-205 | ZAP reports every example of every rule, without a limit. An accepted ZAP finding covers only the exact warning that the owner approved, not another warning of the same rule. The check also confirms that the report is about our site (owner, 2026-12-25) | D-121, D-200 | An accepted finding must never hide a new one |
| D-206 | An accepted CodeQL finding is tied to its exact place in the code. When that code moves, the owner may have to confirm it again (owner, 2026-12-25) | D-121, D-148 | A new finding in the same file must not pass as the accepted one |
| D-207 | The package check refuses private key files, database files and backups, archives, source maps and similar files that do not belong in a deploy. Private key files are refused at commit too, also by the ignore list (owner, 2026-12-25) | Plan 02-09 | A wrong file in the package or the repo cannot be called back |
| D-208 | The 7-day limit of D-132 counts for every check in the runs that the merge needs, not only for the last check (owner, 2026-12-25) | D-132 | Running only the last check again must not make old results look new |
| D-209 | The merge script always merges under the title that it showed to the owner, and leaves out the separate commit messages (owner, 2026-12-25) | D-131 | What lands on `main` is what the owner saw |
| D-210 | The merge script looks for commits of someone else in a Dependabot pull request in a way that a changed author email cannot fool, and also when there are more commits than GitHub lists. If it finds one, or cannot tell, the full seven boxes are needed (owner, 2026-12-25) | D-152 | The three short lines are only for pure Dependabot updates |
| D-211 | The merge script refuses when the merge rules on the checked-out branch differ from the ones on `main`. The only exception is the Phase 2 pull request, because `main` does not have the script yet (owner, 2026-12-25) | D-131, D-148 | A branch must not change the rules that judge it |
| D-212 | One step is enough for an accepted finding that the check of GitHub does not block: the entry in the list, with its own ruling. That is so for ZAP findings, and by our reading for CodeQL findings of medium or lower severity (owner, 2026-12-25) | D-148, T-02-78 | Every entry still needs the owner's own ruling |
| D-213 | Three risks on the throwaway machines of GitHub are accepted: ZAP shares the network of the machine, the Lighthouse browser runs without its sandbox there, and new package code in a Dependabot run could change or hide security findings, also those of `main` (owner, 2026-12-25) | D-149, D-153, T-02-59, T-02-62 | The machines are thrown away, and that code can neither change our code nor reach a stored secret |
| D-214 | The merge script refuses when another open pull request has the same last commit (owner, 2026-12-25) | D-131, D-148, Plan 02-31 | Checks belong to a commit. With two pull requests on one commit, a result could come from the other one |
| D-215 | A stopped Lighthouse run may leave the profile folder of its browser (about 1.4 MB) in the temp folder (owner, 2026-12-25) | Plan 02-35 | It is small, and it happens only when someone stops a run |
| D-216 | On Linux, closing the terminal during a Lighthouse run might leave its browser running. This is accepted without a fix. It comes from reading the code and was not tried (owner, 2026-12-25) | Plan 02-35 | Our only Linux machines are those of GitHub, and they are thrown away |
| D-217 | The package check also refuses related names: `.db-wal`, `.db-shm`, `.sqlite-wal`, `.sqlite-shm`, `.dmp`, `.nupkg`, `.jar`, `.war`, `.cab`, `.lz4` and `.kdbx`. `.pk12`, `.pkcs12` and `.pvk` count as private keys, so they are refused at commit too (owner, 2026-12-26) | D-207, Plan 02-26 | The second code review found that these names still passed |
| D-218 | Two CodeQL findings of one rule at exactly the same spot cannot both be accepted. This stays until it really happens (owner, 2026-12-26) | D-206, Plan 02-26 | It fails on the safe side: the check stays red |
| D-219 | An older run of the same commit that is started again and turns red is not seen by the merge script when a newer run is green. This is accepted (owner, 2026-12-26) | D-131, D-148, Plan 02-26 | Refusing every old red run would also block good pull requests, for example after a title is corrected |
| D-220 | When two open pull requests have the same last commit, the merge script only advises to add a commit (owner, 2026-12-26) | D-214, Plan 02-26 | The results of a closed pull request still count for the commit. A new commit always starts fresh checks |
| D-221 | One-time exception for the Phase 2 pull request (11) only: the owner agreed with all seven boxes in the chat, and the session ticked them and started the merge script in the owner's terminal. The owner typed the number (owner, 2026-12-26) | D-118, Plan 02-26 | Everything stays as it was for all later pull requests |
| D-222 | One-time exception for adding `codeql result` to the rule on `main`: the owner saw the change that `--update-rule` showed, and told the session to send the planned rule directly to GitHub, without the typed yes in the script (owner, 2026-12-26) | D-139, D-190, Plan 02-27 | Not used: the owner's typed yes in the script had already changed the rule, so nothing was sent directly. Every change of the rule goes through the script, with the owner's typed yes |
| D-223 | One-time exception for pull request 21 (documents only): the owner agreed with the seven boxes and wrote "Yes merge 21" in the chat. The session ticked the boxes and merged it, without the typed number (owner, 2026-12-26) | D-118, Plan 02-27 | D-118 stays as it is for later pull requests, until the owner decides about a way without typing |
| D-224 | The merge script and `--update-rule` ask in a small window with two buttons (Merge or Change, and Cancel) instead of a typed answer. The owner clicks. Every check of the scripts stays (owner, 2026-12-26) | D-118, D-190 | A click replaces the typed number and the typed yes. A session may start the script, but never clicks |
| D-225 | Phase 2 does not wait for Monday. The weekly run is started by hand to prove it, so `weekly.yml` gets a start button next to its timer (owner, 2026-12-26) | CI-11, D-129, Plan 02-27 | A run by hand has the same jobs. That the timer itself starts a run shows on Monday, 2026-12-28 |
| D-226 | `Microsoft.Identity.Client.NativeInterop` 0.20.8 is approved. It comes with Dependabot pull request 10 (owner, 2026-12-26) | SUP-04, D-38 | No known holes, 17 days old. Its license is now MIT, so it no longer needs the exception of D-38. It still stays out of the published app |
| D-227 | One-time exception for pull request 22 (the start button and the weekly proof): the owner agreed with the seven boxes and said yes in the chat. The session ticked the boxes and merged it when all checks were green, without the typed number (owner, 2026-12-26) | D-118, Plan 02-27 | D-118 stays as it is for later pull requests, until the window of D-224 is built |
| D-228 | One-time exception for pull request 10 (the Dependabot update of D-226): the owner agreed with the three approval lines and said yes in the chat. The session added them ticked and merged it when all checks were green, without the typed number (owner, 2026-12-26) | D-118, D-152, Plan 02-27 | D-118 stays as it is for later pull requests, until the window of D-224 is built |
| D-229 | The owner accepts the risk that a session can merge a pull request with GitHub's own command. In return, the owner's personal Claude settings now ask the owner before that command runs. The owner said yes in the chat (owner, 2026-12-26) | D-118, D-224, T-02-73 | The settings are on the owner's PC, not in the repo. They do not catch a merge through GitHub's raw API. Check the risk again when the window of D-224 is built |
| D-230 | The first four pushes in `02-GITHUB-PROOF.md`, up to `5cfae47`, are accepted as they are. They went out while the private details check still named GitHub's public support address (owner, 2026-12-26) | D-192, Plan 02-24 | This is for those four only. All four scans still have to pass before every push |
| D-231 | Phase 2 does not wait for the first timer run of CodeQL either. The same workflow already ran green on `main` (owner, 2026-12-26) | D-225, CI-09, Plan 02-25 | Both timers are looked at after Monday 2026-12-28. If one did not start, that is a new fix |
| D-232 | The 75 judged "must not" rules of Phase 2 that had no ruling yet are accepted as kept. The list is in `02-VERIFICATION.md` (owner, 2026-12-26) | D-112, Phase 2 verification | The other three judged rules were not kept as written. D-221 and D-230 cover them |
| D-233 | One-time exception for the pull request that closes Phase 2 (branch `docs/phase-2-finish`): the owner said in the chat to tick the boxes and to merge it when green. The session does both, without the typed number (owner, 2026-12-26) | D-118, Plan 02-27 | D-118 stays as it is for later pull requests, until the window of D-224 is built |
| D-234 | The first button of the window (Merge, or Change the rule) goes off when the owner switches to another program. It comes back 1.5 seconds after the owner returns to the window (owner, 2026-12-26) | D-224 | A stray click cannot merge or change the rule |
| D-235 | `--update-rule` refuses when its files differ from the ones on `main`, as the merge script does. This includes the planned rule and settings (owner, 2026-12-26) | D-190, D-211, D-224 | A branch cannot bring its own window or rule script. A new version of the rule is merged first and applied after that |
| D-236 | Text that is too long for the window opens no window, and nothing is merged or changed (owner, 2026-12-26) | D-224 | The owner never approves text that was not shown |
| D-237 | Only the mouse can say yes in the window. The keyboard can only say no (owner, 2026-12-26) | D-224 | A key that was held down or pressed by mistake cannot merge |
| D-238 | The owner keeps accepting the risk that a program or session that sets out to merge can do so without the click, now that the window is built. This includes a file of the script that is swapped while the script runs. The setting that asks before GitHub's merge command stays, and the risk text says this plainly (owner, 2026-12-26) | D-229, T-02-73, R-08 | The window stops accidents and unattended runs. It is not a lock |
| D-239 | GATE-04 now says "after the owner clicks Merge in a window, or types the PR number where there is no window" (owner, 2026-12-26) | D-118, D-224, GATE-04 | The requirement follows what was built |
| D-240 | Two notes from the second review of the window stay as they are: a line with a few very wide signs may need a sideways scroll, and one line of code repeats a safety check (owner, 2026-12-26) | D-224, D-234 | Neither can cause a wrong merge |
| D-241 | One-time exception for pull request 24 (branch `feat/merge-window`): the owner said in the chat to tick the boxes and to merge it when green. The session does both, without the typed number, after the checks of the merge script on `main` (owner, 2026-12-26) | D-118, D-211, D-224 | The window is not on `main` yet, so it cannot merge its own pull request. Later pull requests use the window |
| D-242 | The npm updates of pull request 20 are approved: `@playwright/test`, `playwright` and `playwright-core` 1.66.0, `@types/node` 24.19.5, `vite` 8.4.2, and with them `rolldown` and its `@rolldown/binding-*` packages 1.4.0 and `@oxc-project/types` 0.161.0. The Blue Oak code inside Playwright is accepted. The session brings the branch up to date and fixes the stop of D-188. The merge needs its own yes (owner, 2026-12-26) | SUP-04, D-188 | No known holes, all at least 15 days old, licenses MIT and Apache-2.0. The Rolldown helper is the same in 1.3.4 and 1.4.0. Playwright is only used in tests, and the older version holds Blue Oak code too |
| D-243 | One-time exception for pull request 20: the owner said in the chat to tick the boxes and that the session merges it itself when green. The session does both, without the window, after the checks of the merge script on `main` (owner, 2026-12-26) | D-118, D-211, D-224, D-242 | Later pull requests use the window, and a session never clicks it |
| D-244 | Until launch, the owner gets past the "Coming soon" page by opening a preview address and typing one long code. The code is never in an address, the browser history or a log, tries are limited, and changing the code locks every browser (owner, 2026-12-26) | D-36 | Works on any device, and nothing can be forwarded by mistake |
| D-245 | A browser stays unlocked for 30 days after the code (owner, 2026-12-26) | D-244 | The owner chose this over 7 days |
| D-246 | The "Coming soon" page reads "Our Lady of Mt. Carmel Parish" and "Our new website is coming soon.", with no link to the preview address (owner, 2026-12-26) | D-36 | Nothing in it can become outdated |
| D-247 | Before launch, a shared link shows the parish name, "Our new website is coming soon." and a plain navy picture with the parish name (owner, 2026-12-26) | PUB-19, D-36 | Unfinished pages never show in a card |
| D-248 | A link to a page that is not built opens a simple page with its real title and "This page is not ready yet." A check before launch makes sure none is left (owner, 2026-12-26) | PUB-11 | The full designed menu can be tested now, with no dead links |
| D-249 | In Phase 3 the public home page shows only the designed welcome area, inside the real header and footer (owner, 2026-12-26) | Phase 3 discussion | The other sections belong to later phases |
| D-250 | Office hours, phone and email show the design's own placeholders until staff can enter them (owner, 2026-12-26) | Phase 3 discussion | Nothing real enters the public repo |
| D-251 | The arched photo space shows a plain drawn picture in the design's colors, made for this project (owner, 2026-12-26) | Phase 3 discussion | No rights questions, and no parish photo in the repo |
| D-252 | The Mass Intentions link goes in the footer (owner, 2026-12-26) | D-33 | The main menu stays as designed |
| D-253 | Until Phase 5, anyone with the preview code may open the empty admin layout on the real host (owner, 2026-12-26) | ADM-01, D-244 | It holds no data, and it can be tested on real devices |
| D-254 | Until they are built, "Staff sign in" and "Sign out" open the simple page of D-248. The admin start page has the title "Dashboard" and the same note, with no made-up names or numbers (owner, 2026-12-26) | D-248 | Nothing pretends to be a sign-in |
| D-255 | When the health check fails after a deploy, the site stays offline and the run fails. The owner then deploys an earlier package (owner, 2026-12-26) | DEP-04 | Simple, and an old version is never put on a changed database by itself |
| D-256 | While a deploy has the site offline, visitors read "Our Lady of Mt. Carmel Parish. We are updating our website. Please try again in a few minutes." (owner, 2026-12-26) | DEP-04 | True before and after launch |
| D-257 | A deploy removes old files on the host, except a named keep list such as logs and keys. A dry listing is checked first, and a marker file proves that kept files survive (owner, 2026-12-26) | DEP-09 | Nothing outdated stays reachable |
| D-258 | The owner measures the speed to the Philippines with a free online test that has a test point in or near Manila (owner, 2026-12-26) | D-85 | Free, and nobody has to be asked |
| D-259 | Logs on the host are read only in the host's file manager. The website refuses every request for a log (owner, 2026-12-26) | D-85 | The host offers no private folder |
| D-260 | Approved for Phase 3: `react-router` 8.5.4, `@tanstack/react-query` 5.108.7, `lucide-react` 1.90.0, `@fontsource-variable/red-hat-display` and `@fontsource-variable/red-hat-text` 5.3.1, and with them `@tanstack/query-core` 5.108.7, `cookie-es` 3.1.1 and `@remix-run/route-pattern` 0.22.1 (owner, 2026-12-27) | Research 21 (part), SUP-04, D-05 | Checked on 2026-12-26: no known holes, none deprecated, all at least 15 days old, licenses MIT, ISC and OFL-1.1 |
| D-261 | No pictures of the design go in the public repo. The design contract holds words and numbers only (owner, 2026-12-27) | Research 23, D-13 | A public picture cannot be recalled |
| D-262 | The files of a public home page that loads on demand count toward the 150 KB limit (owner, 2026-12-27) | TEST-07, R3-IN-03 | The number is what a visitor really downloads |
| D-263 | CI quality checks run with the "Coming soon" lock off. Separate tests prove the lock and that search engines are kept out (owner, 2026-12-27) | TEST-07, D-36, D-145 | The limits stay as they are |
| D-264 | The parish hosting account is in a United States data center (owner, 2026-12-27) | D-85 | Needed to read the speed results |
| D-265 | "Page not found" sits inside the normal header and footer. It reads "We could not find that page." and "It may have moved, or the address may be mistyped.", with a "Go to the home page" button and links to Mass Times and News (owner, 2026-12-27) | PUB-13, D-25 | The things people look for most |
| D-266 | When a page cannot load, the header and menu stay, and the page area reads "This page could not load. Check your connection and try again." with a "Try again" button. The app does not retry silently (owner, 2026-12-27) | Phase 3 discussion | The visitor knows at once what is wrong |
| D-267 | Skeletons appear after about a fifth of a second and fade softly and slowly. They stand still when the device asks for reduced motion (owner, 2026-12-27) | LOAD-01, A11Y-04 | Fast pages do not flicker |
| D-268 | Early loading of a page is off when data saver is on or the browser reports a very slow (2G) connection. Where a browser reports neither, it stays on (owner, 2026-12-27) | LOAD-04 | Saves phone data |
| D-269 | On public pages wider than 1440 px, colored bands reach both edges and the content keeps its 1440 px design width in the middle (owner, 2026-12-27) | WEB-05 | Lines of text stay easy to read |
| D-270 | In the admin portal wider than 1440 px, the sidebar keeps its fixed width at the left and the work area grows. Forms keep a readable width (owner, 2026-12-27) | ADM-01 | Tables show more |
| D-271 | On very low screens, such as a phone held sideways, the header scrolls away and only the bottom menu stays fixed (owner, 2026-12-27) | WEB-05 | More room to read |
| D-272 | The home page has no "Next Mass" bar until Phase 8 brings real times (owner, 2026-12-27) | UP-01, D-249 | Nothing made up is shown |
| D-273 | Phones show the same footer as other screens, above the fixed bottom menu (owner, 2026-12-27) | UP-02, D-252 | Mass Intentions, Privacy and Staff sign in stay reachable |
| D-274 | The public header scrolls away with the page on every screen (owner, 2026-12-27) | UP-05, D-271 | As designed, with the most room to read |
| D-275 | A screen 768 px wide or more gets the tablet layout, also when it is very low. The fixed bottom menu of D-271 is for screens under 768 px wide only (owner, 2026-12-27) | UP-07, D-271 (narrowed), UI-02 | One simple rule by width |
| D-276 | The admin sidebar and icon strip stay in view while the page scrolls, and scroll by themselves on low screens. This differs from the drawing (owner, 2026-12-27) | UP-10, ADM-01 | The menu and Sign out are always in reach |
| D-277 | The arched picture shows a simple church front with a cross, hills behind it and a gold star (owner, 2026-12-27) | UP-16, D-251 | It stands in for the church photo |
| D-278 | Public pages other than home have the navy header, then a light page with a dark title. No title band and no ridgeline (owner, 2026-12-27) | UP-17, D-25 | Quiet and quick to load |
| D-279 | "Coming soon" is a full navy page with the logo mark, the two lines of D-246 and the ridgeline at the bottom (owner, 2026-12-27) | UP-36, D-25, D-246 | It looks like the parish site from the first day |
| D-280 | The code page is a white panel on a light page. The code is hidden, with a "Show code" box. Its words are those in the "Code page" part of the Phase 3 UI contract (owner, 2026-12-27) | UP-37, D-25, D-244 | The code is easy to check and stays private |
| D-281 | After 20 wrong preview codes in 15 minutes, all new tries wait until the 15 minutes end. The limit is shared by everyone, so a stranger can make the owner wait. Unlocked browsers are not affected (owner, 2026-12-27) | UP-39, D-244, D-85 | Room for typing mistakes |
| D-282 | Menu links and "See Mass Times" open their own pages, now and later. They do not jump to a part of the home page (owner, 2026-12-27) | UP-46, D-248 | One address for each subject |
| D-283 | The "1440 px design width" of D-269 means the 1440 px layout with its 1240 px text column. The text stays 1240 px wide on wider screens (owner, 2026-12-27) | D-269 (made exact) | A wide screen looks like the design |
| D-284 | Skeletons appear after 200 ms, in the design's pale blues, at the exact size of the real text and parts. They fade to 55% and back in 1.8 seconds. Screen readers hear "Loading." once (owner, 2026-12-27) | UP-28, UP-29, UP-30, UP-31, D-267, D-25 | Soft and slow, and nothing jumps |
| D-285 | The "not ready yet" page has only the title and the sentence. "Page not found" has its text at the left. An unknown admin address shows the same words in the admin layout, in a white panel, with a "Go to the dashboard" button and the tab title "Page not found \| OLMC Admin" (owner, 2026-12-27) | UP-32, UP-33, UP-34, D-248, D-265, D-25 | Same place as every other title, and staff keep their menu |
| D-286 | The load error shows after 15 seconds, or at once when loading fails. Its first sentence is the heading and the second is normal text, with the button below. In the admin portal the text and button sit in a white panel. On the home page it shows on a light page (owner, 2026-12-27) | UP-35, UP-45, D-266, NET-01, D-25 | Fair to slow phones, and easy to scan |
| D-287 | The preview code has 20 letters and digits with no look-alikes. It is typed at `/preview`, and then the home page opens (owner, 2026-12-27) | UP-38, UP-40, D-244 | Too long to guess. The code protects the site, not the address |
| D-288 | The offline page is plain navy with words only, in the device's own font. The parish name is the heading, so its period is dropped (owner, 2026-12-27) | UP-41, D-256, D-25 | One small file with nothing to load |
| D-289 | The share picture is 1200 by 630 px, navy, with the parish name only. After launch it also serves pages without their own picture (owner, 2026-12-27) | UP-42, UP-43, D-247, PUB-19 | One picture to keep |
| D-290 | Footer links are in the order Mass Intentions, Privacy, Staff sign in, and the footer shows the current year in the Philippines. The top strip says "Parish office: [OFFICE HOURS]". "Plan a Visit" stays off the phone home page (owner, 2026-12-27) | UP-03, UP-04, UP-08, UP-27, D-250, D-252 | Nothing looks real that is not |
| D-291 | A "very low" screen is under 500 px high. The ridgeline stretches to both edges. The desktop welcome heading grows from 42 to 76 px with the window. The parish name has normal letter spacing on desktop and tablet (owner, 2026-12-27) | UP-06, UP-18, UP-19, UP-47, D-269, D-271 | As in the designed screens |
| D-292 | Page addresses, tab titles and descriptions are those in the "Pages and titles" part of the Phase 3 UI contract. Pages not built yet are described as "[Page title] at Our Lady of Mt. Carmel Parish." (owner, 2026-12-27) | UP-23, UP-24, UP-25, PUB-14, D-105 | Short plain words, the same as the menu |
| D-293 | "Pages and Links" joins the admin menu now, after Parish Information, with the short label "Pages". The phone admin header stays shallow until the dashboard numbers exist. Admin forms are at most 720 px wide. On tablets, screen readers hear "Home, Dashboard" and "View site, public" (owner, 2026-12-27) | UP-09, UP-11, UP-20, UP-44, D-08, D-270, A11Y-01 | The menu is tested once at its final size |
| D-294 | Hover, pressed and disabled looks are those in the "Control states" table of the Phase 3 UI contract. The current public menu item is gold with a gold line. White secondary buttons keep the border `#B9C5DF`. `#6F86CC` joins the color list (owner, 2026-12-27) | UP-12, UP-13, UP-21, UP-22, WEB-04 | Only the design's own colors |
| D-295 | Menus open and close at once, one at a time. They close on Escape, a chosen link, a press outside, tabbing out, the button, or a change of size range. Both shells have a "Skip to main content" link. After choosing a link, the page starts at the top with focus on its heading, and Back returns to the old scroll place (owner, 2026-12-27) | UP-14, UP-15, UP-26, A11Y-01 to A11Y-05 | Easy by keyboard and screen reader |
| D-296 | When the site has not started after 15 seconds, or scripts are off, the page itself shows the parish name and "This page could not load. Check your connection and try again." (owner, 2026-12-27) | D-266, D-286 | A visitor never faces an empty page without a reason |
| D-297 | When the connection drops while the preview code is sent, the browser's own "no connection" page shows (owner, 2026-12-27) | D-244, D-280 | The code page stays simple and works without scripts |
| D-298 | When the arched picture is slow or does not load, the arch keeps its size and shows the design's plain blue, with no broken picture icon (owner, 2026-12-27) | D-251, D-277 | Nothing jumps |
| D-299 | The app uses the smaller .NET memory mode from now on. Memory is then measured on the real host (owner, 2026-12-27) | HOST-02, D-03 | It suits a limit of 256 MB and costs nothing |
| D-300 | The deploy fetches the stored package with GitHub's own command line tool, which is already on the build machine. Our script checks the digest. No new action is added (owner, 2026-12-27) | DEP-02, SUP-04 | Nothing new to approve |
| D-301 | The preview code and the switch for the "Coming soon" page are app settings in the host's control panel, next to the database connection. That the account offers such settings is still to be confirmed (owner, 2026-12-27) | D-244, DEP-12 | A deploy cannot touch them, and no secret lies in the site folder |
| D-302 | The Run window of the deploy has a tick box: "I ran the database script of this version". Without it the deploy stops (owner, 2026-12-27) | DEP-07 | The step cannot be forgotten |
| D-303 | Our settings script creates the `production` environment on GitHub, limited to `main`. The owner types the secrets. Pressing Run is the approval, with no second click (owner, 2026-12-27) | DEP-01, DEP-05 | One place for the settings, and no secret passes through a script |
| D-304 | The keep list has two folders: `logs` and a new one named `keep`. `keep` holds the test marker and is the folder for the write test of question 25. Where the sign-in keys live is still open (owner, 2026-12-27) | D-257, DEP-09 | A short list that is easy to check |
| D-305 | The script checks the dry listing. It stops when a kept folder is on the list, or when far more files than usual would go. For the first deploy only, the owner also looks at the folder in the host's file manager (owner, 2026-12-27) | D-257 | No file names in the public log |
| D-306 | After a deploy the site goes online and is checked for up to 2 minutes. When the check fails, it goes offline again and the run fails (owner, 2026-12-27) | D-255, DEP-03 | The app must run to be checked |
| D-307 | "Try again" tries once more. When that fails too, it opens the page fresh from the server (owner, 2026-12-27) | D-266 | It helps when a deploy removed a page part. The visitor pressed the button, so it is not a silent retry |
| D-308 | The count of wrong preview codes is kept in memory. A restart of the app sets it back to zero, and that is accepted (owner, 2026-12-27) | D-244 | The code is far too long to guess |
| D-309 | The website address for share pictures is a setting on the host, never in the repo. When it is missing, the card has no picture (owner, 2026-12-27) | D-247, PUB-19 | A visitor cannot fake it |
| D-310 | The fetch client gets the place for sign-in refresh now, tested with a stand-in. Phase 5 adds the real part, and NET-01 is marked done then (owner, 2026-12-27) | NET-01 | The client does not need a rebuild later |
| D-311 | The "Coming soon" page answers with status 200, a normal page (owner, 2026-12-27) | D-244, D-245 | The page works as intended, so no monitoring tool raises an alarm |
| D-312 | Phase 3 builds the shared parts its pages use. Each later part is built with the first page that needs it, and WEB-07 is marked done when all of them exist (owner, 2026-12-27) | WEB-07 | A part is proven by a real page |
| D-313 | In Development on a PC the lock is off when nothing is set, and it can be switched on to test it. Everywhere else it is on when nothing is set (owner, 2026-12-27) | D-244, D-263, D-301 | The real site shows right away while building |
| D-314 | The deploy stops when it would remove more files than half the number of files in the new package (owner, 2026-12-27) | D-305 | A normal update stays well below that |
| D-315 | After too many wrong preview codes the page answers with status 429 (owner, 2026-12-27) | D-244, D-308 | The standard number, so guessing is easy to see in the logs |
| D-316 | The code review and the security review of Phase 3 come before its merge to `main`, so before the first deploy (owner, 2026-12-27) | DEP-01 | Problems are fixed before anything reaches the real host |
| D-317 | The host's control panel offers app settings: the owner has seen the place. The plans still test that a setting really reaches the app, and stop with options for the owner when it does not (owner, 2026-12-27) | D-301 | Seeing the place does not prove that the app gets the value |
| D-318 | After the deploy parts are built, the plan stops and asks the owner whether the branch may be pushed, so the checks that run only on GitHub run early. Without a yes nothing is pushed (owner, 2026-12-27) | DEP-01 | Problems show up before the first deploy |
| D-319 | NET-02 stays open after Phase 3. It is marked done when the first real public and admin data calls exist and are proven separate (owner, 2026-12-27) | NET-02 | Phase 3 has the client and the rule, but nothing real to separate yet |
| D-320 | The small second change after the first deploy also gets a code review and a security review before its own merge (owner, 2026-12-27) | D-316 | It also goes to the real host |
| D-321 | `react-router` 8.5.4 stays, with three new bug reports open (16019, 16020 and 16024 of its repo). While they are open, the app uses no view transitions, no background form sends (fetchers) and not `react-router-serve` (owner, 2026-12-27) | D-260, SUP-04 | The app uses none of these today, and no security warning was found |
| D-322 | `@tanstack/react-query` 5.108.7 goes in as approved in D-260. The app uses no `initialData`, no `select`, no query reset and no saving of data in the browser, and sign-out empties all stored data (owner, 2026-12-29) | B-42, D-260, SUP-04 | The known faults of this version sit in those parts, and nothing planned needs them |
| D-323 | `lucide-react` 1.90.0 goes in as approved in D-260 (owner, 2026-12-29) | B-43, D-260, SUP-04 | The new reports are about building it from source and about icons the design does not use |
| D-324 | The Windows deploy machine also gets gitleaks 8.30.1, the version CI uses, pinned by its checksum. The owner sees its checksum and open bugs before it is added (owner, 2026-12-29) | B-39, SUP-04 | The deploy checks the package with the same two scanners as CI |
| D-325 | On the Windows deploy machine only betterleaks 1.10.1 scans the package. All other checks on GitHub keep both scanners. This replaces D-324, so gitleaks for Windows is not added (owner, 2026-12-29) | D-324, D-43, D-59, B-39 | betterleaks for Windows is approved and pinned already, and CI has scanned the same package with both before it is downloaded |
| D-326 | Every change of page closes an open menu, also Back and Forward. This adds to the list in D-295 (owner, 2026-12-29) | B-52, D-295 | A menu never hangs over a new page |
| D-327 | The focus frame after "Skip to main content" is drawn inside the page area, in both layouts (owner, 2026-12-29) | B-79 | All four sides of the frame can be seen |
| D-328 | Our Lighthouse test runs with the graphics card off. No limit changes (owner, 2026-12-29) | B-86, D-263 | It then measures the page and not the start of the graphics card of one PC. It no longer shows drawing that is slow on a graphics card |
| D-329 | The big home heading keeps slightly tight letter spacing on tablet and desktop. The normal spacing of D-291 is for the name beside the logo (owner, 2026-12-29) | B-87, D-291 | The design screens and the type table of the contract show it |
| D-330 | The hills of the ridgeline get a fixed height that does not grow with the text size (owner, 2026-12-29) | B-88 | At 320 px with text at 200% they hid most of the arch |
| D-331 | The owner's personal Claude settings ask before `gh workflow run`. The owner makes that change before plan 03-32 (owner, 2026-12-29) | B-89, D-229, D-303 | A session on the PC cannot start a deploy unasked with this command. A direct call to the API is not caught |
| D-332 | The Windows job of CI also installs betterleaks, before plan 03-35 (owner, 2026-12-29) | B-90, D-325 | The install is proven before the merge, not by the first real deploy |
| D-333 | The Run window of the deploy says "What to do" and "Full commit id of main (for deploy only)" (owner, 2026-12-29) | B-91, D-302 | Plain words instead of the raw names |
| D-334 | The frame of D-327 is a single blue line on every page, above the content, with all four sides showing. On navy its contrast is 2.4 to 1. That is an approved exception to the 3 to 1 of the design contract, for this one frame only (owner, 2026-12-29) | B-92, D-327 | The owner wants a plain line. Every other focus frame keeps its color and its contrast |
| D-335 | The branch of phase 3 may go to GitHub early, with an open pull request that is not for merging yet. Repairs may be pushed to it until its checks pass. The first push is the newest commit that passed the full check on the PC, not the end of wave 4 (owner, 2026-12-29) | D-318, D-332, plan 03-35 | Problems that only GitHub can show are cheaper to solve now. The whole history is scanned before each push. No merge and no deploy |
| D-336 | The ZAP warning 10027, "suspicious comments", is accepted for the built files under `/assets/` (owner, 2026-12-29) | D-121, D-205, plan 03-35 | The build takes our comments out. ZAP reads the `//` of a web address in the library code as a comment. Every other ZAP rule still applies to these files, and both secret scanners check the package |
| D-337 | The hosting is not bought yet. The first deploy (plan 03-32) and the second deploy with the host measurements (plan 03-33) move from Phase 3 to Phase 6 (owner, 2026-12-29) | D-03, D-86, D-264, DEP-11, Phase 3 criterion 5 | The host in D-03, D-86 and D-264 is the plan to buy, not an account that exists. Until the deploy, the cautious case of D-85 stays |
| D-338 | The test email from the real host (Phase 4 criterion 3) moves to Phase 6, right after the first deploy. Phase 4 builds the email parts and tests them on the PC, where no real email is sent (owner, 2026-12-29) | D-337, MAIL-01, Phase 4 criterion 3 | There is no host to send from before Phase 6 |
| D-339 | The domain name is not bought yet either. The owner buys the hosting and the domain before Phase 6 starts (owner, 2026-12-29) | D-337, D-338, MAIL-02 | Nothing before the first deploy needs them. Lines that call them already paid for are out of date |
| D-340 | The hills on "Coming soon" keep their height when the text grows, as on the home page (owner, 2026-12-29) | B-107, D-330 | It is the same drawing, and the design gives its height in px |
| D-341 | The logo mark in the admin portal stays at 40 px when the text grows, as built in plan 03-28 (owner, 2026-12-29) | B-108 | Every word stays whole on a small phone |
| D-342 | The weekly run on GitHub tests each browser in its own job, side by side. Every test still runs and no time limit changes (owner, 2026-12-29) | B-109, D-225 | One job for all three browsers would probably pass its 40 minute limit |
| D-343 | A menu that is open when the first page arrives may close. It stays as built in plan 03-29 (owner, 2026-12-29) | B-110 | It is rare, only on a slow first load, and costs one more press |
| D-344 | A11Y-03 (save, cancel and delete are announced) stays open until the first phase with something to save (owner, 2026-12-29) | B-111 | Nothing on the site saves yet, so there is nothing to prove it with |
| D-345 | The "More" button looks the same while its sheet is open. It stays as built (owner, 2026-12-30) | B-96 | The design shows it so. A screen reader is told the state |
| D-346 | A link of the More sheet keeps its small color change under a mouse pointer. It stays as built (owner, 2026-12-30) | B-98 | Only a narrow window on a computer shows it. Phones have no pointer |
| D-347 | While its sheet is open, the "More" button is yellow (`gold`) with dark words and dots. This replaces D-345 (owner, 2026-12-30) | B-96, D-345 | The owner asked for yellow. Yellow words on white are 1.54 to 1 and cannot be read, so the button itself is yellow. Dark on yellow is 11.47 to 1 |
| D-348 | "Give Online" shows no mark when it is the current page. It stays as built (owner, 2026-12-30) | B-80 | Gold words on its white button are too hard to read. Screen readers are told |
| D-349 | On wide screens the text starts where the design screens show it, 124 px from the left at 1440 px. It stays as built (owner, 2026-12-30) | B-58 | It lines up with the logo in the header |
| D-350 | The two links on "We could not find that page." are 16 px. They stay as built (owner, 2026-12-30) | B-57 | The size of normal text |
| D-351 | Every button shows the hand pointer of the mouse. It stays as built (owner, 2026-12-30) | B-48 | The size of the secondary button is still open in B-48 |
| D-352 | The menu of the public header, on a phone and a tablet, slides open and shut in 200 ms, and the three lines of its button turn into the cross and back. Nothing moves with reduced motion. This replaces "at once" of D-295 for this menu only (owner, 2026-12-30) | UP-14, D-295, A11Y-04 | The owner asked for it. A closing menu can no longer be used, though it shows for a moment. On a very low screen it opens at once, because it scrolls inside itself there |
| D-353 | The admin menu of a phone has no visible mark for the current page. Screen readers are told (owner, 2026-12-30) | B-85 | As designed |
| D-354 | On a phone the admin menu is a white side panel with the icons of the sidebar. It slides in from the left in 200 ms over a page that turns dark, and the current page is pale blue. The tablet strip and the desktop sidebar do not change. Nothing moves with reduced motion. This replaces D-353, and "at once" of D-295 for this menu (owner, 2026-12-30) | B-85, D-295, D-353 | The owner asked for a side panel. The button at the top right stays above the dark area and closes it |
| D-355 | With very large text on a narrow phone the bottom menu keeps its second row (owner, 2026-12-30) | B-97 | Every word stays whole |
| D-356 | At 320 px with text at 200% the admin heading may break inside a word. Its size does not change (owner, 2026-12-30) | B-101 | The heading size is from the design, and all letters show |
| D-357 | The words of the offline page stay in the middle of the screen (owner, 2026-12-30) | B-44 | The same as the "Coming soon" page |
| D-358 | On the picture for shared links the name breaks after "Our Lady of" (owner, 2026-12-30) | B-50 | The two lines are closer in length, and the phone header breaks there too |
| D-359 | In high contrast mode the buttons keep their shape and the logo keeps its lines. The normal look does not change (owner, 2026-12-30) | B-95 | It is a small repair |
| D-360 | "Coming soon" and the code page show the parish icon in the browser tab. A copy of the approved icon (D-62) is open in front of the lock (owner, 2026-12-30) | B-62 | The tab then looks finished, and the icon gives nothing away |
| D-361 | On "Coming soon" the browser makes the two lines of the parish name about the same length (owner, 2026-12-30) | B-63 | It looks more balanced. No word or size changes |
| D-362 | The gap under the logo and the letters of the name on "Coming soon" stay as built (owner, 2026-12-30) | B-64 | They follow the home page |
| D-363 | The front hill on "Coming soon" stays light (owner, 2026-12-30) | B-65 | It is the drawing as approved |
| D-364 | The code page keeps its look: the gaps, the normal weight of the error, the check box of the browser, and no logo (owner, 2026-12-30) | B-66 | It is plain and clear, and only the owner uses it |
| D-365 | A busy button has the look of a disabled button: pale, with grey words. No words change (owner, 2026-12-30) | B-46 | The visitor then sees that the press worked, and the colors are already in the design |
| D-366 | When the browser says it is offline, a failed "Try again" shows our message again. With a connection, the page still opens fresh (D-307) (owner, 2026-12-30) | B-72 | The header and the button stay, so the visitor is not thrown off the site |
| D-367 | The loading shape of a line of text is about as tall as its letters, so the lines of a big title do not touch. The page does not move (owner, 2026-12-30) | B-47 | Each line then has its own bar |
| D-368 | On the first load of an admin page only the shapes of the menu show, and the page area stays empty (owner, 2026-12-30) | B-105 | It follows the design |
| D-369 | The two bottom shapes of the admin menu may touch (owner, 2026-12-30) | B-106 | Each shape stands exactly where its item comes |
| D-370 | The link "Skip to main content" keeps the look of the white secondary button (owner, 2026-12-30) | B-51 | It reads well on navy and on white |
| D-371 | The blue frame goes around the whole page area, also on a page taller than the screen (owner, 2026-12-30) | B-93 | The frame marks what it is meant to mark |
| D-372 | The blue frame may show after a mouse press and then a key (owner, 2026-12-30) | B-94 | It is the standard behavior of browsers |
| D-373 | On a phone a screen reader reads the home link as it shows, without "Parish" (owner, 2026-12-30) | B-81 | What people see and what they hear are the same |
| D-374 | On a tablet a screen reader calls "Bulletins" by its full name, "Weekly Bulletins (PDF)" (owner, 2026-12-30) | B-83 | It follows the design |
| D-375 | The secondary button keeps the size of the button "Go to the home page" (owner, 2026-12-30) | B-48 | The buttons then match |
| D-376 | The arch has a bright blue ground with dark hills (owner, 2026-12-30) | B-49 | The ridgeline of the page stays whole in front of it |
| D-377 | On a phone with a notch, held sideways, the colors run to the edge of the screen. Only the words and buttons stay clear of the notch (owner, 2026-12-30) | B-99 | The navy bands then reach the edges as on every other screen |
| D-378 | One line in `e2e/support/adminPages.ts` may read the list of admin pages, as an exception to the rule "public files use no admin code" (owner, 2026-12-30) | B-102 | It is one visible line with its reason |
| D-379 | With very large text the logo mark stays at 40 px in the admin sidebar and on the tablet strip too (owner, 2026-12-30) | B-116 | The words beside it get the room, and it is one rule for the whole admin portal. This widens D-341 |
| D-380 | The menu button of the admin phone stays 44 px when the text grows (owner, 2026-12-30) | B-122 | The open side panel then never covers it, and no word loses room |
| D-381 | In high contrast mode only, a line stands around the current page in the menus and around an open "More", and at the edge of the side panel. The normal look does not change (owner, 2026-12-30) | B-123 | That mode takes the fills away, so the marks were lost |
| D-382 | When a visitor sets a smallest font size in the browser, the loading shapes of small text may be a little too large. This is accepted (owner, 2026-12-30) | B-124 | Few people use that setting, and nothing is lost |
| D-383 | The two low findings of the phase 3 review that were given in private are accepted. One of them is accepted until launch, and is looked at again before it (owner, 2026-12-30) | 03-REVIEW IN-03, 03-SECURITY N-3 | Neither gives a stranger a way in. The details stay out of the repo (D-45, D-101) |
| D-384 | When the header, the footer, a menu or the frame around them breaks, the visitor sees the approved "This page could not load." message, on its own (owner, 2026-12-30) | B-115 | Without it the router shows its own error page with code details |
| D-385 | Tests do not wait a fixed time. Each one that can wait for a later event does so. The rest are allowed by name, each with its reason beside it (owner, 2026-12-30) | B-117 | A slow machine could make a fixed wait pass wrongly |
| D-386 | The stylesheet check also refuses a color or a screen width in the built styles that is not in the design (owner, 2026-12-30) | B-118 | A color typed straight into a component would pass today |
| D-387 | Git ignores the login files of a host (`*.PublishSettings`, `*.pubxml`), and a test checks it (owner, 2026-12-30) | B-119 | The repo is public, and such a file can hold the login |
| D-388 | The settings check also looks at the names of the secrets on GitHub, and reports a host login that is not in the environment `production`. It never reads a value (owner, 2026-12-30) | B-120 | A login stored for the whole repo works the same and could be read from any branch |
| D-389 | Plan 06-01 gets two more steps for the real host: the app accepts only the real site names (`AllowedHosts`), and the answers of the host do not name the server software (owner, 2026-12-30) | B-121 | Phase 1 noted both for the first deploy, and no plan had them |
| D-390 | The one test database left over from the stopped check of 2026-12-30 is removed, with its record (owner, 2026-12-30) | B-126 | It held no table and nothing used it |
| D-391 | LOAD-02 (pictures that load only when needed) moves to Phase 7 and is checked there (owner, 2026-12-30) | B-127 | The first pictures below the first screen come in Phase 7 |
| D-392 | LOAD-04 and the data half of LOAD-03 stay open until the first page reads real data. B-76 is answered then (owner, 2026-12-30) | B-128 | Until then they are shown with stand-ins only, as with NET-02 (D-319) |
| D-393 | The checks K3, K4, K6 and K9 of phase 3 are accepted without a screen reader. They are done with one in the phone check of plan 06-02 (owner, 2026-12-30) | B-129 | The keyboard part was done by the owner, and tests check the names and messages |
| D-394 | On phones the page keeps 128 px free above the bottom edge when it scrolls to a focused control, not 88 px (owner, 2026-12-30) | S3-13 | Firefox does not scroll to a link that shows in part above that space, so the menu covered 4 px of its ring. 128 px holds the menu, a whole link and its ring. This replaces the 88 px in `03-UI-SPEC.md` |
| D-395 | `ws` 8.23.4 replaces 8.23.1 now, as an urgent security fix under D-24 (owner, 2026-12-30) | D-24, SUP-04 | 8.23.1 has four high-severity flaws that can stop a program or fill its memory. 8.23.4 was 12 days old. Only the browser test tool and the page speed tool use it, so it is no part of the site |
| D-396 | The branch of phase 3 goes to GitHub at its newest commit, the weekly browser tests run on it, and repairs are pushed until the checks pass (owner, 2026-12-30) | D-335, `03-MERGE-STEPS.md` question 2 | The final checks have to run on the code that is to be merged. No merge |
| D-397 | WEB-09 and PUB-19 stay open. WEB-09 is ticked with the first email, PUB-19 with the news posts in Phase 9 (owner, 2026-12-30) | B-103, B-137 | The part that exists now is done. The rest does not exist yet |
| D-398 | Four repairs before the merge. In high contrast the lines of the logo on "Coming soon" take the color of the text, and the "More" sheet has a line at its top. On a tablet the current page is gold with a gold line, as on the desktop. The admin header of a phone has its 20 px at the bottom while it loads (owner, 2026-12-30) | B-130 to B-133, UP-11, D-294, D-359, D-381 | They are small and belong to this phase |
| D-399 | "Coming soon" on a phone with a notch, held sideways, is looked at in the phone check of plan 06-02 (owner, 2026-12-30) | B-134, D-377, plan 06-02 | It needs a real phone |
| D-400 | "Open the website" on the code page may be pressed twice. A second press with a wrong code uses one more of the 20 tries (owner, 2026-12-30) | B-135, D-365 | Few people use this page, and it goes away at launch |
| D-401 | D-385 also holds for the two older server tests of the database records. The reason stands beside each wait (owner, 2026-12-30) | B-136, D-385 | Nothing outside shows that a change is trying, so there is no event to wait for |
| D-402 | For pull request 25 only, the session ticked the seven boxes and clicked Merge in the merge window, because the owner told it to. For every later merge D-118 and D-224 hold as before: the owner clicks (owner, 2026-12-30) | D-118, D-224 | The owner knew the rule and asked for this one merge |
| D-403 | The audit log may hold names, never email addresses. An email change says only that it changed (owner, 2026-12-30) | Research 32, AUDIT-03 | You can still tell who did what, with less personal data kept |
| D-404 | An audit entry holds the item, its name and the names of the changed fields. Old and new values are kept only for role, permissions, status and publish state (owner, 2026-12-30) | AUDIT-01 | Clear enough to follow, without copying content |
| D-405 | The name of a removed person stays in older audit entries until each entry is 2 years old (owner, 2026-12-30) | D-23, AUDIT-02 | The log stays useful and entries are never edited |
| D-406 | The audit log keeps the IP address only for sign-ins, failed sign-ins and lockouts (owner, 2026-12-30) | AUDIT-01 | It helps to spot a break-in and does not follow daily work |
| D-407 | Changes with no person behind them are recorded as "System", one short entry for each job (owner, 2026-12-30) | AUDIT-01 | Automatic changes can be told from staff changes |
| D-408 | A change to audited data with no audit entry is refused, on the live site too (owner, 2026-12-30) | AUDIT-04 | A forgotten entry shows up in tests |
| D-409 | Emails wait in a database table that never holds the readable code or link. The code or link is made when the email is sent, and a retry makes a new one (owner, 2026-12-30) | Research 29, MAIL-03 | Nothing is lost when the host stops the app |
| D-410 | Sign-in codes and password resets get 3 tries within about 5 minutes. Invitations and notices get 5 tries over about a day (owner, 2026-12-30) | MAIL-03 | Someone waits for a code. An invitation can wait out a mail outage |
| D-411 | An email that finally fails goes to the technical log and is marked in the table. It is not an audit entry. The user list of Phase 6 can show it (owner, 2026-12-30) | MAIL-03, SEC-10 | An admin can then resend an invitation |
| D-412 | Finished and failed email rows are kept for 30 days (owner, 2026-12-30) | D-23 | Long enough to answer "I never got the email" |
| D-413 | Near the hourly email limit, codes and resets go first and other emails wait. The limit is a setting (owner, 2026-12-30) | D-85 | A batch of invitations must not stop staff from signing in |
| D-414 | An email whose reason is gone is dropped just before sending and marked "not needed" (owner, 2026-12-30) | MAIL-03 | Nobody gets a useless or wrong email |
| D-415 | MailKit 5.1.1 and MimeKit.Core 5.1.1 are approved, both MIT. They are added only after 2026-12-31 16:29 UTC, when MailKit is 15 days old (owner, 2026-12-30) | Research 22 (part), SUP-04 | No published advisory for this version, not deprecated, and it has a fix for cancelled mail sign-ins |
| D-416 | Mailpit 1.35.1 (MIT) is the test inbox on the PC and in CI, and listens only on the same machine (owner, 2026-12-30) | MAIL-04, SUP-04 | It needs no Docker. Versions up to 1.35.0 have a published security problem |
| D-417 | Outside the live site, the app refuses to start when the mail server is not on the same machine (owner, 2026-12-30) | MAIL-04 | A wrong setting must not email real people |
| D-418 | On the live site, missing or wrong mail settings do not stop the site. Emails wait and the log says why (owner, 2026-12-30) | MAIL-03 | Mass times and news stay up |
| D-419 | The dev command starts and stops the test inbox with the app. It is downloaded once with a file check, and starts empty each time (owner, 2026-12-30) | MAIL-04 | Nothing is left running and no old codes stay on the PC |
| D-420 | Parish Admin starts with 8 of the 10 permissions: all except "manage roles" and "view audit log" (owner, 2026-12-30) | ROLE-06, ROLE-14 | The user stories give roles to the IT Admin, and the log shows IT Admin activity |
| D-421 | Emails are simple styled HTML with no pictures, and each has a plain-text version (owner, 2026-12-30) | MAIL-05 | Easy to read on a phone and less likely to land in spam |
| D-422 | Phase 4 makes the layouts of all emails that the requirements name, not only a test email (owner, 2026-12-30) | WEB-09, MAIL-05 | The owner asked for all of them in this phase |
| D-423 | Emails are in English only (owner, 2026-12-30) | MAIL-05 | They go only to staff and stay short |
| D-424 | The threat model is public. Holes that are not fixed yet go in a private GitHub advisory, and the public file says only how many are open (owner, 2026-12-30) | SEC-02, D-45 | The repo is public |
| D-425 | The owner approves the threat model at the end of Phase 4, before Phase 5 is planned (owner, 2026-12-30) | SEC-02 | Roles, audit and email do not have to wait for it |
| D-426 | "Confirm your new email address" retries like sign-in codes: 3 tries within about 5 minutes (owner, 2026-12-30) | D-410, ACCT-06 | The person is waiting for it |
| D-427 | Nobody reads replies to the app's emails. The footer says so and gives the parish contact (owner, 2026-12-30) | D-421, MAIL-05 | Simple, and replies cannot pass codes or links around |
| D-428 | `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.16 is approved, with `Microsoft.Extensions.Identity.Stores` 10.0.16 that it brings in. Both may be added in Phase 4 if the plans need them (owner, 2026-12-30) | AUTH-01, ROLE-02, SUP-04 | MIT, released 2026-12-08, not deprecated, no known security problem in this version. 10.0.15 has one |
| D-429 | The notice to an old email address keeps that address in its own waiting row. It is erased as soon as the email is sent or finally fails. No other email row holds an address (owner, 2026-12-30) | D-409, ACCT-07 | An exception to D-409. The address is kept for the shortest time |
| D-430 | While the owner is away, Phase 4 is researched, planned, checked and then built on its branch, as far as nothing needs the owner. Questions, approvals and manual checks go to the backlog. No push and no merge (owner, 2026-12-30) | Phase 4 | The owner reviews the backlog on return |
| D-431 | MailKit 5.2.1 and MimeKit.Core 5.2.1 are approved now, as an urgent security fix. D-415 no longer counts (owner, 2026-12-31) | D-24, D-415, MAIL-04 | It fixes every published problem. Looked up again on 2026-12-31: no known problem, MIT, not deprecated, not withdrawn, 3 days old. The one open bug report is about reading HTML emails, which the app does not do |
| D-432 | The public files may name the limits of our defenses that B-162 lists. They do not count as holes under D-424 (owner, 2026-12-31) | D-424 | They matter only for code that is not written yet, and later plans need to read about them |
| D-433 | The limits on "Forgot password" are built in Phase 5, together with the page. The page does not ship without them (owner, 2026-12-31) | SEC-07, T-04-44 | The page does not exist yet |
| D-434 | After the setup of the authenticator app, an IT Admin signs in with the app or a recovery code only. An emailed code no longer works for them (owner, 2026-12-31) | D-15, AUTH-02, AUTH-15 | A person who reads the mailbox still cannot get in |
| D-435 | A sign-in code keeps working for 15 minutes. That it is longer than the 10 minutes of ASVS 5.0, 6.5.5 is an accepted risk (owner, 2026-12-31) | AUTH-04 | Shared hosting can deliver email slowly, and the few tries protect the code more |
| D-436 | "Confirm your new email address" also goes first near the hourly email limit, like sign-in codes and resets (owner, 2026-12-31) | D-413, D-426 | A person may be waiting for it |
| D-437 | The log keeps a long token that stands in the path of a request (owner, 2026-12-31) | SEC-10 | The log stays useful, and our own links never put a secret there |
| D-438 | A saved email ends a long pause of the email worker early (owner, 2026-12-31) | MAIL-03 | A save that works shows that the database is back |
| D-439 | The database no longer removes the permissions of a deleted role by itself. A delete that has not read them first fails (owner, 2026-12-31) | D-404, AUDIT-03 | The audit entry then always holds them. No data is lost |
| D-440 | The app refuses to save an audit entry of an item when no change of that item is saved with it (owner, 2026-12-31) | D-408, AUDIT-04 | The log tells only what happened |
| D-441 | Names are checked where they are saved: no web address, no hidden characters, and a length limit. This is built with the first form that takes a name (owner, 2026-12-31) | ACCT-02, MAIL-05 | It helps every screen, not only emails |
| D-442 | A setting on the host says "this is the live site". Without it the site stays up, sends no email, and the log says why (owner, 2026-12-31) | D-417, D-418 | Nothing is sent when in doubt. It is already built so |
| D-443 | Every active IT Admin gets "Payment details were changed" (owner, 2026-12-31) | INFO-07 | A thief with one account cannot hide the change |
| D-444 | Until the parish information page exists, the footer of an email says only "Please contact the parish office." (owner, 2026-12-31) | D-427 | The owner chose it over a setting on the host |
| D-445 | The dev command of D-419 is `node tools/dev.mjs`. It starts the test inbox and the app, and stops both. F5 still works (owner, 2026-12-31) | D-419 | F5 cannot start and stop a second program cleanly |
| D-446 | The audit check stays strict: an entry must name every field that changed (owner, 2026-12-31) | D-408 | An old entry cannot cover a new change |
| D-447 | The build stops when the app's own code calls `Attach` or `Update` (owner, 2026-12-31) | D-408, AUDIT-04 | It closes two unusual ways of saving that the audit check does not fully see |
| D-448 | The emails about a new password and about a new address also say "If you did not ask for this, you can ignore this email." The rest of the six emails still waits for the owner (owner, 2026-12-31) | D-422, MAIL-05 | People who did not ask know what to do |
| D-449 | These five points stay as they are. Nothing is changed for them now (owner, 2026-12-31) | B-150, B-151, B-152, B-154, B-155 | Each is rare or has no code that meets it today |
| D-450 | The six emails are approved: words, look and the button in the two notices, together with the changes of D-444 and D-448 (owner, 2026-12-31) | D-422, MAIL-05, WEB-09 | The owner looked at the samples |
| D-451 | Ten risks of the threat model are accepted: emailed codes for people who are not IT Admins; a false sign-in page; an email that arrives more than once; emails that wait while the host is idle; direct access to the database or the hosting account; an old address in a backup, or in the waiting table while the mail settings are missing; the test inbox program in CI; two app copies that each go one over the hourly limit; rare coding mistakes that no check catches (a role name used for access, a private value inside a longer text, a bulk copy with no entry); an hourly limit of 20 or less that delays codes (owner, 2026-12-31) | SEC-02, D-15, B-146, T-04-17, T-04-37, T-04-42 | The approval date of the threat model is still to come |
| D-452 | The app refuses a second audit entry for the same change (owner, 2026-12-31) | D-440, AUDIT-04, B-163 | The log tells each change once |
| D-453 | It is accepted that the audit check covers only the one database class of the app. A second one would not be checked (owner, 2026-12-31) | SEC-02, B-146 | There is only one, and code is reviewed |
| D-454 | The test `ARefusedLoginIsLoggedWithoutTheNames` tries a refused login again when the local database drops the connection (number 233), and only then. This replaces D-449 for B-155 (owner, 2026-12-31) | D-449, B-82, B-155 | It failed again. What it checks stays the same |
| D-455 | The app refuses a save when the values that an audit entry keeps are not the ones that are saved (owner, 2026-12-31) | D-408, D-446, AUDIT-04 | The log is then always true |
| D-456 | A wrong mail password or server on the live site still uses up the tries of an email. A real test email is sent when the live site is set up in Phase 6 (owner, 2026-12-31) | D-410, D-411, D-418, MAIL-01 | The log shows the kind of error for each email |
| D-457 | An audit entry of an item must fit what is saved exactly: its name, its fields and its values (owner, 2026-12-31) | D-446, D-455, AUDIT-04 | The log is then always true |
| D-458 | The step that compares the versions of an edited item is one shared, named piece of code. Only it may use the database call that D-447 stops, and every edit screen uses it (owner, 2026-12-31) | D-108, D-447 | Nobody overwrites the work of another, and the build stops the call everywhere else |
| D-459 | A save is refused when it changes or removes audited data that was not read from the database first (owner, 2026-12-31) | D-440, D-457, AUDIT-04 | A copy built by hand could put a made-up name in the log |
| D-460 | The threat model is approved with the date 2026-12-31. The date is added only after D-459 is built, the file says so, and all checks pass (owner, 2026-12-31) | SEC-02, D-425, B-146 | Phase 5 can then be planned |
| D-461 | The branch of Phase 4 may be pushed, and a pull request opened, after the final check passes. The merge still waits for the owner (owner, 2026-12-31) | D-430 | The automatic checks run only after a push |
| D-462 | On the role screen, a change of the permissions alone also compares the version of the role. It is built and tested in Phase 6 (owner, 2026-12-31) | D-457, D-458, AUDIT-04 | The audit entry then never shows an old name of the role |
| D-463 | App code starts no database transaction of its own, and a check fails when it does. A feature that needs one asks the owner first (owner, 2026-12-31) | D-447, D-457 | After an undone transaction the log could keep a name that was never saved |
| D-464 | The approval of the threat model (D-460) also holds with D-462 and D-463 written in it. Anything else new is asked again (owner, 2026-12-31) | SEC-02, D-460 | The file changed after the first approval |
| D-465 | The last private finding of Phase 1 gets a private advisory on GitHub, as a draft (owner, 2026-12-31) | D-45, D-101 | The details stay out of the public files |
| D-466 | The owner agrees with the verdict on the 35 "must not" rules of Phase 4 that rest on judgment: none is broken (owner, 2026-12-31) | 04-VERIFICATION | No test can prove them |
| D-467 | App code never switches off the transaction of a save, and the build stops it (owner, 2026-12-31) | D-463, AUDIT-04 | Otherwise a change could be saved and its audit entry not |
| D-468 | The approval of the threat model also holds with D-467 written in it (owner, 2026-12-31) | SEC-02, D-460, D-464 | The file changed after the approval |

### Follow-on effects to carry into requirements

- API-09 asks for daylight saving tests. Manila has none. The useful test is a server running in a different time zone from the parish.
- The schedule's language list must include Filipino. The design's "Mass in Spanish" entry stays as development sample data only.
- The parish is in the Philippines, so its Data Privacy Act may apply to staff accounts and to names in notices. This needs research. Nothing is decided.

### Facts still needed

| Item | Needed by |
|---|---|
| Measured on the parish account: idle time, proxy, self-contained hosting, database version. Support's answers are in `phases/01-core-gates/01-HOST-QUESTIONS.md` (D-85) | First deploy, Phase 6 |
| Existing SPF, DKIM and DMARC records, if the new domain has any, kept out of git | Phase 6 |
| Cloudinary account, with PDF delivery turned on | First phase with uploads |
| Real parish details and photos to replace the bracketed placeholders | Launch |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check: still the right priority?
3. Audit Out of Scope: reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-31 after Phase 4*
