# Phase 4: Roles data, audit writer and email - Research

*Created: 2026-12-30T23:47:19-06:00 · Updated: 2026-12-31T00:33:28-06:00*

**Researched:** 2026-12-30
**Domain:** EF Core 10 on SQL Server, audit in the same save, a database email queue, SMTP with MailKit, threat modeling
**Confidence:** HIGH for the existing code, packages and MailKit's behavior. MEDIUM for the queue design until its tests run on a real database.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

The IDs are the project's own rulings in `.planning/PROJECT.md`. The owner made D-403 to D-425 on 2026-12-30.

#### Audit log
- **D-403:** Entries may hold people's names, never email addresses. An email change says only that it changed. This answers question 32.
- **D-404:** An entry holds the item, its name at that time and the names of the changed fields. Old and new values are kept only for role, permissions, status and publish state. Content is never copied.
- **D-405:** When an account is removed, its name stays in older entries until each entry is 2 years old.
- **D-406:** The IP address is kept only for sign-ins, failed sign-ins and lockouts. The table gets the field now. Phase 5 fills it.
- **D-407:** Changes with no person behind them are recorded as "System", with one short entry for each job.
- **D-408:** A change to audited data with no audit entry is refused, on the live site too.

#### Waiting emails
- **D-409:** Emails wait in a database table that holds what to send and for which account, never the readable code or link. The code or link is made at the moment of sending. A retry makes a new one and the older one stops working. This answers question 29.
- **D-410:** Sign-in codes and password resets: 3 tries within about 5 minutes. Invitations and notices: 5 tries over about a day.
- **D-411:** A final failure goes to the technical log, without code, link or full address, and is marked in the table. It is not an audit entry. The user list of Phase 6 can then show "invitation not sent".
- **D-412:** Finished and failed rows are kept for 30 days.
- **D-413:** The app counts the emails of the last hour. Near the limit, codes and resets go first and the others wait. The limit is a setting. The cautious guess is 50 an hour (D-85).
- **D-414:** Just before sending, the app checks that the email is still needed. If not, it is dropped and marked "not needed".

#### Mail package and test inbox
- **D-415:** MailKit 5.1.1 with MimeKit.Core 5.1.1 is approved, both MIT. **Do not add it before 2026-12-31 16:29 UTC**, when it is 15 days old. This answers the MailKit part of question 22.
- **D-416:** Mailpit 1.35.1 (MIT) is the test inbox, on the PC as a Windows program and in CI. It listens only on the same machine. Do not use the 1.34.1 named in the research: versions up to 1.35.0 have a published security problem.
- **D-417:** Outside the live site, the app refuses to start when the mail server is not on the same machine.
- **D-418:** On the live site, missing or wrong mail settings do not stop the site. Emails wait and the log says why.
- **D-419:** The dev command starts and stops the test inbox together with the app. The project's tool script downloads it once and checks the file. It starts empty each time.

#### Roles
- **D-420:** Parish Admin starts with 8 of the 10 permissions: all except "manage roles" and "view audit log". IT Admin always has all ten.

#### Emails
- **D-421:** Emails are simple styled HTML with no pictures: the parish name, short text, one large code or button, and a short footer. Each also has a plain-text version (MAIL-05).
- **D-422:** This phase makes the layouts of all emails, not only a test email. The list is under Specific Ideas. The owner approves how they look and read.
- **D-423:** Emails are in English only.

#### Threat model
- **D-424:** The threats and defenses are in the public repo. A hole that is not fixed yet goes in a private GitHub advisory, and the public file says only how many are open (D-45).
- **D-425:** The owner approves it at the end of this phase. Phase 5 is not planned before that. Other work in this phase does not wait.

#### Answers given on 2026-12-30, after the discussion
- **D-426:** "Confirm your new email address" retries like sign-in codes: 3 tries within about 5 minutes.
- **D-427:** Nobody reads replies. The footer of every email says so and gives the parish contact.
- **D-428:** `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.16 is approved, with `Microsoft.Extensions.Identity.Stores` 10.0.16 that it brings in. Use them in this phase only if the plans need them.
- **D-429:** The notice to an old email address keeps that address in its own waiting row, erased as soon as the email is sent or finally fails. This is the only exception to D-409.
- **D-430:** While the owner is away, the phase is planned, checked and built on this branch, as far as nothing needs the owner. Park questions, approvals and manual checks in `.planning/BACKLOG.md`. No push and no merge.

### Claude's Discretion

- Table and class names, the wait between tries within D-410, how rows are claimed, and how close to the limit "near" is in D-413.
- Whether CI runs Mailpit as a program or as a container of the same version.

### Deferred Ideas (OUT OF SCOPE)

- The privacy notice should say that the audit log keeps staff names for 2 years and IP addresses of sign-ins (D-405, D-406). For the phase that writes it.
- "Invitation not sent" with a resend in the user list: Phase 6 (D-411).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ROLE-01 | Two roles are seeded: IT Admin and Parish Admin. | Pattern 1: rows written once in the migration |
| ROLE-02 | Permissions are data. Roles and their grants are stored in the database, and no code checks a role by name to decide access, except the protection of IT Admin accounts in ROLE-07. | Pattern 2: a flag instead of a name, banned calls and a rename test |
| ROLE-05 | The IT Admin role always has every permission. | Pattern 2: the flag gives the full list from code, whatever the grant rows say |
| ROLE-14 | The permission list starts with: edit parish information, manage schedule, manage news, manage bulletin board, manage weekly bulletins, manage pages, view users, manage users, manage roles, view audit log. | Pattern 1: one list in code, compared with the stored rows by a test |
| AUDIT-01 | Every staff action that changes data is recorded: who, what, when and which item. Sign-ins, lockouts and role changes are recorded too. | Pattern 3: entry shape, "System" entries, IP field. Real entries follow in Phases 5 and 6 |
| AUDIT-03 | Entries never hold passwords, codes, tokens or links that grant access. | Pattern 3: values only for the four kinds of D-404, tested with planted secrets |
| AUDIT-04 | The change and its audit entry are saved together or not at all. | Pattern 3 and 4: one save, a check that refuses, two forced-failure tests |
| MAIL-03 | Sending does not block the web request. Failed messages are retried a limited number of times and then logged without the code, link or full address. | Patterns 5 to 7: queue, worker, claim, retry, limit |
| MAIL-04 | Development and tests use a fake mail server and never send real email. | Pattern 8: Mailpit and the start check |
| MAIL-05 | Every email has a plain-text version. | Pattern 9: one content object, two outputs |
| SEC-02 | A threat model, informed by MITRE ATT&CK and CAPEC, exists before the sign-in phase and is updated when the attack surface changes. OWASP ASVS is checked where it helps. | Pattern 11: scope, format, threat list |
| SEC-10 | Logs never hold passwords, codes, tokens or full email addresses. | Pattern 10: `SafeSink` extension |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- .NET 10, ASP.NET Core controllers, EF Core, SQL Server 2025. No axios. No new stack parts.
- Free only. MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, 0BSD and the named exceptions. Never GPL, AGPL, SSPL or commercial.
- Every exact package version is checked, at least 15 days old, and approved by the owner first. D-24 covers urgent fixes.
- Under 200 MB of memory under load.
- The repo is public: no secrets, real names, emails, server names, database names, domain names or parish data in a tracked file.
- No inline SQL in application code. Generated migrations are the exception. No database triggers without approval.
- Test first. Zero warnings. Evidence before "done". A skipped test fails CI.
- No schema drop, rename or lossy change without asking.
- Never set User or Machine environment variables. Never touch another project's databases, ports or processes. Never read stdin.
- Stage files by path. No push and no merge without the owner's word.
- Minimal comments, no em dash or en dash in code, comments or UI copy. Markdown files carry created and updated times.
- Open questions go to the owner. Away mode: park them in `.planning/BACKLOG.md` and go on (D-430).

## Summary

This phase needs four tables, one check inside `AppDbContext`, one background worker, and one new package pair. Nothing in it needs ASP.NET Core Identity yet. The role tables should be the project's own, and Phase 5 then adds the user tables with Microsoft's store beside them.

**One finding needs the owner.** D-415 approved MailKit 5.1.1 because it had "no published advisory for this version". That is no longer true. The author published five advisories that cover 5.1.1, on 2026-12-22 and 2026-12-29 [CITED: https://github.com/jstedfast/MailKit/security/advisories]. One touches our use: a hostile mail server can make the connection step burn processor time, and MailKit's time limit does not stop it. The fix is in 5.2.1, released 2026-12-28. The NuGet list that our build reads does not name them yet, so the build passes today. When it does, the build will fail, because the project fails on any listed advisory. See question 1. All other work can go ahead.

A small test on this PC proved the hardest part of D-408. EF Core lets the app see every `ExecuteUpdate` and `ExecuteDelete` before it runs, so a bulk change of audited data can be refused at run time. The guard must be a list of allowed types. A list of refused types missed one form of call in the test.

**Primary recommendation:** Build roles, audit and the queue first behind a small `IEmailSender` interface with a test double. Add the MailKit class last, after question 1 is answered.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Roles and grants | Database | API | The data is stored. The API reads it on each request (Phase 5) |
| "IT Admin has everything" | API | Database | The flag is stored. The code gives the full list |
| Audit entry | API | Database | The feature knows who and why. The database makes the save all or nothing |
| Refusing a change without an entry | API (`AppDbContext`) | none | No triggers are allowed, so the app is the only place |
| Email queue | Database | API | Rows survive a stopped app |
| Sending | API (background worker) | Mail server | Outside the web request |
| Email layout | API | none | Made on the server as text and HTML |
| Log cleaning | API (`SafeSink`) | none | One place that every log line passes |
| Test inbox | Developer and CI tooling | none | Never part of the published app |
| Browser | none | none | This phase has no screen and no new endpoint |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Microsoft.EntityFrameworkCore.SqlServer | 10.0.16 | Tables, save, bulk calls, interceptor | Already in the project [VERIFIED: Directory.Packages.props:18, `<PackageVersion Include="Microsoft.EntityFrameworkCore.SqlServer" Version="10.0.16" />`] |
| MailKit | 5.1.1 (D-415), see question 1 | SMTP with TLS | Approved. MIT. Published 2026-12-16T16:29:00Z [CITED: https://api.nuget.org/v3/registration5-gz-semver2/mailkit/5.1.1.json] |
| MimeKit.Core | 5.1.1 (D-415), see question 1 | Builds the message | Approved. MIT. Published 2026-12-16T15:32:34Z. No dependencies on net10.0 [CITED: https://api.nuget.org/v3/registration5-gz-semver2/mimekit.core/5.1.1.json] |
| Mailpit | 1.35.1 (D-416) | Test inbox, never published with the app | Approved. MIT. Published 2026-12-13 [CITED: https://github.com/axllent/mailpit/releases/tag/v1.35.1] |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Microsoft.Extensions.TimeProvider.Testing | 10.11.1 | A clock that tests move by hand | Retry, claim and limit tests. Already there [VERIFIED: Directory.Packages.props:19, `<PackageVersion Include="Microsoft.Extensions.TimeProvider.Testing" Version="10.11.1" />`] |
| TngTech.ArchUnitNET | 0.13.5 | Structure rules | Already there [VERIFIED: Directory.Packages.props:22, `<PackageVersion Include="TngTech.ArchUnitNET" Version="0.13.5" />`] |
| Microsoft.CodeAnalysis.BannedApiAnalyzers | 5.6.0 | Bans role-name calls at build time | Already there [VERIFIED: Directory.Packages.props:14, `<PackageVersion Include="Microsoft.CodeAnalysis.BannedApiAnalyzers" Version="5.6.0" />`] |

**Not needed in this phase:** `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.16. D-428 allows it "only if the plans need them", and they do not. Add it in Phase 5 with the user table.

If Phase 5 adds it, one new line appears in the lock file, and no more. I restored a scratch web project with it on SDK 10.0.405. The only package not already in the server's lock file was `Microsoft.AspNetCore.Identity.EntityFrameworkCore` itself [VERIFIED: local restore, 2026-12-30]. The other parts, such as Identity.Stores, are part of the shared framework, so the SDK leaves them out.

MailKit also asks for `System.Formats.Asn1` 10.0.0 or later. The framework supplies it, so it should not show in the lock file [ASSUMED: MailKit was not restored, because it may not be added yet]. If it does show, name it to the owner.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Own role tables | Identity's role tables (`IdentityDbContext`) | Brings four more tables, claims and a many-to-many link that breaks D-20 (one role each) |
| Queue in our table | Hangfire, Quartz or another job library | New packages, their own SQL and tables. Not approved and not needed |
| Override in `AppDbContext` | `SaveChangesInterceptor` | An interceptor must be registered. `HostReport` and the tests build the context straight from options, so it could be missed |
| Mailpit as a program in CI | Mailpit container | A container needs another workflow exception (D-162, D-176) and another pinned image |
| MimeKit | `MimeKit` meta-package | It also pulls in `MimeKit.Cryptography`, which signs and encrypts mail. Not used |

**Installation** (only after question 1, and not before 2026-12-31 16:29 UTC):

```xml
<!-- Directory.Packages.props -->
<PackageVersion Include="MailKit" Version="5.1.1" />
<PackageVersion Include="MimeKit.Core" Version="5.1.1" />
```

Add both as references in `OLMCP.Server.csproj`, restore once without `--locked-mode`, and commit the changed lock files. The gates `package-age.mjs`, `nuget-licenses.mjs` and `notices.mjs` in `tools/gates` then check them.

## Package Legitimacy Audit

The project's legitimacy tool covers npm, PyPI and crates, not NuGet or GitHub downloads. These were checked by hand on 2026-12-30 against the NuGet service, the NuGet vulnerability list (updated 2026-12-30T21:35Z) and the authors' own advisories.

| Package | Registry | Released | License | Source Repo | Findings | Disposition |
|---------|----------|----------|---------|-------------|----------|-------------|
| MailKit 5.1.1 | NuGet | 2026-12-16 | MIT | github.com/jstedfast/MailKit | Not deprecated. **Five advisories by the author cover it** | Approved in D-415. Ask again: question 1 |
| MimeKit.Core 5.1.1 | NuGet | 2026-12-16 | MIT | github.com/jstedfast/MimeKit | Not deprecated. Advisories on reading mail. We only write mail | Approved in D-415. Moves with MailKit |
| MailKit 5.2.1 | NuGet | 2026-12-28 | MIT | same | Not deprecated. No advisory names it. No issue filed in its repo since 2026-12-16. Two days old | **Not approved.** 15 days old on 2027-01-12 18:32 UTC |
| MimeKit.Core 5.2.1 | NuGet | 2026-12-28 | MIT | same | Not deprecated. No advisory names it. Recent issues are the author's own fuzz tests, all closed | **Not approved** |
| Mailpit 1.35.1 | GitHub release | 2026-12-13 | MIT | github.com/axllent/mailpit | Fixes GHSA-9m8h-fcwh-x67p, which covers 1.8.3 to 1.35.0 | Approved in D-416 |
| Microsoft.AspNetCore.Identity.EntityFrameworkCore 10.0.16 | NuGet | 2026-12-08 | MIT | github.com/dotnet/aspnetcore | Fixes GHSA-47j5-f64q-w7xc, which covers 10.0.0 up to 10.0.16 | Approved in D-428. Not needed yet |

**The five advisories that cover MailKit 5.1.1** [CITED: https://github.com/jstedfast/MailKit/security/advisories]:

| Advisory | Level | Fixed in | Does it touch us? |
|---|---|---|---|
| GHSA-pwrx-3g29-36r8 | medium | 5.2.1 | **Yes.** A hostile server's greeting burns processor time before sign-in. The time limit and cancel do not stop it |
| GHSA-gw8v-j6vv-6c69 | medium | 5.2.1 | Only if SCRAM sign-in is used and the server has a certificate we accept |
| GHSA-3g2r-x282-p7vr | medium | 5.2.0 | Only with NTLM sign-in. Not used |
| GHSA-9x56-r6gv-p5rr | medium | 5.2.1 | No. IMAP |
| GHSA-6c7g-q9xg-mxxp | medium | 5.2.0 | No. IMAP |

The practical risk is low, because the app connects only to the one server in its settings, over TLS. The build risk is higher. [VERIFIED: Directory.Build.props:11-13, `<NuGetAudit>true</NuGetAudit>`, `<NuGetAuditMode>all</NuGetAuditMode>`, `<NuGetAuditLevel>low</NuGetAuditLevel>`] and [VERIFIED: Directory.Build.props:7, `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>`]. So the day NuGet lists one of these, every build stops.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none. MailKit still needs the owner's answer, for the reason above.

**Mailpit files.** I downloaded both archives to a scratch folder, hashed them and listed them. I did not run them [VERIFIED: local download, 2026-12-30].

| File | SHA-256 | Program inside |
|---|---|---|
| `mailpit-windows-amd64.zip` | `9d2c3cff5066130b4ec441a6d4e8bc53bc291ad9eaaab640ae120f912d708d27` | `mailpit.exe` |
| `mailpit-linux-amd64.tar.gz` | `f4c0d62fcb32faa9747037990dc7667a255224055c9ed482511448fd85e94e20` | `mailpit` |

## Architecture Patterns

### System Architecture Diagram

```
 A feature (Phase 5 and later)
   | changes an item
   | adds an audit entry
   | adds a waiting email (kind + account, no code, no address)
   v
 AppDbContext.SaveChanges
   |-- audited change without an entry? --> refused, nothing saved
   |-- audit entry edited or deleted?  --> refused
   v
 One database transaction: change + audit entry + waiting email
   |                                    ^
   | commit                             | ExecuteUpdate / ExecuteDelete
   v                                    | on a type that is not allowed --> refused
 Wake-up signal (same app copy)         |
   v                                    |
 Email worker <--- timer, and once at start
   | 1. pick due rows: codes and resets first
   | 2. near the hourly limit? --> other emails wait
   | 3. claim the row (one conditional update) -- lost? --> next row
   | 4. still needed? -- no --> mark "not needed"
   | 5. make the code or link now, store its hash, build text + HTML
   v
 IEmailSender --> MailKit --> TLS required --> mail server (host)
              \-> loopback only ----------> Mailpit (PC and CI)
   | sent    --> mark sent, erase old address
   | failed  --> set next try, or mark failed, erase old address, log without address
   v
 Clean-up: finished and failed rows older than 30 days

 Every log line --> SafeSink --> file
```

### Recommended Project Structure

All names are proposals. The planner may change them.

```
OLMCP.Server/
├── Data/
│   ├── AppDbContext.cs            # tables, the audit check, the bulk-call guard
│   ├── Migrations/
│   ├── Roles/                     # Role, RolePermission, Permissions (the ten codes)
│   ├── Audit/                     # AuditEntry, AuditRules, AuditCheck, BulkCallGuard
│   └── Email/                     # WaitingEmail, EmailKind, EmailStatus
└── Shared/
    ├── Security/RolePermissions.cs  # reads what a role may do
    ├── Email/                     # queue, worker, sender, settings, layouts
    └── Logging/SafeSink.cs        # extended
OLMCP.Server.Tests/
├── Data/  Shared/  Unit/  Architecture/   # the folders that exist today
tools/
├── get-tools.sh                   # two new rows for mailpit
└── dev.mjs                        # new, see question 3
```

There is no `Features/` folder yet, and this phase has no feature with its own screen or endpoint. Keep the parts in `Data` and `Shared`. An existing rule stops both from using `Features`:
[VERIFIED: OLMCP.Server.Tests/Architecture/SliceRuleTests.cs:45-46, `public void DataAndSharedDoNotUseFeatures() =>` `Assert.True(StaysOutOf(Features, $"{Server}.Data", $"{Server}.Shared"));`]. So a later feature registers its own email handler with an interface from `Shared`.

### Pattern 1: Role tables and seeding

**Tables now**

| Table | Main columns |
|---|---|
| Roles | Id (Guid), Name (unique), HasEveryPermission (yes/no), row version |
| RolePermissions | RoleId + Permission (text code) as the key, row version |
| AuditEntries | see Pattern 3 |
| WaitingEmails | see Pattern 5 |

**Leave to Phase 5:** users, sign-in codes, reset links, invitations, sessions.

**What each choice means for Phase 5**

| Choice | Phase 5 then |
|---|---|
| **Own role tables, no Identity now (recommended)** | Changes the base class to `IdentityUserContext<User, Guid>`, adds `RoleId` to the user, and makes one migration that only adds tables. That works with the release before it |
| Identity's user tables now | Has the tables early, but this phase makes tables that nothing uses, and guesses at columns |
| Full `IdentityDbContext` with Identity's roles | Must fight a many-to-many role table to keep one role each (D-20), and `RoleManager` works by role name |

- **Keys are Guids made in the app.** The audit entry must name a new item before the save. A number made by the database is only known after it, which would need two saves.
- **Every table gets a row version** and dates use a date type, because D-108 asks for tests of both. This includes RolePermissions, AuditEntries and WaitingEmails.
- **Seed with `InsertData` written by hand in the migration.** Do not use `HasData`: "any changes to the data performed outside of migrations might be lost or cause an error" [CITED: https://learn.microsoft.com/en-us/ef/core/modeling/data-seeding]. Staff will edit grants in Phase 6. Do not use `UseSeeding`: for a SQL script run by an external tool the docs list the seeding call as "None" [same page], and this project ships a SQL script.
- **IT Admin gets the flag and all ten rows.** The success criterion says the ten permissions are stored. The flag is what counts when reading, so a later permission reaches the IT Admin with no data change. Parish Admin gets eight rows (D-420).
- Fixed Guids for the two roles live in one place. Only the seeding, its tests and ROLE-07 may use them.

**The ten codes** (names are proposals, the meanings are ROLE-14): `parish-info.edit`, `schedule.manage`, `news.manage`, `bulletin-board.manage`, `weekly-bulletins.manage`, `pages.manage`, `users.view`, `users.manage`, `roles.manage`, `audit.view`. Store the text, not a number. Reading ignores a code it does not know, because an older release can run on a newer database (DEP-10).

### Pattern 2: No access decision by role name

Three layers:

1. **Build:** add these to `BannedSymbols.txt`. The file is active and its rule is already an error.

```text
M:System.Security.Claims.ClaimsPrincipal.IsInRole(System.String);Check a permission, never a role name.
M:Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder.RequireRole(System.String[]);Check a permission, never a role name.
M:Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder.RequireRole(System.Collections.Generic.IEnumerable{System.String});Check a permission, never a role name.
P:Microsoft.AspNetCore.Authorization.AuthorizeAttribute.Roles;Check a permission, never a role name.
```

   Phase 5 adds the `UserManager` role calls. Plant one use of each in a scratch build first, to see that the ids are right [VERIFIED: the ids match the XML docs of the local .NET 10 reference packs. ASSUMED: that the ban works, because no build was run].

2. **Behavior:** on a separate database, rename both roles, then ask for their permissions again. The answers must be the same. Remove a grant row from the IT Admin, and it still has all ten.
3. **Endpoints:** `EndpointPolicyTests` already lists every access rule by hand (D-71). Phase 5 adds the permission rules there.

A search for the words "IT Admin" in code is not a good test. It catches comments and misses constants.

### Pattern 3: The audit entry

| Column | Note |
|---|---|
| Id, At (UTC), row version | |
| ActorKind | person, system or unknown. "Unknown" is for a failed sign-in |
| ActorId, ActorName | Name at that time (D-403, D-405). No foreign key, so removing an account cannot touch the entry |
| Action | a code, such as "role changed" |
| ItemKind, ItemId, ItemName | ItemId empty for a job entry that covers many items (D-407) |
| Changes | names of changed fields. Old and new values only for role, permissions, status and publish state (D-404) |
| IpAddress | empty in this phase (D-406) |

- Store `Changes` as one JSON text column through a value converter. A child table or owned type would show up in the change tracker and make the check of D-408 harder.
- Feature code never passes values. It passes the item and the action. The writer reads the changed fields from EF's change tracker and keeps a value only when the rule for that type lists the field. So a password cannot get in by mistake.
- Email address: the field name may show, never the value (D-403).
- Entries are never edited. The check refuses a changed or deleted `AuditEntry`. The two-year removal (OPS-04) is a bulk delete that a later phase allows by name.

### Pattern 4: The check of D-408

**Put it in `AppDbContext`**, by overriding the two methods that every save goes through. The class is empty today [VERIFIED: OLMCP.Server/Data/AppDbContext.cs:5, `public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options);`].

Rules:

- Each added, changed or deleted item of an audited type needs a new `AuditEntry` in the same save, with the same item kind and id.
- A child row counts as its parent. A changed `RolePermission` needs an entry for its `Role`.
- A "System" entry with an item kind and no id covers all items of that kind.
- Every type in the model is either in the audited list or in a short, hand-written list of types that are not audited: `AuditEntry` and `WaitingEmail`. A test reads the EF model and fails for a type in neither.
- **Plan for fields that are not audited.** In Phase 5, Identity's store saves by itself when a wrong password is counted or a security stamp changes. Without this, those saves are refused. Let the rule for a type list such fields from the start.

**Why one save is enough:** "all changes in a single call to `SaveChanges` are applied in a transaction. If any of the changes fail, then the transaction is rolled back" [CITED: https://learn.microsoft.com/en-us/ef/core/saving/transactions].

**Bulk calls.** `ExecuteUpdate` and `ExecuteDelete` "are completely unaware of EF's change tracker" [CITED: https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete]. Use an `IQueryExpressionInterceptor`, added in `OnConfiguring` so that no way of building the context misses it.

I ran this on SDK 10.0.405 with EF Core 10.0.16 and no database [VERIFIED: local test, 2026-12-30]:

| Call | List of refused types | List of allowed types |
|---|---|---|
| `Roles.ExecuteUpdateAsync` | refused | refused |
| `Roles.Where(..).ExecuteDeleteAsync` | refused | refused |
| `Roles.ExecuteDelete` (not async) | refused | refused |
| Delete of roles reached through another table | refused | refused |
| Update through `Select(r => new { r, ... })` | **got through** | refused |
| Update of emails | allowed | allowed |
| Delete of emails filtered by a role | allowed | allowed |
| Plain read of roles | allowed | allowed |

"Allowed" means the call went on to the database step, which failed because there was no server. So use the **allowed list**. It starts with `WaitingEmail` only.

One open point: EF keeps compiled queries, so the interceptor may run once for each query shape. A refused call throws before it is stored, so it should be refused every time [ASSUMED]. The test must make the same refused call twice.

**Forced-failure tests for AUDIT-04**, both on the real database:

1. The entry fails: give the new entry an id that already exists. The save throws, and the role is unchanged when read with a new context.
2. The change fails: change the role in a second context first, so the row version is old. The save throws, and no new entry exists.

### Pattern 5: The queue table

| Column | Note |
|---|---|
| Id (Guid), Kind (text), AccountId (Guid) | No foreign key until Phase 5 has users |
| Reference (Guid, optional) | The invitation or change it belongs to. Never a code or link |
| OldAddress (optional) | Only for the notice to an old address (D-429) |
| Status | waiting, sent, failed, not needed |
| CreatedAt, NextTryAt, Tries, LastTryAt, FinishedAt | |
| ClaimId, ClaimedUntil | Who is sending it now |
| Row version | D-108 |

- Queue method: `Add(kind, accountId, reference)`. It only adds to the context. The feature's own save stores it with the change. A second method, only for the old-address notice, takes the address.
- The same update that sets sent, failed or not needed sets `OldAddress` to empty.
- Index on Status and NextTryAt. Do not use a filtered index or a check constraint here: both need SQL text in the model code.
- A database backup taken while a notice waits can still hold the old address. Say so in the threat model.

### Pattern 6: Claim, retry, limit

**Claim.** Two copies of the app can run for a short time. The claim is one conditional update, and the number of changed rows says who won. This is the way Microsoft's page describes for bulk calls [CITED: https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete].

- Count the try **at the claim**, not after sending. An app that crashes while sending then cannot try forever.
- The claim ends after 2 minutes. One send may take 8 seconds at most, so a live claim is never taken over.
- The final update also asks for the same `ClaimId`. No row changed means another copy took over. Log it and change nothing.
- A due row that already used all its tries is marked failed, not sent.
- Pick only kinds that this release knows. An older release then leaves newer emails alone.
- Delivery is "at least once". If the mail server accepts the email and the database update then fails, a second one goes out. The texts already say "use the newest email".

**Waits between tries** (proposal within D-410 and D-426)

| Kind | Tries | At |
|---|---|---|
| Sign-in code, reset, confirm new address | 3 | 0, 1 and 4 minutes |
| Invitation, address changed, payment details changed | 5 | 0, 5 minutes, 1 hour, 6 hours, 24 hours |

**Hourly limit (D-413).** Add up `Tries` of rows whose `LastTryAt` is in the last hour, without "not needed" rows. This can count too many, never too few. Setting: 50. "Near" is 10 below the limit. At 40, only codes, resets and address confirmations go. At 50, nothing goes. A row that waits for the limit uses no try.

**Still needed (D-414).** Each kind has one handler that answers either "send this" or "not needed". It loads the account, makes the code or link, saves its hash, and returns the content. The hash is saved **before** sending. This phase builds the interface and tests it with a planted handler. Phases 5 and later add the real ones. A kind with no handler stays waiting.

**Clean-up (D-412).** `ExecuteDelete` on rows with `FinishedAt` older than 30 full days. Run it from the worker at start and once a day. The daily job of Phase 12 can call the same method.

### Pattern 7: The worker

- Use `BackgroundService`. "By default, the host is stopped when an unhandled exception is encountered" [CITED: https://learn.microsoft.com/en-us/dotnet/core/compatibility/core-libraries/6.0/hosting-exception-handling]. So put a catch around **each pass**, log it, and wait for the next one. Do not change the setting for the whole host.
- Each pass makes its own scope, because a hosted service cannot take a `DbContext` directly [CITED: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services].
- Put the work in a method such as `RunOnceAsync`. Tests call it directly, with a clock they move. No fixed waits (D-385).
- Wake-up: a signal after a save in the same copy, plus a timer. Sleep until the next due row, at most 1 minute.
- **Idle host.** IIS stops an idle app after 20 minutes by default [CITED: https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/advanced]. Rows then wait until the next visitor starts the app. A code is not affected, because the person is using the site. "About a day" for an invitation is best effort. Tell the owner this in the summary of the plan.
- **Stop.** Pass the stop signal to the send. The row stays claimed and is tried again after 2 minutes.
- **No database or no mail settings:** the worker logs once why, and waits. It must not write a line every minute.
- **Tests:** every `AppFactory` app would start this worker, and all share one database. They would take each other's rows. Remove the worker in `AppFactory` by default, with a switch to turn it on. Give the queue tests their own temporary database and one test collection, so they run one after the other.

### Pattern 8: MailKit, TLS and the test inbox

Facts from the source of 5.1.1 [CITED: https://github.com/jstedfast/MailKit/blob/5.1.1/MailKit/Net/Smtp/SmtpClient.cs]:

| Topic | Fact | Do this |
|---|---|---|
| TLS modes | `None`, `Auto`, `SslOnConnect`, `StartTls`, `StartTlsWhenAvailable` | On the live site only `StartTls` (587) or `SslOnConnect` (465) |
| Fallback | `StartTls` throws `NotSupportedException` when the server does not offer it. `Auto` and `StartTlsWhenAvailable` can go on without TLS | Never use those two |
| Time limit | Default 2 minutes, for each read or write, not for the whole send. It works for async calls too [CITED: https://github.com/jstedfast/MailKit/blob/5.1.1/MailKit/Net/NetworkStream.cs] | Set it to 5 seconds, and stop the whole send after 8 seconds with a cancel token |
| Computer name | The greeting uses the machine's host name unless `LocalDomain` is set | Set it to the site's host name |
| Message id | The default also uses the machine's host name [CITED: https://github.com/jstedfast/MimeKit/blob/5.1.1/MimeKit/Utils/MimeUtils.cs] | Use `MimeUtils.GenerateMessageId(domain)` |
| Protocol log | It hides only the sign-in secrets. The full message, with its code or link, is written | Never use `ProtocolLogger` in the app |
| Errors | `SmtpCommandException` holds the address in `Mailbox`, and the server's words in its message | Log only the type, `ErrorCode` and `StatusCode` |
| Certificate check | On by default, with an online check for withdrawn certificates | Leave it on. Never set a callback that accepts all |

Sign in with an explicit user and password method (`SaslMechanismPlain`, or `SaslMechanismLogin` if the host needs it) over TLS. That avoids the SCRAM and NTLM advisories.

Try again on every error except a wrong setup. A 5xx answer for one address will not get better, but the few tries of D-410 are simple and harmless, so treat all send errors the same.

**Settings** (names are proposals): `Mail:Host`, `Mail:Port`, `Mail:Security`, `Mail:User`, `Mail:Password`, `Mail:From`, `Mail:HourlyLimit`, `Mail:LiveSite`, `Mail:ParishContact`. Read them in one class, like `PreviewSettings` and `SiteAddress`. Log only which setting is missing, never a value.

**The start check (D-417).** "Same machine" means `localhost`, `127.x.x.x` or `::1`, checked as text. Do not look the name up. Only such a host may be used without TLS. Stop the start the way `Program.cs` already does for the time zone: `app.LogFailedStart(error); throw;`. What counts as "the live site" is question 2. The end-to-end tests run as `Production` on the PC and in CI [VERIFIED: olmcp.client/playwright.config.ts, `env: { ASPNETCORE_ENVIRONMENT: 'Production', ASPNETCORE_URLS: address, ...settings },`], so the environment name alone cannot tell.

**Mailpit.** By default it listens on all addresses [CITED: https://mailpit.axllent.org/docs/configuration/runtime-options/]. Start it with:

```text
mailpit --smtp 127.0.0.1:1025 --listen 127.0.0.1:8025 --disable-version-check --smtp-disable-rdns --block-remote-css-and-fonts --quiet
```

- Do not pass `--database`. It then uses a temporary file and starts empty (D-419).
- Remove every `MP_*` variable from the process it starts in. Such a variable could turn on forwarding to a real server.
- Ports 1025 and 8025 were free on this PC on 2026-12-30. Tests take a free port instead, so they never clash. A busy port is an error with a clear message. Never stop the program that holds it.

**API for tests** [CITED: https://github.com/axllent/mailpit/blob/v1.35.1/server/apiv1/routes.go]:

| Call | Use |
|---|---|
| `GET /readyz` | Wait until it is up |
| `GET /api/v1/messages`, `DELETE /api/v1/messages` | List, and clear |
| `GET /api/v1/message/{id}` | Has `Subject`, `From`, `To`, `Text`, `HTML` and `MessageID` |
| `GET /api/v1/message/{id}/headers` | Check our headers |
| `GET /api/v1/message/{id}/html-check` | How well mail apps support the HTML |
| `PUT /api/v1/chaos` | Make it refuse mail, for retry tests. Needs `--enable-chaos` |

**A strong test for "no fallback":** Mailpit without a certificate offers no TLS. Send to it with the live-site setup. The send must fail, and the inbox must stay empty.

**`tools/get-tools.sh`** already does most of D-419: a table with checksums, https only, and nothing installed on a wrong checksum. Add two rows:

```text
mailpit windows-x64 1.35.1 9d2c3cff5066130b4ec441a6d4e8bc53bc291ad9eaaab640ae120f912d708d27 axllent/mailpit/releases/download/v1.35.1/mailpit-windows-amd64.zip
mailpit linux-x64 1.35.1 f4c0d62fcb32faa9747037990dc7667a255224055c9ed482511448fd85e94e20 axllent/mailpit/releases/download/v1.35.1/mailpit-linux-amd64.tar.gz
```

It downloads on every call today. For "downloads it once", write the checksum of the archive to a small file beside the program, and skip when it matches the table. Extend `tools/get-tools.test.mjs` first.

**CI:** run it as a program. Add `bash tools/get-tools.sh mailpit` before the server tests in `ci.yml`. The same script serves the PC, and no workflow exception is needed.

### Pattern 9: The emails

One content object goes in: heading, short text, one code or one button with a link, a note. Two outputs come out: plain text and HTML. `BodyBuilder` with both `TextBody` and `HtmlBody` makes a message with both versions, text first [CITED: https://github.com/jstedfast/MimeKit/blob/5.1.1/MimeKit/BodyBuilder.cs]. The layout code itself needs no package, so it can be built before question 1 is answered.

- Tables for layout, inline styles, one column of at most 600 px. Classic Outlook draws mail with Word, which ignores rounded corners and drops padding on links [CITED: https://documentation.mailjet.com/hc/en-us/articles/38816577432475-Outlook-rendering-issues]. Put the button's color and padding on the table cell. Its corners are square there. That is fine.
- Web fonts do not load in most mail apps [ASSUMED]. Use `"Red Hat Text", Arial, sans-serif`.
- Colors from the design: heading `#0B1736`, text `#3D4B69`, button `#2446E0` with white text, background `#F7F9FD`, card `#FFFFFF`, border `#DCE3F0`.
- `lang="en"`, `role="presentation"` on layout tables, a real heading, and the full link as text under the button.
- Encode every name with `HtmlEncoder`. A name can hold `<`. Remove line breaks from anything that goes into a header.
- **No code, link or name in the subject.** A phone shows the subject on its lock screen.
- One recipient for each message. No attachment, no picture, no tracking.
- Header `Auto-Submitted: auto-generated`, so that automatic replies stay away.
- Footer (D-427): "Nobody reads replies to this email." and the parish contact. Where the contact comes from is question 4.
- Links start with `Site:Address`, never with the address of a request. The token goes after `#`, so it does not reach server logs. The page sends it only when the person presses the button, because mail scanners open links.
- With no `Site:Address`, an email that needs a link waits, and the log says why.
- Name: "Our Lady of Mt. Carmel", with "Parish" where the design has it (D-21). The tab title already uses "Our Lady of Mt. Carmel Parish" (D-105). WEB-09 can be ticked with the first email (D-397).
- Save the six layouts, text and HTML, as files that a test compares. The owner can open them in a browser for the approval in D-422. Use made-up names only.

### Pattern 10: Log cleaning (SEC-10)

`SafeSink` cleans only entries with a database error today. It returns any other exception as it is:
[VERIFIED: OLMCP.Server/Shared/Logging/SafeSink.cs:48, `texts.Count > 0 ? new CleanedError(Describe(entry.Exception!)) : entry.Exception,`]. A MailKit error with an address would reach the file.

Extend `Clean` in this order:

| What | Rule |
|---|---|
| Mail errors | An error from the `MailKit` or `MimeKit` namespaces, anywhere in the tree, gets the same treatment as a database error: type, numbers, stack. Match the namespace as text, so this can be built before the package is added |
| Property names | A property called password, code, token, secret, link or email is always removed |
| Email address | Anything of the form `name@host` in a property, in the message text or in an error becomes `[removed]` |
| Links | The part after `?` or `#` of a web address is removed |
| Long tokens | 32 or more letters, digits, `-` or `_` in a row, with both letters and digits |
| Six-digit codes | Only a **text** value that is exactly six digits. Numbers stay, or counts and times would vanish |

- Use the existing word: [VERIFIED: OLMCP.Server/Shared/Logging/SafeSink.cs:14, `private const string Removed = "[removed]";`].
- Use generated regular expressions with `RegexOptions.NonBacktracking`, because a visitor can choose part of the text.
- Values inside lists and objects need the same rules. `Holds` already walks them.
- Long ids such as trace ids or file hashes can match the token rule. Run the full tests and read a real log, then allow by name what must stay.
- This is a safety net. The first rule is to never log such a value: log the row id, the kind, the account id, the try number and the error type.
- Test like `LogSafetyTests`: plant unique values in each place, then read the written file.

### Pattern 11: The threat model (SEC-02)

**Place (proposal):** `.planning/THREAT-MODEL.md`, beside the other project files, linked from `REQUIREMENTS.md`.

**Format:** the four questions that OWASP uses: what are we working on, what can go wrong, what will we do about it, did we do a good job [CITED: https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html]. One data flow picture with trust borders, one table of threats, one table of accepted risks, and an approval line with a date.

**Table columns:** number, threat in plain words, STRIDE letter, ATT&CK or CAPEC id, defense, requirement id, how it is tested, status (planned, built, accepted).

**In scope:** sign-in with password and second step, emailed codes, authenticator app and recovery codes, "forgot password", invitations, address change, sessions and refresh, the first IT Admin account, roles and permissions, audit log, email queue, the staff mailbox, the host. **Out of scope:** public content pages, uploads, the deploy chain. Name them, so that nobody thinks they were forgotten.

**Starting list** (all ids and titles were opened on 2026-12-30):

| Threat | STRIDE | Reference | Planned defense |
|---|---|---|---|
| Guessing or reusing leaked passwords | S | T1110, T1110.004, CAPEC-600 | Rate limit, lockout, second step |
| Guessing the 6-digit code | S | T1110, CAPEC-112 | Few tries for each code, 15 minutes, works once, 5 codes an hour |
| Someone reads the staff member's mailbox | S, I | T1114, T1111 | Authenticator app for IT Admins (AUTH-15). Accepted risk for others |
| Flooding a person with codes | D | T1621, CAPEC-125 | 1 a minute and 5 an hour for each account |
| **"Forgot password" used to spend the hourly email limit**, so nobody can sign in by code | D | T1499, CAPEC-125 | Limits by account and by address, unknown accounts send nothing, authenticator app works without email |
| Finding out which addresses have accounts | I | T1589.002, CAPEC-575 | Same answer, same work, a waiting row in both cases |
| Reset link stolen, reused or opened by a scanner | S | CAPEC-50 | Hash only, once, 30 minutes, token after `#`, used only on submit |
| Fake host name in a reset link | S, T | CAPEC-50 | Links come from a setting (D-309) |
| False emails in the parish's name | S | T1566.002, CAPEC-98 | SPF, DKIM and DMARC at launch, short plain emails |
| Fake sign-in page that passes on password and code | S | T1557, T1111 | Not stopped by emailed codes. Record as accepted, or see passkeys later |
| Invitation sent to a wrong address | E | T1078 | 72 hours, cancel and resend, role shown to the admin |
| Taking over an account through an address change | S, E | T1098 | Current password, confirm link, notice to the old address |
| Parish Admin raising their own rights | E | T1098, T1078 | ROLE-07 in the API, flag not name, audit entry |
| Stolen session cookie | S | T1539, CAPEC-60 | HttpOnly, rotation, reuse ends the session family |
| Session fixed before sign-in | S | CAPEC-61 | New session at sign-in |
| Cross-site request | T | CAPEC-62 | SameSite and anti-forgery |
| Hiding what was done | R | T1070 | Entries cannot be edited, change and entry in one save |
| Codes, links or addresses in logs or the queue | I | none | Pattern 10, queue holds no code or link |
| Reading the database or a backup | I | none | Hashes only, codes with a server key (AUTH-20) |
| Mail server or connection changed on the way | T, I | T1557 | TLS required, certificate checked |

**ASVS 5.0** was checked where it helps [CITED: https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x15-V6-Authentication.md]. Two points differ from the rulings. Both go in the table of accepted risks:

- 6.3.6 (level 3, the strictest) says that email is not used as a sign-in factor. The owner chose email codes (D-15).
- 6.5.5 (level 2) says that such codes live at most 10 minutes. AUTH-04 says 15. See question 5.

The project's ASVS level is 1, so neither is a failure.

**What stays out of the public file (D-424):** any hole that is not fixed, exact limits that are not in the requirements already, the host's name, the mail server, account names, the way to the first admin setup on the host, and results of security tests that failed. The file has one line: "Open holes: N". Each is a private advisory on GitHub (D-45).

**Approval:** the owner approves at the end of the phase (D-425). While the owner is away, write it and park the approval in the backlog.

### Anti-Patterns to Avoid

- **Sending inside the web request.** A slow mail server then blocks the page, and shows whether an account exists.
- **An in-memory queue.** The host can stop the app at any time.
- **`Auto` TLS.** It can fall back to an open connection.
- **`HasData` for grants.** A later migration can undo what staff changed.
- **Audit entries in a second save, or in a `try` that hides the error.**
- **`if (role.Name == "IT Admin")`** anywhere.
- **One long transaction around the send.** Claim, let go, send, then update.
- **Changing the whole host to ignore background errors.** It hides faults of other services.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| SMTP and TLS | A socket client, or `System.Net.Mail` | MailKit | TLS, sign-in and error answers are hard to get right |
| Message format | Text joined by hand | `MimeMessage`, `BodyBuilder` | Encoding of names, long lines, header tricks |
| All-or-nothing save | Own transaction code | One `SaveChanges` | EF already does it |
| Lost update check | Own counter | Row version | Already used in the tests and `SaveConflictFilter` |
| Claim lock | A lock table or SQL lock hints | Conditional `ExecuteUpdate` | One statement, no inline SQL |
| HTML encoding | `Replace("<", ...)` | `HtmlEncoder` | Misses cases |
| Test clock | Waits | `FakeTimeProvider` | Fast, and D-385 |
| Fake mail server | Own SMTP listener | Mailpit | Real protocol, and an inbox to look at |
| Passwords and stamps (Phase 5) | Own hashing | ASP.NET Core Identity | |

**Key insight:** the only custom parts here are the audit check, the queue and the log rules. All three are small, and each needs a test that first shows the failure.

## Common Pitfalls

### Pitfall 1: The build breaks on its own
**What goes wrong:** NuGet lists a MailKit advisory, and every build fails, also on `main`.
**Why it happens:** any listed advisory is an error in this project.
**How to avoid:** answer question 1 before the package is added.
**Warning signs:** `NU1901` to `NU1904` in a restore.

### Pitfall 2: Two test apps send each other's emails
**What goes wrong:** tests fail now and then.
**Why it happens:** each `AppFactory` app starts the worker on the shared database.
**How to avoid:** worker off by default in tests, own database for queue tests.
**Warning signs:** a queue test passes alone and fails in the full run.

### Pitfall 3: Identity saves are refused in Phase 5
**What goes wrong:** a wrong password gives a server error.
**Why it happens:** Identity's store calls `SaveChanges` itself, with no audit entry [ASSUMED].
**How to avoid:** the audit rules can name fields that are not audited, from the start.

### Pitfall 4: A bulk call slips past the guard
**What goes wrong:** audited data changes with no entry.
**Why it happens:** the guard looks for refused types, and a `Select` hides the type. Seen in the local test.
**How to avoid:** a list of allowed types. Test the `Select` form.

### Pitfall 5: A code dies before it arrives
**What goes wrong:** the server accepts the email, the answer is lost, the retry makes a new code, and the first email holds a dead code.
**How to avoid:** the text says "use the newest email". Retry only after an error, not after a slow answer that ended well.

### Pitfall 6: A code email waits too long
**What goes wrong:** the limit or an outage holds a code for an hour. The person has given up.
**How to avoid:** the Phase 5 handler answers "not needed" when the request is older than the code's life.

### Pitfall 7: The old address stays
**What goes wrong:** a path that ends a row forgets to erase the address.
**How to avoid:** one method ends a row. A test goes through all three endings and checks the column.

### Pitfall 8: A migration that the old release cannot live with
**What goes wrong:** a rollback breaks.
**How to avoid:** this phase only adds tables. The old release does not use them.

### Pitfall 9: Mailpit stays running
**What goes wrong:** a leftover program holds the port and old codes.
**How to avoid:** stop it by its own process handle, also after an error or Ctrl+C. `tools/with-app.mjs` shows the way.

### Pitfall 10: Log rules that remove too much
**What goes wrong:** times, counts and ids turn into `[removed]`.
**How to avoid:** the six-digit rule looks only at text values. Read a real log after the change.

## Code Examples

Names and numbers below are proposals. Nothing here has been compiled in the project, except where a source says "local test".

### The save check

```csharp
// Data/AppDbContext.cs. The shorter SaveChanges methods end up in these two.
public override int SaveChanges(bool acceptAllChangesOnSuccess)
{
    AuditCheck.RefuseUnrecorded(ChangeTracker);
    return base.SaveChanges(acceptAllChangesOnSuccess);
}

public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
{
    AuditCheck.RefuseUnrecorded(ChangeTracker);
    return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
}

protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) =>
    optionsBuilder.AddInterceptors(BulkCallGuard.Instance);
```

### The bulk-call guard

```csharp
// Shape proven in a local test with EF Core 10.0.16.
internal sealed class BulkCallGuard : IQueryExpressionInterceptor
{
    public static readonly BulkCallGuard Instance = new();

    // Bulk calls skip the audit check, so only these may use them.
    private static readonly HashSet<Type> Allowed = [typeof(WaitingEmail)];

    public Expression QueryCompilationStarting(Expression queryExpression, QueryExpressionEventData eventData)
    {
        if (queryExpression is MethodCallExpression { Method.Name: "ExecuteUpdate" or "ExecuteDelete" } call
            && !Allowed.Contains(call.Arguments[0].Type.GetGenericArguments()[0]))
        {
            throw new InvalidOperationException("A bulk change of this type skips the audit log.");
        }

        return queryExpression;
    }
}
```

### Seeding in the migration

```csharp
migrationBuilder.InsertData(
    table: "Roles",
    columns: ["Id", "Name", "HasEveryPermission"],
    values: new object[,]
    {
        { itAdmin, "IT Admin", true },
        { parishAdmin, "Parish Admin", false },
    });
```

### Claiming one email

```csharp
var claim = Guid.NewGuid();
var won = await db.WaitingEmails
    .Where(mail => mail.Id == id
        && mail.Status == EmailStatus.Waiting
        && mail.NextTryAt <= now
        && (mail.ClaimedUntil == null || mail.ClaimedUntil <= now))
    .ExecuteUpdateAsync(set => set
        .SetProperty(mail => mail.ClaimId, claim)
        .SetProperty(mail => mail.ClaimedUntil, now + ClaimTime)
        .SetProperty(mail => mail.LastTryAt, now)
        .SetProperty(mail => mail.Tries, mail => mail.Tries + 1), cancel);
if (won == 0)
{
    return; // Another copy of the app has it.
}
```

### A pass that never stops the app

```csharp
protected override async Task ExecuteAsync(CancellationToken stoppingToken)
{
    while (!stoppingToken.IsCancellationRequested)
    {
        try
        {
            await RunOnceAsync(stoppingToken);
            await WaitForWorkAsync(stoppingToken);
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            return;
        }
        catch (Exception error)
        {
            LogPassFailed(logger, error);
            // The wait must sit outside the try, or a failing pass runs in a tight loop.
            await PauseAsync(stoppingToken);
        }
    }
}
```

`PauseAsync` must not throw when the app stops.

### Sending with TLS required

```csharp
using var limit = CancellationTokenSource.CreateLinkedTokenSource(stop);
limit.CancelAfter(TimeSpan.FromSeconds(8));

using var client = new SmtpClient { Timeout = 5_000, LocalDomain = settings.OwnHost };
// StartTls fails when the server has no TLS. It never goes on without it.
await client.ConnectAsync(settings.Host, settings.Port, settings.Security, limit.Token);
if (settings.User is not null)
{
    await client.AuthenticateAsync(new SaslMechanismPlain(settings.User, settings.Password), limit.Token);
}

await client.SendAsync(message, limit.Token);
```

After `SendAsync` returns, the email is accepted. An error while disconnecting must not count as a failed send.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `System.Net.Mail.SmtpClient` | MailKit | Microsoft's docs advise against the built-in client [CITED: .planning/research/STACK.md:88] | Use MailKit |
| `MimeKit` as one package | `MimeKit.Core` and `MimeKit.Cryptography` | 5.0.0 | Reference Core only. BouncyCastle is gone |
| `HasData` as "seeding" | "Model managed data", for fixed data only | EF Core 9 docs | Write `InsertData` by hand |
| Background error is lost | Background error stops the host | .NET 6 | Catch in each pass |
| `ExecuteUpdate` with an expression | An `Action<UpdateSettersBuilder<T>>` | EF Core 10 [VERIFIED: local EF Core 10.0.16 docs] | Older samples may not compile |

**Deprecated/outdated:**
- `.planning/research/STACK.md` names MailKit 5.0.0 and Mailpit 1.34.1. D-415 and D-416 replace both.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | MailKit adds no `System.Formats.Asn1` line to the lock file | Standard Stack | One more package to name to the owner |
| A2 | A refused bulk call is refused again on a second try | Pattern 4 | A gap in D-408. The test must call twice |
| A3 | On SQL Server, two copies cannot both win the claim | Pattern 6 | Double emails. A test with two contexts at once must prove it |
| A4 | The two overridden methods catch every form of `SaveChanges` | Code Examples | A gap in D-408. Test all four forms |
| A5 | Identity's store saves by itself in Phase 5 | Pattern 4 | Only the reason for the field list changes |
| A6 | The new lines in `BannedSymbols.txt` stop a build. The ids match the local API docs | Pattern 2 | A ban that does nothing. Plant one use of each |
| A7 | Web fonts do not load in most mail apps | Pattern 9 | None. The fallback font is there |
| A8 | `SmtpClient.Timeout` and the 8 second stop are enough under the host's stop time of about 10 seconds | Pattern 7 | A send is cut off and tried again |
| A9 | The host offers port 587 or 465 with a valid certificate | Pattern 8 | Emails wait. Seen in Phase 6 at the latest |
| A10 | Fixed role ids stay the same on every database | Pattern 1 | None if they are written in the migration |

## Open Questions

The answers in D-426 to D-430 are not repeated here. No question blocks the start. All six are parked for the owner in `.planning/BACKLOG.md`: question 1 is B-139, 2 is B-140, 3 is B-141, 4 is B-142, 5 is B-143 and 6 is B-144. None is decided here.

1. **MailKit 5.1.1 now has published security problems. Which version do we use?**
   - What we know: five advisories cover 5.1.1. One touches our use, with low practical risk. Version 5.2.1 fixes all five. It is MIT, not deprecated, and I found no open bug report on it. It is two days old, so few people have used it. The reason written in D-415 is no longer true.
   - Options:
     - **a. Approve MailKit 5.2.1 and MimeKit.Core 5.2.1 now, as an urgent fix under D-24 (recommended).** It closes the problems, and the build cannot suddenly fail. It needs an entry in `tools/gates/package-exceptions.json`.
     - b. Wait until 5.2.1 is 15 days old, on 2027-01-12 at 18:32 UTC, and add nothing before.
     - c. Use 5.1.1 as approved, and change to 5.2.1 on 2027-01-12. The build can fail in between.
   - Without the answer: everything except the one class that uses MailKit, the message builder, and the tests that send to Mailpit. Do not add 5.1.1 on 2026-12-31 without asking, because the approval rests on a fact that changed.

2. **How does the app know that it is the live site?** (D-417, D-418)
   - What we know: tests and scans also run as "Production", so that word is not enough.
   - Options:
     - **a. A setting on the host, `Mail:LiveSite` = `yes` (recommended).** Without it, a mail server on another machine is never used. In development and tests the app refuses to start. In "Production" without the setting, the site stays up, sends nothing, and the log says why. A forgotten setting then never takes the site down and never emails anyone.
     - b. The same setting, but the app always refuses to start without it. It is the strict reading of D-417. A forgotten setting on the host would take the site down, which D-418 wants to avoid.
     - c. Treat every "Production" run as live. No new setting, but a test on the PC could then send real email if someone gave it real settings.
   - Without the answer: build option a. It sends to nobody in every doubtful case, and a change to b is one line. All tests that do not depend on the word "live" are the same.

3. **What is "the dev command"?** (D-419)
   - What we know: there is none today. The owner presses F5 or uses `dotnet run`. Neither can start and stop another program cleanly.
   - Options:
     - **a. A new command, `node tools/dev.mjs` (recommended).** It gets Mailpit once, starts it, starts the app, and stops both. F5 still works. Emails then wait until the inbox runs.
     - b. The app starts Mailpit itself in development. It works with F5, but puts test code in the server.
     - c. A Visual Studio start profile with two programs. It works only there, and does not stop cleanly.
   - Without the answer: the Mailpit rows in `get-tools.sh`, the CI step, and a small module that starts and stops Mailpit. Tests need that module in any case.

4. **Which parish contact does the footer show?** (D-427)
   - What we know: parish information gets its table in a later phase. Parish data may not be in the repo.
   - Options:
     - **a. A setting on the host for now, `Mail:ParishContact`, and the parish information page later (recommended).** With no setting, the footer says "Please contact the parish office."
     - b. Only the words "Please contact the parish office." until the table exists.
     - c. A link to the contact page of the website, with no phone number.
   - Without the answer: all six layouts, with a made-up contact in the samples.

5. **The sign-in code lives 15 minutes. The security checklist says at most 10.** (AUTH-04, ASVS 6.5.5)
   - Options:
     - **a. Keep 15 and write it down as accepted (recommended).** Email on shared hosting can be slow, and the few tries for each code protect it more than the time does.
     - b. Change to 10 minutes.
   - Without the answer: all of this phase. It is needed before Phase 5 is planned, and fits in the approval of the threat model.

6. **Who gets "Payment details were changed" when there are several IT Admins?** (INFO-07)
   - Options:
     - **a. Every active IT Admin, one email each (recommended).** A thief who controls one account cannot hide it.
     - b. Only the first IT Admin account.
     - c. One address in a setting.
   - Without the answer: all of this phase. The layout is the same. It is needed in the phase that builds the Give page.

**For the owner to approve later, not questions:** the look and words of the six emails (D-422), and the threat model (D-425).

## Environment Availability

Checked on this PC on 2026-12-30.

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| .NET SDK | Build and tests | ✓ | 10.0.405 | none needed |
| Node | Tools | ✓ | 24.21.0 | none needed |
| EF Core 10.0.16 packages | Tables | ✓ | in the local cache | none needed |
| SQL Server for tests | Migration, audit and queue tests | not probed | LocalDB on the PC, container in CI | Unit tests run without it |
| MailKit, MimeKit.Core | Sending | ✗ | see question 1 | Test double behind `IEmailSender` |
| Mailpit | Send tests | ✗ | 1.35.1 through `get-tools.sh` | Test double |
| Ports 1025, 8025 | Dev inbox | ✓ free | | Another port by setting |
| Docker | none on the PC (D-50) | not needed | | |

LocalDB cannot be used by two programs of different kinds at the same time on this PC. Run the database tests when nothing else holds it.

**Missing dependencies with no fallback:** none
**Missing dependencies with fallback:** MailKit, Mailpit

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | xUnit v3 4.0.4 on Microsoft.Testing.Platform [VERIFIED: Directory.Packages.props:23, `<PackageVersion Include="xunit.v3.mtp-v2" Version="4.0.4" />`]. `node --test` for `tools/` |
| Config file | `OLMCP.Server.Tests/testconfig.json` |
| Quick run command | `node tools/server-tests.mjs --filter-class "*<TestClass>"` (confirm the filter option on first use) |
| Full suite command | `node tools/server-tests.mjs` |
| Tool tests | `node --test tools/get-tools.test.mjs` |

### Phase Requirements → Test Map

Each test is written first and seen to fail. Class names are proposals.

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ROLE-01 | After the migrations, two roles exist | integration | `node tools/server-tests.mjs --filter-class "*RoleSeedTests"` | ❌ Wave 0 |
| ROLE-14 | The ten stored codes equal the list in code. Parish Admin has the eight of D-420 | integration | same | ❌ Wave 0 |
| ROLE-05 | IT Admin has all ten after a grant row is removed, and has a new code | integration | `--filter-class "*RolePermissionsTests"` | ❌ Wave 0 |
| ROLE-02 | Both roles renamed: same permissions. An unknown stored code is ignored | integration | same | ❌ Wave 0 |
| ROLE-02 | A planted `IsInRole` or `RequireRole` breaks the build | build check, once by hand | record the output in the summary | n/a |
| D-108 | Every type in the model has a row version, and no date is a text column | unit on the model | `--filter-class "*ModelRuleTests"` | ❌ Wave 0 |
| AUDIT-01 | An entry holds who, what, when and which item. A job entry says "System" | integration | `--filter-class "*AuditEntryTests"` | ❌ Wave 0 |
| AUDIT-03 | Planted password, code, link and address never reach a row. Only the fields of D-404 keep values | integration | same | ❌ Wave 0 |
| AUDIT-04 | The entry fails, so the change is not saved. The change fails, so no entry is saved | integration | `--filter-class "*AuditTogetherTests"` | ❌ Wave 0 |
| D-408 | No entry: refused, in all four forms of `SaveChanges`. Entry for another item: refused. Edited or deleted entry: refused | unit and integration | `--filter-class "*AuditCheckTests"` | ❌ Wave 0 |
| D-408 | Bulk calls on audited types are refused twice in a row, also through `Select`. Emails are allowed | unit, no database | `--filter-class "*BulkCallGuardTests"` | ❌ Wave 0 |
| D-408 | Every type is in the audited list or the named exceptions | unit | `--filter-class "*ModelRuleTests"` | ❌ Wave 0 |
| MAIL-03 | Queuing returns at once while the sender hangs. The held sender is let go by the test, no fixed wait | integration | `--filter-class "*EmailQueueTests"` | ❌ Wave 0 |
| MAIL-03 | Two workers, one row: one send | integration | `--filter-class "*EmailClaimTests"` | ❌ Wave 0 |
| MAIL-03 | 3 or 5 tries at the right times, then failed. A crash after the claim still counts | integration, moved clock | `--filter-class "*EmailRetryTests"` | ❌ Wave 0 |
| MAIL-03 | A throwing pass does not stop the app, and the next pass works | integration | `--filter-class "*EmailWorkerTests"` | ❌ Wave 0 |
| D-413 | At 40 in the hour only codes go, at 50 nothing goes, an hour later all go | integration | `--filter-class "*EmailLimitTests"` | ❌ Wave 0 |
| D-412, D-414, D-429 | 30 days, "not needed", and the old address erased on every ending | integration | `--filter-class "*EmailEndingTests"` | ❌ Wave 0 |
| MAIL-04 | A server on another machine stops the start in tests. Loopback starts. Missing settings on the live site start with a log line | integration | `--filter-class "*MailSettingsTests"` | ❌ Wave 0 |
| MAIL-04 | An email arrives in Mailpit. With TLS required, nothing arrives | integration, needs question 1 | `--filter-class "*MailpitTests"` | ❌ Wave 0 |
| MAIL-05 | Each of the six emails has both versions with the same code or link, no picture, the name of D-21, and the footer of D-427 | unit | `--filter-class "*EmailLayoutTests"` | ❌ Wave 0 |
| MAIL-05 | A name with `<script>` is encoded. No code or link in the subject | unit | same | ❌ Wave 0 |
| SEC-10 | Planted address, code, token, link and mail error never reach the log file. Counts and times stay | unit and integration | `--filter-class "*LogSafetyTests"` | ✅ extend `Shared/Logging/LogSafetyTests.cs` |
| D-419 | Second call downloads nothing. A wrong checksum installs nothing | tool | `node --test tools/get-tools.test.mjs` | ✅ extend |
| SEC-02 | The owner approves the threat model | manual only: a judgment | none | n/a |
| D-422 | The owner approves the look of the emails | manual only: a judgment | none | n/a |

### Sampling Rate

- **Per task commit:** the class of the task, plus `dotnet build` with zero warnings
- **Per wave merge:** `node tools/server-tests.mjs`
- **Phase gate:** the full suite, `dotnet format --verify-no-changes`, the coverage gate (90% lines, 85% branches) and the migration script gate, all green before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `AppFactory`: worker off by default, with a switch, and a way to plant an `IEmailSender`
- [ ] A test double for `IEmailSender` that can hold, fail and record
- [ ] A way to give one test class its own temporary database, using the guard in `TestDatabase`
- [ ] A helper that starts Mailpit on free loopback ports, waits for `/readyz`, and stops it by its own handle
- [ ] CI step `bash tools/get-tools.sh mailpit` in the server test job. A missing program fails the test and does not skip it (D-84)
- [ ] Framework install: none needed

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Design only | Threat model. No sign-in in this phase |
| V3 Session Management | Design only | Threat model |
| V4 Access Control | yes | Permissions as data, flag for the IT Admin, default refusal stays |
| V5 Input Validation | yes | `HtmlEncoder` for names in emails, no line breaks in headers, settings checked at start |
| V6 Cryptography | yes | TLS by MailKit with certificate check. No own crypto. Random codes come in Phase 5 |
| Logging | yes | `SafeSink`, audit entries that cannot be edited |

The numbers follow ASVS 4. In ASVS 5.0 the sign-in rules are in chapter V6 and logging is in V16.

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Change without a trace | Repudiation | One save, refused without an entry, bulk calls refused |
| Access by a renamed or copied role | Elevation of privilege | Permission codes and a flag, never a name |
| Open mail connection | Information disclosure | `StartTls` or `SslOnConnect` only |
| Hostile mail server | Denial of service | One fixed host, off the request, MailKit 5.2.1 |
| Real email from a test | Information disclosure | Loopback only outside the live site |
| Header or HTML injection through a name | Tampering | MimeKit headers, `HtmlEncoder` |
| Address or code in a log | Information disclosure | Log ids only, `SafeSink` as a net |
| Email limit used up on purpose | Denial of service | Codes first, limits for each account in Phase 5, authenticator app |
| Machine name in a mail header | Information disclosure | Set `LocalDomain` and the message id |

## Notes for Phase 5 and later

- Add the Identity package (D-428) with the user table. Turn on a foreign key from the queue to the user only if removing a user can still work.
- Decide with the user table which fields are not audited: wrong-password count, lock time, security stamp.
- A retry makes a new code. Decide whether retries count against "5 an hour for each account" (SEC-07).
- A failed sign-in entry never holds the typed address. Use "unknown" as the actor.
- "Forgot password" for an unknown address saves a row with no account. Its handler answers "not needed", and the row is deleted at once.
- OWASP says to set the reset page to send no referrer, and not to sign the person in after a reset [CITED: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html].

## Sources

### Primary (HIGH confidence)
- The project's own code, read on 2026-12-30: `AppDbContext.cs`, `Program.cs`, `SafeSink.cs`, `HostReport.cs`, `PreviewSettings.cs`, `SiteAddress.cs`, the test support files, `BannedSymbols.txt`, `ci.yml`, `tools/`
- Local tests with SDK 10.0.405 and EF Core 10.0.16: the bulk-call guard and the lock file check
- https://api.nuget.org (package facts and vulnerability list)
- https://github.com/jstedfast/MailKit/security/advisories
- MailKit and MimeKit source, tag 5.1.1: https://github.com/jstedfast/MailKit/tree/5.1.1 and https://github.com/jstedfast/MimeKit/tree/5.1.1
- Mailpit source, tag v1.35.1: https://github.com/axllent/mailpit/tree/v1.35.1

### Secondary (MEDIUM confidence)
- https://learn.microsoft.com/en-us/ef/core/modeling/data-seeding
- https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete
- https://learn.microsoft.com/en-us/ef/core/saving/transactions
- https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services
- https://learn.microsoft.com/en-us/dotnet/core/compatibility/core-libraries/6.0/hosting-exception-handling
- https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/advanced
- https://mailpit.axllent.org/docs/configuration/runtime-options/
- https://github.com/OWASP/ASVS/tree/v5.0.0
- https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
- https://attack.mitre.org and https://capec.mitre.org (ids and titles)

### Tertiary (LOW confidence)
- https://documentation.mailjet.com/hc/en-us/articles/38816577432475-Outlook-rendering-issues (read only as a search result)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. Versions, dates, licenses and advisories were read from the source today
- Roles and audit: HIGH for the approach and the guard. The save check is not built yet
- Queue: MEDIUM. The claim follows Microsoft's page and still needs its test with two copies
- Email layout: MEDIUM. Mail apps differ, and only a look at real ones proves it
- Threat model: MEDIUM. A starting list for the owner's review

**Research date:** 2026-12-30
**Valid until:** 2027-01-06 for MailKit, because its advisories are moving. 2027-01-29 for the rest
