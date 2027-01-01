# Requirements: Our Lady of Mt. Carmel Parish (OLMCP)

*Created: 2026-12-22T21:53:35-06:00 · Updated: 2026-12-31T11:03:57-06:00*

**Defined:** 2026-12-22
**Core Value:** A parishioner can find the next Mass and current parish news within seconds on a phone, and parish staff can keep that information correct without a developer.

**How to read this:** IDs match `OLMCP-PRD.md`. The mark in brackets at the end names the ruling in `PROJECT.md` that changed or added a requirement. No mark means the PRD wording is unchanged. **(derived)** means the owner did not state it, but a stated requirement cannot work without it.

**Data fields** are in PRD section 8.1. **Definition of Done** for every pull request is in PRD section 12.3. Questions that wait for a phase are in `research/SUMMARY.md`, numbers 10 to 48. Each one needs the owner's answer before its phase is planned.

## v1 Requirements

### Roles and permissions

- [x] **ROLE-01**: Two roles are seeded: IT Admin and Parish Admin.
- [x] **ROLE-02**: Permissions are data. Roles and their grants are stored in the database, and no code checks a role by name to decide access, except the protection of IT Admin accounts in ROLE-07.
- [ ] **ROLE-03**: The IT Admin can create, rename and delete roles, and set what each role may do, without a code change.
- [ ] **ROLE-04**: The IT Admin can assign any user to any role. Each user has exactly one role. [D-20]
- [x] **ROLE-05**: The IT Admin role always has every permission.
- [ ] **ROLE-06**: The Parish Admin role can manage users and edit all public content.
- [ ] **ROLE-07**: A Parish Admin can never create, edit, deactivate, delete or reset an IT Admin account, and can never give anyone the IT Admin role. The API enforces this, not only the UI.
- [x] **ROLE-08**: Authorization is default-deny. Every endpoint declares its policy, and an endpoint with no declared policy fails a test and denies access at run time.
- [ ] **ROLE-09**: One test lists every endpoint against every seeded role, an anonymous caller, and a custom role holding one permission at a time. A new endpoint without an entry fails the build.
- [ ] **ROLE-10** (derived): The last active IT Admin cannot be deactivated, deleted or moved to another role.
- [ ] **ROLE-11** (derived): A role that still has users cannot be deleted until they are moved.
- [ ] **ROLE-12** (derived): A change to a role or a user's role takes effect on that user's next request, not at the next sign-in.
- [ ] **ROLE-13**: A Parish Admin can assign only roles with no more permissions than their own. They see IT Admin accounts as read-only. [D-20]
- [x] **ROLE-14**: The permission list starts with: edit parish information, manage schedule, manage news, manage bulletin board, manage weekly bulletins, manage pages, view users, manage users, manage roles, view audit log. [D-26 (S-02)]

### Accounts

- [ ] **ACCT-01**: There is no public sign-up page or endpoint.
- [ ] **ACCT-02**: An IT Admin or Parish Admin creates a user on the Users page with first name, last name, email and role.
- [ ] **ACCT-03**: The app emails an invitation. The invited user sets their own password through a single-use link that expires after 72 hours. [D-14]
- [ ] **ACCT-04** (derived): An admin can resend or cancel a pending invitation. Resending cancels the older link.
- [ ] **ACCT-05**: Every user can update their own first name, last name, email, phone number and password.
- [ ] **ACCT-06**: A new email address takes effect only after it is confirmed through a link sent to the new address, which expires after 24 hours. [D-14]
- [ ] **ACCT-07** (derived): Changing a password or email requires the current password. The old address is told about the change.
- [ ] **ACCT-08**: An authorized admin can deactivate a user. This ends all of that user's sessions at once.
- [ ] **ACCT-09** (derived): The first IT Admin account is created by a one-time setup step that puts no password in git, code or logs.

### Signing in

- [ ] **AUTH-01**: Identity uses ASP.NET Core Identity.
- [ ] **AUTH-02**: After a correct password, sign-in completes only with a second step: a 6-digit code sent by email, or the authenticator app or a recovery code (AUTH-15). [D-15]
- [ ] **AUTH-03**: The code comes from a cryptographic random number generator.
- [ ] **AUTH-04**: The code expires after 15 minutes and works once. [D-435]
- [ ] **AUTH-05**: The code is stored only as a hash and never appears in logs.
- [ ] **AUTH-06**: Password and code attempts are rate-limited to 10 a minute for each address, and the account locks for 15 minutes after 5 wrong passwords or codes. [D-14]
- [ ] **AUTH-07**: "Forgot password" on the login page works by email only, through a single-use link that expires after 30 minutes. [D-14]
- [ ] **AUTH-08**: No reply, status code or clear timing difference reveals whether an email address exists. This covers sign-in, forgot password and email change.
- [ ] **AUTH-09**: "Remember me" keeps the user signed in for 90 days, counted from sign-in. No code is needed while that session is valid. Signing out ends it. [D-17]
- [ ] **AUTH-10**: Refresh tokens rotate on every use and can be revoked. Reuse of an old token after a 30-second grace time ends that whole session family. [D-31]
- [ ] **AUTH-11**: The user can sign out of this device, or of all devices.
- [ ] **AUTH-12** (derived): A password change or reset ends every other session.
- [ ] **AUTH-13** (derived): Two browser tabs that refresh at the same moment do not sign the user out.
- [ ] **AUTH-14** (derived): Sign-ins survive app restarts and deploys, so the Data Protection keys are stored outside the folder that a deploy replaces.
- [ ] **AUTH-15**: A user can set up an authenticator app and one-time recovery codes. IT Admins must do so, and emailed codes then no longer work for them. It works when email is down. [D-15, D-434]
- [ ] **AUTH-16**: A user can request a new emailed code after 60 seconds. The new code cancels the old one. [D-16]
- [ ] **AUTH-17**: Role changes, payment detail changes and other sensitive actions ask for the password again. [D-17, D-30]
- [ ] **AUTH-18**: Sign-in is held only in `HttpOnly` cookies, with the site and API on one origin. Page scripts can never read them. [D-18]
- [ ] **AUTH-19**: Without "Remember me", a session uses a cookie that ends with the browser session, and the server ends it after 12 hours. [D-14 (P-15)]
- [ ] **AUTH-20**: Emailed codes are hashed with a secret server key. [D-26 (S-04)]
- [ ] **AUTH-21**: Passwords have at least 8 characters. Any characters are allowed, common passwords are refused, and passwords never expire on a schedule. [D-14 (P-04)]

### Email

- [ ] **MAIL-01**: Email goes through SmarterASP.NET's email hosting over SMTP with TLS.
- [ ] **MAIL-02**: SPF, DKIM and DMARC records are merged with the domain's existing records, never replaced.
- [x] **MAIL-03** (derived): Sending does not block the web request. Failed messages are retried a limited number of times and then logged without the code, link or full address.
- [x] **MAIL-04** (derived): Development and tests use a fake mail server and never send real email.
- [x] **MAIL-05** (derived): Every email has a plain-text version.

### Public site

- [ ] **PUB-01**: The home page matches the designed desktop, tablet and phone layouts, including the phone's bottom navigation.
- [ ] **PUB-02**: The Next Mass bar shows the next visible Mass from now, in the parish's time zone (`Asia/Manila`), and covers "today", "tomorrow" and later days. [D-06]
- [ ] **PUB-03**: The Mass schedule shows only visible entries, as a seven-day week on desktop and tablet, and as four tabs on phones.
- [ ] **PUB-04**: The filter (All, Mass, Confession, Adoration) works by keyboard and tells screen readers what is selected.
- [ ] **PUB-05**: "Full schedule and holy days" leads to a page that lists regular and special times.
- [ ] **PUB-06**: Parish News shows published posts only. The newest is the lead story.
- [ ] **PUB-07**: "All news" and "Read more" lead to a news list and a page for each post.
- [ ] **PUB-08**: The bulletin board shows current notices only, with pinned notices first.
- [ ] **PUB-09**: The Weekly Bulletin panel downloads the current PDF, and "Past bulletins" leads to an archive.
- [ ] **PUB-10**: Parish Information, contact details and office hours come from saved data. Phone and email are working `tel:` and `mailto:` links.
- [ ] **PUB-11**: Every link and button goes somewhere real. No `href="#"` and no dead controls. Links that staff set, such as Directions, are hidden while empty. The map is an image that links to a map service. [D-19]
- [ ] **PUB-12**: Bracketed placeholders such as `[PARISH PHONE]` stay until the parish supplies the real values. Nobody invents them.
- [x] **PUB-13** (derived): Unknown addresses show a "page not found" page with the public layout.
- [x] **PUB-14** (derived): Each public page has its own title and description.
- [ ] **PUB-15**: Visitors can read the Plan a Visit, About and Privacy pages and a page for each of the four sacraments. [D-19]
- [ ] **PUB-16**: Visitors can open the parish Facebook page from the site when staff have set its link. [D-33]
- [ ] **PUB-17**: "Give Online" opens a Give page with the bank details, QR image and optional outside link that staff entered. The site never handles money. [D-30]
- [ ] **PUB-18**: Visitors can read a Mass Intentions page that explains how to request one. It has no form. [D-33]
- [ ] **PUB-19**: Each public page and news post sends its own title, description and share image from the server, so shared links look right. The pages do since Phase 3. This is ticked with the news posts in Phase 9. [D-26 (S-07), D-397]
- [ ] **PUB-20**: Content marked as Filipino is announced as Filipino to screen readers. [D-32]

### Admin shell and dashboard

- [x] **ADM-01**: The admin shell matches the design: sidebar on desktop, icon strip on tablet, header menu on phones.
- [ ] **ADM-02**: Navigation shows only destinations the user may open. The API still enforces access.
- [ ] **ADM-03**: Dashboard numbers come from the same data as the management pages, never from fixed values.
- [ ] **ADM-04**: "Needs attention" is calculated from real data: missing holy day times, notices about to end and unpublished drafts.
- [ ] **ADM-05**: "Today on the site" uses the real date in the parish's time zone.

### Parish information and pages

- [ ] **INFO-01**: Staff can edit the parish name, tagline, welcome message and history, hero photo, address, map link, main phone, optional second phone, email, optional Facebook link and office hours. [D-09, D-33]
- [ ] **INFO-02**: Staff can add, edit and remove clergy and staff entries.
- [ ] **INFO-03**: The preview follows the form as it is typed. "Save changes" stores it.
- [ ] **INFO-04**: The page shows "Unsaved changes" or "All changes saved", and who last saved it and when.
- [ ] **INFO-05**: One admin destination, "Pages and Links", lets staff edit all remaining public content: Plan a Visit, About, Privacy, the four sacrament pages, Mass Intentions, Give, and the link destinations. [D-08, D-19, D-33]
- [ ] **INFO-06**: Addresses use street, barangay, city or municipality, province and ZIP code. Phone fields accept Philippine mobile and landline numbers, with or without +63. [D-09]
- [ ] **INFO-07**: Changing payment details on the Give page asks for the password again and emails every active IT Admin. [D-30, D-443]
- [ ] **INFO-08**: Staff can mark each news post, notice and page as English or Filipino. English is the default. [D-32]

### Mass schedule

- [ ] **MASS-01**: Staff can add, edit, delete, show and hide regular weekly entries.
- [ ] **MASS-02**: Staff can add, edit, delete, show and hide special entries, which appear only on their date or dates. [D-29]
- [ ] **MASS-03**: Each entry holds its days or dates, start time, optional end time, type, language, location, optional note and visibility. Type, language and location come from fixed lists. Languages include English and Filipino. [D-11, D-22]
- [ ] **MASS-04**: The visibility switch works directly in the table.
- [ ] **MASS-05**: Tabs show true counts, and "Showing X of Y" matches the rows shown.
- [ ] **MASS-06**: Hidden entries never reach the public API, not just the public page.
- [ ] **MASS-07**: Deleting asks for confirmation inside the panel, with the design's exact wording.
- [ ] **MASS-08**: A regular entry holds a set of days, such as Monday to Friday, and may be marked "first week of the month only", which means the first time that weekday occurs in the month. [D-11]
- [ ] **MASS-09**: For each special date, staff choose what happens to the regular times: add, replace all, drop only the ticked ones, or "No Mass today" with a note. "Replace all" also covers Confession and Adoration. [D-10, D-28]
- [ ] **MASS-10**: A special entry can cover several days in a row, with a first date and an optional last date. [D-29]
- [ ] **MASS-11**: If every special time on a date is hidden, the regular times return and staff see a warning. [D-28]

### News

- [ ] **NEWS-01**: Staff can create, edit, search, publish and unpublish posts, and save drafts.
- [ ] **NEWS-02**: A post holds a title, category, publish date, summary, story and cover photo.
- [ ] **NEWS-03**: The story editor supports bold, italic, lists and links, and works by keyboard and screen reader.
- [ ] **NEWS-04**: Story content is cleaned on the server against a short allow-list, so that it cannot carry scripts or styles.
- [ ] **NEWS-05**: A post without a cover photo shows a default illustration.
- [ ] **NEWS-06**: A published post with a future publish date stays hidden from the public until that date. [D-22]

### Bulletin board

- [ ] **BOARD-01**: Staff can create, edit, pin and delete notices.
- [ ] **BOARD-02**: A notice holds a title, details, category, optional start date, optional end date and pin.
- [ ] **BOARD-03**: A notice hides by itself after its end date. It is still visible for the whole of the end date, in the parish's time zone.
- [ ] **BOARD-04**: The end date cannot be before the start date.

### Weekly bulletins

- [ ] **BULL-01**: Staff can upload, list, download, replace and delete bulletin PDFs.
- [ ] **BULL-02**: Each bulletin holds its date, week label, file name and page count where available.
- [ ] **BULL-03**: One bulletin is marked as current and appears on the public home page.
- [ ] **BULL-04**: The server checks that the file is really a PDF, by its content and not only its name, and enforces a size limit of 10 MB. [D-14]

### Users and roles screens

- [ ] **USER-01**: Authorized admins can list and search users, with name, email, role and status (invited, active, locked, deactivated).
- [ ] **USER-02**: Authorized admins can invite, edit, deactivate, reactivate and unlock users, within ROLE-07.
- [ ] **USER-03**: The IT Admin can manage roles and their permissions on the same destination.
- [ ] **USER-04**: Every user has a profile page for ACCT-05 and "Sign out of all devices".

### Audit log

- [ ] **AUDIT-01**: Every staff action that changes data is recorded: who, what, when and which item. Sign-ins, lockouts and role changes are recorded too.
- [ ] **AUDIT-02**: The log is append-only. No screen or staff endpoint edits or deletes an entry. Only the daily job removes entries, once they are older than 2 years. [D-23]
- [x] **AUDIT-03**: Entries never hold passwords, codes, tokens or links that grant access.
- [x] **AUDIT-04** (derived): The change and its audit entry are saved together or not at all.

### Frontend structure and design

- [x] **WEB-01**: React, TypeScript in strict mode, Vite and Tailwind CSS.
- [x] **WEB-02**: The folders follow `design/React.ts File Structure.txt` exactly. Its sample items are examples only, and each test sits beside the file it tests. [D-12]
- [x] **WEB-03**: No CSS files beyond Tailwind's entry, unless one is truly needed and explained.
- [x] **WEB-04**: Colors, fonts, sizes and radii are theme tokens from section 3 of the design spec. Tailwind's default palette is not used in their place.
- [x] **WEB-05**: The UI strictly follows the design spec and the design HTML. Any improvement is proposed first. A screen without a design gets a UI contract that the owner approves before it is built. [D-25]
- [x] **WEB-06**: Icons come from `lucide-react` only.
- [ ] **WEB-07**: One shared component library (buttons, inputs, tables, dialogs, cards, skeletons, empty states) is used everywhere. Phase 3 builds the parts its pages use. Later parts come with the first page that needs them, and this is ticked when all exist. [D-312]
- [x] **WEB-08** (derived): Fonts are served by the app itself, because the strict Content Security Policy should not depend on Google Fonts. Their license notice is kept.
- [x] **WEB-09**: Every screen and email uses the name "Our Lady of Mt. Carmel". The screens do since Phase 3. This is ticked with the first email. [D-21, D-397]

### API client

- [ ] **NET-01**: No axios. One small client over `fetch` provides a base URL, JSON in and out, interceptors, timeouts, cancellation, typed errors and sign-in refresh. Phase 3 builds the place for sign-in refresh, and Phase 5 adds the real part and ticks this. [D-310]
- [ ] **NET-02**: Public and admin calls use that one client in `core/api/`, but stay separate in `modules/public/services/` and `modules/admin/services/`. [D-12] Phase 3 builds the client and the rule. This is ticked when the first real public and admin calls are proven separate. [D-319]
- [ ] **NET-03** (derived): When several requests fail because the sign-in expired, the client refreshes once and retries each request once.
- [x] **NET-04** (derived): The public bundle contains no admin code. A test checks this.

### Loading

- [x] **LOAD-01**: Every loading state has a skeleton that matches the final layout, so nothing jumps.
- [ ] **LOAD-02**: Routes and images load lazily, except the hero image and other first-screen images. Pages load only when opened since Phase 3. Phase 7 has the first pictures further down a page, and checks them. [D-391]
- [ ] **LOAD-03**: A page's code and data start loading on hover, focus or touch start of its link. The code half is done in Phase 3. This is ticked when the first page reads real data. [D-392]
- [ ] **LOAD-04** (derived): Prefetch only reads data, never changes it, and respects the browser's data-saver setting. Phase 3 builds it. This is ticked when the first page reads real data. [D-392]

### Layout and forms

- [x] **UI-01**: The site works from 320 to 1920 px, portrait and landscape, with no horizontal scroll.
- [x] **UI-02**: Layout ranges follow the design spec: phone below 768 px, tablet from 768 to 1279 px, desktop from 1280 px.
- [x] **UI-03**: Touch targets are at least 44 px.
- [ ] **UI-04**: Client-side validation with zod mirrors every server-side rule, so errors show before a request is sent.
- [ ] **UI-05** (derived): A test proves that client and server rules agree, so they cannot drift apart. The server always validates too.
- [ ] **UI-06**: The client takes its validation limits from the server's API description. [D-26 (S-11)]

### Accessibility

- [x] **A11Y-01**: All pages meet WCAG 2.2 AA, with zero axe violations.
- [x] **A11Y-02**: Every control works by keyboard with a visible focus indicator. The focus ring is `#2446E0` on light surfaces and `#FFC857` on navy. Input borders are `#7886A6`. [D-07]
- [ ] **A11Y-03**: Save, cancel and delete results are announced to screen readers, and focus moves somewhere predictable.
- [x] **A11Y-04**: Reduced-motion settings are respected.
- [x] **A11Y-05** (derived): Each phase includes a manual keyboard and screen reader check, because axe cannot find every WCAG problem.

### Images

- [ ] **IMG-01**: Images are stored in Cloudinary and delivered with `f_auto`, `q_auto`, resizing and a responsive `srcset`.
- [ ] **IMG-02** (derived): Uploads are signed or sent by the server. The Cloudinary secret never reaches the browser.
- [ ] **IMG-03** (derived): Uploads are checked for real image content and size (10 MB; JPEG, PNG or WebP), and location data is removed from photos. [D-14]
- [ ] **IMG-04** (derived): Staff enter alternative text for each photo, or mark it as decorative.

### Backend

- [x] **API-01**: .NET 10, C#, ASP.NET Core Web API with controllers under `/api/v1`.
- [x] **API-02**: EF Core code-first with SQL Server 2025.
- [x] **API-03**: Vertical Slice Architecture. Each feature folder holds its endpoint, request, response, validator and handler. Its tests live in a separate test project whose folders mirror the features. [D-40]
- [x] **API-04**: Shared code stays small. Architecture tests fail the build when one slice reaches into another.
- [x] **API-05**: Production errors are generic and show only a reference ID. Details go to the logs.
- [x] **API-06**: `/health` reports whether the app and its database work, without revealing versions, names or server details.
- [ ] **API-07** (derived): Lists that can grow, such as news, bulletins, users and the audit log, are paged.
- [x] **API-08** (derived): When two people edit the same item, the second save is refused with a clear message instead of silently overwriting the first.
- [x] **API-09** (derived): Dates and times are stored as structured values. "Today" always uses the parish's time zone (`Asia/Manila`), and tests run with the server set to a different time zone. [D-06]

### Security

- [x] **SEC-01**: The current MITRE CWE Top 25 drives the security review of every phase. The result is recorded.
- [x] **SEC-02**: A threat model, informed by MITRE ATT&CK and CAPEC, exists before the sign-in phase and is updated when the attack surface changes. OWASP ASVS is checked where it helps. The file is [THREAT-MODEL.md](THREAT-MODEL.md).
- [x] **SEC-03**: A strict Content Security Policy with no `unsafe-inline` and no `unsafe-eval`, on public and admin pages.
- [x] **SEC-04**: HTTPS only, with HSTS.
- [ ] **SEC-05**: Cookies are `Secure`, `HttpOnly` where scripts do not need them, and `SameSite`.
- [ ] **SEC-06**: Requests authorized by a cookie have anti-forgery protection.
- [ ] **SEC-07**: Sign-in and every endpoint that sends email are rate-limited. Emailed codes and links are limited to 1 a minute and 5 an hour for each account. [D-14]
- [x] **SEC-08**: No secrets in git, ever. The repo is treated as public from day one: no real passwords, connection strings, server or database names, emails or customer data in code, tests or docs. Test values are clearly fake.
- [ ] **SEC-09** (derived): Rate limits use the visitor's real address behind the host's proxy, and trust forwarded headers only from that proxy.
- [x] **SEC-10** (derived): Logs never hold passwords, codes, tokens or full email addresses.
- [ ] **SEC-11**: Before launch, an OWASP ZAP scan runs signed in as staff. [D-26 (S-12)]

### Merge gate

- [x] **GATE-01**: A ruleset on `main` is applied as soon as the public repo exists on GitHub. [D-04]
- [x] **GATE-02**: As a second check beside the ruleset, merges happen only through a script in the repo, for example `tools/scripts/Merge-PullRequest.ps1`. [D-04]
- [x] **GATE-03**: The script refuses to merge unless the required check passed on the PR's newest commit, no check failed or is still running, the branch is up to date with `main`, and every Definition of Done item in the PR body is ticked. The checks passed at most 7 days ago, and Dependabot PRs have a shorter list. [D-117, D-132]
- [x] **GATE-04**: The script then does a squash merge, and only of the exact commit it checked, after the owner clicks Merge in a window, or types the PR number where there is no window. [D-118, D-224, D-239]
- [x] **GATE-05**: The script has tests for every refusal.
- [x] **GATE-06**: The ruleset requires the `hygiene` check as well as `gate result`. [D-26 (S-05)]

### CI workflows

- [x] **CI-01**: `ci.yml` runs on every pull request to `main` (opened, synchronize, reopened, ready for review) and on every push to `main`. It has no path filters.
- [x] **CI-02**: CI runs all of these steps, spread over jobs that run side by side: [D-123]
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
- [x] **CI-03**: On `main` it also builds the deploy package: the published app, the web build, a reviewed idempotent EF migration script and a secret scan of the package. The artifact is named with the commit SHA and kept for 90 days. The script is reviewed in the PR. [D-126, D-127]
- [x] **CI-04**: A small final job, `gate result`, always runs and is a required check, so a skipped job never counts as a pass. [D-26 (S-05)]
- [x] **CI-05**: Drafts run a fast mode, and docs-only PRs run a docs mode. A PR leaving draft runs the full mode. A draft run never counts as a pass for merging. [D-124, D-125]
- [x] **CI-06**: Every workflow starts with `permissions: {}`, and each job asks only for what it needs.
- [x] **CI-07**: A newer push cancels an older PR run. Runs on `main` are never cancelled, by using one concurrency group for each commit. [research]
- [x] **CI-08**: `hygiene.yml` runs on every PR and push to `main`: gitleaks and betterleaks on new commits (pinned versions, checksums verified), a Conventional Commit check, `actionlint`, `zizmor`, and `dependency-review-action` on PRs with the allowed licenses in SUP-05. [D-26 (S-09)]
- [x] **CI-09**: `codeql.yml` scans C# and JavaScript/TypeScript on PRs, on pushes to `main` and weekly. Every finding blocks, except those the owner accepted. [D-121, D-122]
- [x] **CI-10**: `zap.yml` runs an OWASP ZAP baseline scan of the running app on PRs and weekly. Every finding blocks, except those the owner accepted. [D-121, D-122]
- [x] **CI-11**: `weekly.yml` runs the full suite weekly, with Playwright on every browser engine, plus ZAP. [D-129]
- [x] **CI-12**: `.github/dependabot.yml` covers NuGet, npm and GitHub Actions: `cooldown: default-days: 15`, one grouped PR per ecosystem, monthly, major versions ignored, commit prefix `build` (`ci` for actions). Security updates still come at once.

### Deploy

- [ ] **DEP-01**: `deploy.yml` runs only by hand. Pressing Run is the approval. Nothing deploys on merge.
- [ ] **DEP-02**: Its input is the full SHA of a `main` build that passed CI. It deploys that exact CI package and never builds again.
- [ ] **DEP-03**: It runs on a Windows runner with Web Deploy: take the site offline with `app_offline.htm`, deploy, bring it back, check `/health`.
- [ ] **DEP-04**: It has offline, online and dry-run options. The dry run checks only the login, port and certificate.
- [ ] **DEP-05**: The GitHub environment `production` holds the Web Deploy secrets and is limited to `main`. [D-04]
- [ ] **DEP-06**: The app is always published self-contained for `win-x64`. [D-48]
- [ ] **DEP-07**: The owner applies the reviewed idempotent migration script by hand before a deploy, and ticks a box in the Run window. [D-302]
- [ ] **DEP-08**: Two deploys never run at once, and a running deploy is never cancelled.
- [ ] **DEP-09** (derived): A deploy never deletes files the app needs to keep, such as keys and logs.
- [ ] **DEP-10** (derived): A written, tested rollback exists: redeploy an earlier package. Migrations therefore stay compatible with the previous release.
- [ ] **DEP-11**: The app is deployed to the real host early, at the start of Phase 6. [D-26 (S-06), D-337]
- [ ] **DEP-12**: Until launch, visitors see only a "Coming soon" page, and search engines are told not to list the unfinished site. The owner can still open it to test. [D-36]

### Maintenance

- [ ] **OPS-01**: `maintenance.yml` calls a secret-protected maintenance endpoint daily for cleanup, retention and, if the host allows it, backups. Its key lives in a `main`-only environment. [D-04]
- [ ] **OPS-02** (derived): The maintenance endpoint is safe to run twice, is rate-limited, and compares its key in constant time.
- [ ] **OPS-03** (derived): Nothing the public sees depends on the daily job. Expired notices hide because of the query, not the cleanup.
- [ ] **OPS-04**: The daily job removes audit entries older than 2 years, and expired codes, links and sessions after 30 days. [D-23]
- [ ] **OPS-05**: The dashboard shows a notice when the maintenance job has not run for 3 days. [D-26 (S-08)]

### Repo settings

- [x] **REPO-01**: Squash merges only.
- [x] **REPO-02**: Dependabot alerts and security updates on. Secret scanning with push protection and private vulnerability reporting on from the start. [D-04]
- [x] **REPO-03**: Actions require full-SHA pins, use a read-only default token, and need approval before CI runs on fork PRs from outside contributors.
- [x] **REPO-04**: `CODEOWNERS` names the owner for every path, including `.github/`. Required approvals stay at 0.
- [x] **REPO-05**: The PR template holds the Definition of Done in section 12.3.

### Supply chain

- [x] **SUP-01**: Every action is pinned by commit SHA, with the version in a comment.
- [x] **SUP-02**: `packages.lock.json` and `package-lock.json` are required, and CI restores in locked mode.
- [x] **SUP-03**: NuGet versions are central in `Directory.Packages.props`, with no floating versions.
- [x] **SUP-04**: Before adding or bumping any package, that exact version is checked for security advisories, open regressions, deprecation, license and an age of at least 15 days. The findings go to the owner, and work waits for a yes. A younger version may be used only when it fixes a known vulnerability and the owner approves that case. [D-24]
- [x] **SUP-05**: A CI license gate allows only MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC and 0BSD, plus exceptions the owner approves by name (D-05 so far). Never GPL, AGPL, SSPL or commercial. [D-05]
- [x] **SUP-06**: NuGet audit warnings are errors, and `npm audit` runs in CI.
- [x] **SUP-07**: npm refuses packages newer than 15 days, and CI checks the age of every locked package, because npm does not check it on a locked install. [D-26 (S-10), research]

### Local safety

- [x] **SAFE-01**: betterleaks scans every staged change before each commit, through a pre-commit hook plus a manual check. gitleaks scans again in CI.
- [x] **SAFE-02**: Files are staged by path. Never `git add -A`.
- [x] **SAFE-03**: No pushes or merges to `main` without the owner's instruction.

### Hosting

- [x] **HOST-01**: The plan (Basic), its limits and support's answers are recorded in the repo before Phase 1 is done, without server names or account details. [D-03, D-49]
- [ ] **HOST-02**: The app runs within the Basic plan's 256 MB, and stays under 200 MB in a load test. [D-03, D-14]
- [ ] **HOST-03** (derived): Backup and restore are written down, and a restore is tested once before launch.

### Tests

- [x] **TEST-01**: Work is test-driven: a failing test first, then the code.
- [x] **TEST-02**: The backend has unit tests, plus integration tests against a real SQL Server.
- [x] **TEST-03**: The frontend has component tests.
- [x] **TEST-04**: Playwright covers end-to-end journeys at desktop and phone size.
- [x] **TEST-05**: axe checks run in component and Playwright tests.
- [x] **TEST-06**: Coverage thresholds fail the build below 90% of lines and 85% of branches on the backend, or 85% of lines and 80% of branches on the frontend. [D-14]
- [x] **TEST-07**: Performance budgets fail the build: first-load JavaScript of 150 KB public and 250 KB admin, compressed, and Lighthouse on mobile of at least performance 90, accessibility 100, best practices 95 and SEO 95. Performance is the middle of five runs. [D-14, D-120]
- [x] **TEST-08** (derived): Tests control the clock, so date rules never depend on the day CI runs.
- [ ] **TEST-09**: Sample content loads only in development and tests, never in production. It holds the 11 public Mass times, with Saturday Confession shown. [D-22]

### Code quality

- [x] **CODE-01**: Zero warnings from the compiler, analyzers, lint, types, tests and browser console. Warnings are errors.
- [x] **CODE-02**: Comments are short and concise. No dead code. No unexplained suppressions.

## v2 Requirements

Tracked, but not in this roadmap. Only the first one comes from a ruling. The others are research ideas that the owner has not approved.

- **LANG-01**: Visitors can switch the site's own text to Filipino (D-06 keeps v1 in English)
- **MASS-20**: Regular entries can follow other monthly patterns, such as "second Saturday"
- **PUB-30**: Visitors can add Mass times to their phone calendar
- **IMG-10**: The browser shrinks photos that are too large before upload

## Out of Scope

| Feature | Reason |
|---|---|
| Public sign-up | Excluded by the owner |
| Paid tools, services or licenses | Excluded by the owner, beyond the hosting and domain already paid for |
| Automatic deploys on merge | Excluded by the owner |
| Database migrations at app startup | Excluded by the owner |
| Processing donations on the site | Never requested. The Give page only shows how to give (D-30) |
| Online form for Mass intentions | The page explains how to ask the office (D-33) |
| Embedded map | Shares visitor data and loosens the security policy (D-19) |
| Staff-editable categories, Mass types and locations | Fixed lists in v1 (D-22) |
| Parishioner accounts, newsletters, comments, sacrament registration, native apps | Never requested |

## Traceability

Each requirement belongs to one phase in `ROADMAP.md`.

| Requirement | Phase | Status |
|---|---|---|
| ROLE-01 | Phase 4 | Complete |
| ROLE-02 | Phase 4 | Complete |
| ROLE-03 | Phase 6 | Pending |
| ROLE-04 | Phase 6 | Pending |
| ROLE-05 | Phase 4 | Complete |
| ROLE-06 | Phase 6 | Pending |
| ROLE-07 | Phase 6 | Pending |
| ROLE-08 | Phase 1 | Complete |
| ROLE-09 | Phase 6 | Pending |
| ROLE-10 | Phase 6 | Pending |
| ROLE-11 | Phase 6 | Pending |
| ROLE-12 | Phase 6 | Pending |
| ROLE-13 | Phase 6 | Pending |
| ROLE-14 | Phase 4 | Complete |
| ACCT-01 | Phase 5 | Pending |
| ACCT-02 | Phase 6 | Pending |
| ACCT-03 | Phase 6 | Pending |
| ACCT-04 | Phase 6 | Pending |
| ACCT-05 | Phase 6 | Pending |
| ACCT-06 | Phase 6 | Pending |
| ACCT-07 | Phase 6 | Pending |
| ACCT-08 | Phase 6 | Pending |
| ACCT-09 | Phase 5 | Pending |
| AUTH-01 | Phase 5 | Pending |
| AUTH-02 | Phase 5 | Pending |
| AUTH-03 | Phase 5 | Pending |
| AUTH-04 | Phase 5 | Pending |
| AUTH-05 | Phase 5 | Pending |
| AUTH-06 | Phase 5 | Pending |
| AUTH-07 | Phase 5 | Pending |
| AUTH-08 | Phase 5 | Pending |
| AUTH-09 | Phase 5 | Pending |
| AUTH-10 | Phase 5 | Pending |
| AUTH-11 | Phase 5 | Pending |
| AUTH-12 | Phase 5 | Pending |
| AUTH-13 | Phase 5 | Pending |
| AUTH-14 | Phase 5 | Pending |
| AUTH-15 | Phase 5 | Pending |
| AUTH-16 | Phase 5 | Pending |
| AUTH-17 | Phase 5 | Pending |
| AUTH-18 | Phase 5 | Pending |
| AUTH-19 | Phase 5 | Pending |
| AUTH-20 | Phase 5 | Pending |
| AUTH-21 | Phase 5 | Pending |
| MAIL-01 | Phase 6 | Pending |
| MAIL-02 | Phase 6 | Pending |
| MAIL-03 | Phase 4 | Complete |
| MAIL-04 | Phase 4 | Complete |
| MAIL-05 | Phase 4 | Complete |
| PUB-01 | Phase 11 | Pending |
| PUB-02 | Phase 8 | Pending |
| PUB-03 | Phase 8 | Pending |
| PUB-04 | Phase 8 | Pending |
| PUB-05 | Phase 8 | Pending |
| PUB-06 | Phase 9 | Pending |
| PUB-07 | Phase 9 | Pending |
| PUB-08 | Phase 9 | Pending |
| PUB-09 | Phase 10 | Pending |
| PUB-10 | Phase 7 | Pending |
| PUB-11 | Phase 11 | Pending |
| PUB-12 | Phase 7 | Pending |
| PUB-13 | Phase 3 | Complete |
| PUB-14 | Phase 3 | Complete |
| PUB-15 | Phase 7 | Pending |
| PUB-16 | Phase 7 | Pending |
| PUB-17 | Phase 7 | Pending |
| PUB-18 | Phase 7 | Pending |
| PUB-19 | Phase 3 | Deferred |
| PUB-20 | Phase 7 | Pending |
| ADM-01 | Phase 3 | Complete |
| ADM-02 | Phase 6 | Pending |
| ADM-03 | Phase 11 | Pending |
| ADM-04 | Phase 11 | Pending |
| ADM-05 | Phase 11 | Pending |
| INFO-01 | Phase 7 | Pending |
| INFO-02 | Phase 7 | Pending |
| INFO-03 | Phase 7 | Pending |
| INFO-04 | Phase 7 | Pending |
| INFO-05 | Phase 7 | Pending |
| INFO-06 | Phase 7 | Pending |
| INFO-07 | Phase 7 | Pending |
| INFO-08 | Phase 7 | Pending |
| MASS-01 | Phase 8 | Pending |
| MASS-02 | Phase 8 | Pending |
| MASS-03 | Phase 8 | Pending |
| MASS-04 | Phase 8 | Pending |
| MASS-05 | Phase 8 | Pending |
| MASS-06 | Phase 8 | Pending |
| MASS-07 | Phase 8 | Pending |
| MASS-08 | Phase 8 | Pending |
| MASS-09 | Phase 8 | Pending |
| MASS-10 | Phase 8 | Pending |
| MASS-11 | Phase 8 | Pending |
| NEWS-01 | Phase 9 | Pending |
| NEWS-02 | Phase 9 | Pending |
| NEWS-03 | Phase 7 | Pending |
| NEWS-04 | Phase 7 | Pending |
| NEWS-05 | Phase 9 | Pending |
| NEWS-06 | Phase 9 | Pending |
| BOARD-01 | Phase 9 | Pending |
| BOARD-02 | Phase 9 | Pending |
| BOARD-03 | Phase 9 | Pending |
| BOARD-04 | Phase 9 | Pending |
| BULL-01 | Phase 10 | Pending |
| BULL-02 | Phase 10 | Pending |
| BULL-03 | Phase 10 | Pending |
| BULL-04 | Phase 10 | Pending |
| USER-01 | Phase 6 | Pending |
| USER-02 | Phase 6 | Pending |
| USER-03 | Phase 6 | Pending |
| USER-04 | Phase 6 | Pending |
| AUDIT-01 | Phase 4 | Pending |
| AUDIT-02 | Phase 6 | Pending |
| AUDIT-03 | Phase 4 | Complete |
| AUDIT-04 | Phase 4 | Complete |
| WEB-01 | Phase 1 | Complete |
| WEB-02 | Phase 1 | Complete |
| WEB-03 | Phase 1 | Complete |
| WEB-04 | Phase 3 | Complete |
| WEB-05 | Phase 3 | Complete |
| WEB-06 | Phase 3 | Complete |
| WEB-07 | Phase 3 | Deferred |
| WEB-08 | Phase 3 | Complete |
| WEB-09 | Phase 3 | Complete |
| NET-01 | Phase 3 | Deferred |
| NET-02 | Phase 3 | Deferred |
| NET-03 | Phase 5 | Pending |
| NET-04 | Phase 3 | Complete |
| LOAD-01 | Phase 3 | Complete |
| LOAD-02 | Phase 7 | Pending |
| LOAD-03 | Phase 3 | Deferred |
| LOAD-04 | Phase 3 | Deferred |
| UI-01 | Phase 3 | Complete |
| UI-02 | Phase 3 | Complete |
| UI-03 | Phase 3 | Complete |
| UI-04 | Phase 5 | Pending |
| UI-05 | Phase 5 | Pending |
| UI-06 | Phase 5 | Pending |
| A11Y-01 | Phase 3 | Complete |
| A11Y-02 | Phase 3 | Complete |
| A11Y-03 | Phase 3 | Deferred |
| A11Y-04 | Phase 3 | Complete |
| A11Y-05 | Phase 3 | Complete |
| IMG-01 | Phase 7 | Pending |
| IMG-02 | Phase 7 | Pending |
| IMG-03 | Phase 7 | Pending |
| IMG-04 | Phase 7 | Pending |
| API-01 | Phase 1 | Complete |
| API-02 | Phase 1 | Complete |
| API-03 | Phase 1 | Complete |
| API-04 | Phase 1 | Complete |
| API-05 | Phase 1 | Complete |
| API-06 | Phase 1 | Complete |
| API-07 | Phase 6 | Pending |
| API-08 | Phase 1 | Complete |
| API-09 | Phase 1 | Complete |
| SEC-01 | Phase 1 | Complete |
| SEC-02 | Phase 4 | Complete |
| SEC-03 | Phase 1 | Complete |
| SEC-04 | Phase 1 | Complete |
| SEC-05 | Phase 5 | Pending |
| SEC-06 | Phase 5 | Pending |
| SEC-07 | Phase 5 | Pending |
| SEC-08 | Phase 1 | Complete |
| SEC-09 | Phase 5 | Pending |
| SEC-10 | Phase 4 | Complete |
| SEC-11 | Phase 12 | Pending |
| GATE-01 | Phase 1 | Complete |
| GATE-02 | Phase 2 | Complete |
| GATE-03 | Phase 2 | Complete |
| GATE-04 | Phase 2 | Complete |
| GATE-05 | Phase 2 | Complete |
| GATE-06 | Phase 1 | Complete |
| CI-01 | Phase 1 | Complete |
| CI-02 | Phase 2 | Complete |
| CI-03 | Phase 2 | Complete |
| CI-04 | Phase 1 | Complete |
| CI-05 | Phase 2 | Complete |
| CI-06 | Phase 1 | Complete |
| CI-07 | Phase 1 | Complete |
| CI-08 | Phase 1 | Complete |
| CI-09 | Phase 2 | Complete |
| CI-10 | Phase 2 | Complete |
| CI-11 | Phase 2 | Complete |
| CI-12 | Phase 2 | Complete |
| DEP-01 | Phase 6 | Pending |
| DEP-02 | Phase 6 | Pending |
| DEP-03 | Phase 6 | Pending |
| DEP-04 | Phase 6 | Pending |
| DEP-05 | Phase 6 | Pending |
| DEP-06 | Phase 6 | Pending |
| DEP-07 | Phase 6 | Pending |
| DEP-08 | Phase 6 | Pending |
| DEP-09 | Phase 6 | Pending |
| DEP-10 | Phase 12 | Pending |
| DEP-11 | Phase 6 | Pending |
| DEP-12 | Phase 6 | Pending |
| OPS-01 | Phase 12 | Pending |
| OPS-02 | Phase 12 | Pending |
| OPS-03 | Phase 12 | Pending |
| OPS-04 | Phase 12 | Pending |
| OPS-05 | Phase 12 | Pending |
| REPO-01 | Phase 1 | Complete |
| REPO-02 | Phase 1 | Complete |
| REPO-03 | Phase 1 | Complete |
| REPO-04 | Phase 1 | Complete |
| REPO-05 | Phase 1 | Complete |
| SUP-01 | Phase 1 | Complete |
| SUP-02 | Phase 1 | Complete |
| SUP-03 | Phase 1 | Complete |
| SUP-04 | Phase 1 | Complete |
| SUP-05 | Phase 1 | Complete |
| SUP-06 | Phase 1 | Complete |
| SUP-07 | Phase 1 | Complete |
| SAFE-01 | Phase 1 | Complete |
| SAFE-02 | Phase 1 | Complete |
| SAFE-03 | Phase 1 | Complete |
| HOST-01 | Phase 1 | Complete |
| HOST-02 | Phase 12 | Pending |
| HOST-03 | Phase 12 | Pending |
| TEST-01 | Phase 1 | Complete |
| TEST-02 | Phase 1 | Complete |
| TEST-03 | Phase 1 | Complete |
| TEST-04 | Phase 1 | Complete |
| TEST-05 | Phase 1 | Complete |
| TEST-06 | Phase 1 | Complete |
| TEST-07 | Phase 2 | Complete |
| TEST-08 | Phase 1 | Complete |
| TEST-09 | Phase 8 | Pending |
| CODE-01 | Phase 1 | Complete |
| CODE-02 | Phase 1 | Complete |

**Coverage:**
- v1 requirements: 231 total
- Mapped to phases: 231
- Unmapped: 0

---
*Requirements defined: 2026-12-22*
*Last updated: 2026-12-22 after initial definition*
