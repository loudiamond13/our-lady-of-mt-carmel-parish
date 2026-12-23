# Architecture Research

*Created: 2026-12-22T21:31:14-06:00 · Updated: 2026-12-22T21:34:21-06:00*

**Domain:** parish website plus staff admin portal, one ASP.NET Core 10 app on shared Windows hosting
**Researched:** 2026-12-22
**Confidence:** MEDIUM to HIGH overall. See [Confidence](#confidence)

## How to read this

- **Fixed** means the PRD or a ruling already decides it.
- **PROPOSAL** means it is my recommendation. The owner must approve it before it is built.
- **Tested** means I ran a small throwaway experiment on .NET 10. It was not run on the real host.
- **Not verified** means I could not confirm it.

## The short version

1. Build one server project with vertical slices, one database context and one React app. Nothing here needs a second service.
2. Keep AUTH-10 as the owner wrote it. A short access cookie plus a rotating refresh cookie is the only design that meets every AUTH item as worded. A plain server-side session is simpler, but it drops AUTH-10 and changes D-18.
3. ASP.NET Core Identity's built-in emailed code cannot be used. It breaks AUTH-03, AUTH-04 and AUTH-05.
4. A normal email outbox would store sign-in codes in readable form, which breaks AUTH-05. The fix is to create the code at the moment of sending.
5. "Replaces regular times" belongs to the date, not to each entry. The design's entry list has no place for it.
6. Several PRD phases need earlier parts of later phases. See [Suggested Build Order](#suggested-build-order).

---

## Standard Architecture

### System Overview

```
┌──────────────────────────── Browser ─────────────────────────────┐
│  React app: one entry, code split into two faces                 │
│  ┌──────────────────┐            ┌──────────────────────┐        │
│  │ modules/public   │            │ modules/admin (lazy) │        │
│  │ services/        │            │ services/            │        │
│  └────────┬─────────┘            └──────────┬───────────┘        │
│           └──────────► core/api ◄───────────┘                    │
│              one fetch client: timeouts, errors, refresh         │
└──────────────┬────────────────────────────────────┬──────────────┘
               │ same origin, HTTPS, cookies        │ images, PDFs (GET)
┌──────────────▼───────────────────────────────┐    │
│ IIS app pool: one ASP.NET Core 10 process    │    │
│                                              │    │
│ Pipeline: errors → HSTS/HTTPS → headers/CSP  │    │
│   → rate limits → sign-in → permissions      │    │
│                                              │    │
│ ┌────────────┐ ┌──────────┐ ┌─────────────┐  │    │
│ │ Page shell │ │ /api/v1  │ │ /health     │  │    │
│ │ + head tags│ │ slices   │ │ maintenance │  │    │
│ └─────┬──────┘ └────┬─────┘ └──────┬──────┘  │    │
│       └─────────────┼──────────────┘         │    │
│ ┌───────────────────▼─────────────────────┐  │    │
│ │ Shared: domain rules, AppDbContext,     │  │    │
│ │ audit, security, clock, outbox worker   │  │    │
│ └───┬──────────────┬──────────────┬───────┘  │    │
└─────┼──────────────┼──────────────┼──────────┘    │
      │ EF Core      │ SMTP + TLS   │ HTTPS upload  │
┌─────▼──────┐ ┌─────▼──────┐ ┌─────▼───────────────▼─┐
│ SQL Server │ │ Host email │ │ Cloudinary            │
│ 2025       │ │            │ │                       │
└────────────┘ └────────────┘ └───────────────────────┘

Private folder outside the site (secrets, keys, logs): read by the app only
GitHub Actions: Web Deploy by hand, and a daily maintenance call
```

### Component Responsibilities

| Component | Owns | Talks to | Must not |
|---|---|---|---|
| Public module | Visitor pages | `core/api` | Import anything from `modules/admin` |
| Admin module | Staff pages, loaded only when needed | `core/api` | Be loaded by a public page |
| `core/api` | One `fetch` client, typed errors, one refresh at a time | `/api/v1` | Know about pages |
| Page shell | Sends the HTML with the right title, description and share image | Database (read) | Contain page logic |
| Feature slices | One use case each: endpoint, request, response, validator, handler, tests | Shared code, `AppDbContext` | Call another slice |
| Domain | Entities and pure rules, such as the schedule calculator | Nothing | Know about HTTP or EF Core queries |
| Security | Sessions, permissions, codes | `AppDbContext`, Identity | Check a role by name (ROLE-02) |
| Audit writer | Adds audit rows to the current save | `AppDbContext` | Save on its own |
| Outbox worker | Sends email, removes old files from storage | Database, SMTP, Cloudinary | Block a web request |
| Storage client | Signed uploads and deletes | Cloudinary | Give the secret to the browser |

---

## Recommended Project Structure

### Server

```
OLMCP.slnx
Directory.Build.props              # warnings as errors, shared settings
Directory.Packages.props           # central package versions (SUP-03)
OLMCP.Server/
├── Program.cs                     # short: calls one setup method per area
├── Features/
│   ├── News/                      # an AREA
│   │   ├── PublishPost/           # a SLICE (one use case)
│   │   │   ├── PublishPostController.cs
│   │   │   ├── PublishPostRequest.cs
│   │   │   ├── PublishPostResponse.cs
│   │   │   ├── PublishPostValidator.cs
│   │   │   ├── PublishPostHandler.cs
│   │   │   ├── PublishPost.Tests.cs
│   │   │   └── PublishPost.IntegrationTests.cs
│   │   └── ListPublicPosts/
│   ├── Auth/  Users/  Roles/  Audit/  ParishInfo/  Pages/
│   ├── Schedule/  Board/  Bulletins/  Dashboard/  Maintenance/
├── Domain/                        # entities and pure rules, no HTTP
├── Data/                          # AppDbContext, mappings, Migrations/
└── Shared/                        # small and closed: see the rules below
    ├── Security/  Auditing/  Outbox/  Time/
    ├── Storage/   Errors/    Paging/  Web/
tests/
├── OLMCP.Server.Tests/            # compiles the tests that live in Features/
└── OLMCP.ArchitectureTests/       # boundaries, endpoint list, banned calls
olmcp.client/
├── src/                           # exactly the owner's folders (D-12)
└── e2e/                           # Playwright journeys
```

**PROPOSAL:** the names above, `tests/` and `e2e/`. The owner's frontend file covers only `src/`, so it does not say where Playwright tests go. The owner's folders inside `src/` stay unchanged.

### Tests beside features (API-03)

A test file can live in the feature folder without shipping in the app. The server project leaves test files out, and the test project links them in.

```xml
<!-- OLMCP.Server.csproj -->
<Compile Remove="**/*.Tests.cs;**/*.IntegrationTests.cs" />
<InternalsVisibleTo Include="OLMCP.Server.Tests" />

<!-- OLMCP.Server.Tests.csproj -->
<Compile Include="../../OLMCP.Server/Features/**/*Tests.cs" LinkBase="Features" />
```

**Tested:** the test project compiled and ran a test file from the feature folder. The published output held no test code. Two benefits follow: test packages never reach production, and test code does not raise the coverage figure.

### Slice boundary rules (API-04)

Each rule is one architecture test:

| # | Rule |
|---|---|
| 1 | `Features.X` never uses `Features.Y` |
| 2 | Inside an area, one slice never uses another slice. Code they truly share sits in the area's root folder or in `Domain` |
| 3 | `Domain`, `Data` and `Shared` never use `Features` |
| 4 | `Domain` never uses ASP.NET Core or EF Core |
| 5 | Handlers never use `HttpContext` |
| 6 | Every controller is in `Features`, and every slice folder has a tests file |
| 7 | No use of `DateTime.Now`, `DateTime.Today`, `DateTimeOffset.Now` or `TimeZoneInfo.Local` |
| 8 | No use of `FromSql`, `ExecuteSql` or `SqlQuery` in any form, outside `Data/Migrations` |
| 9 | `ExecuteUpdate` and `ExecuteDelete` only in an approved list of places, because they skip the audit check |

- **PROPOSAL:** use ArchUnitNET (Apache-2.0). It reads compiled code, so it sees use inside method bodies. Plain reflection sees only signatures. The exact version still needs the SUP-04 check.
- **PROPOSAL:** Microsoft's BannedApiAnalyzers (MIT) for rules 7 and 8, so the mistake shows while typing.
- Add a small fake "bad slice" to the architecture tests and assert that each rule catches it. A rule that never fails proves nothing.
- The dashboard needs data from many areas. It reads the tables through `AppDbContext` and never calls other slices. The "Next Mass" and "Today" rules live in `Domain`, so public pages and the dashboard share one answer (ADM-03).

### Client boundaries (NET-02, NET-04)

- Load admin routes **and** `AdminLayout` with `lazy()`. `core/routes` combines both faces, so one normal import there would pull admin code into the public site.
- Add a lint rule: `modules/public` may not import `modules/admin`, and the other way round.
- Turn on Vite's build manifest. A test starts at the entry file, follows every normal import, and fails if it reaches `modules/admin` or `AdminLayout`.
- Put generated limits (S-11) in `src/types/`.

---

## One Origin, CSP and Page Heads

### Serving the app

| Request | Answer |
|---|---|
| `/assets/*` (names contain a hash) | Static file, cached for a long time |
| `/api/v1/*` that does not exist | 404 as a JSON problem reply, never the HTML page |
| A known public page | HTML shell with that page's own head tags |
| `/admin/*` | HTML shell with a neutral head and `noindex` |
| Anything else | HTML shell with status **404** (PUB-13) |

Changes needed to the starter template:

- Remove `UseDefaultFiles` and `MapFallbackToFile("/index.html")`. They would send the raw file without its head tags.
- Mark static files as open to everyone. With a deny-all rule, static file endpoints are blocked too. Microsoft documents this for `MapStaticAssets`.
- **Tested:** with deny-all on, a missing file such as `/missing.js` was redirected (302) to a sign-in page. In .NET 10 only known API endpoints return 401 by default. Set the cookie events to return 401 and 403 everywhere, and map unknown files to 404.

### Strict CSP with Vite and Tailwind (SEC-03)

A production Vite build uses external script and style files. So no nonce is needed, and the policy is one fixed header:

```
default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self';
img-src 'self' https://res.cloudinary.com; connect-src 'self';
form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'
```

| Point | What to do |
|---|---|
| Small assets | Vite turns them into `data:` addresses. Set `build.assetsInlineLimit: 0` so `data:` is not needed |
| Vite import maps | Leave `build.chunkImportMap` off, which is the default. An import map is inline script |
| React `style={{...}}` | Works in the browser. React sets single style properties, which CSP allows. `setAttribute("style")`, `cssText` and style attributes in HTML text are blocked |
| Story HTML (NEWS-04) | The server cleaner must remove `style`. CSP is the second barrier |
| Rich text editor | Some editors add a `<style>` tag at run time. Check this **before** choosing one |
| Photo preview before upload | Needs `blob:` in `img-src`. **PROPOSAL**, only if the preview shows a photo that is not uploaded yet |
| Development | Vite's dev server uses inline code, so the strict policy cannot apply there. Test CSP on the built app only |

A Playwright test should load every page of the built app and fail on any `securitypolicyviolation` event.

### Titles and share images without Node (S-07)

1. Vite builds `index.html` with a marker inside `<head>`.
2. At startup the server reads the file once and keeps it in memory.
3. For each public address, a small provider returns the title, description and share image. News pages look up the post by its web address name.
4. The server HTML-encodes the values, fills the marker and sends the page.

Rules:

- The page body stays rendered by React. Only the head comes from the server.
- Drafts and future posts get the plain 404 shell. Otherwise a title could leak early.
- Build absolute links from a configured site address, never from the `Host` header.
- Send the HTML with `Cache-Control: no-cache`, so a deploy takes effect at once.
- After moving between pages, update `document.title` in one shared hook. Do not also render React's `<title>`. React adds a second one to the head, and its docs say several titles give undefined results.
- The server's list of public pages and the client's routes can drift apart. One test compares them.

---

## Sign-in Architecture

### Which design meets the AUTH requirements?

ROLE-12 and ACCT-08 need changes to apply on the very next request. So **every** request must check the database, whichever design is used. A self-contained token (JWT) therefore gains nothing here.

| Requirement | A. Access cookie + rotating refresh cookie | B. One server-side session cookie |
|---|---|---|
| AUTH-09 90 days, P-15 12 hours | Yes | Yes |
| AUTH-10 rotation, reuse ends the family | **Yes, as written** | **No. There is no refresh token** |
| AUTH-11, AUTH-12, ACCT-08 end sessions | Yes, one row | Yes, one row |
| AUTH-13 two tabs | Needs a lock and a grace rule | Yes, nothing to do |
| AUTH-14 survives restarts | Yes | Yes |
| NET-03 refresh once, retry once | Needed | Not needed |
| ROLE-12 next request | Yes, by the check on each request | Yes, by the same check |
| D-18 `HttpOnly` cookies, one origin | Yes | Partly: Q-18 described two tokens |
| Extra parts to build | One table, one endpoint, client refresh logic | None |

**Verdict.** B is simpler and meets the purpose of every item except AUTH-10. A is the simplest design that meets **every** item as worded. AUTH-10 is the owner's requirement, so **build A**.

What rotation adds here: if someone copies a refresh cookie, its second use exposes the theft and ends the session. With B, a copied cookie works until sign-out or expiry.

**PROPOSAL (optional, needs a new ruling):** switch to B, drop AUTH-10, AUTH-13 and NET-03, and reword D-18. Fewer parts means fewer sign-in bugs. Do not plan on this unless the owner says yes.

### Design A in detail

| Item | Content | Lifetime |
|---|---|---|
| Access cookie `__Host-...` | Encrypted by ASP.NET Core. Holds only the user id and session id. No permissions | **PROPOSAL:** 10 minutes |
| Refresh cookie `__Secure-...` | 256 random bits. The database keeps only a SHA-256 hash. `Path=/api/v1/auth` | Until the session ends |
| `Session` row | User, start, fixed end, remembered or not, last password check, ended when and why | 90 days or 12 hours |
| `RefreshToken` row | Session, hash, created, used | Same as its session |

All cookies are `Secure`, `HttpOnly` and `SameSite=Strict`. The `__Host-` prefix requires `Path=/`, so the refresh cookie uses `__Secure-` to keep its narrow path.

Three points to get right:

- The fixed end is stored in the session row. Do not rely on the browser to end a session, because browsers can restore closed ones.
- Refreshing never moves the fixed end (D-17: 90 days from sign-in).
- Because refresh tokens are plain database rows, losing the Data Protection keys costs only the access cookie. The next refresh signs the user back in quietly.

**On every signed-in request**, one query loads the session, the user's status and the role's permissions. If the session ended or the user is deactivated, the answer is 401. ASP.NET Core supports this with the `ValidatePrincipal` cookie event. Its docs warn about cost, but a handful of staff makes that small. Do not cache it.

### Rotation and two tabs (AUTH-13)

```csharp
// Only one caller can win. The database decides, not the app.
var won = await db.RefreshTokens
    .Where(t => t.Id == token.Id && t.UsedAt == null)
    .ExecuteUpdateAsync(s => s.SetProperty(t => t.UsedAt, now), ct) == 1;

if (won) return await IssueNext(session, ct);

// Read again: the copy loaded earlier may not show the other tab's use.
var usedAt = await db.RefreshTokens.Where(t => t.Id == token.Id)
    .Select(t => t.UsedAt).SingleAsync(ct);
if (now - usedAt <= Grace) return await IssueNext(session, ct);

await EndSession(session, SessionEndReason.TokenReuse, ct);   // whole family
```

Before this runs, the session must be checked: not ended and not past its fixed end. A two-tab test against a real SQL Server must cover this code.

The update, the new token and any audit row go in one transaction.

Two layers protect the user:

1. **Client:** one refresh at a time in each tab, and a browser-wide lock across tabs with the Web Locks API. The tab that waited retries its request first, because the other tab's new cookies already apply to it.
2. **Server:** a short grace time. A token used moments ago gets a new token instead of an alarm. This also covers a reply lost on a weak phone connection. Auth0 calls the same idea "leeway".

**PROPOSAL:** 30 seconds of grace. The cost is that a thief who replays a token inside that window is not noticed. The owner should approve the number.

### Using ASP.NET Core Identity (AUTH-01)

Use Identity for users, password hashing, lockout and authenticator codes. Do not use these parts:

| Identity part | Why not |
|---|---|
| `MapIdentityApi` | It adds a public `/register` endpoint, which ACCT-01 forbids |
| Built-in emailed codes | They are calculated from the user's security stamp in 3-minute steps, and accepted up to two steps either side. They are not random, not single-use, not stored as a hash and do not last 15 minutes. Breaks AUTH-03, 04 and 05 |
| Identity's role tables | They allow several roles for each user. D-20 says one. Use `IdentityUserContext` with your own `Role` and a `RoleId` on the user |
| Recovery code storage as it comes | The default store saves the codes as **readable text**, joined with `;` |
| Authenticator key storage as it comes | Also readable by default |

What to build instead:

- **`SignInCode`:** a random 6-digit number from `RandomNumberGenerator`, stored as an HMAC with a secret server key (S-04). It holds an expiry, a used time and a wrong-try count.
- **Recovery codes (D-15):** store hashes only. **PROPOSAL**, because the PRD does not say this for recovery codes.
- **Authenticator keys:** encrypt them. **PROPOSAL.** These must be readable by the server, so hashing cannot work. If Data Protection encrypts them, losing its keys means every user must set up the app again.
- **Authenticator codes used twice:** RFC 6238 says a code must not be accepted twice. Identity's checker keeps no memory of used codes. Store the last accepted time step for each user.

### Steps of a sign-in

```
email + password ──► rate limit ──► check password (same work if user unknown)
      │ correct
      ▼
SignInChallenge row + short cookie. This is NOT signed in: it opens only the code step
      │
      ├─ authenticator set up ──► code from the app, or a recovery code
      └─ otherwise ─────────────► queue "send code" ──► worker creates and emails it
      ▼
one save: mark code used + Session + RefreshToken + audit row
      ▼
cookies set ──► the app asks "who am I": name, role, permissions
```

- An IT Admin without an authenticator may reach only the setup page until it is done (D-15). Treat this as its own test case.
- Sensitive actions need a recent password check (D-17). Store the time in the session row. **PROPOSAL:** 10 minutes.
- P-05 counts wrong passwords and wrong codes together, so use one counter.
- P-07 limits (1 a minute, 5 an hour for each account) must be counted from the database. In-memory counters reset when the host stops the app. P-06 can stay in memory.

### Anti-forgery (SEC-06)

Use ASP.NET Core's built-in tokens. The server sets a readable cookie, the client copies it into an `X-XSRF-TOKEN` header, and a global filter checks every unsafe request, sign-in included.

- **Tested trap:** the global filter returned a 500 error with `AddControllers()`. With `AddControllersWithViews()` it returned the correct 400. The API controllers do not change otherwise.
- The token is tied to the signed-in user. Fetch a new one after sign-in and sign-out.
- **PROPOSAL:** also refuse unsafe requests whose `Sec-Fetch-Site` or `Origin` header shows another site. It is a few lines, and OWASP accepts the method. ASP.NET Core 11 has a built-in version, but .NET 10 does not.
- The maintenance endpoint uses a secret key and no cookie, so it is exempt. List it in the tests as the only exemption.

---

## Permissions: Default Deny (ROLE-08, ROLE-09)

Four layers, each with a test:

| Layer | How |
|---|---|
| 1. Declare | `[RequirePermission(Permissions.ManageNews)]`, `[SignedInOnly]` or `[AllowAnonymous]` on every endpoint |
| 2. Deny at run time | Fallback policy **and** default policy both always refuse |
| 3. Fail the build | A test lists every endpoint and fails if one has no declaration, or uses a plain `[Authorize]` |
| 4. Matrix | A table in code says who may call each endpoint. A missing row fails |

Both policies matter. The fallback covers endpoints with no attribute. A plain `[Authorize]` uses the *default* policy instead, which normally lets in any signed-in user.

**Matrix test design:**

- Read the endpoints from the running test app (`EndpointDataSource`), not from a handwritten list.
- Callers: anonymous, IT Admin, Parish Admin, and one custom role for each permission in the catalog, holding only that one.
- **PROPOSAL:** also test "password correct, code not entered", "IT Admin without an authenticator", a deactivated user and an ended session. ROLE-09 does not name them, and they are the likeliest gaps.
- Expect 401 with no session, 403 without permission, and anything else when allowed.

The matrix cannot see rules about **which** record is touched. ROLE-07, ROLE-10 and D-20 need their own tests. Put these rules in one `Domain` class, so each user slice asks the same code.

The IT Admin role is marked by a fixed flag on its row, not by its name (ROLE-02). The flag means "has every permission", including ones added later (ROLE-05).

---

## Audit in the Same Save (AUDIT-04)

EF Core puts everything in one `SaveChanges` call into one transaction. So the audit row only has to be added **before** that call.

```csharp
post.Publish(clock.Today);
audit.Record(AuditAction.NewsPublished, post);   // adds a row, does not save
await db.SaveChangesAsync(ct);                   // both, or neither
```

- **Clear entries, written by the handler.** "Published news post" is more useful than a list of changed columns.
- **A safety net.** A `SaveChanges` interceptor throws when an audited entity changed but no audit row was added. This catches a forgotten call in tests. No trigger is needed.
- **The gap:** `ExecuteUpdate` and `ExecuteDelete` run at once and skip change tracking, so the net cannot see them. That is why boundary rule 9 exists.
- **Several saves in one action:** open one transaction. If automatic retries are on, EF Core requires the whole block to run through its execution strategy.
- **Append-only (AUDIT-02):** no update or delete endpoint, private setters, and an interceptor that refuses changed audit rows. Only the daily job deletes, after 2 years (D-23).
- **Failed sign-ins** have no other change to save with. Save their audit row on its own.
- Store the item's name at that time, so the entry still reads well after the item is deleted.
- **AUDIT-03:** list the allowed fields. Never store "all changed values".

The PRD wants no secret in the log. It does not say whether names or email addresses may appear. **Open question for the owner.**

---

## Mass Schedule Model (D-10, D-11)

### Model

```
RegularTime                         SpecialDate  (one row for each date)
  Days          set of weekdays       Date               unique
  FirstWeekOnly yes/no                ReplacesRegular    yes/no   (D-10)
  Start, End?                         Name?              "Christmas Day"
  Type, Language, Location                 │ 1
  Note?, IsVisible, SortOrder              ▼ many
                                    SpecialTime
                                      Start, End?, Type, Language,
                                      Location, Note?, IsVisible, SortOrder
```

**Why a separate `SpecialDate`:** Christmas Day may have five Masses. If each held its own "replaces" switch, they could disagree. The PRD's single `MassScheduleEntry` table cannot prevent that. The admin table can still show one row for each time, so the design does not change. The new switch needs a place in the UI contract. **PROPOSAL:** this split, and the optional name.

- Store dates as `DateOnly` and times as `TimeOnly`. They are parish wall-clock values, so no time zone is stored.
- `Type` is a fixed list (D-22). Each type belongs to one group: Mass, Confession or Adoration. The filter and Next Mass use the group.
- "First week only" means the day of the month is 1 to 7. That is exactly D-11's "first time that weekday occurs".

### The calculation

One pure function in `Domain` answers "what happens on this date?". Everything uses it: Next Mass, the week view, the dashboard and the "missing holy day" check.

```csharp
public IReadOnlyList<Occurrence> On(DateOnly date)
{
    var special = SpecialDates.SingleOrDefault(d => d.Date == date);
    var regular = special is { ReplacesRegular: true }
        ? []
        : RegularTimes.Where(r => r.Days.Includes(date.DayOfWeek)
                               && (!r.FirstWeekOnly || date.Day <= 7));
    return Merge(date, regular, special?.Times);   // visible only, in time order
}
```

**Next Mass:** get the current parish date and time. Look at today, then each following day, and take the first visible entry in the Mass group that starts later than now. Stop after a fixed number of days. **PROPOSAL:** 60. If none is found, show a designed empty state.

- Return the date, the time and "good until" (the start of that Mass). The client asks again at that moment. Otherwise a page left open would show a Mass that has passed.
- Hidden rows are filtered in the database query for public endpoints, so they never leave the server (MASS-06).

### Clock

```csharp
public sealed class ParishClock(TimeProvider time, TimeZoneInfo zone)
{
    public DateTime Now => TimeZoneInfo.ConvertTime(time.GetUtcNow(), zone).DateTime;
    public DateOnly Today => DateOnly.FromDateTime(Now);
}
```

- Tests use a fake `TimeProvider`, set its **local** time zone to somewhere far from Manila, and check 11:59 PM and 12:00 AM Manila time. This is the useful version of API-09's daylight saving test.
- **Tested trap:** `Asia/Manila` was **not found** when .NET ran in its older "NLS" mode or in invariant mode. `Singapore Standard Time`, the Windows name for the same UTC+8 zone, worked in every mode. Microsoft says IANA names need Windows Server 2019 or later.
- **PROPOSAL:** look up `Asia/Manila` first, then the Windows name, and refuse to start if both fail. Test it on the real host early (S-06).

### Schedule questions for the owner

1. If a date replaces regular times, does it also replace Confession and Adoration? *Recommended:* yes, all regular times that day.
2. How do staff show a day with **no** Mass, such as Good Friday? *Recommended:* allow a replacing date with no times, plus a note that visitors see.
3. If every special time on a replacing date is hidden, do regular times return? *Recommended:* yes, and warn staff in the editor.
4. Does the public week show this week's real dates, with special times included? Or a typical week? *Recommended:* this week's real dates, because a typical week can be wrong at Christmas.
5. The design always shows "First Friday only". In a real week, should it appear only when that Friday is the first? *Recommended:* always show it with its note, and count it for Next Mass only on the first Friday.
6. May an entry pass midnight? *Recommended:* no. Use two entries.

---

## Background Email on a Host That Stops Idle Apps

IIS stops an idle app after 20 minutes by default. The host's own value is not published (HOST-01). A deploy, a memory restart or a crash also stops it.

| | Memory queue | Database outbox |
|---|---|---|
| App stops with mail waiting | **Lost, with no trace** | Sent when the app next starts |
| Saved together with the change | No | Yes, same transaction |
| Retries across restarts (MAIL-03) | No | Yes |
| Cost | None | One small table |

**Recommendation (PROPOSAL):** a database outbox, plus an in-memory signal so the worker starts at once.

### The conflict with AUTH-05

A usual outbox stores the finished email. That would put the 6-digit code, or the invitation link, in the database in readable form. AUTH-05 says the code is stored **only** as a hash.

**Solution:** the outbox stores the *intent*, not the message.

```
Request:  save { kind: SignInCode, challengeId }  ──► reply at once
Worker:   create code ──► save its hash ──► send email ──► mark done
Retry:    create a NEW code ──► replaces the old hash ──► send again
```

- The readable code exists only in memory, for a moment.
- It fits D-16: a new code cancels the old one.
- The 15 minutes start when the code is created, not when the button is pressed.
- Invitations, password resets and email changes work the same way.
- If the server accepted the mail but its reply was lost, the user gets two emails and only the newer works. Say "use the newest email" in the text.
- "Forgot password" for an unknown address also saves a row, and the worker then finds no user. The web reply does the same work either way, which helps AUTH-08. Delete that row at once.

### When the app pool stops

| Moment | Result |
|---|---|
| Before the save | Nothing happened. The user sees an error and retries |
| Saved, not sent | Row waits. It is sent at the next start |
| During sending | The claim on the row runs out and it is retried |
| App idle for a while | A person waiting for a code is using the site, so it is awake. An old invitation retry may wait for the next visit or the daily job |

- Claim rows with a conditional update and a time limit. During a recycle, two copies of the app can run for a short time.
- Do not send a sign-in code that is older than its challenge. Drop it.
- An error inside the loop must not stop the worker. By default, an unhandled error in a .NET background service stops the whole app.
- Never store the full address in logs (SEC-10).
- Use the same table for "delete this Cloudinary file", so a replaced photo is removed after the save succeeds.

---

## Data Protection Keys and Secrets

AUTH-14 needs keys stored outside the folder a deploy replaces.

| | Private folder outside the site | Database |
|---|---|---|
| Survives a deploy | Yes, Web Deploy never sees it | Yes |
| Extra package | None | One more (MIT) |
| A leaked database backup | Does not include the keys | **Includes the keys**, unless encrypted by a certificate |
| Host must allow it | Yes. **Not verified** | No |
| Included in database backups | No | Yes |

**Recommendation (PROPOSAL):** the private folder, if support confirms the app can read and write there. The app needs that folder anyway for its secrets file, because Web Deploy replaces the site's own settings files. If the host refuses, use the database with a certificate.

**Encryption at rest:** choosing your own location turns off automatic encryption. The options are:

| Option | Assessment |
|---|---|
| Windows DPAPI, user scope | Best if it works. It needs the app pool's user profile. **Not verified** on this host |
| Windows DPAPI, machine scope | Other accounts on the shared server could decrypt too. It still protects copies taken elsewhere. If the host moves the site to another server, the keys become unreadable |
| Certificate file | Works anywhere. If it sits in the same folder as the keys, it adds little |

**PROPOSAL:** try DPAPI user scope during the early deploy (S-06). If it fails, use a certificate and rely on folder permissions. Always call `SetApplicationName`, because the default depends on the site's folder path.

Losing the keys is mild with design A: staff refresh and continue, but authenticator keys must be set up again if Data Protection encrypts them. Back up the folder (HOST-03).

**Ask support:** may the app read and write a folder beside the site root, not reachable from the web? Is the user profile loaded for the app pool?

**Watch out:** the repo is public, so its build artifacts may be downloadable by others. The deploy package must hold no secret and no real folder path. Find the private folder by a fixed relative name.

---

## Staying Under 200 MB (P-12)

| Choice | Recommendation | Why |
|---|---|---|
| GC mode | **PROPOSAL:** workstation, not concurrent | Web apps default to server GC, which prefers speed over memory. Microsoft suggests workstation GC for several apps on one machine |
| GC hard limit | **PROPOSAL:** none at first | A limit turns a restart into out-of-memory errors. Decide after the load test |
| DbContext pooling | **Do not use** | It keeps up to 1,024 contexts and saves well under a millisecond for each request. It also makes per-request state, such as the current user, easy to get wrong |
| Read queries | `AsNoTracking`, select only needed columns, always paged | Less memory for each request |
| Output cache | If used, cap it. **PROPOSAL:** 5 MB | The default limit is **100 MB**, half the budget |
| Signed-in data | Never cached | ROLE-12 |
| Uploads | Stream to Cloudinary, one at a time. **PROPOSAL** | Buffered files over 64 KB go to a temp file on disk |
| Photos | **Never decode in the app** | A 50-megapixel photo needs about 200 MB once decoded (50 million x 4 bytes), even if the file is under 10 MB |

My small test gave 37 MB (server GC) and 28 MB (workstation GC) of private memory for an almost empty app after light load. This shows the direction only. HOST-02's load test decides.

### Upload flow (IMG-02, IMG-03, BULL-04)

```
Browser ──► API: size limit, permission, anti-forgery
        ──► read the first bytes: real JPEG, PNG, WebP or PDF?
        ──► stream to Cloudinary with a server signature
              photos: an incoming transformation strips metadata
        ──► save the file's id in the database ──► reply
```

- Location data: Cloudinary strips metadata from *transformed* copies. The stored original may keep it. Its `force_strip` flag clears metadata during an incoming transformation. Prove it with a test photo that contains GPS data.
- First bytes prove the type, not that the file is safe. For photos, Cloudinary must also manage to read the image.
- Cloudinary's free plan limits images and raw files to 10 MB each, the same as P-13 and P-14. There is no room above the approved numbers.
- **The free plan also limits photos to 25 megapixels.** Many new phones can take 48 or 50 megapixel photos, which would be refused even under 10 MB. Either tell staff clearly, or shrink the photo in the browser first. **PROPOSAL:** a clear message in v1. The PRD has no rule for this.
- Free accounts block PDF delivery until it is turned on (D-12).
- If the save fails after an upload, an unused file remains. The daily job can remove it.

---

## Deploy Architecture

### Order of a release

```
1. CI on main builds the package and the idempotent SQL script
2. Owner reviews the script, takes a backup, runs it by hand (DEP-07)
     the OLD app is still running, so it must work with the NEW schema
3. Owner starts deploy.yml with the commit SHA
4. app_offline.htm goes up ──► the app shuts down and unlocks its files
5. Web Deploy copies the package
6. app_offline.htm is removed ──► the app starts
7. Check /health
```

**Expand and contract.** Step 2 is why it is required. DEP-10 needs it too, so that an older package still runs after a rollback.

| Release | Schema | App |
|---|---|---|
| N | Add the new column, optional | Writes both, reads old |
| N+1 | Fill old rows | Reads new |
| N+2 | Drop the old column, **owner approves** | Uses new only |

CI can prove this: run the previous release's integration tests against the new schema. **PROPOSAL.**

### Keep-files rules (DEP-09)

- By default, a Web Deploy sync **deletes** files on the server that are not in the package. `DoNotDeleteRule` stops that, and it is **off** by default.
- With that rule on, old hashed scripts pile up forever. With it off, one mistake deletes keys.
- **PROPOSAL:** keep nothing important inside the site folder. Leave deletion on, and add `-skip` rules for any folder that must stay. Run a `-whatif` listing first.
- A browser with the old page open will ask for old script files after a deploy. When loading a page part fails, reload the page once.

### Taking the app offline

- The app gets 10 seconds to stop by default (`shutdownTimeLimit`). Keep each SMTP send shorter than that.
- Web Deploy has a built-in AppOffline rule, and Microsoft also documents copying and deleting the file as separate steps. **PROPOSAL:** separate steps. They match DEP-04's offline and online options, and a failed deploy leaves the site clearly offline.
- `app_offline.htm` cannot use the app's files or headers, so it must be one plain page.

### Migrations

- Test the script in CI three ways: on an empty database, on the previous release's schema, and twice in a row.
- Before starting, the app can compare its newest migration with the database. **PROPOSAL:** `/health` reports unhealthy if one is missing, and logs why. It must not run migrations.
- Fill old rows inside a migration, so the owner reviews it with the rest of the script.

---

## Architectural Patterns

### Pattern 1: Handler class in place of MediatR

**What:** the controller calls one plain handler class through dependency injection.
**When:** every slice.
**Trade-off:** cross-cutting steps go in filters and interceptors, not a pipeline. That is easier to follow.

```csharp
[ApiController, Route("api/v1/news")]
public sealed class PublishPostController(PublishPostHandler handler) : ControllerBase
{
    [HttpPost("{id:guid}/publish"), RequirePermission(Permissions.ManageNews)]
    public async Task<IActionResult> Publish(Guid id, PublishPostRequest request, CancellationToken ct)
        => (await handler.Handle(id, request, ct)).ToActionResult();
}
```

### Pattern 2: One source for validation limits (S-11, UI-05)

**What:** put simple limits on the request as attributes such as `[MaxLength]` and `[Range]`. .NET 10 writes them into the OpenAPI file, and a build step turns that file into constants for zod.
**When:** every request with fields.
**Trade-off:** rules that compare fields, such as BOARD-04, are not in OpenAPI. For those, keep one JSON file of good and bad examples and run it through **both** the server and client tests.
**PROPOSAL:** this split. A code-only validator library would keep its limits out of the OpenAPI file, which defeats S-11.

### Pattern 3: Row version for edits (API-08)

**What:** each editable row has a `rowversion`. The client sends it back when saving. A mismatch returns 409 with a clear message.
**When:** every editable entity, from its first migration.
**Trade-off:** the visibility switch and pin button need it too.

### Pattern 4: Separate public and admin reads

**What:** public endpoints have their own slices and response types.
**When:** always.
**Trade-off:** a little repetition. In return, a hidden entry, draft or staff name cannot leak through a shared response type.

---

## Data Flow

### Request Flow

```
Public read:
visitor ─► page shell (head tags) ─► React ─► GET /api/v1/public/... ─► slice
        ─► query: visible, published, in date ─► public response type

Staff change:
staff ─► core/api (+ X-XSRF-TOKEN) ─► rate limit ─► session check (database)
      ─► permission ─► anti-forgery ─► validator ─► handler
      ─► one save { change + audit row + outbox row } ─► reply
                                             └─► worker ─► email or file delete
```

### State Management

- The server is the only source of truth. The client keeps a short-lived copy of loaded data.
- The signed-in user and permissions come from one "who am I" call. They hide links only. The API decides access (ADM-02).
- Form state stays in the form. The preview reads from it (INFO-03).
- No sign-in data goes in `localStorage` or `sessionStorage`.

### Key Data Flows

1. **Expired sign-in:** a request gets 401, the client refreshes once under the lock, then retries each waiting request once (NET-03). If the refresh fails, it goes to the sign-in page and warns about unsaved edits.
2. **Role change:** the IT Admin saves, and the affected user's next request reads the new permissions. A 403 makes the client reload "who am I".
3. **Notice ends:** no job runs. The query compares the end date with the parish's today (OPS-03).
4. **Daily job:** GitHub calls the endpoint with a secret. The app deletes old rows in small batches, sends waiting mail and records the run time. The dashboard warns after 3 days without a run (S-08).
5. **First IT Admin (ACCT-09):** **PROPOSAL:** a one-time setup key in the private secrets file opens one endpoint, only while no IT Admin exists. It sends a normal invitation, so no password is ever typed into settings.

---

## Scaling Considerations

| Scale | Adjustments |
|---|---|
| Normal weeks | One app and one database are enough |
| Christmas and Holy Week | Many public reads at once. Cache public replies for up to 60 seconds with a small limit |
| Larger than that | Move to a plan with more memory. No redesign is needed |

### Scaling Priorities

1. **First limit: memory.** Uploads and large lists come first. Stream and page them.
2. **Second limit: cold start.** After a quiet time, the first visitor waits. Measure it on the real host.
3. **Third limit: 1 GB of database space.** The audit log grows most. D-23 and short entries control it.

A cached Next Mass reply must expire no later than the start of that Mass.

---

## Anti-Patterns

| Mistake | Why it is wrong | Do this |
|---|---|---|
| Permissions stored in the access cookie | Old permissions work until it expires (ROLE-12) | Read them on each request |
| Finished emails in the outbox | Stores readable codes (AUTH-05) | Store the intent, create the code when sending |
| Fallback policy = "signed in" | A new endpoint is open to every staff member | Refuse everything not declared |
| Audit row saved after the change | A crash between them loses the entry | One `SaveChanges` |
| `DateTime.Today` anywhere | Uses the server's zone. Late evening in the US is already tomorrow in Manila | `ParishClock` |
| "Shared" folder that grows | Slices become linked through it | Allow it only for the listed areas |
| Loosening CSP to fix one library | Every page loses protection | Choose another library |
| Migration that renames a column | The running app breaks before the deploy | Expand and contract |
| 200 status for unknown pages | Search engines list pages that do not exist | Send 404 with the same shell |

---

## Integration Points

### External Services

| Service | Pattern | Watch for |
|---|---|---|
| Cloudinary | Signed upload from the server through `HttpClient`, stored id, built delivery links | 10 MB limits, PDF switch, slow or failed uploads need a timeout |
| SMTP | Outbox worker, TLS, short timeout | Sending limits unknown (HOST-01) |
| SQL Server | One EF Core context | One database, 1 GB. Set a smaller connection pool than the default |
| GitHub Actions | Web Deploy, maintenance call | Schedules can be late or turned off (OPS-01) |
| Host proxy | Real visitor address (SEC-09) | With in-process hosting, forwarded headers are not read by default. Ask support whether a proxy sits in front, and its addresses |

### Internal Boundaries

| Boundary | Communication | Notes |
|---|---|---|
| Client ↔ API | JSON on `/api/v1` | Contract is the OpenAPI file built in CI. Do not serve it in production |
| Slice ↔ slice | None | Shared rules go to `Domain` |
| Slice ↔ audit, outbox | Method call that adds a row | The slice's own save commits all |
| Web request ↔ worker | Outbox table, plus a wake-up signal | The signal may be lost. The table may not |
| Public ↔ admin | None in the client, separate slices in the API | Pattern 4 |

---

## Suggested Build Order

### What depends on what

```
gates, CSP, clock, errors, deny-all, endpoint list test
   └─► design system, shells, page heads
         └─► early deploy to the real host (S-06)
               └─► roles data + audit writer + outbox
                     └─► sign-in ─► sessions ─► authenticator
                           └─► users, roles and audit screens
                                 ├─► storage + text cleaner ─► parish info, pages
                                 ├─► schedule
                                 ├─► news, board   (needs storage + text cleaner)
                                 └─► bulletins     (needs storage)
                                       └─► home, dashboard ─► launch
```

### Compared with PRD section 14

The PRD's order is sound. These items sit too late, and the PRD puts each requirement in exactly one phase, so they need to move. **All moves are PROPOSALS.**

| Item | PRD phase | Needed in | Reason |
|---|---|---|---|
| ROLE-08 default deny | 4 | **1** | The first endpoints appear in phase 1. Adding deny-all later means checking everything again |
| ROLE-09 endpoint list test | 4 | **1** as a small version, grows in 3 and 4 | Same reason |
| API-08 row version, API-09 parish clock | 4 and 6 | **1** as conventions | Sign-in expiry needs the clock, and each table needs its version from the start |
| DEP-01 to DEP-06, DEP-08, DEP-09 | 10 | **End of 2** | S-06 is approved (D-26): deploy the empty app after phase 2. That cannot happen without the deploy workflow |
| DEP-07 migration by hand | 10 | **First database deploy** | Same reason |
| ROLE-01, ROLE-02, ROLE-05 | 4 | **3** | The first IT Admin needs a role. D-15 depends on that role |
| AUDIT-03, AUDIT-04, writer for AUDIT-01 | 4 | **3** | Sign-ins and lockouts must be recorded when sign-in ships |
| D-15 authenticator, D-17 password check | Not listed | **3** | Approved after the phase table was written |
| NEWS-03, NEWS-04 editor and cleaner | 7 | **5** | About, Privacy and similar pages (D-08, D-19) likely need formatted text |
| D-08 Pages and Links | Not listed | **5** | Next to INFO-05 |
| S-07 head tags | Not listed | **2**, news part in 7 | Belongs with PUB-13 and PUB-14 |
| S-08 maintenance notice | Not listed | **9 or 10** | Needs both the dashboard and the job |

### Suggested phases

| # | Phase | Main reason for its place |
|---|---|---|
| 1 | Foundation and gates, with deny-all, clock and boundary tests | Everything else is checked by these |
| 2 | Design system, shells, page heads, then the **early deploy** | Finds host surprises early: time zone, keys folder, memory, proxy |
| 3 | Sign-in | The largest and riskiest phase |
| 4 | Users, roles and audit screens | Uses phase 3's data |
| 5 | Parish information, Pages and Links, storage, text cleaner | First uploads and first public data |
| 6 | Mass schedule | Can swap with 5. It needs no uploads |
| 7 | News and bulletin board | Reuses 5 |
| 8 | Weekly bulletins | Reuses 5's storage |
| 9 | Home and dashboard | Needs all data |
| 10 | Launch: maintenance job, load test, restore test, rollback proof | Final checks |

**Phase 3 is too large for one step.** Split it into plans in this order:

1. Role and permission data, audit writer, session tables
2. Outbox and email
3. Password and emailed code
4. Sessions: refresh, two tabs, sign-out everywhere
5. Reset password, first IT Admin
6. Authenticator and recovery codes

If the owner prefers smaller phases, make steps 1 and 2 their own phase.

### Phases that need deeper research first

| Phase | Topic |
|---|---|
| 2 | Host facts: folder outside the site, user profile, proxy, Windows version |
| 3 | Threat model (SEC-02), grace time, timing differences (AUTH-08) |
| 5 | Rich text editor under strict CSP, HTML cleaner, Cloudinary metadata removal |
| 6 | Owner answers to the six schedule questions |
| 10 | Load test method that matches the host's memory rule |

Phases 4, 7, 8 and 9 use standard patterns.

---

## Conflicts With the PRD or Rulings

| # | Conflict | Suggested answer |
|---|---|---|
| 1 | AUTH-01 (use Identity) against AUTH-03, 04, 05: its built-in emailed code meets none of them | Use Identity for the rest, and build the code as described |
| 2 | MAIL-03 (retry) against AUTH-05 (hash only), if the outbox stores finished emails | Create the code when sending |
| 3 | D-10 is about a date. The PRD's `MassScheduleEntry` has no date-level record | Add `SpecialDate` |
| 4 | D-15's recovery codes: Identity stores them as readable text by default | Store hashes |
| 5 | S-06 is approved, but every DEP item is in phase 10 | Move them to the end of phase 2 |
| 6 | Audit and roles are in phase 4, but phase 3 needs them | Move the core parts to phase 3 |
| 7 | API-09 asks for daylight saving tests. Manila has none | Test a server in another time zone, as PROJECT.md already notes |

**No ruling needs to be reversed.** A server-side session would need one, so it is only an option.

## Owner Decisions Needed

| Decision | Recommended |
|---|---|
| Keep AUTH-10 as written, or switch to a single session cookie | Keep it |
| Access cookie life, refresh grace time, recent password check | 10 minutes, 30 seconds, 10 minutes |
| `SpecialDate` table and the six schedule questions | As listed above |
| Database outbox that stores the intent | Yes |
| Private folder for keys and secrets | Yes, if the host allows it |
| Hashed recovery codes, encrypted authenticator keys | Yes |
| Test packages: ArchUnitNET, BannedApiAnalyzers | Yes, after the SUP-04 check |
| May the audit log hold names or email addresses? | Names yes, full email addresses no |
| Photos over 25 megapixels (free plan limit) | A clear message in v1 |
| The phase moves above | Yes |

## Confidence

The project's own rating tool marks every page fetched from the web as LOW, even official ones. The levels below are my judgment of the source instead.

| Area | Level | Basis |
|---|---|---|
| Identity's limits | HIGH | Read in the .NET 10 source code |
| Default deny, static files, anti-forgery | HIGH | Microsoft docs, plus experiments |
| Audit and transactions | HIGH | EF Core docs |
| Tests beside features | HIGH | Tested |
| CSP with Vite | MEDIUM to HIGH | Vite and MDN docs. Not tested with this app |
| Refresh rotation | MEDIUM to HIGH | RFC 9700 and Auth0 docs. The grace number is a judgment |
| Time zone behavior | HIGH for .NET, unknown for the host | Tested locally only |
| Outbox that stores the intent | MEDIUM | My own design, built from documented parts |
| Memory figures | LOW | Needs HOST-02 |
| Host behavior | LOW | Not published |

**Not verified:** host idle time, private folder access, user profile, proxy, Windows version, how the host measures 256 MB, Cloudinary's reported page count for PDFs (BULL-02), and exact package versions.

## Sources

All read on 2026-12-22.

**Microsoft**
- Cookie sign-in and `ValidatePrincipal`: https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie
- 401 and 403 for API endpoints in .NET 10: https://learn.microsoft.com/en-us/aspnet/core/security/authentication/api-endpoint-auth
- Default and fallback policies: https://learn.microsoft.com/en-us/aspnet/core/security/authorization/policies
- Static files and authorization: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/static-files
- Anti-forgery: https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery
- Identity API endpoints: https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity-api-authorization
- Identity source, .NET 10 branch (`Rfc6238AuthenticationService`, `EmailTokenProvider`, `AuthenticatorTokenProvider`, `UserStoreBase`, `IdentityUserContext`): https://github.com/dotnet/aspnetcore/tree/release/10.0/src/Identity
- Data Protection setup: https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/overview
- Data Protection defaults: https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/default-settings
- Key encryption at rest: https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/implementation/key-encryption-at-rest
- Background service errors stop the app: https://learn.microsoft.com/en-us/dotnet/core/compatibility/core-libraries/6.0/hosting-exception-handling
- Hosted services: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services
- IIS advanced settings, idle timeout: https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/advanced
- `web.config` and `shutdownTimeLimit`: https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/web-config
- Proxies and forwarded headers: https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer
- Memory and GC: https://learn.microsoft.com/en-us/aspnet/core/performance/memory
- GC settings: https://learn.microsoft.com/en-us/dotnet/core/runtime-config/garbage-collector
- Output caching: https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output
- File uploads: https://learn.microsoft.com/en-us/aspnet/core/mvc/models/file-uploads
- OpenAPI metadata: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/include-metadata
- Time zones and ICU: https://learn.microsoft.com/en-us/dotnet/core/extensions/globalization-icu
- EF Core transactions: https://learn.microsoft.com/en-us/ef/core/saving/transactions
- EF Core `ExecuteUpdate`: https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete
- EF Core interceptors: https://learn.microsoft.com/en-us/ef/core/logging-events-diagnostics/interceptors
- EF Core retries: https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency
- EF Core pooling: https://learn.microsoft.com/en-us/ef/core/performance/advanced-performance-topics
- EF Core applying migrations: https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying
- Web Deploy rules: https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2008-R2-and-2008/dd568992(v=ws.10)
- Offline during Web Deploy: https://learn.microsoft.com/en-us/aspnet/web-forms/overview/deployment/advanced-enterprise-web-deployment/taking-web-applications-offline-with-web-deploy

**Standards and other official docs**
- RFC 9700, section 4.14 (refresh tokens): https://www.rfc-editor.org/rfc/rfc9700
- RFC 6238, section 5.2 (one-time use): https://www.rfc-editor.org/rfc/rfc6238
- Auth0 rotation and leeway: https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-rotation
- OWASP CSRF guide: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- MDN `style-src`: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src
- MDN cookie prefixes: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie
- MDN Web Locks: https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API
- Vite CSP and build options: https://vite.dev/guide/features.html and https://vite.dev/config/build-options.html
- React `<title>`: https://react.dev/reference/react-dom/components/title
- Cloudinary flags: https://cloudinary.com/documentation/transformation_reference
- Cloudinary PDFs: https://cloudinary.com/documentation/paged_and_layered_media
- Cloudinary plan limits: https://cloudinary.com/pricing/compare-plans
- ArchUnitNET: https://www.nuget.org/packages/TngTech.ArchUnitNET
- BannedApiAnalyzers: https://www.nuget.org/packages/Microsoft.CodeAnalysis.BannedApiAnalyzers
- Host plans: https://www.smarterasp.net/hosting_plans

---
*Architecture research for: parish website and admin portal*
*Researched: 2026-12-22*
