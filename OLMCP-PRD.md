---
type: prd
title: Our Lady of Mt. Carmel Parish (OLMCP)
status: answered by the owner on 2026-12-22, see .planning/PROJECT.md
---

# PRD: Our Lady of Mt. Carmel Parish (OLMCP)

*Created: 2026-12-22 · Updated: 2026-12-22T21:20:00-06:00 · Owner: the IT Admin*

> **The owner has answered section 15 and ruled on sections 10.7, 13 and 16.** The rulings are D-01 to D-27 in `.planning/PROJECT.md`. Where this PRD differs from a ruling, the ruling wins.

## 1. How to read this document

| Mark | Meaning | May it be built? |
|---|---|---|
| `AUTH-01` and similar | A requirement the owner stated, or that the design spec states | Yes |
| **(derived)** | Not stated, but a stated requirement cannot work without it | Yes, unless the owner objects |
| `P-01` | A proposed number, because the owner gave none | Only after the owner approves it |
| `S-01` | A suggestion: a possible better way | **No.** Only after the owner says yes to it by ID |
| `Q-01` | An open question, conflict or gap | **No.** Ask. Do not guess |

**Order of authority when sources disagree:** the owner's latest answer, then this PRD, then the design spec and the design HTML together. For how something looks, the design spec and HTML win over this PRD. If they disagree with each other, ask.

### 1.1 Source files

| File | What it decides |
|---|---|
| `design/OLMC-Parish-Design-Spec-for-GSD-Core.md` ("the design spec", version 2, December 22, 2026) | Look, copy, behavior and layout of every designed screen |
| `design/OLMC-Parish-Screens-v2.html` ("the design HTML") | The 12 designed screens |
| `design/React.ts File Structure.txt` | Frontend folder structure |

The originals are in `C:\Work\OLMCP\design\`. They stay out of git by the owner's ruling D-13, so CI cannot read them.

> **File name trap.** Section 1 of the design spec says not to use "the original `Our Lady of Mount Carmel Parish.html`", meaning the old brown and cream design. The current HTML file has **that same name** but holds the **new** blue and gold design. This was checked by opening it on 2026-12-22: it shows the 12 screens in the new palette and fonts. Use the current file. See S-01. **Resolved 2026-12-22:** the current file was renamed to `OLMC-Parish-Screens-v2.html`.

### 1.2 Starting gsd-core with this PRD

Checked against the gsd-core repository on 2026-12-22 (version 1.25.0 in its `package.json`).

1. Answer the "Before planning" questions in section 15 and update this file.
2. Install a pinned gsd-core version, not `@latest`, to respect the supply chain rules in section 10. On 2026-12-22, version 1.24.0 (released 2026-11-29) passes the 15-day rule. Version 1.25.0 (released 2026-12-12) passes from 2026-12-27.
3. Run `/gsd-new-project` in **interactive** mode. When it asks what to build, give it `@OLMCP-PRD.md`.
4. **Do not use `/gsd-new-project --auto`.** Auto mode adds features it considers standard, approves the requirements and roadmap by itself, and continues into phase 1 with automatic answers. That breaks the rule that suggestions and open questions wait for the owner.
5. **Take care with `/gsd-ingest-docs`.** It ranks a SPEC above a PRD by default, so the design spec would override this document on non-visual topics. Use a manifest that sets the precedence if you choose it.

| gsd-core setting | Value | Reason |
|---|---|---|
| `mode` | `interactive` | The owner approves decisions |
| `granularity` | `fine` (6 to 10 phases) | Matches section 14 |
| `workflow.tdd_mode` | `true` (default is `false`) | Test-driven work is required |
| `workflow.ui_phase`, `workflow.ui_safety_gate` | `true` | The design is a strict contract |
| `workflow.security_enforcement` | `true` | Security review in every phase |
| `workflow.human_verify_mode` | `end-of-phase` | The owner checks screens against the design |
| `commit_docs` | See Q-13 | Planning files would become public with the repo |

gsd-core must also follow section 10: stage files by path, never `git add -A`, and never push or merge to `main` without the owner's instruction.

## 2. Product summary

OLMCP is a web app for a Catholic parish with two faces:

- **Public site:** Mass times, news, bulletin board, weekly bulletin, parish information and contact details.
- **Admin portal:** staff manage public content, users and roles.

**Core value:** a parishioner can find the next Mass and current parish news within seconds on a phone, and parish staff can keep that information correct without a developer.

### 2.1 Users

| User | Needs |
|---|---|
| Parishioner or visitor (no account) | See Mass times, news, notices, the weekly bulletin and how to reach the parish |
| Parish Admin | Keep all public content current; manage staff accounts, except IT Admin accounts |
| IT Admin (the owner) | Full access: every user, role, permission and piece of content |
| Custom role user | Does only what the IT Admin granted to that role |

### 2.2 User stories

- As a visitor, I want to see the next Mass at the top of the home page, so that I know when to come.
- As a parishioner, I want to filter the schedule by Confession, so that I find a time without reading everything.
- As a Parish Admin, I want a notice to disappear after its end date, so that the site never shows old news.
- As a Parish Admin, I want to save a news draft, so that I can finish it later.
- As the IT Admin, I want to create a role and choose its permissions, so that a volunteer can edit only the bulletin board.
- As a staff member, I want to sign out of all devices, so that a lost phone cannot reach the admin portal.

### 2.3 Success measures

- Every release passes every gate in section 12.
- Zero axe violations and zero warnings in every build.
- Staff can publish a news post, change a Mass time or upload a bulletin without help from the IT Admin.
- No secret ever enters git history.

### 2.4 Out of scope for v1

| Item | Reason |
|---|---|
| Public sign-up | Excluded by the owner |
| Paid tools, services or licenses | Excluded by the owner, beyond the hosting and domain already paid for |
| Automatic deploys on merge | Excluded by the owner |
| Running database migrations at app startup | Excluded by the owner |
| Online donation processing, parishioner accounts, newsletters, comments, sacrament registration, native apps | Never requested. Listed so that nobody adds them |

## 3. Roles and permissions

- [ ] **ROLE-01**: Two roles are seeded: IT Admin and Parish Admin.
- [ ] **ROLE-02**: Permissions are data. Roles and their grants are stored in the database, and no code checks a role by name to decide access, except the protection of IT Admin accounts in ROLE-07.
- [ ] **ROLE-03**: The IT Admin can create, rename and delete roles, and set what each role may do, without a code change.
- [ ] **ROLE-04**: The IT Admin can assign any user to any role.
- [ ] **ROLE-05**: The IT Admin role always has every permission.
- [ ] **ROLE-06**: The Parish Admin role can manage users and edit all public content.
- [ ] **ROLE-07**: A Parish Admin can never create, edit, deactivate, delete or reset an IT Admin account, and can never give anyone the IT Admin role. The API enforces this, not only the UI.
- [ ] **ROLE-08**: Authorization is default-deny. Every endpoint declares its policy, and an endpoint with no declared policy fails a test and denies access at run time.
- [ ] **ROLE-09**: One test lists every endpoint against every seeded role, an anonymous caller, and a custom role holding one permission at a time. A new endpoint without an entry fails the build.
- [ ] **ROLE-10** (derived): The last active IT Admin cannot be deactivated, deleted or moved to another role.
- [ ] **ROLE-11** (derived): A role that still has users cannot be deleted until they are moved.
- [ ] **ROLE-12** (derived): A change to a role or a user's role takes effect on that user's next request, not at the next sign-in.

The list of possible permissions lives in code, because each one protects a real feature. Roles and grants are data. S-02 proposes a starting list.

## 4. Accounts and sign-in

### 4.1 Creating accounts

- [ ] **ACCT-01**: There is no public sign-up page or endpoint.
- [ ] **ACCT-02**: An IT Admin or Parish Admin creates a user on the Users page with first name, last name, email and role.
- [ ] **ACCT-03**: The app emails an invitation. The invited user sets their own password through a single-use link that expires (P-01).
- [ ] **ACCT-04** (derived): An admin can resend or cancel a pending invitation. Resending cancels the older link.
- [ ] **ACCT-05**: Every user can update their own first name, last name, email, phone number and password.
- [ ] **ACCT-06**: A new email address takes effect only after it is confirmed through a link sent to the new address.
- [ ] **ACCT-07** (derived): Changing a password or email requires the current password. The old address is told about the change.
- [ ] **ACCT-08**: An authorized admin can deactivate a user. This ends all of that user's sessions at once.
- [ ] **ACCT-09** (derived): The first IT Admin account is created by a one-time setup step that puts no password in git, code or logs.

### 4.2 Signing in

- [ ] **AUTH-01**: Identity uses ASP.NET Core Identity.
- [ ] **AUTH-02**: After a correct password, the app emails a 6-digit code, and sign-in completes only with that code.
- [ ] **AUTH-03**: The code comes from a cryptographic random number generator.
- [ ] **AUTH-04**: The code expires after 15 minutes and works once.
- [ ] **AUTH-05**: The code is stored only as a hash and never appears in logs.
- [ ] **AUTH-06**: Password and code attempts are rate-limited, and the account locks out after repeated failures (P-05, P-06).
- [ ] **AUTH-07**: "Forgot password" on the login page works by email only, through a single-use link that expires (P-02).
- [ ] **AUTH-08**: No reply, status code or clear timing difference reveals whether an email address exists. This covers sign-in, forgot password and email change.
- [ ] **AUTH-09**: "Remember me" keeps the user signed in for 90 days.
- [ ] **AUTH-10**: Refresh tokens rotate on every use and can be revoked. Reuse of an old token ends that whole session family.
- [ ] **AUTH-11**: The user can sign out of this device, or of all devices.
- [ ] **AUTH-12** (derived): A password change or reset ends every other session.
- [ ] **AUTH-13** (derived): Two browser tabs that refresh at the same moment do not sign the user out.
- [ ] **AUTH-14** (derived): Sign-ins survive app restarts and deploys, so the Data Protection keys are stored outside the folder that a deploy replaces.

### 4.3 Email

- [ ] **MAIL-01**: Email goes through SmarterASP.NET's email hosting over SMTP with TLS.
- [ ] **MAIL-02**: SPF, DKIM and DMARC records are merged with the domain's existing records, never replaced.
- [ ] **MAIL-03** (derived): Sending does not block the web request. Failed messages are retried a limited number of times and then logged without the code, link or full address.
- [ ] **MAIL-04** (derived): Development and tests use a fake mail server and never send real email.
- [ ] **MAIL-05** (derived): Every email has a plain-text version.

> **Security note on the email code.** NIST SP 800-63B-4, the US guideline for digital sign-in, does not accept email as a second-step channel. Password reset also uses email, so one stolen mailbox opens the account on its own. The email code still stops someone who has only the password. The owner asked for it, so it stays. S-03 proposes a stronger option for IT Admins.

## 5. Public site

The design spec, sections 3 to 5 and 13, gives the exact layout, copy and tokens. These requirements add only behavior and data.

- [ ] **PUB-01**: The home page matches the designed desktop, tablet and phone layouts, including the phone's bottom navigation.
- [ ] **PUB-02**: The Next Mass bar shows the next visible Mass from now, in the parish's time zone, and covers "today", "tomorrow" and later days.
- [ ] **PUB-03**: The Mass schedule shows only visible entries, as a seven-day week on desktop and tablet, and as four tabs on phones.
- [ ] **PUB-04**: The filter (All, Mass, Confession, Adoration) works by keyboard and tells screen readers what is selected.
- [ ] **PUB-05**: "Full schedule and holy days" leads to a page that lists regular and special times.
- [ ] **PUB-06**: Parish News shows published posts only. The newest is the lead story.
- [ ] **PUB-07**: "All news" and "Read more" lead to a news list and a page for each post.
- [ ] **PUB-08**: The bulletin board shows current notices only, with pinned notices first.
- [ ] **PUB-09**: The Weekly Bulletin panel downloads the current PDF, and "Past bulletins" leads to an archive.
- [ ] **PUB-10**: Parish Information, contact details and office hours come from saved data. Phone and email are working `tel:` and `mailto:` links.
- [ ] **PUB-11**: Every link and button goes somewhere real. No `href="#"` and no dead controls. Destinations not yet decided are in Q-09.
- [ ] **PUB-12**: Bracketed placeholders such as `[PARISH PHONE]` stay until the parish supplies the real values. Nobody invents them.
- [ ] **PUB-13** (derived): Unknown addresses show a "page not found" page with the public layout.
- [ ] **PUB-14** (derived): Each public page has its own title and description.

## 6. Admin portal

The design spec, sections 6 to 13, gives the exact layout. Its rules on the editor panel (no pop-up editing, warn before losing unsaved edits) apply to every admin page.

### 6.1 Shell and dashboard

- [ ] **ADM-01**: The admin shell matches the design: sidebar on desktop, icon strip on tablet, header menu on phones.
- [ ] **ADM-02**: Navigation shows only destinations the user may open. The API still enforces access.
- [ ] **ADM-03**: Dashboard numbers come from the same data as the management pages, never from fixed values.
- [ ] **ADM-04**: "Needs attention" is calculated from real data: missing holy day times, notices about to end and unpublished drafts.
- [ ] **ADM-05**: "Today on the site" uses the real date in the parish's time zone.

### 6.2 Parish information

- [ ] **INFO-01**: Staff can edit the parish name, tagline, welcome message and history, hero photo, address, phone, email and office hours.
- [ ] **INFO-02**: Staff can add, edit and remove clergy and staff entries.
- [ ] **INFO-03**: The preview follows the form as it is typed. "Save changes" stores it.
- [ ] **INFO-04**: The page shows "Unsaved changes" or "All changes saved", and who last saved it and when.
- [ ] **INFO-05**: Admins can edit all remaining public content too, such as sacraments, about, privacy and link destinations. The design has no page for this: see Q-08.

### 6.3 Mass schedule

- [ ] **MASS-01**: Staff can add, edit, delete, show and hide regular weekly entries.
- [ ] **MASS-02**: Staff can add, edit, delete, show and hide special entries, which appear only on their date.
- [ ] **MASS-03**: Each entry holds the day or date, start time, optional end time, type, language, location, optional note and visibility.
- [ ] **MASS-04**: The visibility switch works directly in the table.
- [ ] **MASS-05**: Tabs show true counts, and "Showing X of Y" matches the rows shown.
- [ ] **MASS-06**: Hidden entries never reach the public API, not just the public page.
- [ ] **MASS-07**: Deleting asks for confirmation inside the panel, with the design's exact wording.
- [ ] **MASS-08** (derived): Entries can say "First Friday only", because the design shows one. The design's data model has no field for it: see Q-10.

### 6.4 News

- [ ] **NEWS-01**: Staff can create, edit, search, publish and unpublish posts, and save drafts.
- [ ] **NEWS-02**: A post holds a title, category, publish date, summary, story and cover photo.
- [ ] **NEWS-03**: The story editor supports bold, italic, lists and links, and works by keyboard and screen reader.
- [ ] **NEWS-04**: Story content is cleaned on the server against a short allow-list, so that it cannot carry scripts or styles.
- [ ] **NEWS-05**: A post without a cover photo shows a default illustration.

### 6.5 Bulletin board

- [ ] **BOARD-01**: Staff can create, edit, pin and delete notices.
- [ ] **BOARD-02**: A notice holds a title, details, category, optional start date, optional end date and pin.
- [ ] **BOARD-03**: A notice hides by itself after its end date. It is still visible for the whole of the end date, in the parish's time zone.
- [ ] **BOARD-04**: The end date cannot be before the start date.

### 6.6 Weekly bulletins (PDF)

- [ ] **BULL-01**: Staff can upload, list, download, replace and delete bulletin PDFs.
- [ ] **BULL-02**: Each bulletin holds its date, week label, file name and page count where available.
- [ ] **BULL-03**: One bulletin is marked as current and appears on the public home page.
- [ ] **BULL-04**: The server checks that the file is really a PDF, by its content and not only its name, and enforces a size limit (P-14).

### 6.7 Users and roles

- [ ] **USER-01**: Authorized admins can list and search users, with name, email, role and status (invited, active, locked, deactivated).
- [ ] **USER-02**: Authorized admins can invite, edit, deactivate, reactivate and unlock users, within ROLE-07.
- [ ] **USER-03**: The IT Admin can manage roles and their permissions on the same destination.
- [ ] **USER-04**: Every user has a profile page for ACCT-05 and "Sign out of all devices".

### 6.8 Audit log

- [ ] **AUDIT-01**: Every staff action that changes data is recorded: who, what, when and which item. Sign-ins, lockouts and role changes are recorded too.
- [ ] **AUDIT-02**: The log is append-only. No screen or endpoint edits or deletes an entry.
- [ ] **AUDIT-03**: Entries never hold passwords, codes, tokens or links that grant access.
- [ ] **AUDIT-04** (derived): The change and its audit entry are saved together or not at all.

## 7. Frontend

### 7.1 Structure and design

- [ ] **WEB-01**: React, TypeScript in strict mode, Vite and Tailwind CSS.
- [ ] **WEB-02**: The folders follow `design/React.ts File Structure.txt` exactly. See Q-01 and Q-12 for the gaps in it.
- [ ] **WEB-03**: No CSS files beyond Tailwind's entry, unless one is truly needed and explained.
- [ ] **WEB-04**: Colors, fonts, sizes and radii are theme tokens from section 3 of the design spec. Tailwind's default palette is not used in their place.
- [ ] **WEB-05**: The UI strictly follows the design spec and the design HTML. Any improvement is proposed first.
- [ ] **WEB-06**: Icons come from `lucide-react` only.
- [ ] **WEB-07**: One shared component library (buttons, inputs, tables, dialogs, cards, skeletons, empty states) is used everywhere.
- [ ] **WEB-08** (derived): Fonts are served by the app itself, because the strict Content Security Policy should not depend on Google Fonts. Their license notice is kept.

### 7.2 Data and loading

- [ ] **NET-01**: No axios. One small client over `fetch` provides a base URL, JSON in and out, interceptors, timeouts, cancellation, typed errors and sign-in refresh.
- [ ] **NET-02**: Public and admin calls use that one client but stay separate (Q-01).
- [ ] **NET-03** (derived): When several requests fail because the sign-in expired, the client refreshes once and retries each request once.
- [ ] **NET-04** (derived): The public bundle contains no admin code. A test checks this.
- [ ] **LOAD-01**: Every loading state has a skeleton that matches the final layout, so nothing jumps.
- [ ] **LOAD-02**: Routes and images load lazily, except the hero image and other first-screen images.
- [ ] **LOAD-03**: A page's code and data start loading on hover, focus or touch start of its link.
- [ ] **LOAD-04** (derived): Prefetch only reads data, never changes it, and respects the browser's data-saver setting.

### 7.3 Layout, forms and accessibility

- [ ] **UI-01**: The site works from 320 to 1920 px, portrait and landscape, with no horizontal scroll.
- [ ] **UI-02**: Layout ranges follow the design spec: phone below 768 px, tablet from 768 to 1279 px, desktop from 1280 px.
- [ ] **UI-03**: Touch targets are at least 44 px.
- [ ] **UI-04**: Client-side validation with zod mirrors every server-side rule, so errors show before a request is sent.
- [ ] **UI-05** (derived): A test proves that client and server rules agree, so they cannot drift apart. The server always validates too.
- [ ] **A11Y-01**: All pages meet WCAG 2.2 AA, with zero axe violations.
- [ ] **A11Y-02**: Every control works by keyboard with a visible focus indicator. Two design colors conflict with this: see Q-07.
- [ ] **A11Y-03**: Save, cancel and delete results are announced to screen readers, and focus moves somewhere predictable.
- [ ] **A11Y-04**: Reduced-motion settings are respected.
- [ ] **A11Y-05** (derived): Each phase includes a manual keyboard and screen reader check, because axe cannot find every WCAG problem.

### 7.4 Images

- [ ] **IMG-01**: Images are stored in Cloudinary and delivered with `f_auto`, `q_auto`, resizing and a responsive `srcset`.
- [ ] **IMG-02** (derived): Uploads are signed or sent by the server. The Cloudinary secret never reaches the browser.
- [ ] **IMG-03** (derived): Uploads are checked for real image content and size (P-13), and location data is removed from photos.
- [ ] **IMG-04** (derived): Staff enter alternative text for each photo, or mark it as decorative.

## 8. Backend

- [ ] **API-01**: .NET 10, C#, ASP.NET Core Web API with controllers under `/api/v1`.
- [ ] **API-02**: EF Core code-first with SQL Server 2025.
- [ ] **API-03**: Vertical Slice Architecture. Each feature folder holds its endpoint, request, response, validator, handler and tests.
- [ ] **API-04**: Shared code stays small. Architecture tests fail the build when one slice reaches into another.
- [ ] **API-05**: Production errors are generic and show only a reference ID. Details go to the logs.
- [ ] **API-06**: `/health` reports whether the app and its database work, without revealing versions, names or server details.
- [ ] **API-07** (derived): Lists that can grow, such as news, bulletins, users and the audit log, are paged.
- [ ] **API-08** (derived): When two people edit the same item, the second save is refused with a clear message instead of silently overwriting the first.
- [ ] **API-09** (derived): Dates and times are stored as structured values. "Today" always uses the parish's time zone (Q-06), and tests cover daylight saving changes.

### 8.1 Data model

This starts from section 14 of the design spec. Changes are marked.

| Entity | Fields |
|---|---|
| ParishInformation | name, tagline, welcomeMessage, heroImage, streetAddress, city, state, postalCode, phone, email, officeHours |
| StaffMember | name, role, sortOrder |
| MassScheduleEntry | scheduleGroup (regular or special), dayOfWeek, date, startTime, endTime, type, language, location, note, isVisible, sortOrder. **Open:** recurrence such as first Friday (Q-10) |
| NewsPost | title, category, status, publishDate, summary, story, coverImage. **Added:** web address name (derived) |
| BulletinBoardItem | title, details, category, startDate, endDate, isPinned |
| WeeklyBulletin | bulletinDate, weekLabel, file, fileName, pageCount, isCurrent |
| User | **Changed:** firstName and lastName replace the design spec's displayName, because ACCT-05 needs both. Also email, phone, status and role |
| Role, RolePermission | **Added** for section 3 |
| Invitation, SignInCode, Session | **Added** for section 4. Hashes only |
| AuditEntry | **Added** for section 6.8 |

All editable entities also hold created and updated times, who last changed them, and a version for API-08.

## 9. Security

- [ ] **SEC-01**: The current MITRE CWE Top 25 drives the security review of every phase. The result is recorded.
- [ ] **SEC-02**: A threat model, informed by MITRE ATT&CK and CAPEC, exists before the sign-in phase and is updated when the attack surface changes. OWASP ASVS is checked where it helps.
- [ ] **SEC-03**: A strict Content Security Policy with no `unsafe-inline` and no `unsafe-eval`, on public and admin pages.
- [ ] **SEC-04**: HTTPS only, with HSTS.
- [ ] **SEC-05**: Cookies are `Secure`, `HttpOnly` where scripts do not need them, and `SameSite`.
- [ ] **SEC-06**: Requests authorized by a cookie have anti-forgery protection.
- [ ] **SEC-07**: Sign-in and every endpoint that sends email are rate-limited (P-06, P-07).
- [ ] **SEC-08**: No secrets in git, ever. The repo is treated as public from day one: no real passwords, connection strings, server or database names, emails or customer data in code, tests or docs. Test values are clearly fake.
- [ ] **SEC-09** (derived): Rate limits use the visitor's real address behind the host's proxy, and trust forwarded headers only from that proxy.
- [ ] **SEC-10** (derived): Logs never hold passwords, codes, tokens or full email addresses.

## 10. GitHub, CI/CD and supply chain

### 10.1 What GitHub Free allows

The owner asked for this setup to be copied exactly, and the requirements below do that. However, GitHub Free limits **more than branch rules** on a private repo, so parts of it cannot work until the repo is public.

| Feature | Private repo on Free | Public repo |
|---|---|---|
| Rulesets and branch protection | No | Yes |
| Environment secrets, and limiting an environment to `main` | **No** | Yes |
| CodeQL code scanning | **No** | Yes |
| Dependency review, secret scanning, push protection | **No** (paid add-ons) | Yes |
| Private vulnerability reporting | **No** | Yes |
| Dependabot alerts and updates | Yes | Yes |
| Actions time | About 2,000 Linux minutes a month; Windows costs more | Free on standard runners |
| Actions artifact storage | 500 MB | Check at launch |

What this affects: `codeql.yml`, part of `hygiene.yml`, the `production` environment in `deploy.yml`, the key in `maintenance.yml`, and several repo settings. **Q-02 decides how to handle it.**

### 10.2 Merge gate

- [ ] **GATE-01**: A ruleset on `main` is applied the day the repo goes public.
- [ ] **GATE-02**: Before that day, and as a second check afterward, merges happen only through a script in the repo, for example `tools/scripts/Merge-PullRequest.ps1`.
- [ ] **GATE-03**: The script refuses to merge unless the required check passed on the PR's newest commit, no check failed or is still running, the branch is up to date with `main`, and every Definition of Done item in the PR body is ticked.
- [ ] **GATE-04**: The script then does a squash merge, and only of the exact commit it checked.
- [ ] **GATE-05**: The script has tests for every refusal.

### 10.3 Workflows

- [ ] **CI-01**: `ci.yml` runs on every pull request to `main` (opened, synchronize, reopened, ready for review) and on every push to `main`. It has no path filters.
- [ ] **CI-02**: One ordered job runs these steps:
  1. restore with lock files, then package audits
  2. build and format check
  3. unit, integration and architecture tests
  4. web type check, lint and Prettier
  5. component tests with coverage
  6. web build with size budgets
  7. Playwright tests against a SQL Server 2025 container
  8. Lighthouse
  9. coverage gates
  10. license checks and third-party notices
- [ ] **CI-03**: On `main` it also builds the deploy package: the published app, the web build, a reviewed idempotent EF migration script and a secret scan of the package. The artifact is named with the commit SHA.
- [ ] **CI-04**: A small final job, `gate result`, always runs and is the single required check, so a skipped job never counts as a pass.
- [ ] **CI-05**: Drafts run a fast mode, and docs-only PRs run a docs mode. A PR leaving draft runs the full mode.
- [ ] **CI-06**: Every workflow starts with `permissions: {}`, and each job asks only for what it needs.
- [ ] **CI-07**: A newer push cancels an older PR run. Runs on `main` are never cancelled.
- [ ] **CI-08**: `hygiene.yml` runs on every PR and push to `main`: gitleaks on new commits (pinned version, checksum verified), a Conventional Commit check, `actionlint`, `zizmor`, and `dependency-review-action` on PRs with the allowed licenses in SUP-05.
- [ ] **CI-09**: `codeql.yml` scans C# and JavaScript/TypeScript on PRs, on pushes to `main` and weekly.
- [ ] **CI-10**: `zap.yml` runs an OWASP ZAP baseline scan of the running app on PRs and weekly.
- [ ] **CI-11**: `weekly.yml` runs the full suite weekly, with Playwright on every browser engine, plus ZAP.
- [ ] **CI-12**: `.github/dependabot.yml` covers NuGet, npm and GitHub Actions: `cooldown: default-days: 15`, one grouped PR per ecosystem, monthly, major versions ignored, commit prefix `build` (`ci` for actions). Security updates still come at once.

> **How to make CI-07 true.** By default a GitHub concurrency group keeps only one waiting run and cancels the one before it, even when `cancel-in-progress` is `false`. Three quick merges could lose a `main` build. Set `queue: max` (available since May 2026) or use one group per commit. The same applies to `deploy.yml`.

### 10.4 Deploy and maintenance

- [ ] **DEP-01**: `deploy.yml` runs only by hand. Pressing Run is the approval. Nothing deploys on merge.
- [ ] **DEP-02**: Its input is the full SHA of a `main` build that passed CI. It deploys that exact CI package and never builds again.
- [ ] **DEP-03**: It runs on a Windows runner with Web Deploy: take the site offline with `app_offline.htm`, deploy, bring it back, check `/health`.
- [ ] **DEP-04**: It has offline, online and dry-run options. The dry run checks only the login, port and certificate.
- [ ] **DEP-05**: The GitHub environment `production` holds the Web Deploy secrets and is limited to `main` (Q-02).
- [ ] **DEP-06**: The app is published self-contained for `win-x64` if the host's .NET runtime is older than needed.
- [ ] **DEP-07**: The owner applies the reviewed idempotent migration script by hand before a deploy.
- [ ] **DEP-08**: Two deploys never run at once, and a running deploy is never cancelled.
- [ ] **DEP-09** (derived): A deploy never deletes files the app needs to keep, such as keys and logs.
- [ ] **DEP-10** (derived): A written, tested rollback exists: redeploy an earlier package. Migrations therefore stay compatible with the previous release.
- [ ] **OPS-01**: `maintenance.yml` calls a secret-protected maintenance endpoint daily for cleanup, retention and, if the host allows it, backups. Its key lives in a `main`-only environment (Q-02).
- [ ] **OPS-02** (derived): The maintenance endpoint is safe to run twice, is rate-limited, and compares its key in constant time.
- [ ] **OPS-03** (derived): Nothing the public sees depends on the daily job. Expired notices hide because of the query, not the cleanup.

> **Risk for OPS-01.** GitHub can start scheduled runs late, and on public repos it turns schedules off after 60 days without repo activity. A quiet parish site could reach that. See S-08.

### 10.5 Repo settings

Applied with `gh api` only after the owner approves, then read back and recorded.

- [ ] **REPO-01**: Squash merges only.
- [ ] **REPO-02**: Dependabot alerts and security updates on. Secret scanning with push protection and private vulnerability reporting on, as soon as the repo is public.
- [ ] **REPO-03**: Actions require full-SHA pins, use a read-only default token, and need approval before CI runs on fork PRs from outside contributors.
- [ ] **REPO-04**: `CODEOWNERS` names the owner for every path, including `.github/`. Required approvals stay at 0.
- [ ] **REPO-05**: The PR template holds the Definition of Done in section 12.3.

### 10.6 Supply chain and local safety

- [ ] **SUP-01**: Every action is pinned by commit SHA, with the version in a comment.
- [ ] **SUP-02**: `packages.lock.json` and `package-lock.json` are required, and CI restores in locked mode.
- [ ] **SUP-03**: NuGet versions are central in `Directory.Packages.props`, with no floating versions.
- [ ] **SUP-04**: Before adding or bumping any package, that exact version is checked for security advisories, open regressions, deprecation, license and an age of at least 15 days. The findings go to the owner, and work waits for a yes.
- [ ] **SUP-05**: A CI license gate allows only MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC and 0BSD, plus exceptions the owner approves by name. Never GPL, AGPL, SSPL or commercial.
- [ ] **SUP-06**: NuGet audit warnings are errors, and `npm audit` runs in CI.
- [ ] **SAFE-01**: betterleaks scans every staged change before each commit, through a pre-commit hook plus a manual check. gitleaks scans again in CI.
- [ ] **SAFE-02**: Files are staged by path. Never `git add -A`.
- [ ] **SAFE-03**: No pushes or merges to `main` without the owner's instruction.

### 10.7 License exceptions the stack already needs

The required tools do not all fit the allowed list, so the license gate would fail on day one. npm licenses were read from the registry on 2026-12-22. The owner decides in Q-03.

| Package | License | Why it is needed | In plain words |
|---|---|---|---|
| `axe-core`, `@axe-core/playwright` | MPL-2.0 | The accessibility checks the owner requires. Lighthouse uses axe-core as well | Free to use. If you change its own files and share them, you share those changes. Your app stays yours. Used only in tests |
| `lightningcss` | MPL-2.0 | Both Vite 8 and Tailwind's Vite plugin 4 bring it in | Same as above. Used only while building |
| Red Hat Display, Red Hat Text | OFL-1.1 | The design's fonts | Free to use and ship. Keep the license notice, and do not sell the fonts alone |

**Check in phase 1:** the SQL Server client for .NET brings in a native Microsoft component that may carry Microsoft's own terms. NuGet licenses could not be read while writing this PRD. The SQL Server Developer edition used in CI containers is free for development and testing, but not for production.

**Do not add:** MediatR 13+, AutoMapper's current versions, MassTransit 9 or FluentAssertions 8+. Their current versions are no longer under a license on the allowed list. Plain handler classes are enough for vertical slices.

## 11. Hosting: SmarterASP.NET

These limits come from the host's plan page, read on 2026-12-22.

| Limit | 60-day trial | Basic | Advance | Premium |
|---|---|---|---|---|
| App pool memory | 800 MB | **256 MB** | 512 MB | 3 GB |
| SQL Server databases | 1 | **1** | 6 | 20 |
| SQL Server space | 1 GB | 1 GB | 3 GB | 10 GB |
| Scheduled tasks | No | No | No | **Yes** |
| Email accounts | **None** | Unlimited | Unlimited | Unlimited |
| Automatic data backup | No | Yes | Yes | Yes |
| Web Deploy | Yes | Yes | Yes | Yes |
| .NET 10 listed | Yes | Yes | Yes | Yes |

**Not published:** the exact .NET 10 patch version, email sending limits, idle timeout and staging slots. Ask support, and record the answers.

What this means for the design:

- **The trial misleads.** It has about three times Basic's memory and no email. Do not judge memory on the trial, and expect sign-in emails to be untestable there.
- **256 MB is tight** for ASP.NET Core with EF Core. The app must stay within P-12, which means small caches and streamed uploads.
- **Self-contained publishing is probably not needed**, since .NET 10 is listed. DEP-06 stays as the fallback.
- **On Basic there is no room for a staging database.** CI containers are the only rehearsal for migrations.
- **Expect slow first visits after quiet periods**, because shared app pools usually stop when idle.

- [ ] **HOST-01**: The plan, its limits and support's answers are recorded in the repo before phase planning, without server names or account details.
- [ ] **HOST-02**: The app runs within the chosen plan's memory limit, shown by a load test.
- [ ] **HOST-03** (derived): Backup and restore are written down, and a restore is tested once before launch.

## 12. Quality

### 12.1 Tests

- [ ] **TEST-01**: Work is test-driven: a failing test first, then the code.
- [ ] **TEST-02**: The backend has unit tests, plus integration tests against a real SQL Server.
- [ ] **TEST-03**: The frontend has component tests.
- [ ] **TEST-04**: Playwright covers end-to-end journeys at desktop and phone size.
- [ ] **TEST-05**: axe checks run in component and Playwright tests.
- [ ] **TEST-06**: Coverage thresholds fail the build (P-08, P-09).
- [ ] **TEST-07**: Performance budgets fail the build: bundle size for each face, and Lighthouse on mobile (P-10, P-11).
- [ ] **TEST-08** (derived): Tests control the clock, so date rules never depend on the day CI runs.

### 12.2 Code

- [ ] **CODE-01**: Zero warnings from the compiler, analyzers, lint, types, tests and browser console. Warnings are errors.
- [ ] **CODE-02**: Comments are short and concise. No dead code. No unexplained suppressions.

### 12.3 Definition of Done (every PR)

- [ ] Tests were written first, and all pass
- [ ] Zero warnings
- [ ] UI matches the design at 320, 768 and 1280 px
- [ ] Every loading state has a skeleton
- [ ] WCAG 2.2 AA is met, with zero axe violations
- [ ] The security review is done, and every new endpoint declares its policy
- [ ] No secrets or real data

The merge script needs every box ticked, so an item that does not apply is ticked with a short reason beside it.

## 13. Proposed numbers

The owner asked for limits and thresholds without giving values. Approve or change each one.

| ID | Setting | Proposed value |
|---|---|---|
| P-01 | Invitation link lifetime | 72 hours |
| P-02 | Password reset link lifetime | 30 minutes |
| P-03 | Email change link lifetime | 24 hours |
| P-04 | Password length | At least 12 characters, any characters allowed, common passwords refused, no forced expiry |
| P-05 | Lockout | 15 minutes after 5 wrong passwords or codes |
| P-06 | Sign-in rate limit | 10 attempts a minute for each address |
| P-07 | Emailed codes and links | 1 a minute and 5 an hour for each account |
| P-08 | Backend coverage | 90% of lines, 85% of branches |
| P-09 | Frontend coverage | 85% of lines, 80% of branches |
| P-10 | First-load JavaScript, compressed | Public 150 KB, admin 250 KB |
| P-11 | Lighthouse on mobile | Performance 90, accessibility 100, best practices 95, SEO 95 |
| P-12 | App memory under load, if on Basic | Under 200 MB |
| P-13 | Photo upload | 10 MB; JPEG, PNG or WebP |
| P-14 | Bulletin PDF upload | 10 MB. Check the storage service's own limit (Q-11) |
| P-15 | Session without "Remember me" | Ends when the browser closes, or after 12 hours |

## 14. Proposed phases

The owner approves the roadmap in gsd-core. Every requirement belongs to exactly one phase, the one that first delivers it. Rules such as SEC, A11Y and TEST then apply to every later phase through the Definition of Done.

| Phase | Goal | Requirements | Done when |
|---|---|---|---|
| 1. Foundation and gates | An empty app that passes every gate | API-01 to API-06, WEB-01 to WEB-03, CI-01 to CI-12, GATE-01 to GATE-05, REPO-01 to REPO-05, SUP-01 to SUP-06, SAFE-01 to SAFE-03, TEST-01 to TEST-08, CODE-01, CODE-02, SEC-01, SEC-03, SEC-04, SEC-08, HOST-01 | A PR passes CI, the merge script refuses a bad PR, and the host's limits are recorded |
| 2. Design system and shells | Shared components and both layouts | WEB-04 to WEB-08, NET-01, NET-02, NET-04, LOAD-01 to LOAD-04, UI-01 to UI-03, A11Y-01 to A11Y-05, ADM-01, PUB-13, PUB-14 | Both shells match the design at every range |
| 3. Sign-in | Staff can sign in safely | AUTH-01 to AUTH-14, MAIL-01 to MAIL-05, ACCT-01, ACCT-09, NET-03, UI-04, UI-05, SEC-02, SEC-05 to SEC-07, SEC-09, SEC-10 | The first IT Admin signs in with a code, and the threat model is approved |
| 4. Users, roles and audit | The IT Admin controls access | ROLE-01 to ROLE-12, ACCT-02 to ACCT-08, USER-01 to USER-04, AUDIT-01 to AUDIT-04, ADM-02, API-07, API-08 | A custom role works with no code change, and the endpoint test covers everything |
| 5. Parish information | Staff edit parish details and photos | INFO-01 to INFO-05, IMG-01 to IMG-04, PUB-10, PUB-12 | A saved change appears on the public site |
| 6. Mass schedule | Correct times, always | MASS-01 to MASS-08, PUB-02 to PUB-05, API-09 | Next Mass is right across holy days and clock changes |
| 7. News and bulletin board | Staff publish news and notices | NEWS-01 to NEWS-05, BOARD-01 to BOARD-04, PUB-06 to PUB-08 | Drafts stay private, and notices end on time |
| 8. Weekly bulletins | Staff publish PDFs | BULL-01 to BULL-04, PUB-09 | The current PDF downloads from the home page |
| 9. Home and dashboard | Everything comes together on real data | PUB-01, PUB-11, ADM-03 to ADM-05 | The design spec's Definition of Done passes |
| 10. Launch | Live, watched and recoverable | DEP-01 to DEP-10, OPS-01 to OPS-03, HOST-02, HOST-03 | The production deploy, health check, rollback and restore have all been proven |

GATE-01 and parts of REPO-02 are prepared in phase 1 and switched on when the repo goes public.

## 15. Open questions for the owner

Each has a recommendation. Nothing is decided until the owner answers.

### 15.1 Before planning

**Q-01. Where do API calls live?** The owner asked for one `api.ts`, and for public and admin calls kept separate. The file structure already separates them: `core/api/` for the shared client, and a `services/` folder in each of `modules/public/` and `modules/admin/`.
*Recommended:* option (a), placed to fit that structure: the client in `core/api/`, plus `modules/public/services/api.ts` and `modules/admin/services/api.ts`. A single file would break the structure and could pull admin code into the public site.

**Q-02. When does the repo go public?** Until then, the `production` environment, CodeQL, dependency review and push protection do not work on GitHub Free (section 10.1).
- (a) Public from the start: everything works as written, and Actions time is free.
- (b) Private until just before the first deploy: those jobs skip with a clear message, and the monthly Actions allowance applies.
- (c) Private for good: deploy secrets become ordinary repo secrets, with weaker protection, and CodeQL never runs.

*Recommended:* (a), since the repo is already treated as public from day one. Otherwise (b).

**Q-03. Do you approve the license exceptions in section 10.7?** Without them, axe, Vite with Tailwind and the design's fonts all fail the license gate.
*Recommended:* yes, by name, with the MPL-2.0 packages limited to testing and building.

**Q-04. Which SmarterASP.NET plan is it?** The number of databases, memory and scheduler all depend on it (section 11).
*Recommended:* at least Advance, for 512 MB of memory and a second database for rehearsals. If a higher plan costs more than you pay now, Basic can work within P-12.

**Q-05. Which domain sends mail?** What SPF, DKIM and DMARC records exist today, and who can edit the DNS?

**Q-06. Which time zone and locale?** This decides "today", Next Mass and when notices end. The prompt's timestamps use UTC-06:00, which fits US Central, but the parish's location is not stated.
*Recommended:* confirm `America/Chicago` and `en-US`, if that is where the parish is.

**Q-07. May two design colors change to meet WCAG?** The design must be followed strictly, and all pages must meet AA. Both cannot be true here. AA needs a contrast of 3:1 for focus rings and input borders. axe does not test this, so it would go unnoticed.

| Design token | Where | Contrast | Proposed fix |
|---|---|---|---|
| Focus ring `#FFC857` | Public home, on light sections | 1.3 to 1.5 | Keep gold on navy. Use `#2446E0` on light surfaces (5.9 or better) |
| Focus ring `#7C97FF` | Admin and phone home, on light surfaces | 2.3 to 2.7 | Same as above |
| Input border `#8D9AB8` | On white | 2.8 | Use `#7886A6`, already in the palette (3.65) |

*Recommended:* yes to both changes. The text colors that were tested all pass.

**Q-08. How do admins edit the rest of the public content?** The owner wants all public content to be editable. The design has no admin page for sacraments, about, plan a visit, privacy or the Give Online link, and it forbids adding sections without approval.
*Recommended:* add one admin destination, "Pages and Links", built from existing components.

**Q-09. Where do these go?** Give Online, Plan a Visit, Directions, About, Privacy and the four sacrament links. Is the map an image that links to a map service, or an embedded map? An embedded map loosens the Content Security Policy and shares visitor data.
*Recommended:* an image with a link.

**Q-10. How should the schedule handle special cases?**
- Does a holy day entry **replace** that day's regular times or **add** to them? A wrong answer sends people to a Mass that is not happening.
- The design shows Adoration on "First Friday only", and one table row covers "Mon to Fri", but its data model holds a single day.

*Recommended:* each special date gets a "replaces regular times" choice, and regular entries get a set of days plus an optional "first week of the month only".

**Q-11. Where are bulletin PDFs stored?** Cloudinary's free plan blocks PDF delivery until a security setting is turned on.
*Recommended:* Cloudinary, with "Allow delivery of PDF and ZIP files" turned on. It keeps all uploads in one place and outside the folder that deploys replace.

**Q-12. How exact is "follow my file structure exactly"?** It includes sample items the app does not have (`ProductDetail.tsx`, a public sidebar, an admin stats banner) and gives no place for tests.
*Recommended:* follow the folders exactly, treat those items as examples, and put each test beside the file it tests.

**Q-13. Should gsd-core's planning files be committed?** They would become public with the repo.
*Recommended:* yes, under the same no-secrets rule. They explain why decisions were made.

### 15.2 Before phase 2 or 3

**Q-14. Who designs the missing screens?** The design covers the home page and four admin pages. These have no design:
- sign-in, code entry, accept invitation, forgot and reset password, and profile
- news list and post, full schedule, past bulletins, and information pages
- weekly bulletins, users and roles, audit log, skeletons and error pages
- phone layouts for the three admin editing pages, which have only written rules

*Recommended:* extend the design in Claude Design before phase 2, starting with sign-in. The alternative is one gsd-core UI contract for each screen, approved by the owner.

**Q-15. Is it "Mt. Carmel" or "Mount Carmel"?** This prompt uses "Mt."; every designed screen uses "Mount".
*Recommended:* "Mount" on every screen and in email, and OLMCP as the project name.

**Q-16. Second-step code by email:** should there be a resend button and a fallback, since shared-hosting email can be slow or land in spam?
*Recommended:* a resend button after 60 seconds, where a new code cancels the old one. For the fallback, see S-03. Without a fallback, an email outage locks everyone out, the IT Admin included.

**Q-17. Does "Remember me" also skip the 6-digit code?** Also, do the 90 days count from sign-in or from the last visit?
*Recommended:* signed in for 90 days counted from sign-in, with no code needed while that session is valid. After signing out, the code is needed again. Role changes and other sensitive actions ask for the password again.

**Q-18. How does the browser hold the sign-in?** The prompt mentions both token refresh and cookies with anti-forgery.
*Recommended:* `HttpOnly` cookies for both the short-lived and the refresh token, on one shared origin. Scripts can never read them.

**Q-19. What exactly may a Parish Admin do with roles?** May they assign any role except IT Admin, or only roles with no more power than their own? May they see IT Admin accounts in the list? Can a user hold more than one role?
*Recommended:* only roles with no more permissions than their own, IT Admins visible but read-only, and one role for each user.

### 15.3 Before the content phases

**Q-20. Which sample numbers are right?** From section 17 of the design spec:
- The schedule says 14 regular times. The admin table shows 6, and the public page lists 11.
- Saturday Confession is hidden in the admin table but shown publicly.
- The dashboard's counts of posts and notices do not match the supplied lists.

*Recommended:* seed the 11 public entries, show Saturday Confession, and let every count come from the data. Sample content is for development only and never reaches production.

**Q-21. Are categories, Mass types and locations fixed, or can staff edit them?** The design offers fixed choices, such as Liturgy, Outreach and Faith formation.
*Recommended:* fixed in v1.

**Q-22. Does a future publish date delay a post?** The design has a publish date but no "scheduled" status.
*Recommended:* yes. It stays hidden until that date.

**Q-23. How long is data kept?** An append-only audit log conflicts with daily retention cleanup.
*Recommended:* staff can never delete audit entries, and the maintenance job removes those older than 2 years. Expired codes, links and sessions go after 30 days.

**Q-24. Is the site in English only?** The parish has a Mass in Spanish.
*Recommended:* English in v1.

### 15.4 Any time

**Q-25. Does the 15-day rule apply to security fixes?** Dependabot proposes them at once, but SUP-04 asks for versions at least 15 days old.
*Recommended:* the owner may approve a younger version when it fixes a known vulnerability.

## 16. Suggestions

None of these is approved. The owner says yes or no by ID.

| ID | Suggestion | Benefit | Cost |
|---|---|---|---|
| S-01 | Rename the design HTML to `OLMC-Parish-Screens-v2.html` and fix the spec's reference | Removes the file name trap in section 1.1 | Minutes |
| S-02 | Start with these permissions: edit parish information, manage schedule, manage news, manage bulletin board, manage weekly bulletins, manage pages, view users, manage users, manage roles, view audit log | A clear base for custom roles | None |
| S-03 | Offer an authenticator app, with recovery codes, and require it for IT Admins | A true second factor that also works when email is down. ASP.NET Core Identity supports it, and it is free | One extra screen |
| S-04 | Hash the 6-digit code with a secret server key | A plain hash of only a million possible codes is guessed at once if the database leaks | Very small |
| S-05 | Make the `hygiene` check required in the ruleset too, not only `gate result` | Otherwise GitHub itself would allow a merge while the secret scan is failing | None |
| S-06 | Deploy the empty app to the real host after phase 2 | Finds hosting surprises months before launch | One early deploy, after Q-02 |
| S-07 | Let the server add each public page's title, description and share image to the HTML | News links look right when shared on Facebook or by message | Small |
| S-08 | Show a dashboard notice when the maintenance job has not run for 3 days | Notices a schedule that GitHub turned off | Small |
| S-09 | Use betterleaks in CI as well as locally | gitleaks' own creator now calls betterleaks its successor. One tool means one set of rules | Changes a stated requirement |
| S-10 | Make npm itself refuse packages newer than 15 days, if the chosen npm version supports it | SUP-04 covers packages you choose, but not the ones they bring along | A setting to check |
| S-11 | Generate the client's validation limits from the server's API description | Makes UI-05 nearly automatic | One free build tool to review |
| S-12 | Before launch, run ZAP signed in as staff, not only the baseline scan | The baseline scan sees only public pages | Some setup |

## 17. Risks

| Risk | Effect | Response |
|---|---|---|
| Sign-in emails arrive late or as spam | Staff cannot sign in | Q-05, Q-16, S-03 |
| 256 MB of memory on Basic | Restarts under load | Q-04, P-12, HOST-02 |
| Full CI on a private repo uses up the free minutes | Merges stop until the next month | Q-02, CI-05 |
| Screens without a design are improvised | The site stops looking like one product | Q-14 |
| Special dates handled wrongly | People arrive for a Mass that is not happening | Q-10, tests in phase 6 |
| A new advisory fails the build with no code change | `main` turns red | Expected with SUP-06. Q-25 speeds up the fix |

## 18. Sources

Checked on 2026-12-22. Check again before relying on them.

- gsd-core: https://github.com/open-gsd/gsd-core (`docs/COMMANDS.md`, `docs/CONFIGURATION.md`, `gsd-core/workflows/new-project.md`)
- SmarterASP.NET plans: https://www.smarterasp.net/hosting_plans
- GitHub environments: https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments
- GitHub CodeQL on private repos: https://docs.github.com/en/code-security/reference/code-scanning/troubleshoot-analysis-errors/private-repository-enablement
- GitHub security features: https://docs.github.com/en/code-security/getting-started/github-security-features
- GitHub Actions billing: https://docs.github.com/en/billing/concepts/product-billing/github-actions
- GitHub concurrency queues: https://github.blog/changelog/2026-05-07-github-actions-concurrency-groups-now-allow-larger-queues
- Cloudinary PDF delivery: https://cloudinary.com/documentation/image_delivery_options
- NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html
- GitHub schedule limits: https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows
- npm licenses and gsd-core release dates: the npm registry
- Contrast values: calculated with the WCAG formula from the design spec's colors
