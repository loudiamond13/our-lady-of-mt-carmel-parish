# Phase 3: Design system, shells and early deploy - Research

*Created: 2026-12-27T16:29:00-06:00 · Updated: 2026-12-27T16:35:10-06:00*

**Researched:** 2026-12-27
**Domain:** React shells and design tokens, per-page heads and a preview lock in ASP.NET Core 10, Web Deploy from GitHub Actions to shared IIS hosting
**Confidence:** HIGH for the client, the lock and the package lookup. MEDIUM for Web Deploy. LOW for everything about the real host, which nobody has measured yet.

How to read the tags:

- `[VERIFIED: ...]` was run, or read in its source, in this session.
- `[CITED: ...]` comes from official documentation.
- `[ASSUMED]` was not checked. Treat it as a guess until a test or the owner confirms it.
- "Local trial" means a throwaway program or folder outside the repo. Nothing in the repo, on the host or in the settings was changed.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

The IDs are the project's own rulings in `.planning/PROJECT.md`. The owner made D-244 to D-259 on 2026-12-26 and D-260 to D-271 on 2026-12-27.

#### Coming soon page
- **D-244:** The owner gets past the page by opening a preview address and typing one long code. The code is never in an address, the browser history or a log. The number of tries is limited. Changing the code locks every browser.
- **D-245:** A browser stays unlocked for 30 days.
- **D-246:** The page reads "Our Lady of Mt. Carmel Parish" and "Our new website is coming soon." It has no link to the preview address.
- **D-247:** Before launch, a shared link shows the parish name, "Our new website is coming soon." and a plain navy picture with the parish name. Unfinished pages never show in a card.

#### Menus and pages that are not built
- **D-248:** A link to a page that is not built opens a simple page with its real title and "This page is not ready yet." A check before launch makes sure none is left.
- **D-249:** The public home page shows only the designed welcome area, inside the real header and footer.
- **D-250:** Office hours, phone and email show the design's own placeholders, such as `[PARISH PHONE]`, until staff can enter them.
- **D-251:** The arched photo space shows a plain drawn picture in the design's colors, made for this project.
- **D-252:** The Mass Intentions link (D-33) goes in the footer. The main menu stays as designed.

#### Admin layout before sign-in
- **D-253:** Until Phase 5, anyone with the preview code may open the empty admin layout on the real host.
- **D-254:** "Staff sign in" and "Sign out" open the simple page of D-248. The admin start page has the title "Dashboard" and "This page is not ready yet." No made-up names or numbers.

#### First deploy
- **D-255:** When the health check fails after a deploy, the site stays offline and the run fails. The owner then deploys an earlier package.
- **D-256:** While offline, visitors read: "Our Lady of Mt. Carmel Parish. We are updating our website. Please try again in a few minutes."
- **D-257:** A deploy removes old files, except a named keep list such as logs and keys. A dry listing is checked first, and a marker file proves that kept files survive.
- **D-258:** The owner measures the speed to the Philippines with a free online test that has a test point in or near Manila.
- **D-259:** Logs are read only in the host's file manager. The website refuses every request for a log.
- **D-264 [informational]:** The parish account is in a United States data center. Record no server name.

#### Packages, pictures and limits
- **D-260:** Only the exact versions in the table below are approved. Anything else needs the owner's yes first (SUP-04).
- **D-261:** No pictures of the design go in the public repo. The written design contract holds words and numbers only. This answers question 23.
- **D-262:** The files of a home page that loads on demand count toward the 150 KB limit of TEST-07. This answers R3-IN-03.
- **D-263:** CI quality checks run with the "Coming soon" lock off, so the limits stay as they are. Separate tests prove that the lock works and that it keeps search engines out.

| Package | Version | License |
|---|---|---|
| `react-router` | 8.5.4 | MIT |
| `@tanstack/react-query` | 5.108.7 | MIT |
| `lucide-react` | 1.90.0 | ISC |
| `@fontsource-variable/red-hat-display` | 5.3.1 | OFL-1.1 (D-05) |
| `@fontsource-variable/red-hat-text` | 5.3.1 | OFL-1.1 (D-05) |
| `@tanstack/query-core`, brought in | 5.108.7 | MIT |
| `cookie-es`, brought in | 3.1.1 | MIT |
| `@remix-run/route-pattern`, brought in | 0.22.1 | MIT |

#### Errors
- **D-265:** "Page not found" sits inside the normal header and footer. It reads "We could not find that page." and "It may have moved, or the address may be mistyped." It has a "Go to the home page" button and links to Mass Times and News.
- **D-266:** When a page cannot load, the header and menu stay. The page area reads "This page could not load. Check your connection and try again." with a "Try again" button. The app does not retry silently.

#### Loading and motion
- **D-267:** Skeletons appear after a short wait of about a fifth of a second. They fade softly and slowly, and stand still when the device asks for reduced motion.
- **D-268:** Early loading on hover, focus or touch is off when data saver is on or the browser reports a very slow (2G) connection. Where a browser reports neither, it stays on.

#### Sizes the design does not show
- **D-269:** On public pages wider than 1440 px, colored bands reach both edges and the content keeps its 1440 px design width in the middle.
- **D-270:** In the admin portal wider than 1440 px, the sidebar keeps its fixed width at the left and the work area grows. Forms keep a readable width.
- **D-271:** On very low screens, such as a phone held sideways, the header scrolls away with the page. Only the bottom menu stays fixed.

#### Still open
- **Question 24:** keeping packages longer than 90 days waits for the launch phase (D-126).
- **Question 25:** the first deploy only tests whether the app can write to a private folder. The owner decides where the sign-in keys live before Phase 5.
- **UI contracts:** answered on 2026-12-27. The owner approved the UI contract, `03-UI-SPEC.md`, with rulings D-272 to D-298. D-275 narrows D-271: the fixed bottom menu is for screens under 768 px wide only. D-283 makes D-269 exact: the text column stays 1240 px.

### Claude's Discretion

None was given. How to build the above is for planning, inside these rulings. The exact wait, fade speed, the height that counts as "very low", the length of the code and the limit on tries are proposals for the owner to see in the UI contract or the plans.

*(Research note: the UI contract settled all five of these: D-281, D-284, D-287 and D-291.)*

### Deferred Ideas (OUT OF SCOPE)

None. The discussion stayed within the phase.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| WEB-04 | Colors, fonts, sizes and radii are theme tokens. Tailwind's default palette is not used | Pattern 8. A trial build proved that the default palette is gone |
| WEB-05 | The UI follows the design. Screens without a design need an approved contract | `03-UI-SPEC.md` is approved. Plans quote it, and do not re-decide |
| WEB-06 | Icons come from `lucide-react` only | Named imports. A lint or source test forbids other icon sources |
| WEB-07 | One shared component library is used everywhere | Parts list of the UI contract, in `src/ui` and `src/components` |
| WEB-08 | Fonts are served by the app, with their license notice | Pattern 8, Pitfall 11 |
| WEB-09 | The name "Our Lady of Mt. Carmel" everywhere | One constant per side, and a test on shells, heads and offline page |
| NET-01 | One small client over `fetch`: base URL, JSON, interceptors, timeouts, cancellation, typed errors, sign-in refresh | Pattern 6. The refresh part has no sign-in to talk to yet: Open Question 12 |
| NET-02 | Public and admin calls share that client, in separate service folders | Project structure |
| NET-04 | No admin code in the public bundle, with a test | Pattern 7 |
| LOAD-01 | Skeletons match the final layout | Patterns 4 and 5 |
| LOAD-02 | Routes and images load lazily, except first-screen images | Pattern 4. The arched picture loads at once |
| LOAD-03 | Page code and data start loading on hover, focus or touch start | Pattern 5 |
| LOAD-04 | Prefetch only reads, and respects data saver | Pattern 5 |
| UI-01 | 320 to 1920 px, both directions, no sideways scroll | Validation Architecture: width table |
| UI-02 | Phone below 768, tablet 768 to 1279, desktop from 1280 | Pattern 8: only two breakpoints exist |
| UI-03 | Touch targets at least 44 px | Browser test that measures every control |
| A11Y-01 | WCAG 2.2 AA, zero axe violations | axe on every page, state and size |
| A11Y-02 | Keyboard use, focus ring by surface | Playwright keyboard tests |
| A11Y-03 | Results are announced, focus moves predictably | One shared announcer and heading focus (Pattern 4). Save and delete do not exist yet |
| A11Y-04 | Reduced motion is respected | `prefers-reduced-motion` test |
| A11Y-05 | A manual keyboard and screen reader check | Manual checkpoint, recorded by the owner |
| ADM-01 | Sidebar, icon strip, header menu | UI contract, Pattern 4 |
| PUB-13 | Unknown addresses show "page not found" | Pattern 2: the server also answers 404 |
| PUB-14 | Each public page has its own title and description | Pattern 2 |
| PUB-19 | Title, description and share image come from the server | Pattern 2. News posts join in their own phase |
| DEP-01 | `deploy.yml` runs only by hand | `workflow_dispatch` only, with a test |
| DEP-02 | Input is the full SHA of a passed `main` build. Never builds again | Pattern 9 |
| DEP-03 | Windows runner, Web Deploy, offline, deploy, back, `/health` | Pattern 10 |
| DEP-04 | Offline, online and dry-run options | Pattern 10 |
| DEP-05 | `production` environment holds the secrets, limited to `main` | Environment is missing today: Open Question 5 |
| DEP-06 | Self-contained `win-x64` | Already done by the `package` job. Keep it |
| DEP-07 | The owner applies the script by hand first | Open Question 4 |
| DEP-08 | Never two deploys at once, never cancelled | `concurrency` with `cancel-in-progress: false` |
| DEP-09 | A deploy never deletes kept files | Pattern 10, tested locally |
| DEP-11 | The empty app reaches the real host early | First deploy checklist |
| DEP-12 | "Coming soon" until launch, not listed by search engines, owner can open it | Pattern 1, run in a trial app |
</phase_requirements>

## Summary

Most of this phase can be built with what is already approved. No new package is needed. The trial build with the approved versions gives a public first load of about 111 KB, compressed, of the 150 KB allowed `[VERIFIED: trial build]`. The lock, the page heads and the 404 answers were built and run in a throwaway ASP.NET Core 10 app, and they work with the present content policy.

Three findings change how the plans should be written. First, the raw page file `/index.html` answers 200 today, together with a hashed name and two compressed names. Once the page holds markers, all of them must be closed. Second, Web Deploy compares files by size and time unless told otherwise, and it prints server names when it fails. So it needs `-useChecksum`, and its output must never reach the public log. Third, the shipped app uses the server garbage collector, which is the larger one.

The real host is still mostly unknown. The first deploy is therefore a measuring step as much as a release. Plan it as its own late plan with a checklist and owner checkpoints, after everything else has passed in CI.

**Primary recommendation:** Build in this order: tokens and shared parts, router and shells, server heads with 404, the lock, the size and bundle gates, the deploy scripts with a fake Web Deploy in tests, then the first real deploy by the owner.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Tokens, shared parts, shells, menus | Browser | none | Pure presentation |
| Page switching, focus, scroll, tab title after the first load | Browser | none | No page reload happens |
| Title, description, share tags and status of the first answer | Backend | Browser | Share robots do not run scripts |
| "Coming soon" lock, code page, limit on tries | Backend | none | Anything in the browser could be bypassed |
| Telling search engines not to list | Backend | none | Header plus tag in the answer |
| Skeletons, load error, early loading | Browser | none | It knows the connection and the state |
| "Site cannot start" message | Static page and stylesheet | none | It must work when scripts do not |
| Static files | Backend (`MapStaticAssets`) | none | There is no CDN |
| Offline page | IIS module | none | The app is stopped then |
| Checking and fetching the package | GitHub Actions | GitHub API | No secret of the host is needed |
| Copying, keep rules, offline and online | GitHub Actions on Windows | Host's Web Deploy | DEP-03 |
| Database script | Owner by hand | none | DEP-07 |

## Project Constraints (from CLAUDE.md)

- .NET 10, controllers, EF Core, SQL Server 2025, React, strict TypeScript, Vite, Tailwind, `lucide-react`, zod. No axios.
- The design is a strict contract. Improvements are proposed first.
- Free only. Licenses: MIT, Apache-2.0, BSD-2, BSD-3, ISC, 0BSD, and the exceptions of D-05. Never GPL, AGPL, SSPL or commercial.
- Every package is an exact version, at least 15 days old, checked and approved by the owner. The same holds for GitHub Actions and images.
- Under 200 MB of memory under load. The host restarts the app at 256 MB.
- The repo is public. No secrets, names, emails, server, database or domain names in a tracked file or a public log.
- No inline SQL in application code. No new database triggers.
- Test first. Zero warnings in build, lint, types, tests and the browser console. Evidence before "done".
- Files are staged by path. No push or merge to `main` without the owner's instruction.
- Client text, UI copy and code comments hold no em dash and no en dash. Comments are few and short.
- Every markdown file has a created and an updated timestamp.
- Checkpoints, packages and merges are never approved automatically.
- Never touch another project's processes, ports, folders or databases. Never set variables at user or machine level.

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `react-router` | 8.5.4 | Pages, layouts, lazy loading, scroll | Approved (D-260). Data mode covers lazy routes and errors |
| `@tanstack/react-query` | 5.108.7 | Server data in the browser | Approved (D-260) |
| `lucide-react` | 1.90.0 | Icons | Approved (D-260, WEB-06) |
| `@fontsource-variable/red-hat-display` | 5.3.1 | Heading font files | Approved (D-260, D-05) |
| `@fontsource-variable/red-hat-text` | 5.3.1 | Text font files | Approved (D-260, D-05) |

### Supporting (already in the repo)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Tailwind CSS with `@tailwindcss/vite` | 4.3.5 | Tokens and styles | All styling, in the one stylesheet `src/index.css` |
| Vitest browser mode, `vitest-browser-react` | 5.1.2, 2.3.0 | Component tests in a real browser | Menus, focus, skeletons |
| Playwright, `@axe-core/playwright` | 1.66.0, 4.14.1 | End-to-end, widths, axe | The published app |
| Lighthouse | 13.8.0 | Score limits | CI job already there |
| ASP.NET Core 10 built-ins | SDK 10.0.405 | `HMACSHA256`, `HKDF`, `HtmlEncoder`, `TimeProvider`, middleware | Lock and heads. No package |
| Web Deploy (`msdeploy`) | on the runner | Copy to the host | Deploy only |
| GitHub CLI (`gh`) | on the runner | Find and fetch the package | Deploy only |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `gh api` for the package | `actions/download-artifact` v8.0.2 | Checks the digest itself, but is a new action that needs approval (Open Question 2) |
| Own signed cookie for the lock | ASP.NET Core Data Protection | Needs stored keys, and where they live is not decided (question 25) |
| Own counter for tries | Built-in rate limiter | The built-in one counts all requests. D-281 counts only wrong tries |
| Own prefetch link | Router `prefetch` | That option belongs to framework mode `[CITED: react-router 8.5.4 docs]`. This app uses data mode |

**Installation** (from `olmcp.client`, exact versions, in one plan with the owner's approval already given by D-260):

```bash
npm install --save-exact react-router@8.5.4 @tanstack/react-query@5.108.7 lucide-react@1.90.0 @fontsource-variable/red-hat-display@5.3.1 @fontsource-variable/red-hat-text@5.3.1
```

After it, check in the lock file that the three brought-in packages have the approved versions. If npm picks another one, stop and ask.

**Version verification** `[VERIFIED: npm registry]`, 2026-12-27:

| Package | Published | Age in days | Deprecated | Install script |
|---|---|---|---|---|
| `react-router` 8.5.4 | 2026-12-09 | 18 | No | None |
| `@tanstack/react-query` and `query-core` 5.108.7 | 2026-12-08 | 19 | No | None |
| `lucide-react` 1.90.0 | 2026-12-11 | 16 | No | None |
| `@fontsource-variable/*` 5.3.1 | 2026-12-06 | 21 | No | None |
| `cookie-es` 3.1.1 | 2026-03-27 | 275 | No | None |
| `@remix-run/route-pattern` 0.22.1 | 2026-06-05 | 205 | No | None |

- `react-router` has many past advisories. All are fixed at or below 8.5.1, so none affects 8.5.4. The other seven have none `[VERIFIED: GitHub advisory database]`.
- Newer versions exist but are too young: router 8.5.5 (2026-12-16) only hardens odd redirect addresses. No advisory was found for it. Stay on 8.5.4.
- Known open bug: `%2F` in a route value is read as `/` (router issue 15877). Phase 3 has no route values.

## Package Legitimacy Audit

| Package | Registry | Age of version | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `react-router` 8.5.4 | npm | 18 days | high | github.com/remix-run/react-router | SUS (too new) | Approved by D-260 |
| `@tanstack/react-query` 5.108.7 | npm | 19 days | high | github.com/TanStack/query | SUS (too new) | Approved by D-260 |
| `@tanstack/query-core` 5.108.7 | npm | 19 days | high | github.com/TanStack/query | SUS (too new) | Approved by D-260 |
| `lucide-react` 1.90.0 | npm | 16 days | about 150M a week | github.com/lucide-icons/lucide | SUS (too new) | Approved by D-260 |
| `@fontsource-variable/red-hat-display` 5.3.1 | npm | 21 days | not noted | github.com/fontsource/font-files | SUS (too new) | Approved by D-260 |
| `@fontsource-variable/red-hat-text` 5.3.1 | npm | 21 days | about 71K a week | github.com/fontsource/font-files | SUS (too new) | Approved by D-260 |
| `cookie-es` 3.1.1 | npm | 275 days | high | github.com/unjs/cookie-es | OK | Approved by D-260 |
| `@remix-run/route-pattern` 0.22.1 | npm | 205 days | not noted | github.com/remix-run/remix | SUS (too new) | Approved by D-260 |

The "too new" verdicts look at the newest release of each package, not at the approved version. The source repo names are from general knowledge `[ASSUMED]`.

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** seven, for the reason above. The owner already approved these exact versions, so the install needs no second approval. Any other version does.

## Architecture Patterns

### System Architecture Diagram

```text
VISITOR
  |
  v
IIS module --- app_offline.htm present? --yes--> offline page, status 503
  | no
  v
request line (log, path only) > error handler > security headers > HTTPS redirect
  |
  v
LOCK ON? --no-----------------------------------------------+
  | yes                                                     |
  +-- /health, robots.txt, files of the two pages --------->+
  +-- valid 30-day cookie --------------------------------->+
  +-- GET /preview ........ code page                       |
  +-- POST /preview ....... right: cookie, 303 to "/"       |
  |                         wrong: message, count + 1       |
  |                         too many: wait message          |
  +-- anything else ....... "Coming soon", noindex          |
                                                            v
                                         routing: static file | /health | /api
                                                            |
                                                            v
                                    page list: known address? 200 : 404
                                    fill the head marker of the page file
                                                            |
BROWSER <------------- page with its own title, tags -------+
  |
  v
main script > router > public layout > lazy page
                    \> lazy admin layout > lazy admin page
  hover, focus or touch on a link > load that page's code early


OWNER presses Run with a SHA
  |
  v
job "check" (no host secrets): SHA shape > ci run ok? > codeql run ok? > one package, not expired
  |
  v
job "deploy" (environment production): fetch package > digest equal? > unpack
  > offline page up > dry listing, keep rules hold? > sync > offline page down
  > /health ok? --no--> offline page up again, run fails
       | yes
       v
     done, counts only in the log
```

### Recommended Project Structure

The folders under `src` are fixed by a gate `[VERIFIED: tools/gates/client-layout.mjs:9-29]`:

> `'assets', 'components', 'hooks', 'types', 'utils', 'ui', 'lib', 'core/api', 'core/routes', 'layouts', 'modules/public/components', 'modules/public/hooks', 'modules/public/services', 'modules/public/pages', 'modules/admin/components', 'modules/admin/hooks', 'modules/admin/services', 'modules/admin/pages'`
> `const rootFiles = ['App.tsx', 'App.test.tsx', 'main.tsx', 'main.test.tsx', 'index.css'];`

```text
olmcp.client/src/
├── ui/                    # button, icon button, panel, skeleton line and block
├── components/            # logo mark, ridgeline, page heading, message page, skip link, announcer
├── hooks/                 # page arrival (title, focus), menu open and close, screen range
├── core/api/              # the one fetch client, typed errors, time limit
├── core/routes/           # router, prefetch link, page loaders
├── layouts/               # PublicLayout, AdminLayout, their skeletons
├── modules/public/pages/  # HomePage, NotReadyPage, NotFoundPage
└── modules/admin/pages/   # DashboardPage and the not ready pages
OLMCP.Server/Shared/
├── Pages/                 # page list, head builder, page answer
└── Preview/               # lock middleware, pass, try counter, two static pages
tools/deploy/              # find package, run Web Deploy, health wait, keep list, offline page
```

A new folder below `src` needs the owner's yes. `tools/deploy/` is outside that gate. CI already runs every `tools/**/*.test.mjs`.

### Pattern 1: The lock as one middleware

**What:** One step after the HTTPS redirect and before `UseRouting`. It covers static files too, because those are endpoints that routing picks later.

**Where** `[VERIFIED: OLMCP.Server/Program.cs:82-95]`:

> `app.UseSecurityHeaders();` ... `app.UseHttpsRedirection();` ... `app.UseRouting();` ... `app.MapStaticAssets().AllowAnonymous();`

**The pass:** the cookie holds an end time and a signature. The signing key is derived from the code. So no key has to be stored, a restart keeps browsers unlocked, and a new code locks every browser. This does not depend on question 25.

```csharp
// Source: local trial app, built and run on SDK 10.0.405 with zero warnings
public sealed class PreviewPass(string code, TimeProvider clock)
{
    public static readonly TimeSpan Life = TimeSpan.FromDays(30);
    private readonly byte[] _code = SHA256.HashData(Encoding.UTF8.GetBytes(code));
    private readonly byte[] _key = HKDF.DeriveKey(
        HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(code), 32, info: "preview-pass-v1"u8.ToArray());

    public bool IsCode(string typed)
    {
        var plain = new string([.. typed.Where(c => !char.IsWhiteSpace(c) && c != '-')]).ToUpperInvariant();
        return CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(plain)), _code);
    }

    public string Issue()
    {
        var until = clock.GetUtcNow().Add(Life).ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture);
        return $"{until}.{Sign(until)}";
    }

    public bool IsValid(string? pass)
    {
        if (pass?.Split('.') is not [var until, var mark]) return false;
        var same = CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(Sign(until)), Encoding.UTF8.GetBytes(mark));
        return same
            && long.TryParse(until, NumberStyles.None, CultureInfo.InvariantCulture, out var end)
            && clock.GetUtcNow().ToUnixTimeSeconds() < end;
    }

    private string Sign(string text) =>
        Base64Url.EncodeToString(HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(text)));
}
```

**What the trial showed** `[VERIFIED: local trial app]`:

| Request | Lock on, no pass | Lock on, with pass | Lock off |
|---|---|---|---|
| `/`, a known page | "Coming soon" | The page, 200 | The page, 200 |
| An unknown page | "Coming soon" | Page with 404 | Page with 404 |
| A script file | "Coming soon", not the script | The script | The script |
| `/health`, `/robots.txt` | Open | not run | Open |
| Wrong code | 400 | not run | not run |
| Right code in small letters with spaces and dashes | 303 to `/`, cookie set | not run | not run |
| Changed signature or changed end time | "Coming soon" | not run | not run |

The cookie was sent as `__Host-preview`, `max-age=2592000; path=/; secure; samesite=lax; httponly`.

**Rules for the plan:**

- Compare allowed paths exactly. Never use "starts with".
- Read the form by hand, with a small size limit. Then no anti-forgery token is needed, which would need stored keys. A forged form gains nothing without the code.
- Do not check the `Origin` header. This app sends `Referrer-Policy: no-referrer`, and browsers then send `null` as the origin of a form `[ASSUMED]`.
- **Limit (D-281), not run in the trial:** one counter for everyone, in memory, with `TimeProvider`. It counts wrong tries only. The window starts at the first wrong try. After 20, every try is refused until the window ends, also a right one. Check the cookie before the counter, so unlocked browsers are never affected.
- 20 characters from 31 allowed ones is about 99 bits. Guessing is hopeless even without the limit.
- **Fail closed:** outside development and tests, the lock is on unless a setting turns it off. On without a valid code means "Coming soon" for everyone, one clear log line, and no way in. `/health` stays open.
- Answers of the lock carry `X-Robots-Tag: noindex`, a `noindex` tag and `Cache-Control: no-store`.
- `robots.txt` must keep allowing everything. A blocked page can still be listed, because the search engine never sees `noindex` `[CITED: developers.google.com/search/docs/crawling-indexing/block-indexing]`. The file does that today.
- "Coming soon" and the code page are separate pages with their own small stylesheet, fonts and picture. The open list names exactly those files. They do not load the app's scripts or its main stylesheet.
- "Show code" needs one small script file, which is on the open list too.

### Pattern 2: The server fills the head of the page

**What:** `index.html` gets one marker in its head. The server reads the file once at start, and writes the title, description and share tags for the asked address. A page list on the server decides between 200 and 404.

**Today** `[VERIFIED: OLMCP.Server/Program.cs:105]`:

> `app.MapFallbackToFile("/index.html").AllowAnonymous();`

```csharp
// Shape of the local trial app. The names pages and shell stand for parts to build.
// The pattern and the order match today's fallback,
// so the route names in EndpointPolicyTests should stay the same.
app.MapMethods("{*path:nonfile}", [HttpMethods.Get, HttpMethods.Head], (HttpContext context) =>
    {
        var page = pages.Find(context.Request.Path);   // null for an unknown address
        context.Response.Headers.CacheControl = "no-cache";
        return Results.Content(
            shell.With(page ?? pages.NotFound(context.Request.Path)),
            "text/html; charset=utf-8",
            statusCode: page is null ? StatusCodes.Status404NotFound : StatusCodes.Status200OK);
    })
    .WithOrder(int.MaxValue)
    .AllowAnonymous();
```

The exact public route list of the test is `[VERIFIED: OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs:17-21]`:

> `"ANY /api/{**path}", "ANY /health", "GET {*path:file}", "GET {*path:nonfile}", "HEAD {*path:file}", "HEAD {*path:nonfile}",`

**Close the raw page file.** `/index.html` answers 200 today `[VERIFIED: packaged app, run locally]`. The endpoint list of the real package also holds `index.html.br`, `index.html.gz` and a hashed `index.<hash>.html` with the same two copies. A route of our own does not win against them: order -1 and even the lowest possible order both failed in the trial. This worked for all of them, in any letter case:

```csharp
// Source: local trial app
app.MapStaticAssets().Add(endpoint =>
{
    if (endpoint is RouteEndpointBuilder { RoutePattern.RawText: { } route }
        && route.Contains(".html", StringComparison.OrdinalIgnoreCase))
    {
        endpoint.RequestDelegate = context =>
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return Task.CompletedTask;
        };
    }
}).AllowAnonymous();
```

**Rules for the plan:**

- Encode every value with `HtmlEncoder`. The trial turned `&` and `"` into safe text.
- Tags per page: `title`, `description`, `og:title`, `og:description`, `og:type`, `og:url`, `og:image`, `og:image:alt`. The first two `og` names, `og:type` and `og:url` with `og:image` are the required set, and an image should have `og:image:alt` `[CITED: ogp.me]`.
- Share addresses must be full addresses. Take the site address from a setting, never from the `Host` header. When the setting is missing, leave out `og:url` and `og:image` (Open Question 10).
- Unfinished pages carry `noindex` (UI contract). The home page does not, or the Lighthouse search score fails.
- With the lock on, every address gives the same card. The lock answers first, so no unfinished title can leak.
- One list per side: server and client. A test compares addresses, titles and descriptions of both. Keep admin titles out of any file that the public bundle imports.
- Decide what a trailing slash does: treat `/news/` as `/news`. The trial had code for this, but no request tried it.
- The page file is missing in development and in most server tests. Read it so that a missing file gives a clear message, and does not stop those runs.

### Pattern 3: The page explains itself when the app cannot start (D-296)

**What:** Put the message inside `#root`. The stylesheet hides it and shows it after 15 seconds with a delayed animation of `visibility`. React replaces the content of `#root` when it starts. No script and no inline code is involved.

```css
/* Design proposal, not yet run: prove it in Playwright with scripts off and with a blocked script. */
.start-message { visibility: hidden; animation: start-message 0s linear 15s forwards; }
@keyframes start-message { to { visibility: visible; } }
@media (scripting: none) { .start-message { visibility: visible; animation: none; } }
```

`[ASSUMED]` that the `scripting` media feature works in every browser we support. A stylesheet inside `<noscript>` is the fallback. "Nothing moves" for reduced motion still holds, because nothing moves here.

### Pattern 4: Lazy pages without loaders, one place for arrival

**What:** `createBrowserRouter` with `RouterProvider` from `react-router/dom`. Layouts are parent routes. Pages use `lazy`, which returns `{ Component }`.

```tsx
// Source: react-router 8.5.4 docs, start/data/route-object.md, and its source code
const withLimit = <T,>(load: () => Promise<T>) =>
  Promise.race([load(), new Promise<never>((_, fail) => setTimeout(() => fail(new Error('too slow')), 15_000))]);

const lazyPage = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await withLimit(load)).default,
});

createBrowserRouter([
  {
    Component: PublicLayout,
    HydrateFallback: PublicFirstLoad,
    children: [
      { path: '/', lazy: lazyPage(pages.home), ErrorBoundary: LoadError },
      { path: '/news', lazy: lazyPage(pages.news), ErrorBoundary: LoadError },
      { path: '*', Component: NotFoundPage },
    ],
  },
  { path: '/admin', lazy: adminLayout, HydrateFallback: AdminFirstLoad, children: [/* lazy admin pages */] },
]);
```

The snippet is a shape, not tested code. Clear the timer in the real helper.

**Facts read in the package** `[VERIFIED: react-router 8.5.4 source and bundled docs]`:

- A failed `lazy` shows the nearest error part. Put it on the page route, so header and menu stay (D-266).
- A failed load is forgotten by the router. `useRevalidator().revalidate()` tries again, and its state is "loading" meanwhile. That gives the busy "Try again" button.
- `lazy` has no time limit. The 15 seconds of D-286 are ours to add.
- On a page change the old page stays until the new one is ready. `useNavigation()` says "loading". Show the skeleton 200 ms later.
- Without a `HydrateFallback` the router writes a console warning. That fails our tests.
- `ScrollRestoration` writes no inline script in this mode. It scrolls to the top on a new page and restores on Back.
- The router does not manage focus or announcements. Its docs leave that to us.

**One arrival hook** for every page: set `document.title`, focus the heading with `preventScroll`, and skip the focus on the very first load. Do not also render a React `<title>`: two sources would fight.

**Phone admin heading:** the heading sits in the navy header on phones and in the work area on larger screens. Render one heading, and place it with CSS grid. Two headings with one hidden break the "one top heading" rule and make focus unreliable.

**Do not use** loaders, actions, `useQueries` with `combine` (fixed only in 5.108.10), or `prefetchQuery` (deprecated in 5.108.7).

**Query settings that D-266 needs** `[VERIFIED: react-query 5.108.7 source]`:

| Setting | Default | Use | Why |
|---|---|---|---|
| `retry` | 3 | `false` | "The app does not retry silently" |
| `networkMode` | `'online'` | `'always'` | The default pauses forever when offline, so no error would show |
| `refetchOnWindowFocus` | `true` | `false` | No silent reload. Review when real data arrives |
| `retryOnMount` | `true` | `false` | A failed query would reload by itself |

### Pattern 5: Early loading and skeletons

- One `PrefetchLink` around the router's link. On `pointerenter`, `focus` and `touchstart` it calls the same `import()` function as the route. The browser loads a module once, so a later click reuses it.
- Swallow the error of an early load. The click shows the real one.
- Skip it when `navigator.connection?.saveData` is true, or when `effectiveType` is `'slow-2g'` or `'2g'` `[CITED: developer.mozilla.org, NetworkInformation]`. Chrome reports both. Firefox and Safari report neither `[VERIFIED: MDN compatibility data]`, so it stays on there, as D-268 says.
- TypeScript's `DOM` types may not know `navigator.connection` `[ASSUMED]`. Use a small own type.
- Early data loading uses `queryClient.query(options)` and ignores errors. Only reading services may be used. In Phase 3 no page has data.
- Skeletons render the real page's words with the text hidden, and a shape over each line (UI contract). So one component gives both the size and the shape.

### Pattern 6: The one fetch client

`core/api` holds one function over `fetch` with: base address `/api/v1`, JSON in and out, a list of request and response steps, `AbortSignal.any([caller, AbortSignal.timeout(15_000)])`, and one typed error with the kinds "offline or unreachable", "too slow", "refused", "not found", "server", "wrong shape". Problem details of the server become fields of that error. Public and admin services import it and never call `fetch` themselves. A lint or source test enforces that.

### Pattern 7: Keep admin code out, and count the right files

**What the gate does today** `[VERIFIED: tools/gates/size-budgets.mjs:12-15, 156-161]`:

> `const limits = { public: 150_000, admin: 250_000 };`
> `const publicEntry = 'index.html';`
> `export const adminEntry = null;`
> `if (admin === null && key.split('/').includes('admin'))`
> `if (chunk?.isEntry && !pages.some(({ entry }) => entry === key))`

In the trial build a lazy page appears in the list of built files as `isDynamicEntry`, not as `isEntry`. So today's gate would not count the home page `[VERIFIED: trial build with Vite 8.4.2]`.

**Change it to lists of start files:**

- public: `index.html` and `src/modules/public/pages/HomePage.tsx`
- admin: `index.html`, `src/layouts/AdminLayout.tsx` and the dashboard page
- Follow the static imports of each, count every file once, and fail when a named file is not in the list.

**Proof for NET-04, three parts:**

1. From `index.html` and every public page, follow static imports. Fail on any file under `src/modules/admin/` or on `src/layouts/AdminLayout.tsx`.
2. Search the text of those public files for a phrase that only the admin layout has, such as "Parish website". Shared chunks have no source name, so this catches what part 1 cannot see.
3. Lint: files under `modules/public`, `ui`, `components` and `core` may not import from `modules/admin`. The router may do so only through `import()`.

Plant an admin import in a test fixture, and show that the check fails.

**Size measured:** 351 KB raw and 110.6 KB compressed for React, router, query, seven icons and a thin layout `[VERIFIED: trial build]`. About 39 KB is left for the real layout and home page. Fonts and CSS are not part of this limit, but they count in Lighthouse.

### Pattern 8: Tokens and fonts

```css
/* Source: trial build with Tailwind 4.3.5. Values from 03-UI-SPEC.md. */
@import 'tailwindcss';
@import '@fontsource-variable/red-hat-display/wght.css';
@import '@fontsource-variable/red-hat-text/wght.css';

@theme {
  --color-*: initial;
  --font-*: initial;
  --breakpoint-*: initial;
  --color-navy: #0b1b45;
  --color-primary: #2446e0;
  --breakpoint-md: 48rem;
  --breakpoint-xl: 80rem;
}
```

- With `--color-*: initial`, `text-red-500` produced no CSS, while `bg-navy` did `[VERIFIED: trial build]`. A wrong class fails silently, so add a test that built CSS holds no default color name.
- Clear text sizes and radii the same way, and name the ones of the contract.
- Fonts come out as separate files with no `data:` address `[VERIFIED: trial build]`. That fits `assetsInlineLimit: 0` and the content policy.
- The basic Latin files are about 31 KB each. The extra Latin files load only when a letter needs them.
- The font names in CSS are "Red Hat Display Variable" and "Red Hat Text Variable". The second one was inferred from the first `[ASSUMED]`.
- `font-display: swap` is set in the package. It matches "text is never hidden".
- React's `style={{...}}` works under this policy because it sets properties by script, but the UI contract forbids a style attribute. Use classes.
- Focus ring: one variable that each surface sets, so a ring always has the color of its surface.
- Use `min-h-dvh`, `env(safe-area-inset-bottom)` and `scroll-padding-bottom: 88px` for the bottom menu.

### Pattern 9: Find and check the package

**Checked against this repo's own runs** `[VERIFIED: GitHub API]`:

1. The SHA must match `^[0-9a-f]{40}$`. Pass it through `env`, never inside a command text.
2. `GET /repos/{owner}/{repo}/actions/workflows/ci.yml/runs?branch=main&event=push&head_sha=<sha>`: one run, `status` "completed", `conclusion` "success".
3. The same for `codeql.yml`.
4. `GET .../actions/runs/{id}/artifacts`: exactly one named `olmcp-<sha>`, not `expired`. It carries `digest`, "sha256:...".
5. Download the zip through the API and compute its SHA-256. In the check, a package of 56 MB matched its digest exactly.
6. Unpack. Run the existing `package-content.mjs` again, then sync only the `app` folder.

- A push to `main` always runs in full mode `[VERIFIED: tools/gates/ci-mode.mjs:7-8]`: `if (event !== 'pull_request') return 'full';`. So every `main` commit has a package and a scan, also after a change to documents only.
- Filter on `event=push`. CodeQL also has a weekly run for the newest commit.
- After a re-run, look at the newest attempt. If two packages have the name, stop.
- Packages last 90 days. An older SHA must fail with a plain sentence.
- The job needs `contents: read` and `actions: read`.
- The scripts come from `main` as it is now. Only the package is from the chosen commit.

### Pattern 10: Web Deploy that keeps files and stays quiet

All local results are with Web Deploy 7.1 between scratch folders `[VERIFIED: local trial]`. No real host was contacted.

| Question | Result |
|---|---|
| Does a sync delete extra files? | Yes, by default. Without rules it would delete the logs, the kept folder and the offline page |
| Do skip rules keep them? | Yes. `-skip:Directory='\\logs$'`, `-skip:Directory='\\keep$'`, `-skip:File='app_offline\.htm$'` |
| How wide are those rules? | They match at any depth. A `wwwroot\logs` folder was kept too |
| Can they be exact? | Yes, with `objectName=dirPath,absolutePath="^<full path>\\logs$"`. That needs the server's full path |
| Does a dry listing change anything? | No. `-whatif` printed the same list and changed nothing |
| Same size, nearly the same time, other content? | **Skipped by default.** `-useChecksum` found it |
| Is a second offline step safe? | Yes. No change, exit 0 |
| Remove the offline page when it is not there? | **Fails** with `FileOrFolderNotFound`. The "online" option must accept that one code |
| Is the password in the output? | No, not in the failed runs that were tried |
| Is the server name in the output? | **Yes**, when a connection fails. Full paths show in every listing |

**Keep rules:** use the wide form. The server's path is unknown and private. To make the wide form safe, the package may never hold a folder with those names. The package gate already refuses `logs` `[VERIFIED: tools/gates/package-content.mjs:38]`: `/^(\.vite|\.git|logs)$/,`. Add the name of the kept folder and `app_offline.htm`.

**Quiet runner:** one Node script starts Web Deploy, keeps all output in memory, and prints only counts, paths below the site folder and the error code.

- Sign-in values go in a temporary `publishSettings` file, so they are not on the command line. Web Deploy accepted this shape: `<publishProfile publishMethod="MSDeploy" publishUrl="..." msdeploySite="..." userName="..." userPWD="..." />`. Escape the values. Delete the file at the end, also after a failure.
- For paths with spaces, start it with `windowsVerbatimArguments: true` and put quotes around the value only. This was tried and works.
- A failure ends with 4294967295. Treat every code but 0 as a failure.
- Never use `-allowUntrusted`. DEP-04 checks the certificate.
- GitHub hides a secret only where the exact text appears `[CITED: docs.github.com, using secrets in GitHub Actions]`. Changed spellings slip through. That is why the output is never printed. Mask derived values with `::add-mask::` as a second layer.
- Upload no log and no listing as a file.

**The steps of a deploy:**

1. Offline page up (one-file sync).
2. Wait until `/health` answers 503. The module stops the app and allows it 10 seconds by default `[CITED: ASP.NET Core docs, app-offline]`.
3. Dry listing. Stop if a deleted path is on the keep list, or if the marker is missing after the first deploy.
4. The real sync with `-useChecksum` and some retries, because files can stay locked for a moment.
5. Offline page down.
6. Ask `/health` until it answers 200 with `{"app":"ok","database":"ok"}`, for at most 2 minutes. Never print the address or an error text.
7. On failure: offline page up again, and the run fails (D-255).

Step 5 has to come before step 6. While the offline page is there, the app does not run, so `/health` cannot be checked. See Open Question 11.

**Dry run (DEP-04):** a `-whatif` sync of the offline page alone. It needs the login, port and certificate, and writes nothing. `[ASSUMED]` that the host treats it like the local one.

**Offline page:** the module answers 503 with `Content-Type: text/html` and no letter set `[VERIFIED: dotnet/aspnetcore release/10.0, AppOfflineHandler.cpp]`. So the file needs `<meta charset="utf-8">`. It is one file with its style inside. It is never part of the package.

**Workflow shape:**

```yaml
name: deploy
on:
  workflow_dispatch:
    inputs:
      action:
        type: choice
        options: [dry-run, deploy, offline, online]
      sha:
        type: string
permissions: {}
concurrency:
  group: deploy
  cancel-in-progress: false
jobs:
  check:
    if: ${{ inputs.action == 'deploy' }}
  deploy:
    needs: check
    if: ${{ !cancelled() && (needs.check.result == 'success' || inputs.action != 'deploy') }}
    runs-on: windows-2025-vs2026
    environment: production
```

The snippet is incomplete on purpose. Every file must pass `workflow-rules.mjs`, which reads only a small part of YAML and knows only the approved actions. The existing hygiene checks also run on it.

### First deploy checklist

Record results in a planning file, without names or addresses.

| Measure | How | Who |
|---|---|---|
| Memory | One log line after start and then each hour: private bytes, working set, managed heap. Compare with the host's own number | App, owner reads |
| Idle time | Start and stop lines in the log | App, owner reads |
| Proxy | One log line with yes or no only: did forwarded headers arrive, was the request HTTPS. Never an address. Remove it in the next deploy | App, owner reads |
| Self-contained hosting | The app starts | Deploy |
| Database version | `DbConnection.ServerVersion` after opening. It needs no SQL `[ASSUMED]` | App, owner reads |
| Private folder (question 25) | The app writes one marker file in the kept folder and logs yes or no. Then a visitor's request for it must be refused | App, owner |
| Folders that survive | The marker is still there after a second deploy | Deploy |
| First byte from the Philippines | Free online test near Manila (D-258) | Owner |

### Anti-Patterns to Avoid

- **Lock after routing, or only at the page fallback:** scripts, pictures and texts of the unfinished site stay readable.
- **Hiding the "Coming soon" switch in the browser:** everyone can read the files.
- **`Host` header in share links:** a visitor could put another site in our cards.
- **`UseStatusCodePages` or a second page for 404:** the same page file with status 404 is enough.
- **Printing Web Deploy output "just while testing":** public logs stay public.
- **Building in `deploy.yml`:** DEP-02 forbids it.
- **A route that catches `/admin` in the public chunk by importing the layout:** one static import breaks NET-04.
- **Sticky header with JavaScript measurements:** CSS `position: sticky` is enough for the sidebar and strip.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Page switching, scroll on Back | Own history code | `react-router` data mode, `ScrollRestoration` | Many edge cases |
| Caching and sharing requests | Own store | `@tanstack/react-query` | Stale data and double requests |
| Signing and comparing | Own hash scheme | `HMACSHA256`, `HKDF`, `CryptographicOperations.FixedTimeEquals` | Timing leaks |
| HTML encoding of heads | String replace | `HtmlEncoder.Default` | One missed character is a hole |
| File compare and copy to the host | Own FTP or upload script | Web Deploy with `-useChecksum` | Deletes, locks and retries |
| Taking the app down | Own maintenance switch | `app_offline.htm` | Frees locked files |
| Package identity | Own version file | GitHub's stored digest | Already there |
| Icons | Own drawings | `lucide-react` | WEB-06. The logo mark is not an icon |
| Time limit on requests | Own timers | `AbortSignal.timeout`, `AbortSignal.any` | Cleans up by itself |

**Key insight:** the parts to build by hand are small and specific to the rulings: the lock, the try counter, the head builder, the prefetch link and the quiet runner. Everything else exists.

## Common Pitfalls

### Pitfall 1: The checks scan "Coming soon" instead of the site
**What goes wrong:** ZAP, Lighthouse and the browser tests run against the published app. With the lock on by default they would test the wrong page and still pass. The start helper only looks for status 200 and the parish name, and "Coming soon" has both.
**How to avoid:** set the lock setting to off in `playwright.config.ts`, `with-app.mjs`, the ZAP and Lighthouse jobs and `PublishedAppTests`. Make the helper also look for something that only the real page has.
**Warning signs:** a sudden perfect score, or a tiny page in the report.

### Pitfall 2: The raw page file stays readable
**What goes wrong:** `/index.html` and its copies show the page with its marker, status 200 and no title.
**How to avoid:** Pattern 2. Test all four spellings, and `/INDEX.HTML`.

### Pitfall 3: Old pages ask for files that a deploy removed
**What goes wrong:** a visitor with an open page clicks a link after a deploy. The hashed file is gone, so the page cannot load. Some browsers also remember a failed module load `[ASSUMED: browser behavior differs and is changing]`, so "Try again" could fail forever.
**How to avoid:** "Try again" first loads the part again. If that fails while the server answers, it opens the address with a full page load. The visitor pressed the button, so this is not a silent retry (Open Question 8).

### Pitfall 4: A console message fails every browser test
**What goes wrong:** the tests fail on any console message and on any answer of 400 or more. A page that answers 404 makes the browser write one `[ASSUMED]`.
**How to avoid:** the 404 test names exactly the one address and message it expects. Do not loosen the shared rule. The present test `an unknown page address still shows the page` expects 200 and has to change first (red, then green).

### Pitfall 5: Same-size files are not copied
**What goes wrong:** Web Deploy skips a file with the same size and nearly the same time.
**How to avoid:** `-useChecksum` in the listing and in the sync. The gate test for the runner checks that the option is always there.

### Pitfall 6: Host defaults in the site folder
**What goes wrong:** the first sync deletes files that the host put there, or the host needs one of them.
**How to avoid:** the first dry listing is a separate run, and the owner looks at the folder in the file manager first. Keep the list of kept names in one tracked file.

### Pitfall 7: The redirect loops behind a proxy
**What goes wrong:** if the host ends HTTPS in front of the app, the app sees HTTP and redirects forever.
**How to avoid:** another site on the same plan saw no proxy, which is a good sign and not proof. If the first deploy loops, take the site offline and ask the owner. Never trust forwarded headers without a known proxy (D-85).

### Pitfall 8: IIS serves files by itself
**What goes wrong:** when `web.config` is missing or broken, IIS can hand out files that should stay private `[CITED: ASP.NET Core docs, web.config]`. The logs are inside the site folder.
**What was checked:** with the app running, `/logs/x.log`, `/web.config` and `/appsettings.json` answer 404 `[VERIFIED: packaged app, run locally]`.
**How to avoid:** add `app/web.config` to the needed files of `package-content.mjs`. It is not there today `[VERIFIED: tools/gates/package-content.mjs:14-24]`. Add a tracked `web.config` that also hides `logs` and the kept folder with request filtering. `[ASSUMED]` that the host allows that section. If it does not, the site answers with an error, so test it on the first deploy.

### Pitfall 9: The health answer hides behind "Coming soon"
**What goes wrong:** the lock answers 200 for `/health`, and a broken app looks healthy.
**How to avoid:** `/health` is on the open list, and the deploy compares the whole answer text, not only the status.

### Pitfall 10: The larger garbage collector ships
**What was found:** the package's runtime settings hold `"System.GC.Server": true` `[VERIFIED: package of a main build]`.

Local measurement, on a PC with 8 cores, 10,000 requests for the home page, no database `[VERIFIED: local run]`:

| Setting | Private memory, idle | After 10,000 requests | Working set after |
|---|---|---|---|
| As shipped (server) | 25 MB | 47 MB | 101 MB |
| Workstation | 21 MB | 42 MB | 100 MB |
| Workstation, not concurrent | 21 MB | 35 MB | 92 MB |
| The same, conserve memory 5 | 21 MB | 36 MB | 93 MB |

All are far below 200 MB, and the speed was the same. This is one run each, without a database, so treat it as a direction. The server may have more cores, and the server collector grows with them. Microsoft suggests the workstation collector when many apps share a machine `[CITED: ASP.NET Core docs, memory]`. See Open Question 1.

### Pitfall 11: The license checks refuse the fonts
**What goes wrong:** `licenses.mjs` and `notices.mjs` refuse OFL-1.1 without a named exception. `package-exceptions.json` has none for the fonts today.
**How to avoid:** add one entry per font with version 5.3.1 and ruling D-05. The exception exists already as a ruling. Then check that both font texts are in `THIRD-PARTY-NOTICES.txt`. A stylesheet import may not appear in Vite's license list `[ASSUMED]`, so test this early.

### Pitfall 12: The code leaks into a place nobody looks at
**What goes wrong:** a log of form fields, an error page or an address holds the code.
**How to avoid:** the request log already holds the path only. Test with a made-up code, and search the captured log, the answer body and the redirect address for it.

### Pitfall 13: A wrong width test
**What goes wrong:** a page can hide its sideways scroll with `overflow-x: hidden`, and the width test passes.
**How to avoid:** also check that no visible element ends beyond the screen edge. The present `pageWidth` check alone is not enough.

## Code Examples

### Wait for the health answer without printing the address

```js
// Design example, not run against a host.
export async function waitForHealth(address, { ask = fetch, now = Date.now, sleep, limit = 120_000 }) {
  const end = now() + limit;
  let last = 'no answer';
  while (now() < end) {
    try {
      const answer = await ask(address, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
      last = `status ${answer.status}`;
      const text = await answer.text();
      if (answer.status === 200 && text === '{"app":"ok","database":"ok"}') return { ok: true };
    } catch (error) {
      // The message can hold the address, so only the name is kept.
      last = error.name;
    }
    await sleep(3_000);
  }
  return { ok: false, last };
}
```

### Early loading, only when welcome

```ts
// Source of the values: developer.mozilla.org, NetworkInformation
type Connection = { saveData?: boolean; effectiveType?: string };

export function mayLoadEarly(connection = (navigator as { connection?: Connection }).connection): boolean {
  return !connection?.saveData && !['slow-2g', '2g'].includes(connection?.effectiveType ?? '');
}
```

### Smaller collector, if the owner agrees

```xml
<!-- Source: .NET docs, garbage collector settings -->
<ServerGarbageCollection>false</ServerGarbageCollection>
<ConcurrentGarbageCollection>false</ConcurrentGarbageCollection>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `react-router-dom` package | `react-router` with `react-router/dom` | Router 7 and later | Import from the approved package only |
| `prefetchQuery` | `queryClient.query(...)` | Deprecated in 5.108.7 | Use the new one from the start |
| `tailwind.config.js` | `@theme` in the stylesheet | Tailwind 4 | One stylesheet holds all tokens |
| `UseStaticFiles` | `MapStaticAssets` | .NET 9 | Static files are endpoints, so the lock must come before routing |
| Fixed heap count of the server collector | It adapts to the load by default | .NET 9 | Less memory than before, still more than workstation |

**Deprecated/outdated:** `prefetchQuery`, `fetchQuery` and `ensureQueryData` in this version of React Query.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `msdeploy.exe` is in its usual place on the `windows-2025-vs2026` runner. The image list names a Web Deploy part | Pattern 10 | The deploy cannot start. The first step must check it and say so |
| A2 | The host accepts a content sync with checksums and wide skip rules as the local trial did | Pattern 10 | Kept files at risk. The dry listing and the marker catch it |
| A3 | The host allows request filtering in `web.config` | Pitfall 8 | The site shows an error on the first deploy. Remove the section |
| A4 | The host sets app pool environment variables for this account. Another site on the plan did | Open Question 3 | The code needs another home |
| A5 | A form sent under `no-referrer` has the origin `null` | Pattern 1 | None, because the plan does not check it |
| A6 | `scripting: none` works in all browsers we support | Pattern 3 | Message shows after 15 seconds instead of at once |
| A7 | Browsers differ in remembering a failed module load | Pitfall 3 | "Try again" may need the full page load more or less often |
| A8 | The browser logs a console message for a page that answers 404 | Pitfall 4 | The test's exception is not needed |
| A9 | `DbConnection.ServerVersion` gives the version without SQL | First deploy | Read the version in the host's panel instead |
| A10 | Vite's license list may miss packages that only CSS imports | Pitfall 11 | Font notices missing. Caught by a test |
| A11 | The workflow's own token can read runs and packages with `actions: read`. The check used a personal sign-in | Pattern 9 | The check job fails on its first run |
| A12 | The domain already points to the host account | First deploy | The health check cannot reach the site |
| A13 | The text font's name in CSS is "Red Hat Text Variable" | Pattern 8 | Fallback font shows. Caught by a font test |
| A14 | Source repo names in the audit table | Package audit | None for the build |

## Open Questions (RESOLVED)

The owner answered all 12 on 2026-12-27 and chose option A each time. Question 1 is D-299, question 2 is D-300, and so on up to question 12, which is D-310. The rulings in `.planning/PROJECT.md` win over the text below.

1. **Which memory mode should the app use?**
   - What we know: the package uses the larger one. The smaller one used about a quarter less memory in a small local test, at the same speed.
   - **A.** Switch to the smaller mode now, then measure on the host. It fits a 256 MB limit and costs nothing. **B.** Keep the larger mode for the first deploy, and decide after measuring. **C.** Measure both on the host, with two deploys.

2. **How may the deploy fetch the stored package?**
   - **A.** With GitHub's own command line tool, which is already on the machine. Nothing new to approve, and our script checks the digest. **B.** Approve GitHub's action `actions/download-artifact` v8.0.2: MIT, 81 days old, commit `9000827ccba6bdab643e8b6fd33ac0654aef8333`. It stops by itself on a wrong digest. Its one known hole was fixed in 4.1.3. An open report says it can fetch a wrong package version.

3. **Where do the preview code and the "Coming soon" switch live on the host?**
   - **A.** As settings of the app in the host's control panel, next to the database connection. A deploy cannot touch them. **B.** In a small file in the kept folder. It works without the panel, but a secret then lies inside the site folder.

4. **How does the deploy know that you ran the database script?**
   - **A.** A tick box in the Run window: "I ran the database script of this version". Without it the deploy stops. **B.** No box. You remember it, and `/health` shows only that the database answers. **C.** The app compares its newest database change with the database, and `/health` fails when it is missing. Safest, but more to build. It can be added in Phase 4.

5. **The `production` environment does not exist yet on GitHub. Who creates it, and should it ask you again?**
   - **A.** Our settings script creates it, limited to `main`. You type the secrets yourself. Pressing Run is the approval (DEP-01). **B.** The same, plus an "Approve" click for each deploy. **C.** You create it by hand.

6. **What goes on the keep list, and which folder do we test for question 25?**
   - **A.** Two folders: `logs`, and one new folder named `keep` for the marker now and maybe keys later. The offline page is handled by its own steps. **B.** Only `logs` now, and the test folder inside it. **C.** A name of your choice.

7. **Who checks the dry listing before files are removed (D-257)?**
   - **A.** The script checks it: it stops when a kept name is on the list, or when far more files than usual would go. For the first deploy only, you also look at the folder in the host's file manager. **B.** You read the listing each time and start a second run. The listing would show file names in the public log.

8. **What should "Try again" do when a page part is gone after a deploy?**
   - **A.** Try once more, then open the page fresh from the server. You pressed the button, so it is not a silent retry. **B.** Only try again, and let the visitor reload by hand.

9. **The count of wrong codes is kept in memory, so a restart of the app sets it to zero. Is that fine?**
   - **A.** Yes. The code is far too long to guess, with or without the count. **B.** Store the count in a file or the database, so it survives.

10. **Shared links need the full website address for the picture. Where does it come from?**
    - **A.** A setting on the host, never in the repo. When it is missing, the card has no picture. **B.** From the visitor's request. Simpler, but a stranger could fake it.

11. **D-255 says the site stays offline when the health check fails. The app must run to be checked. Is a short moment online fine?**
    - **A.** Yes. The site goes online, is checked for up to 2 minutes, and goes offline again on failure. Before launch, visitors only see "Coming soon" anyway. **B.** During the check, the app shows the offline words to visitors and answers only `/health`. More to build.

12. **NET-01 asks for "sign-in refresh", but sign-in comes in Phase 5. What do we build now?**
    - **A.** The place for it, tested with a stand-in. Phase 5 adds the real part, and NET-01 is marked done then. **B.** Move that part of NET-01 to Phase 5 in the requirements.

**Waiting, not for this phase:** question 24 (packages longer than 90 days) and the final choice of question 25.

**Needed from the owner before the first deploy** (tasks, not choices):

- Web Deploy switched on for the site, a 64-bit app pool, and a valid certificate on the domain.
- The database made, the reviewed script applied by hand, and the connection setting typed in the host's panel.
- The domain pointing to the host account.
- Web Deploy sign-in values typed into the `production` environment.
- A new preview code. The plan should give a small local command that makes one and shows it only on the owner's screen.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| .NET SDK | Server | Yes | 10.0.405 | none |
| Node, npm | Client, tools | Yes | 24.21.0, 11.19.0 | none |
| Playwright Chromium | Browser tests | Yes | build 1259 | none |
| GitHub CLI | Package lookup trials | Yes | 2.102.0 on the PC, 2.107.0 in the runner's list | none |
| Web Deploy | Local trials of the runner | Yes, on the PC | 7.1 | Fake runner in tests |
| Web Deploy on the GitHub runner | Deploy | Listed as a Visual Studio part, path not checked | not known | First step fails with a clear message |
| IIS Express | Local trial of offline page and `web.config` | Yes, on the PC. App not tried in it | not checked | First deploy |
| `production` environment | Deploy | **No** | none | none: create it first |
| Host, database, domain | First deploy | Not checked, on purpose | not known | none |

**Missing dependencies with no fallback:** the `production` environment with its secrets, and the owner's host preparations. Both block only the real deploy, not the rest of the phase.

**Missing dependencies with fallback:** none.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Server | xunit.v3 on Microsoft.Testing.Platform, `OLMCP.Server.Tests` |
| Client | Vitest 5.1.2 in browser mode, config in `olmcp.client/vite.config.ts` |
| Browser | Playwright 1.66.0 against the published app, `olmcp.client/playwright.config.ts` |
| Tools | `node --test`, one test file beside each script |
| Quick run command | `npm run test` in `olmcp.client`, or `node tools/server-tests.mjs --filter-class <name>`, or `node --test tools/deploy/<name>.test.mjs` |
| Full suite command | `node tools/server-tests.mjs`, then `npm run typecheck`, `npm run lint`, `npm run test:coverage`, `npm run build`, `npm run e2e` in `olmcp.client`, then `node --test "tools/**/*.test.mjs"` |

Before a server run, a build or an end-to-end run on the owner's PC, check that no other project is busy.

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| WEB-04 | Built CSS has our tokens and no default palette name | tool | `node --test tools/gates/theme-tokens.test.mjs` | No, Wave 0 |
| WEB-05 | Sizes, colors and words of the contract | browser, plus owner's look | `npm run e2e -- design.spec.ts` | No, Wave 0 |
| WEB-06 | No icon source besides `lucide-react` | lint or tool | `npm run lint` | Rule missing |
| WEB-07 | Pages use the shared parts | component | `npm run test -- src/ui` | No |
| WEB-08 | Fonts load from the app only, notices hold both texts | browser, tool | `npm run e2e -- fonts.spec.ts`, `node --test tools/gates/notices.test.mjs` | Partly |
| WEB-09 | The name on every screen, head and offline page | unit, browser | `npm run e2e -- pages.spec.ts` | No |
| NET-01 | JSON, time limit, cancel, typed errors, steps | unit | `npm run test -- src/core/api` | No |
| NET-02 | Only `core/api` calls `fetch` | lint | `npm run lint` | Rule missing |
| NET-04 | No admin code in public files, with a planted failure | tool | `node --test tools/gates/size-budgets.test.mjs` | Extend |
| LOAD-01 | Skeleton and page have the same boxes, 200 ms wait | component | `npm run test -- src/layouts` | No |
| LOAD-02 | Page files load only when opened, arch picture is not lazy | browser | `npm run e2e -- loading.spec.ts` | No |
| LOAD-03 | Hover, focus and touch start the load | browser | same file | No |
| LOAD-04 | Data saver and 2G switch it off | unit | `npm run test -- src/core/routes` | No |
| UI-01 | No sideways scroll at 320, 390, 767, 768, 834, 1180, 1279, 1280, 1440, 1920 and at 844 by 390 | browser | `npm run e2e -- widths.spec.ts` | No |
| UI-02 | The right layout on both sides of 768 and 1280 | browser | same file | No |
| UI-03 | Every visible control is at least 44 by 44 | browser | `npm run e2e -- targets.spec.ts` | No |
| A11Y-01 | axe finds nothing on each page, open menu, skeleton, error and lock page | browser | `npm run e2e -- axe.spec.ts` | Home only |
| A11Y-02 | Tab order, Escape, ring color by surface | browser | `npm run e2e -- keyboard.spec.ts` | No |
| A11Y-03 | "Loading." once, errors announced, focus on the heading | component | `npm run test -- src/hooks` | No |
| A11Y-04 | Nothing animates with reduced motion | browser | `npm run e2e -- loading.spec.ts` | No |
| A11Y-05 | Keyboard and screen reader check | **manual**, by the owner | none: a person has to listen | Record in UAT |
| ADM-01 | Sidebar, strip, header menu | browser | `npm run e2e -- admin-shell.spec.ts` | No |
| PUB-13 | Unknown address: words and status 404 | server, browser | `--filter-class *PageAnswerTests`, `npm run e2e -- home.spec.ts` | Change the 200 test |
| PUB-14 | Own title and description per page, same on both sides | server, tool | `--filter-class *PageListTests` | No |
| PUB-19 | Share tags without scripts, encoded, site address from the setting | server | `--filter-class *PageHeadTests` | No |
| DEP-01 | Only `workflow_dispatch` | tool | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| DEP-02 | Wrong SHA, failed run, missing scan, expired or changed package all stop it. No build step | tool | `node --test tools/deploy/find-package.test.mjs` | No |
| DEP-03 | Order of steps, also when one fails | tool with a fake Web Deploy | `node --test tools/deploy/deploy.test.mjs` | No |
| DEP-04 | Each option does only its part | tool | same file | No |
| DEP-05 | Job names `production`, settings script limits it to `main` | tool | `node --test tools/repo-settings/repo-settings.test.mjs` | Extend |
| DEP-06 | Self-contained `win-x64` starts | server | `--filter-trait "Category=Published"` | Yes |
| DEP-07 | The box must be ticked, if the owner picks 4A | tool, manual | `node --test tools/deploy/deploy.test.mjs` | No |
| DEP-08 | One group, no cancel | tool | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| DEP-09 | Keep rules with real Web Deploy between two temporary folders | tool, Windows only | `node --test tools/deploy/keep-rules.test.mjs` | No |
| DEP-11 | Healthy on the host, second deploy keeps the marker | **manual**, by the owner | none: needs the real host | Checklist |
| DEP-12 | Lock covers pages, scripts and pictures. Tries, 30 days, changed code, `noindex` | server, browser | `--filter-class *PreviewLockTests`, `npm run e2e -- lock.spec.ts` | No |

`DEP-09` needs Windows. CI already has a Windows job, `published-app`. A skipped script test fails the Linux job (D-84), so put this test where only the Windows job runs it.

The lock browser test needs the app with the lock on, while all others need it off. Use a second Playwright project with its own server and port.

### Sampling Rate

- **Per task commit:** the quick command of the changed side, plus `npm run typecheck` and `npm run lint` for client work.
- **Per wave merge:** the full suite, on a machine with no other project running.
- **Phase gate:** full suite green in CI, the size and Lighthouse limits met, then the manual checks, before `/gsd-verify-work`.

### Wave 0 Gaps

- [ ] Shared browser test helper: the console and policy watcher of `home.spec.ts`, moved out so every new file uses it
- [ ] A list of pages, widths and states that the width, axe and target tests share
- [ ] The lock setting set to off in all present runs, before the lock exists
- [ ] A second Playwright project with the lock on
- [ ] `tools/deploy/` with a fake Web Deploy and a fake GitHub API for tests
- [ ] A server test helper with a small page file that holds the marker. `PageFolder` is the start
- [ ] `size-budgets.mjs` with lists of start files, and fixtures for a planted admin import
- [ ] Font exceptions in `package-exceptions.json`

No framework install is needed.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Partly | One shared code for the preview. It is not a sign-in. Fixed-time compare, 99 bits, shared limit |
| V3 Session Management | Partly | Signed cookie with an end time, `__Host-`, `Secure`, `HttpOnly`, `SameSite=Lax`. All end when the code changes |
| V4 Access Control | Yes | The present "refuse what is not declared" rule, and the lock before routing. The admin layout holds no data |
| V5 Input Validation | Yes | Small form, one field, size limit. SHA pattern in the workflow. zod for data later |
| V6 Cryptography | Yes | .NET's `HMACSHA256`, `HKDF`, `FixedTimeEquals`. Nothing self-made |
| V7 Errors and Logging | Yes | Path only in logs. No code, cookie, address or Web Deploy text |
| V8 Data Protection | Yes | `no-store` on lock answers. Logs not reachable |
| V12 Files | Yes | Keep list, package check, digest |
| V14 Configuration | Yes | Strict content policy unchanged, secrets only in the environment and on the host |

### Known Threat Patterns for this phase

| Pattern | STRIDE | Severity | Standard Mitigation |
|---------|--------|----------|---------------------|
| Unfinished site read through its scripts or pictures | Information disclosure | High | Lock before routing, exact open list, test per file type |
| Raw page file or its hashed copy opened | Information disclosure | Low | Close all `.html` static endpoints |
| Guessing the code | Spoofing | Medium | Length and shared limit |
| A stranger uses up the tries | Denial of service | Low | Accepted by the owner in D-281. Unlocked browsers go on |
| Forged or stretched cookie | Tampering | High | Signature over the end time, checked before use |
| Code in a log, address or answer | Information disclosure | High | Form body only, 303 after success, log test |
| Text put into the head by an address | Tampering, script injection | High | Heads come from the page list only, never from the address. Encoder and content policy on top |
| Fake `Host` in share links | Spoofing | Medium | Site address from a setting |
| Server, site or account name in the public log | Information disclosure | High | Output kept in memory, only counts and own words printed |
| Commands hidden in the SHA box | Elevation of privilege | High | Value through `env`, strict pattern, no `${{ }}` in commands |
| A changed or wrong package is deployed | Tampering | High | Both runs checked, name with SHA, digest, `main` only |
| Deploy from another branch | Elevation of privilege | High | `production` limited to `main` |
| Deploy removes logs or keys | Denial of service | High | Keep rules, dry listing, marker |
| Logs opened by visitors | Information disclosure | High | App answers 404, request filtering as a second wall |
| Certificate of the deploy service not checked | Spoofing | High | Never `-allowUntrusted`, tested in the runner |

The admin layout stays open to anyone with the code until Phase 5 (D-253). That is safe only while it holds no data and no working action. The present route test already fails when a new public route appears. Keep it so.

## Sources

### Primary (HIGH confidence)
- Local trial app on SDK 10.0.405: lock, cookie, heads, 404, raw page file
- Trial build with Vite 8.4.2, Tailwind 4.3.5 and the approved packages: size, list of files, palette, fonts
- Local Web Deploy runs between scratch folders: delete, skip, `-whatif`, `-useChecksum`, offline page up and down
- The package of a `main` build of this repo: digest, content, runtime settings, memory, answers
- Source and bundled docs of `react-router` 8.5.4, and source of `@tanstack/react-query` 5.108.7
- `dotnet/aspnetcore`, branch `release/10.0`: `AppOfflineHandler.cpp`, `managedexports.cpp`. The second shows that IIS does not replace our 404 page
- GitHub REST API answers for this repo's runs and packages
- npm registry and GitHub advisory database, read on 2026-12-27
- Repo files named beside each quote

### Secondary (MEDIUM confidence)
- ASP.NET Core docs: app-offline, web.config, memory, rate limiting, static files. .NET docs: garbage collector settings
- GitHub docs: secrets, environments, workflow syntax
- https://developers.google.com/search/docs/crawling-indexing/block-indexing
- https://developer.mozilla.org/en-US/docs/Web/API/NetworkInformation and MDN's compatibility data
- https://ogp.me/
- `01-HOST-QUESTIONS.md`: signs from another site on the same plan, not proof

### Tertiary (LOW confidence)
- Search results on failed module loads: https://github.com/whatwg/html/pull/10327 and browser bug lists. No clear list of which browser does what
- Everything tagged `[ASSUMED]`

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. Versions are fixed by D-260 and were checked in the registry and in a build
- Architecture: HIGH for server and client patterns that ran in trials. MEDIUM for Patterns 3, 5 and 6, which were not run
- Web Deploy: MEDIUM. Only local folders were tried
- Host facts: LOW. The first deploy measures them
- Pitfalls: MEDIUM to HIGH, as tagged

**Not done in this research:** no project test, build or scan was run. The real host was not contacted. The app was not run under IIS Express.

**Research date:** 2026-12-27
**Valid until:** 2027-01-26 for the design parts. Check package advisories again on the day of the install.
