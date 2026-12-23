# Project Research Summary

*Created: 2026-12-22T21:45:00-06:00 · Updated: 2026-12-22T21:45:00-06:00*

**Project:** Our Lady of Mt. Carmel Parish (OLMCP)
**Domain:** Catholic parish website plus staff admin portal, Philippines, on low-memory shared Windows hosting
**Researched:** 2026-12-22
**Confidence:** MEDIUM overall

> **Nothing proposed here is decided.** Rulings D-01 to D-27 and the PRD stand as written. Every recommendation, phase move and new item below waits for the owner's yes.

**IDs used here:** `D-xx` is a ruling. `G-xx` is a question in FEATURES.md. `X-xx` is a proposal in PITFALLS.md. `STACK A` to `STACK K` are the approvals in STACK.md section 8. `ARCH` is ARCHITECTURE.md. `ARCH SQ1` to `SQ6` are its six schedule questions.

## Executive Summary

This is a small content site with a well-protected staff portal. All four researchers found the scope sound and the fixed stack workable. The recommended shape is one .NET 10 app, one React app split into public and admin parts, one SQL Server database, and Cloudinary for photos and PDFs. No second service is needed.

The PRD needs a few corrections before the roadmap. The approved early deploy has no deploy work in front of it. Sign-in needs roles and the audit log one phase earlier than planned. Phase 1 holds 55 of the 199 requirements, before any screen exists. The calendar rules also do not yet fit Philippine practice: Simbang Gabi runs nine days and drops only some regular Masses, and Good Friday may have no Mass at all.

The main risks are a wrong Mass time, sign-in faults, the 256 MB memory limit and unknown host behavior. The best answers are: settle the special-date rules before writing requirements, build codes and sessions ourselves instead of using Identity's defaults, never open photos inside the app, and deploy an empty app to the real host early.

## Key Findings

### Recommended Stack

Details, versions and dates are in [STACK.md](STACK.md). No version is approved yet. Nothing was installed or run together, so phase 1 must prove that the set works.

**Core technologies:**
- **.NET 10.0.16 family** (ASP.NET Core, EF Core, Identity): the fixed platform. Do not use Identity 10.0.15, which has a known hole. 10.0.16 passes the 15-day rule on 2026-12-23.
- **SQL client 6.1.8:** comes with EF Core. Versions 7 and 8 use far more memory on long text.
- **React 19.3.1, Vite 8.4.1, Tailwind 4.3.5, zod 4.6.7:** the fixed client stack, at versions old enough to pass.
- **React Router, TanStack Query, React Hook Form, Tiptap, `uqr`:** proposed client additions. All MIT.
- **MailKit 5.0.0, HtmlSanitizer 11.0.75, Serilog.AspNetCore 10.0.0:** proposed server additions.
- **Vitest in a real browser, Playwright, xUnit v3, Testcontainers, ArchUnitNET:** proposed test tools.

**Critical points:**
- The starter's lock file has packages that are too new, such as `vite` 8.4.5. Replace it in phase 1.
- Remove the three `@vitejs/devtools` packages. One package they bring in states no license.
- Do not use `@lhci/cli`, PDFsharp 6.5 or later, or ImageSharp 4. Their licenses do not fit.
- Use betterleaks 1.10.1. Version 2.0.3 is only 6 days old.

### Expected Features

Details are in [FEATURES.md](FEATURES.md). Nothing in the PRD should be removed.

**Must have (table stakes, already in the PRD):**
- Next Mass, weekly schedule and special times
- Confession and Adoration times
- Address, map link, office hours, tap to call
- News, notices and the weekly bulletin
- Sacrament pages and a privacy page

**Gaps that visitors would notice (proposals):**
- A way to show a bank account or GCash QR code for giving (G-01)
- A link to the parish Facebook page (G-07)
- A second phone number (G-13)
- How to ask for a Mass intention (G-12)

**Should have (what sets this site apart):**
- A Next Mass answer that is right on holy days. This is the core value, so spend the most test effort here
- Notices that hide themselves, and staff warnings about missing holy day times
- Good link previews on Facebook and Messenger (S-07, approved)

**Defer (v1.x or v2+):**
- More monthly patterns, such as "second Saturday"
- A calendar file for phones
- A Filipino version of the site's own text

### Architecture Approach

Details are in [ARCHITECTURE.md](ARCHITECTURE.md). The server is one app made of vertical slices. Slices never call each other. Shared rules, such as the schedule calculation, sit in one place that both the public site and the dashboard use.

**Major components:**
1. **Public and admin modules:** separate parts of one React app. Admin code loads only when needed.
2. **API client:** one `fetch` client for timeouts, errors and sign-in refresh.
3. **Feature slices:** one use case each, with its own request, response, rules and tests.
4. **Permissions:** refuse everything that is not declared. Read permissions from the database on every request.
5. **Audit writer:** adds its entry to the same save as the change.
6. **Email worker:** reads waiting emails from a database table, so a restart loses nothing.
7. **Schedule calculator:** one function that answers "what happens on this date?"

### Critical Pitfalls

Details are in [PITFALLS.md](PITFALLS.md).

1. **Phase 1 never ends.** Split it, and ask for package approvals as one table for each phase.
2. **The first real deploy comes too late.** Move the deploy work to the end of phase 2, then measure the host.
3. **The special-date model cannot hold the real calendar.** Put the "replaces" choice on the date. Turn an owner-approved table of examples into tests.
4. **Identity's ready-made parts break the PRD.** Its emailed code is not random or single-use. It stores recovery codes and authenticator keys as readable text. Build those parts with tests first.
5. **Staff are signed out or locked out by accident.** Two tabs or a weak signal can look like theft. Strangers can lock a known email. A lost phone can lock out the only IT Admin.
6. **"Today" is wrong between midnight and 8 AM in Manila.** Use one parish clock everywhere.
7. **Opening a photo in the app uses about 200 MB.** Stream uploads and let Cloudinary resize.

## Owner decisions needed

Ranked by impact inside each table. Duplicates across the four files are merged.

### Needed before requirements or roadmap

These change the scope, the data model or the phase order.

| # | Question | Recommended answer | Source IDs | Needed before |
|---|---|---|---|---|
| 1 | On a special date, what may staff do with the regular times? Today the choice is all or nothing. | Store the choice once for each date. Allow: add, replace all, drop only the ticked ones, or "No Mass today" with a note. "Replace all" also drops Confession and Adoration. If every special time is hidden, regular times return and staff are warned. | G-02, X-05, ARCH SQ1 to SQ3 | Requirements |
| 2 | May one special entry cover several days in a row, such as December 16 to 24? | Yes: a first date and an optional last date. It saves typing the same entry nine times. | G-03 | Requirements |
| 3 | May the deploy, role, audit and other work move to earlier phases? | Yes, as listed under "Which requirements move". The approved early deploy (D-26, S-06) cannot happen without it. | X-02, ARCH build order | Roadmap |
| 4 | May phases 1 and 3 each be split in two? | Yes. Smaller steps show progress sooner. This makes 12 phases, above the PRD's 6 to 10. | X-01, ARCH build order | Roadmap |
| 5 | How should the site keep staff signed in: the rotating tokens you asked for, or one simpler session? | Keep your AUTH-10, and add a 30-second grace time so two tabs do not sign anyone out. The researchers disagree: see "Where the researchers disagree". | X-03, ARCH sign-in | Requirements |
| 6 | Where should "Give Online" go? D-19 makes it a web address, but a bank account or GCash QR code has none. | A "Give" page that staff edit, with an optional outside link. Changing payment details asks for the password again and emails the IT Admin. | G-01 | Requirements |
| 7 | Should staff mark whether a text is in English or Filipino? | Yes: one small choice, set to English by default. Screen readers need it, and WCAG AA requires it. It touches every content type, so it is costly to add later. | G-09 | Requirements |
| 8 | Which small public additions do you want? Pick any: (a) a Facebook link, (b) a second phone number, (c) a "Mass Intentions" page with no form. | All three. Each is a small field or page. | G-07, G-13, G-12 | Requirements |

### Can wait for its phase

"Phase 1" means 1a or 1b in the suggested order below.

| # | Question | Recommended answer | Source IDs | Needed before |
|---|---|---|---|---|
| 9 | May each phase work on its own branch? The planning tool is now set to commit straight to `main`, which breaks your merge rule. | Yes: one branch for each phase. | X-14 | Phase 1, before any code |
| 10 | Which tool checks the client code: Oxlint or ESLint? | Oxlint, with TypeScript 7.0.2. It needs no new license exceptions. ESLint needs three or four, and TypeScript 6.0.3. | STACK C, STACK D, X-09 | Phase 1 |
| 11 | May two free Microsoft files that come with the SQL Server client be used? Their terms are Microsoft's own, not MIT. | Yes, by name. Keep the second one, `Microsoft.Identity.Client.NativeInterop`, out of the published app. Its terms do not allow sharing it. | STACK B | Phase 1 |
| 12 | May we use the Microsoft 10.0.16 packages? | Yes. No exception is needed from 2026-12-23. | STACK A | Phase 1 |
| 13 | Where do server tests live? | In each feature folder, as you asked in API-03. A separate project runs them, so they never ship. The researchers disagree: see below. | STACK J, ARCH project structure | Phase 1 |
| 14 | Do you approve the test and checking tools? | Yes, as one table. BannedApiAnalyzers still needs its version check. | STACK G, ARCH decisions | Phase 1 |
| 15 | Which betterleaks version? | 1.10.1 now, version 2 later. | STACK K | Phase 1 |
| 16 | May the starter's devtools go, and may CI skip the Visual Studio client project? | Yes to both. | STACK I | Phase 1 |
| 17 | Where do security holes that are not fixed yet get written down? The repo is public. | In a private GitHub advisory. The public record says only that one is open. | X-06 | Phase 1 |
| 18 | How may the merge script handle Dependabot's update PRs, which have no checklist? | You add the checklist before merging. | X-13 | Phase 1 |
| 19 | How should the speed score block a merge, given that it changes from run to run? | Block on the middle result of several runs. The researchers suggest 3 or 5. | X-10, STACK 2.5 | Phase 1 |
| 20 | Add a weekly check that changes the code on purpose to see if tests notice? | Yes, but only for permissions, dates, sessions and special dates. Its package needs a review. | X-08 | Phase 1, or later |
| 21 | Do you approve the client packages? | Yes, in the phase that first needs each one: router and query in 2, forms and QR code in 3, story editor in 5. | STACK E | Phases 2, 3 and 5 |
| 22 | Do you approve the server packages? | Yes, in the same way: Serilog in 1, MailKit in 3, HtmlSanitizer in 5. | STACK F | Phases 1, 3 and 5 |
| 23 | May pictures of the design be saved in the public repo? | Your call. The written design contract is enough to build from. | X-07 | Phase 2 |
| 24 | May older deploy packages be kept longer than GitHub's 90 days? They would be public. | Yes, keep the last few, once they are proven to hold no secrets and not to include the second Microsoft file from question 11. | X-12 | Phase 2 deploy, at the latest phase 10 |
| 25 | Where do the sign-in keys live: a private folder on the host, or the database? | The private folder, if the host allows it. Otherwise the database, with the keys encrypted. | ARCH data protection, STACK 2.1 | Phase 3, tested in phase 2 |
| 26 | How do we stop the only IT Admin from being locked out for good? | Have two IT Admins, or a written emergency step, before launch. | PITFALLS pitfall 8 | Phase 3 |
| 27 | Should strangers' wrong tries block a person on a browser they already use? | No. Let known browsers keep trying. This changes how P-05 works. | X-04 | Phase 3 |
| 28 | May recovery codes be stored only as hashes, and authenticator keys encrypted? | Yes. | ARCH sign-in, STACK 2.4 | Phase 3 |
| 29 | May waiting emails be kept in a database table that never holds the readable code? | Yes. The code is made at the moment of sending. | ARCH email | Phase 3 |
| 30 | Do you approve these times: access cookie 10 minutes, and "password asked recently" 10 minutes? | Yes. | ARCH sign-in | Phase 3 |
| 31 | How is the first IT Admin made? | A one-time setup key in the host's private settings, which sends a normal invitation. | ARCH data flows | Phase 3 |
| 32 | May the audit log hold names and email addresses? | Names yes, full email addresses no. | ARCH audit | Phase 3 |
| 33 | Who writes the Privacy page and answers privacy requests? | The parish names a person, and asks the diocese for a standard notice. | G-17 | Phase 5 |
| 34 | What are the rules for names of the sick and photos of children? | Never publish names of the sick. Show staff a short reminder about permission when they add names or photos. | G-08, X-11 | Phase 5 |
| 35 | What happens with photos over 25 megapixels? The free storage plan refuses them. | A clear message in v1. Shrinking them in the browser can come later. | ARCH uploads, PITFALLS section 5 | Phase 5 |
| 36 | Do we write our own small Cloudinary client, or use the official package? | Our own, about 100 lines with tests. | STACK H | Phase 5 |
| 37 | Which address parts are optional? Metro Manila has no province. | Barangay, province and ZIP code are optional. | G-14 | Phase 5 |
| 38 | What exactly is on the fixed lists of Mass types, languages and places? | Start from the list in G-04, checked by the parish office. Include "Other" and "Cemetery". | G-04 | Phase 6. Ask the parish early |
| 39 | Does the home page week show real dates or a typical week? | Real dates, with special times included. | G-05, ARCH SQ4 | Phase 6 |
| 40 | When does "First Friday only" show in the week view? | Only in the week it applies. The full schedule page always lists it. The researchers disagree: see below. | G-05, ARCH SQ5 | Phase 6 |
| 41 | Does Next Mass include chapels, and what shows once a Mass has started? | Main Church first. Move to the next Mass at the start time. | G-06, PITFALLS section 11 | Phase 6 |
| 42 | How do midnight Mass and overnight times work? | Show midnight Mass as "Midnight, December 24 to 25". An entry may not pass midnight: use two entries. | FEATURES edge cases, ARCH SQ6 | Phase 6 |
| 43 | Where do Holy Week services show on phones? | On the full schedule page, with a "Special times this week" line above the four tabs. | G-10 | Phase 6 |
| 44 | "Vigil Mass" or "Anticipated Mass"? | "Anticipated Mass", as the Philippine parishes read say. This changes designed wording. | G-15 | Phase 6 |
| 45 | What happens to photos in drafts? Anyone with the exact address could open them. | Accept this, with long random names. | PITFALLS section 10 | Phase 7 |
| 46 | Show the file size beside "Download PDF"? | Yes. | G-16 | Phase 8 |
| 47 | How long do past bulletins stay public? They can hold names. | No recommendation from research. Ask the parish. | PITFALLS section 6 | Phase 8 |
| 48 | Which days should "Needs attention" watch? | The list in G-11, checked by the parish, with a warning 30 days ahead. | G-11, PITFALLS pitfall 12 | Phase 9 |

### Facts to ask for now

They take time to arrive, and later phases wait for them.

| Who | What | Needed before |
|---|---|---|
| Host support | .NET 10 patch, idle timeout, email limits, proxy and its address range | Phase 1a (HOST-01) |
| Host support | SQL Server edition, a private folder outside the site, how the 256 MB is measured, whether an account can move to the Asia data center | Phase 2 |
| Owner | Which data center is the account in? Moving before launch is much easier | Phase 2 |
| Owner | Do any parish mailboxes on this domain live with another provider? What SPF, DKIM and DMARC records exist? | Phase 3 |
| Parish office | Holy day list, fiesta date, chapels, Mass types | Phase 6 |

## Where the researchers disagree

| Topic | Side one | Side two | Suggested way forward |
|---|---|---|---|
| **Staying signed in** | ARCHITECTURE: keep rotating tokens. It is the only design that meets AUTH-10 as the owner wrote it, and it can reveal a copied cookie | PITFALLS (X-03): use one server-side session. Every request already checks the database, so rotation adds risk and little gain | AUTH-10 is the owner's own requirement, so keep it unless the owner changes it. Both sides agree that rotation needs a grace time of about 30 seconds. The simpler option would drop AUTH-10, AUTH-13 and NET-03, and change part of D-18 |
| **Where server tests live** | STACK (J): a separate project whose folders mirror the features. It says tests inside the web project would ship with the app | ARCHITECTURE: tests stay in the feature folders. The app leaves them out and a test project links them in. It ran this, and no test code was published | API-03 is the owner's own requirement, and the tested method meets it. That answers the concern in STACK |
| **Lock file and license exceptions** | STACK: replace the starter's lock file, use Oxlint, and hold `graceful-fs` at 4.2.11. Then only the two Microsoft files need exceptions | PITFALLS (X-09): judge the starter as it is, with ESLint. Approve `minimatch`, `caniuse-lite` and the `lightningcss` platform packages | STACK's route needs fewer exceptions. PITFALLS missed the Microsoft files and one more ESLint package, `@isaacs/nonrecursive-glob-match`. Either way, make the D-05 exception for `lightningcss` clearly cover its platform packages |
| **What moves to phase 2** | PITFALLS (X-02): DEP-01 to DEP-06, DEP-08 and DEP-09 | ARCHITECTURE: the same, plus DEP-07 with the first database deploy | Move DEP-07 too, because `/health` needs a working database on that first deploy |
| **How to split phases 1 and 3** | PITFALLS: split phase 1 into core and extra gates. It does not split phase 3 | ARCHITECTURE: keep phase 1 whole and add to it. Phase 3 is the one that is too large | Split both. The two views do not conflict |
| **Default deny (ROLE-08, ROLE-09)** | ARCHITECTURE: both in phase 1, with ROLE-09 as a small version | PITFALLS: ROLE-08 in phase 1 or 3 | Move ROLE-08 to phase 1. Leave ROLE-09 in phase 4, where all roles exist. ROLE-08 already demands a test for undeclared endpoints |
| **Sign-in keys** | STACK: the database, which needs no host folder | ARCHITECTURE: a private folder, so a leaked backup does not hold the keys. PITFALLS accepts either | Test the folder on the first deploy, then choose |
| **Codes in waiting emails** | ARCHITECTURE: store only the intent, and make the code when sending | PITFALLS: store the code encrypted, clear it after sending, or cancel it | Store the intent. It fits AUTH-05 as worded |
| **Database context pool** | STACK: a small pool of 32 | ARCHITECTURE: no pool. It saves little and can mix up per-user state | No pool. Measure memory in phase 2 |
| **Speed score runs** | STACK: middle of 3 | PITFALLS: middle of 5 | The owner chooses in question 19 |
| **First Friday in the week view** | FEATURES: show it only in its own week | ARCHITECTURE: always show it with its note | Show it only in its own week, if the week shows real dates |

**Two effects that no single file states:**
- ARCHITECTURE's date model has a yes or no "replaces" switch and one row for each date. If questions 1 and 2 are approved, that model must also hold dropped regular times and date ranges. Redesign it at the start of phase 6.
- ARCHITECTURE groups types as Mass, Confession or Adoration. The list in G-04 also has Stations, novenas and processions, so a fourth group is needed.

## Implications for Roadmap

### Suggested phase order

This keeps the PRD's order. Letters show the proposed splits, so PRD phase numbers stay readable. The count uses the 199 PRD requirements only.

| Phase | PRD count | Suggested count |
|---|---|---|
| 1a. Core gates | 55 (all of phase 1) | 46 |
| 1b. Extra gates | | 12 |
| 2. Design system, shells and early deploy | 23 | 32 |
| 3a. Roles data, audit writer and email | 30 (all of phase 3) | 13 |
| 3b. Sign-in | | 23 |
| 4. Users, roles and audit screens | 30 | 22 |
| 5. Parish information, pages and uploads | 11 | 13 |
| 6. Mass schedule | 13 | 12 |
| 7. News and bulletin board | 12 | 10 |
| 8. Weekly bulletins | 5 | 5 |
| 9. Home and dashboard | 5 | 5 |
| 10. Launch | 15 | 6 |
| **Total** | **199** | **199** |

### Which requirements move

| Requirement IDs | From | To | Why |
|---|---|---|---|
| ROLE-08 | 4 | 1a | The first endpoints appear in phase 1 |
| API-08 | 4 | 1a | Every table needs its version from the start |
| API-09 | 6 | 1a | Sign-in expiry needs the parish clock. The full date tests still run in phase 6 |
| DEP-01 to DEP-09 | 10 | 2 | The approved early deploy needs them. DEP-10 stays in 10 |
| ROLE-01, ROLE-02, ROLE-05 | 4 | 3a | The first IT Admin needs a role |
| AUDIT-01, AUDIT-03, AUDIT-04 | 4 | 3a | Sign-ins and lockouts must be recorded from the first day. AUDIT-02 and the log screen stay in 4 |
| NEWS-03, NEWS-04 | 7 | 5 | Staff-edited pages likely need the same editor and cleaner |

**Splits inside a phase:**
- **1a:** API-01 to API-06, API-08, API-09, ROLE-08, WEB-01 to WEB-03, CI-01, CI-04, CI-06 to CI-08, GATE-01, REPO-01 to REPO-05, SUP-01 to SUP-06, SAFE-01 to SAFE-03, TEST-01 to TEST-06, TEST-08, CODE-01, CODE-02, SEC-01, SEC-03, SEC-04, SEC-08, HOST-01
- **1b:** CI-02, CI-03, CI-05, CI-09 to CI-12, GATE-02 to GATE-05, TEST-07
- **3a:** ROLE-01, ROLE-02, ROLE-05, AUDIT-01, AUDIT-03, AUDIT-04, MAIL-01 to MAIL-05, SEC-02, SEC-10
- **3b:** AUTH-01 to AUTH-14, ACCT-01, ACCT-09, NET-03, UI-04, UI-05, SEC-05 to SEC-07, SEC-09

Two notes on 1a and 1b:
- X-01 names only some of these IDs. The rest are placed by this summary.
- CI-02 finishes in 1b, but its build, test, lint and license steps run from 1a. X-01 puts only the merge script's tests in 1b. This summary moves the whole script there, so it is never used untested. The ruleset protects `main` until then, because the repo is public from the start (D-04).

**Approved rulings that still need requirement IDs and a phase.** They are not in the PRD's phase table.

| Ruling | Suggested phase |
|---|---|
| S-05 (required hygiene check), S-09 (betterleaks in CI), S-10 (npm age limit) | 1a |
| S-06 (early deploy), S-07 (page titles and share images; news part in 7) | 2 |
| S-02 (permission list) | 3a |
| D-15 (authenticator), D-16 (new code after 60 seconds), D-17 (ask for the password again), S-04 (keyed hash), S-11 (shared limits) | 3b |
| D-08 and D-19 (Pages and Links) | 5 |
| S-08 (maintenance notice), S-12 (ZAP signed in as staff) | 10 |

S-08 could also go in phase 9, but the daily job it watches arrives in phase 10.

### Phase 1a: Core gates
**Rationale:** every later phase is checked by these.
**Delivers:** an empty app that builds, tests, scans for secrets, checks licenses and refuses undeclared endpoints. One required check and a ruleset protect `main`.
**Addresses:** no visitor feature.
**Avoids:** endless gate work, wrong "today", license surprises, tests bent to fit the code.

### Phase 1b: Extra gates
**Rationale:** useful, but not needed to start safe work. Each gate must be on before the first phase that needs it.
**Delivers:** the merge script, ZAP, Lighthouse, size limits, weekly run, CodeQL, Dependabot and the deploy package.
**Avoids:** a flaky speed score that blocks good work.
**Note:** `queue: max` cannot be used together with cancelling older runs. Use one group for each commit on `main`, which the PRD already offers.

### Phase 2: Design system, shells and early deploy
**Rationale:** gives the first visible result and finds host surprises before sign-in is built on guesses.
**Delivers:** shared components, both layouts, page titles, real "not found" replies, and the empty app on the real host.
**Uses:** Tailwind tokens, React Router, TanStack Query, Web Deploy.
**Avoids:** a late first deploy, guessed design values, server names in public logs.
**Also:** commit one design contract, because `design/` is not in git. Measure memory, idle time, proxy, folders and distance to the Philippines.

### Phase 3a: Roles data, audit writer and email
**Rationale:** sign-in needs all three.
**Delivers:** the threat model, role and permission data, audit entries saved with each change, and email that survives a restart.
**Avoids:** lost emails, and mail that lands in spam. Test real delivery from the host here.

### Phase 3b: Sign-in
**Rationale:** the riskiest phase, so it gets its own step.
**Delivers:** password and code, sessions, two-tab safety, password reset, first IT Admin, then authenticator and recovery codes.
**Avoids:** Identity's defaults, random sign-outs, links used up by mail scanners, a locked-out IT Admin.

### Phase 4: Users, roles and audit screens
**Rationale:** builds screens on phase 3's data.
**Delivers:** invitations, custom roles, profile page, audit log screen and the full endpoint test (ROLE-09).
**Avoids:** a Parish Admin giving more power than they have.

### Phase 5: Parish information, pages and uploads
**Rationale:** the first uploads and formatted text. Later phases reuse both.
**Delivers:** parish details, "Pages and Links", photo uploads, the editor and the text cleaner. Also the Give page, if approved.
**Avoids:** memory spikes, photo location data, an editor that breaks the security policy.

### Phase 6: Mass schedule
**Rationale:** the core value, with the most special cases. It needs no uploads, so it could swap with phase 5.
**Delivers:** regular and special times, Next Mass, week view and full schedule page.
**Avoids:** sending people to a Mass that is not happening. Give it its own time budget.

### Phase 7: News and bulletin board
**Rationale:** reuses phase 5's editor and uploads.
**Delivers:** news posts, drafts, notices that end on time.
**Avoids:** drafts leaking through share previews, private names in notices.

### Phase 8: Weekly bulletins
**Rationale:** reuses phase 5's storage.
**Delivers:** PDF upload, current bulletin and archive.
**Avoids:** blocked PDF delivery and old files that stay cached.

### Phase 9: Home and dashboard
**Rationale:** needs real data from every area.
**Delivers:** the finished home page and a dashboard on true numbers.
**Avoids:** a dashboard and public site that disagree about "today".

### Phase 10: Launch
**Rationale:** final proof, not first contact with the host.
**Delivers:** daily maintenance job, load test, restore test, rollback proof and a signed-in security scan.
**Avoids:** a rollback with no package left to use.

### Phase Ordering Rationale

- Gates and default deny come first, so nothing has to be checked twice.
- The real host is met in phase 2, because later design choices depend on it: key storage, rate limits, email and memory settings.
- Roles, audit and email come before sign-in, because sign-in writes to all three.
- Uploads and text cleaning come once, in phase 5, then get reused.
- The dashboard comes last, because it reads everything.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2:** host facts, and Web Deploy rules that keep needed files.
- **Phase 3b:** threat model details, token rotation, and reply timing that could reveal accounts. Start the threat model in 3a.
- **Phase 5:** the editor under the strict security policy, and proof that Cloudinary removes location data from the original.
- **Phase 6:** the parish's real calendar and the date model. This is mostly questions for people, not web research.
- **Phase 10:** a load test that matches how the host measures memory.

Phases with standard patterns (skip research-phase):
- **Phases 4, 7, 8 and 9:** they reuse parts that are already built. For phase 8, test the PDF page count early.
- **Phases 1a and 1b:** already covered here. They need version checks, not more research.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH for versions and licenses, MEDIUM for fit | Read from the registries. Nothing was run together |
| Features | MEDIUM | Five parish sites and news lists, mostly Metro Manila |
| Architecture | MEDIUM to HIGH | Official docs and source code. Several parts were tested locally, none on the host |
| Pitfalls | MEDIUM | HIGH for GitHub, .NET and licenses. LOW for host behavior |
| Privacy law | MEDIUM for the text, LOW for how it applies to a parish | Not legal advice. The regulator's site could not be read |

**Overall confidence:** MEDIUM

### Gaps to Address

- **Host behavior:** idle time, proxy, private folder, email limits and memory rule are unknown. Ask support now, and measure in phase 2.
- **The parish calendar:** no public source is good enough. The parish office must supply it before phase 6.
- **The whole package set:** not yet built together. Phase 1a proves it, including that the app connects without the second Microsoft file.
- **NuGet licenses:** the final list is not confirmed. Check it from the real lock file in phase 1a.
- **Cloudinary:** location data removal, photo rotation and PDF page count need a real test in phase 5 or 8.
- **Privacy duties:** ask the diocese before the Privacy page is written.
- **Memory:** the local tests show direction only. HOST-02's load test decides.

## Sources

Full lists with links are in each research file. All were read on 2026-12-22.

### Primary (HIGH confidence)
- npm, NuGet and OSV registries: versions, dates, licenses and advisories
- ASP.NET Core Identity source, .NET 10 branch: code, recovery code and key storage
- Microsoft docs: permissions, anti-forgery, EF Core saves, data protection, memory
- GitHub docs: concurrency, artifact retention, required checks, schedules
- RFC 9700, RFC 6238 and NIST SP 800-63B-4: token rotation and one-time codes
- This repo's `package-lock.json`: 219 packages. The license findings were checked again for this summary

### Secondary (MEDIUM confidence)
- Five Philippine parish sites and several news lists: Mass patterns, giving and contact habits
- Republic Act 10173, read from a law library copy
- Cloudinary docs and plan pages: limits, PDF delivery, metadata removal
- The host's own plan and support pages

### Tertiary (LOW confidence)
- Search summaries: Commission circulars, sender rules, PDF downloads inside Messenger
- Speed estimates from the Philippines, based on Singapore figures
- Local memory measurements of a nearly empty app

---
*Research completed: 2026-12-22*
*Ready for roadmap: yes, once questions 1 to 8 are answered*
