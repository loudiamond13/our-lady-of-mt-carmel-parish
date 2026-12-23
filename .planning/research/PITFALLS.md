# Pitfalls Research

*Created: 2026-12-22T21:32:00-06:00 · Updated: 2026-12-22T21:32:00-06:00*

**Domain:** Parish website plus staff admin portal (ASP.NET Core 10, React, SQL Server, shared Windows hosting, public GitHub repo, Philippines)
**Researched:** 2026-12-22
**Confidence:** MEDIUM overall. GitHub, .NET, Identity, Vite and license findings are HIGH: read from official docs, source code or this repo. Host behavior is LOW until support answers. Privacy law is MEDIUM: facts with sources, not legal advice.

**How to read this**

- "Tested" means it was run on 2026-12-22 in a throwaway folder outside this repo.
- "Known practice" means general engineering knowledge with no source fetched for it.
- **PROPOSAL** (X-01 and up) needs the owner's yes. Nothing here changes a ruling by itself.
- Sources are numbered at the end, for example [G2].

---

## 1. Read first: what blocks or contradicts the PRD

| # | Finding | Hits | Confidence |
|---|---|---|---|
| 1 | **The license gate would fail on the starter project, even with D-05.** ESLint 10 brings `minimatch` 11 under BlueOak-1.0.0. `caniuse-lite` is CC-BY-4.0. Neither is on the allowed list or in D-05. | SUP-05, D-05 | HIGH [R1] |
| 2 | **`queue: max` fails two ways.** GitHub rejects it together with `cancel-in-progress: true`. The newest `actionlint` (1.7.12, March 2026) does not know the key and reports an error, and CI-08 requires `actionlint`. | CI-07 note, CI-08 | HIGH [G1] [G2] |
| 3 | **Rollback packages disappear.** On a public repo, artifacts last at most 90 days. Since 2026-10-01 the run and check records expire too. A quiet site would have nothing to roll back to and no proof that a build passed. | DEP-02, DEP-10 | HIGH [G3] |
| 4 | **The merge script would refuse every Dependabot PR.** Those PR bodies have no Definition of Done boxes. A careless script does the opposite and passes a body with no boxes at all. | GATE-03, CI-12 | HIGH (follows from the rules) |
| 5 | **The approved early deploy has no deploy tooling.** S-06 deploys after phase 2, but DEP-01 to DEP-10 sit in phase 10. | D-26, section 14 | HIGH |
| 6 | **AUTH-10 and AUTH-13 conflict as written.** "Reuse ends the family" signs people out when two tabs refresh together, or when a phone loses the reply. A short grace window is needed. | AUTH-10, AUTH-13, NET-03 | HIGH [A1] |
| 7 | **ASP.NET Core Identity's built-in parts break the PRD's rules.** Its email code is accepted for several minutes either way and more than once. It stores recovery codes and the authenticator key as readable text. | AUTH-04, AUTH-05, D-15, section 8.1 | HIGH [N1] |
| 8 | **"Ends when the browser closes" cannot be promised.** Browsers that restore sessions keep session cookies. Only the 12-hour server limit is real. | P-15 | HIGH [W1] |
| 9 | **The planning config does not fit the merge gate.** `branching_strategy` is `none`, so agents would commit on `main`. `search_gitignored` is `false`, so searches skip `design/` without saying so. | GATE, SAFE-03, D-13 | HIGH (read in `.planning/config.json`) |
| 10 | **The lockout lets anyone lock staff out.** Five wrong tries on a known email block that person for 15 minutes, again and again. Parish emails are often printed in bulletins. | P-05, AUTH-06 | HIGH [A2] |

**Good news**

- SQL Server 2025 is offered on every plan, Basic included, according to the host's own pages [H1] [H2].
- The host now lists an Asia data center [H1].
- npm supports a minimum package age, so S-10 can be built [G8].

---

## 2. PRD claims checked

| PRD claim | Result | Notes |
|---|---|---|
| Basic has 256 MB, 1 database, 1 GB SQL space, no scheduled tasks, email included | **Confirmed** | [H1] |
| SQL Server 2025 can be used (API-02) | **Confirmed by the host's pages** | "On all of our hosting plans" [H2]. The edition is not published. Check the version when the database is created |
| .NET 10 is listed on Basic | **Confirmed, patch level unknown** | The support page lists only "10.0" [H3] |
| Email limits and idle timeout are not published | **Confirmed** | No official page found. Ask support |
| SMTP with TLS (MAIL-01) | **Confirmed** | 587 (STARTTLS) and 465 (SSL). Ports 25 and 8889 are **not** encrypted [H4] |
| The trial has no email | **Confirmed** | [H1] [H4] |
| A proxy sits in front of the app (SEC-09) | **Not verified** | Do not assume one. See Pitfall 5 |
| Rulesets need a public repo on Free | **Confirmed** | [G4] |
| Environment secrets and branch limits need a public repo on Free | **Confirmed** | [G4] |
| Dependency review and secret scanning are free on public repos | **Confirmed** | [G4] |
| By default a concurrency group keeps one waiting run | **Confirmed** | [G1] |
| "Set `queue: max`" makes CI-07 true | **Wrong for `ci.yml`** | Not allowed with `cancel-in-progress: true`, and `actionlint` rejects it [G1] [G2] |
| `deploy.yml` needs the same setting | **Not needed** | The default already gives "never two at once, never cancelled" (DEP-08). It only drops an older deploy that is still waiting |
| Schedules turn off after 60 days without activity on public repos | **Confirmed** | GitHub does not define "activity" [G5] |
| A skipped job counts as a pass (CI-04) | **Confirmed** | GitHub says to use `always()` with `needs` [G6] |
| Approval before fork PRs run (REPO-03) | **Confirmed, but not the default** | The default covers first-time contributors only. Choose "all external contributors" [G7] |
| Dependabot security updates skip the cooldown | **Confirmed** | [G9] |
| CODEOWNERS with 0 approvals | **Documentation only** | It blocks nothing (known practice) |
| GATE-01 and GATE-02: "before the repo goes public" | **Outdated** | D-04 makes the repo public from the start |
| MPL and OFL exceptions are enough (section 10.7) | **Wrong** | See item 1 above |
| The SQL client brings Microsoft's own terms | **Confirmed** | `Microsoft.Data.SqlClient.SNI.runtime` ships its own license file and requires acceptance [R2] |
| Cloudinary Free blocks PDF delivery until a setting is on | **Confirmed** | An earlier "blocked" reply can stay cached [C1] |
| 10 MB fits Cloudinary's limits (P-13, P-14) | **Partly** | 10 MB for images and raw files, but images are also capped at **25 megapixels** [C2] |
| NIST does not accept email as a second step | **Confirmed** | SP 800-63B-4, section 3.1.3.1 [A3] |
| 8-character passwords (D-14) | **Allowed by NIST only with a real second step** | A password on its own needs 15 [A3]. The owner has ruled, so this is information only |
| HSTS and free certificates | **Certificates confirmed** | Free Let's Encrypt, renewed by the host [H5]. HSTS is up to the app |

---

## 3. Critical pitfalls

### Pitfall 1: Phase 1 never ends

**What goes wrong:** Phase 1 holds **55 of the 199 requirement IDs** (counted in the PRD), before one screen exists. Weeks go into gates that guard an empty app, and the owner tires of approvals before parishioners get anything.

**Why it happens:** Every gate looks small. Together they need about ten tools, each with a version check, a license check, a 15-day wait and an owner's yes. The starter alone has 219 npm packages.

**How to avoid:**
- **PROPOSAL X-01:** split phase 1 in two. 1a: build, tests, secret scan, license gate, one required check, ruleset. 1b: ZAP, Lighthouse, weekly run, size budgets, merge script tests. Each 1b gate must be on before the first phase that needs it.
- Bring package approvals as one table per phase, not one question per package.
- Give each gate a one-line reason. If nobody can say what it caught, tell the owner.

**Where it usually stalls:**
- waiting for package approvals
- a flaky Lighthouse or end-to-end run
- screens waiting for a UI contract: about 20 have no design (Q-14, plus Pages and Links and the authenticator screens)
- an advisory that turns `main` red overnight
- a merge blocked by a checkbox

**Warning signs:** Phase 1 has more than about eight plans. A week passes with no visible change. Someone suggests lowering a threshold "for now".

**Phase to address:** Roadmap, then 1

---

### Pitfall 2: The first real deploy comes too late

**What goes wrong:** Memory limits, idle stops, folder permissions, email delivery and key storage are all unknown. They surface in phase 10, after sign-in was built on guesses.

**Why it happens:** Deploy work is listed as "Launch". S-06 fixes this but has no requirements behind it.

**How to avoid:**
- **PROPOSAL X-02:** move DEP-01 to DEP-06, DEP-08 and DEP-09 to the end of phase 2. Keep rollback, restore and load tests in phase 10.
- On that first deploy, measure: database version and edition, .NET patch, memory at rest, idle stop time, time to first byte from the Philippines, whether a proxy header arrives, which folders survive a deploy, and whether port 587 works.
- Record the results without server names. The repo is public.

**Warning signs:** Any phase 3 plan that says "assume the host...".

**Phase to address:** 2, repeated in 3 for email

---

### Pitfall 3: The app looks fine in tests but passes 256 MB on the host

**What goes wrong:** The worker is recycled under load. Every visitor waits for a cold start, and in-memory state is lost.

**Why it happens:** ASP.NET Core uses the server garbage collector by default [N2]. It sizes itself to the machine it can see, not to the app pool's limit. **Tested** on an 8-core machine with a tiny web app and 4,000 requests:

| Setting | Private memory |
|---|---|
| Server collector, .NET 10 defaults | 44 MB |
| Server collector, adaptive mode off | 85 MB |
| Workstation collector | 25 MB |

In every case .NET believed it had the machine's full 32 GB. A shared server has more cores, and EF Core adds a lot on top. Treat these numbers as a comparison, not a forecast.

**How to avoid:**
- Set `ServerGarbageCollection` to `false`. Consider a heap hard limit too, so .NET cleans up before the host steps in [N3].
- **Never decode images in the app.** A 50-megapixel photo needs about 200 MB as raw pixels. Let Cloudinary resize. ImageSharp's current license is also outside the allowed list (known practice: check before use).
- Stream uploads. Page every list. Put a size limit on every cache.
- Measure in CI with a memory cap, and again on the real host.

**Warning signs:** Memory climbs with each upload. The app restarts with no deploy. Sessions or rate limits reset by themselves.

**Phase to address:** 1 (collector setting), 2 (first real measurement), 5 (uploads), 10 (load test)

---

### Pitfall 4: Work held in memory vanishes when the app sleeps

**What goes wrong:** A sign-in code sits in an in-memory queue, the app is recycled, and the email is never sent. "5 emails an hour" resets on every restart.

**Why it happens:** MAIL-03 says sending must not block the request, so people reach for a background queue in memory. ASP.NET Core's rate limiter also keeps its counters in memory [N4]. Shared hosts stop idle apps: the IIS default is 20 minutes, and this host's value is unknown.

**How to avoid:**
- Save each email to a database table in the same transaction as the code, then send at once in the background. On startup, pick up unsent ones. Drop any whose code has expired.
- The table must not hold the readable code (AUTH-05). Encrypt it with Data Protection and clear it after sending, or cancel the code and ask the user to request a new one.
- Keep P-05 and P-07 counters in the database. In-memory limits suit P-06 only.
- During a recycle two copies of the app can overlap for a moment. The daily job and the sender must be safe to run twice.

**Warning signs:** "The email never came" with no error in the log. Tests that never restart the app.

**Phase to address:** 3

---

### Pitfall 5: Trusting an address header that nobody checked

**What goes wrong:** Either every visitor shares one address, so one attacker blocks everybody, or the app believes a header anyone can fake, so rate limits do nothing.

**Why it happens:** SEC-09 assumes a proxy. No page from the host mentions one. If IIS runs the app in its own process with no proxy in front, the address is already right and forwarded headers should stay **off** [N5].

**How to avoid:**
- On the first deploy, have an owner-only check show the connection address and any `X-Forwarded-For` header. Remove it afterward.
- No header: leave the middleware off. Header present: get the proxy's address range from support and trust only that.
- Never use `ASPNETCORE_FORWARDEDHEADERS_ENABLED`. Microsoft warns it does not limit who is trusted [N5].
- Many Philippine mobile users share one public address (known practice). Set P-06 by address and by account, or one parish office could block itself.

**Warning signs:** All audit rows show the same address. An address in the log starts with `10.` or `192.168.`.

**Phase to address:** 2 (measure), 3 (configure and test with a faked header)

---

### Pitfall 6: Sign-in uses Identity's ready-made parts

**What goes wrong:** The app passes its own tests but breaks the PRD.

| Built-in behavior (read in the .NET 10 source) [N1] | Breaks |
|---|---|
| The email code is calculated, not random. It works in 3-minute steps, two steps either way, and can be used again | AUTH-03, AUTH-04 |
| The authenticator accepts codes two steps either way and does not remember used ones. NIST says a code is accepted only once [A3] | D-15 |
| Recovery codes are stored as readable text joined by `;` | "Hashes only", section 8.1 |
| The authenticator key is stored as readable text | A leaked backup gives away the second step |
| An unknown email returns at once, without hashing a password | AUTH-08: a clear time difference |
| Sessions are re-checked every 30 minutes by default | ROLE-12, ACCT-08 |

**How to avoid:**
- Keep Identity for users, password hashing and lockout data. Write the code, recovery code and session parts yourself, with tests first.
- Hash recovery codes. Encrypt the authenticator key with Data Protection. Save the last used time step and refuse repeats.
- For an unknown email, verify against a fixed dummy hash, then give the same reply. Never return "locked out" to someone who has not proved the password.
- "Forgot password" must queue its work, then reply. If it sends email inside the request, timing gives the answer away.
- Compare average times in a test with a wide margin, not exact milliseconds. Otherwise the test becomes flaky.

**Warning signs:** A call to `GenerateTwoFactorTokenAsync(user, "Email")`. A reply that says "account locked".

**Phase to address:** 3

---

### Pitfall 7: Token refresh signs staff out at random

**What goes wrong:** Two tabs, or a lost reply on a weak mobile signal, send the old token. The server sees theft and ends the session.

**Why it happens:** AUTH-10 is strict. Auth0 has the same design and offers a "reuse interval" for exactly this case [A1].

**How to avoid:**
- Allow the **previous** token for a short time, such as 30 seconds. After that, reuse ends the family.
- In the browser, let one tab refresh at a time and share the result.
- Test: two refreshes at once, a reply dropped after the server has rotated, and a refresh while the site is offline for a deploy.
- **PROPOSAL X-03:** replace the access and refresh pair with **one server-side session** in a locked cookie, checked in the database on every request. ROLE-12 and ACCT-08 already need a database check per request, so a short-lived token saves nothing. This removes AUTH-10, AUTH-13 and NET-03 as risks. It changes AUTH-10 and part of D-18, so only the owner can decide.

**Warning signs:** "It logged me out again." Family-reuse entries in the audit log with no attack.

**Phase to address:** 3 (decide X-03 before planning it)

---

### Pitfall 8: The only IT Admin gets locked out

**What goes wrong:** The phone is lost and the recovery codes are gone. Nobody else may touch an IT Admin account (ROLE-07), and ROLE-10 protects the last one. The parish loses control of its site.

A second route: anyone who knows the email makes five bad tries every 15 minutes.

**How to avoid:**
- Require two IT Admin accounts with separate authenticators before launch, or a written break-glass step that needs host access. ACCT-09's one-time setup can serve, if it leaves an audit entry and ends all sessions.
- Do not offer the emailed code as a way around the authenticator for IT Admins. That would undo D-15.
- Show recovery codes once, require confirmation that they were saved, and warn when few remain.
- **PROPOSAL X-04:** let a browser that has signed in before keep trying while strangers are locked out (a "trusted device" cookie). OWASP warns that lockout can be used to block people and suggests a way in through "forgot password" [A2]. This changes how P-05 works.
- A password reset should clear the lockout. Identity does not do that by itself (known practice: cover it with a test).

**Warning signs:** One IT Admin row in the users table at launch.

**Phase to address:** 3 (design), 4 (rules), 10 (drill it once)

---

### Pitfall 9: Sign-in emails go to spam, or to nobody

**What goes wrong:** Codes arrive late, land in spam, or vanish for addresses on the parish's own domain.

**Why it happens:**
- A shared mail server's reputation depends on its other customers.
- The host's mail software treats your domain as local. If parish mailboxes live elsewhere, such as Google, mail to them can stop on the host's server unless the domain is set to "External (use MX record)" [E1].
- Two SPF records make both invalid. DMARC needs SPF or DKIM to match the domain in "From", not just pass.
- `mail.yourdomain` may not match the certificate. For encrypted ports the host says to use the server name in its control panel [H4].

**How to avoid:**
- Ask the owner now: do staff mailboxes on this domain exist anywhere else?
- One SPF record that merges all senders. DKIM turned on in the mail panel [H6]. DMARC at `p=none` first, tightened later.
- Use 587 with STARTTLS **required**, not "if available".
- Send from an address that exists, on the same domain. Keep the message short, with no images.
- Test delivery to Gmail, Yahoo and Outlook from the real host in phase 3. Read "Show original" for SPF, DKIM and DMARC passes.
- Gmail asks every sender for SPF or DKIM plus TLS. DMARC is required from about 5,000 messages a day [E2]. Set all three anyway.
- The authenticator (D-15) is the real fallback. Suggest it to every staff member, not only IT Admins.

**Warning signs:** `spf=softfail` or `dkim=none` in a received message. Codes that take longer than 60 seconds.

**Phase to address:** DNS facts before 3, live test in 3

---

### Pitfall 10: One-time links are used up before the person clicks

**What goes wrong:** Mail security scanners open every link. A link that works on open is spent, and the invited volunteer sees "expired". This is widely reported [E3].

**How to avoid:**
- Opening the link changes nothing. The token is used only when the form is submitted.
- Put the token after `#` in the address, so it stays out of server logs and referrer headers. Remove it from the address bar once read.
- The page always offers "Ask for a new link".

**Warning signs:** Invitations fail only for people on Outlook or company mail.

**Phase to address:** 3 (reset), 4 (invitations)

---

### Pitfall 11: "Today" is wrong between midnight and 8 AM

**What goes wrong:** The site shows yesterday's Mass during the hours that matter most: Simbang Gabi and early Sunday Mass.

**Why it happens:** Manila is 8 hours ahead of UTC. **Tested** for 4:30 AM on December 24 in Manila:

| Code | Result |
|---|---|
| `date.toISOString().slice(0, 10)` | `2026-12-23` in every browser. Wrong |
| `new Date("2026-12-24")` shown on a computer in the US | December **23**. Wrong |
| The same code on a computer in Manila | December 24. Right, so testers there never see the bug |

On the server, `DateTime.Now` follows the host's clock, which is probably not Manila.

**How to avoid:**
- Dates travel as plain `YYYY-MM-DD` text, stored as `DateOnly` and `TimeOnly`. Never pass a date-only value to `new Date()`.
- One server function answers "what is today in the parish". The API sends that date to the page. A lint rule and an analyzer ban `DateTime.Now`, `DateTime.Today` and `toISOString().slice`.
- A notice shows while `today <= endDate`. No times, no "end of day" sums.
- Keep `Asia/Manila` as the zone name. **Tested on Windows with .NET 10:** it works by default but throws `TimeZoneNotFoundException` when `InvariantGlobalization` is on. People turn that on to save memory, and Pitfall 3 will tempt them. Add a startup test.
- Run date tests under three zones: `Asia/Manila`, `America/Chicago` and UTC. Fix the clock at 00:30, 04:30, 07:59, 08:00 and 23:59 Manila time.
- A page left open overnight must update "Today". So must any cached reply.

**Warning signs:** A date test that passes in the afternoon and fails at night. Any `new Date(` near a date from the API.

**Phase to address:** 1 (shared clock and lint rule), 6 (full tests), 7 (notice dates)

---

### Pitfall 12: The special-date model cannot express the real calendar

**What goes wrong:** People arrive for a Mass that is not happening.

**Why it happens:** D-10 gives each special **date** a "replaces regular times" choice, but the PRD's data model stores special **entries**. Gaps to settle before coding:

| Case | Problem |
|---|---|
| Christmas Day has three Masses | If the choice sits on each entry, two can say "replace" and one "add". It belongs to the date |
| A day with no Mass, such as Good Friday | "Replace" with zero entries must be allowed, and the page must say so |
| A hidden entry on a "replace" date | Does the date still hide the regular times? |
| Midnight Mass | 12:00 AM belongs to December 25, but people look under December 24 |
| Overnight adoration | The end time is earlier than the start time |
| Simbang Gabi | Nine days in a row. Entering nine rows by hand invites mistakes |
| "First week only" with several days | D-11 means the first time each weekday occurs, so days 1 to 7, not "the first calendar week" |
| "Needs attention: missing holy day times" (ADM-04) | Needs a list of holy days. The US list is wrong for the Philippines, and some dates move each year |

**How to avoid:**
- **PROPOSAL X-05:** store a "special date" record (date, name, replaces or adds, optional public note) with its times under it.
- Ask the parish office for its holy day list, including the July 16 parish feast and Holy Week. Public sources disagree on details, so do not take a list from the web.
- Write the rules as a table of examples the owner approves, then turn the table into tests.

**Warning signs:** A `replaces` field on the entry table. A test suite with no Good Friday.

**Phase to address:** 6 (owner decisions during its discussion step). ADM-04 in 9 depends on it

---

### Pitfall 13: Public logs, artifacts and planning files reveal too much

**What goes wrong:** No secret enters git, yet the server name, site name or an unfixed hole is public.

**Why it happens:** The repo is public (D-04), so Actions logs and artifacts can be read by anyone with a GitHub account. GitHub hides only the values it was given as secrets. Web Deploy prints server names and paths. SEC-01 and SEC-02 write down weaknesses, and D-13 publishes them.

**How to avoid:**
- Store the server name, site name and user as **secrets**, not variables, so GitHub masks them. Keep Web Deploy output quiet and check the first log by eye.
- The deploy package holds no settings with real values. The live connection string stays on the host.
- **PROPOSAL X-06:** unfixed security findings go in a private GitHub security advisory. The public phase record says only "1 open finding, tracked privately" until it is fixed.
- Playwright traces and ZAP reports use fake data only.
- The ZAP action opens a public GitHub issue by default. Set `allow_issue_writing: false` [G10].

**Warning signs:** A host name in any log. A `SECURITY.md` or threat model that lists "not yet fixed".

**Phase to address:** 1 (rules), 2 (first deploy log), every security review

---

### Pitfall 14: Design values are guessed because the design is missing

**What goes wrong:** An agent in a worktree or CI finds no `design/` folder and invents a color or a sentence. Or it searches, gets no results, and concludes "not specified".

**Why it happens:** `design/` is ignored by git (D-13). Search tools skip ignored files, and `search_gitignored` is `false`.

**How to avoid:**
- Before phase 2, commit one design contract with every token, size, label and layout rule. Copy from the approved source and apply D-07, D-09 and D-21.
- Each UI contract is complete on its own. "See the design HTML" is a defect.
- Agents open design files by full path. They never rely on a search there.
- Commit reference screenshots only if the owner agrees that the images may be public (**PROPOSAL X-07**).
- Store a checksum of the design files in the contract, so a later design change is noticed.
- CI tests compare against the committed tokens, never against `design/`.

**Warning signs:** "Mount Carmel" in new code (D-21 says "Mt."). A US "State and ZIP" label (D-09). The old input border `#8D9AB8` (D-07).

**Phase to address:** 2, and the start of every phase with screens

---

### Pitfall 15: Tests change to fit the code

**What goes wrong:** Coverage reaches 90% with tests that run lines but check nothing. A failing test is loosened. A threshold drops by two points "temporarily".

**Why it happens:** AI agents and tired people both aim for green. Coverage counts lines run, not behavior checked.

**How to avoid:**
- Keep the failing-test commit separate, so the red step is visible in history.
- CI flags any PR that lowers a threshold, deletes or skips a test, or adds an exclusion. The owner sees that list.
- Verification reads assertions, not percentages, for the parts that matter: permissions, dates, sessions and special dates.
- **PROPOSAL X-08:** run mutation testing weekly on those four areas only. It changes the code on purpose and checks that a test fails. It needs a package review.
- Exclude generated migrations by name, once, with a reason.

**Warning signs:** Tests with no assertion or only "not null". A test edited in the same commit as the code it guards.

**Phase to address:** 1 (guard), every phase

---

## 4. Moderate pitfalls

| Pitfall | What goes wrong | Prevention | Phase |
|---|---|---|---|
| **License gate surprises** | The gate fails on `minimatch`, `caniuse-lite` and the per-platform `lightningcss-*` packages. `zigpty` has no license field: it comes with `@vitejs/devtools` | **PROPOSAL X-09:** approve BlueOak-1.0.0 (permissive) for `minimatch`, and `caniuse-lite` by name, both build only. Extend the D-05 `lightningcss` exception to its platform packages. Remove the devtools packages | 1 |
| **Scanner too new** | betterleaks 2.0.3 came out on 2026-12-16 and passes 15 days on 2026-12-31. Version 1.10.1 (2026-11-12) passes now [G11] | Choose at the package check. Pin the version and checksum | 1 |
| **Stale "pass" on a PR** | A draft gets a fast-mode pass. When it becomes ready, the same commit still shows green until the full run starts | In fast mode `gate result` must not report success. The script checks that the run used full mode | 1 |
| **Merge script race** | `main` moves, or a new commit lands, between the check and the merge | `gh pr merge --squash --match-head-commit <sha>`, plus the ruleset's "up to date" rule. Keep the bypass list empty. Never use `--admin` | 1 |
| **Passing checks grow old** | A required check must have passed within the last 7 days [G6] | Re-run before merging an older PR | 1 |
| **Fork PR risks** | `pull_request_target` always runs, with access to secrets, whatever the approval setting [G7] | Never use it. Let `zizmor` fail on it. Set the required check's expected source to GitHub Actions | 1 |
| **Artifact with a borrowed name** | A fork PR can upload an artifact named like a real build | `deploy.yml` finds the build by run: workflow `ci.yml`, event `push`, branch `main`, matching commit, success. Never by name alone | 2 |
| **Migration script fails halfway** | "Idempotent" EF scripts have failed when a later migration removed or renamed a column [N6]. `sqlcmd` can also run with a setting that breaks filtered indexes, such as "one current bulletin" (known practice) | CI runs the script twice, on an empty database and on the previous release's database. Use `sqlcmd -I`. Back up first | 1, 10 |
| **CI database is stronger than production** | The default container runs a developer edition with every Enterprise feature. The host's edition is unknown | SQL Server 2025 has a separate Standard Developer edition [N7]. Use it once the exact container setting is confirmed (**not verified**) | 1 |
| **JSON columns** | EF Core 10 uses the new `json` column type at compatibility level 170 [N8]. An older host database refuses it | Set the level explicitly to match the host | 1 |
| **Audit entries skipped** | `ExecuteUpdate` and `ExecuteDelete` bypass save hooks and version checks (known practice). An audit log built on a save hook misses them | Audited features save through one path. An architecture test bans bulk calls outside the cleanup job | 4 |
| **Data Protection keys lost** | Each deploy or recycle signs everyone out, and encrypted values cannot be read again. If no storage is available, keys live only in memory [N9] | Set the storage place and app name explicitly: the database, or a folder outside the site. Choosing your own place turns off automatic key encryption [N9], so protect the keys and treat backups as secret | 3, checked in the first deploy after it |
| **Web Deploy deletes files** | A sync removes keys, logs or uploads that are not in the package | Use skip rules and "do not delete extra files". Keep nothing valuable in the site folder. Test by placing a marker file | 2 |
| **Locked files** | The deploy fails because the app still holds its files | `app_offline.htm` first, wait, then retry. Always bring the site back, even when the deploy fails. The offline page must work without scripts | 2 |
| **Open tabs break after a deploy** | Old page parts are gone, so the next click fails. The fallback returns HTML for a missing script | Never fall back for `/assets` or `/api`. Serve `index.html` with `no-cache`. Handle Vite's `vite:preloadError` by reloading once [N10] | 2 |
| **Missing pages return 200** | The single-page fallback answers "OK" for any address | The server knows the public routes, through S-07, and returns 404 | 2, 7 |
| **Certificate and HSTS scope** | `includeSubDomains` can break webmail or other subdomains with no certificate | Start with a short HSTS time on the main host only. Ask before adding subdomains or preload | 2, 10 |
| **Lighthouse flakiness** | Google's own guide says scores change with no code change [L1]. A hard 90 on one run blocks good PRs | Take the median of 5 runs. Block on fixed values (bundle size, layout shift, accessibility) and treat performance as a trend, or accept re-runs. **PROPOSAL X-10** if P-11 should block only on the median | 1 |
| **Lighthouse measures the wrong thing** | CI tests a warm local server. Visitors get a sleeping app far away | Also measure the real site from the Philippines after each deploy | 2, 10 |
| **axe passes, people fail** | Automated tools find about 57% of issues by Deque's count and 30% to 40% by UK government guidance [L2] | Keep A11Y-05. Turn on the `wcag22aa` rules. Treat "needs review" results as failures. Test contrast in Playwright, since a simulated browser cannot see color | 2 on |
| **Hidden focus** | The phone's fixed bottom bar covers the focused control: WCAG 2.2, 2.4.11 | Add scroll padding equal to the bar's height, and a Playwright test | 2 |
| **Code entry blocks paste** | WCAG 2.2, 3.3.8 | One field with `autocomplete="one-time-code"` and paste allowed. Not six boxes | 3 |

---

## 5. Integration gotchas

| Integration | Common mistake | Correct approach |
|---|---|---|
| **Cloudinary photos** | Checking only 10 MB. Many phones take 48-megapixel photos, over the 25-megapixel cap [C2] | Read the width and height from the file header. Shrink large photos in the browser before upload. Explain the limit in plain words |
| **Cloudinary photo location data** | Relying on resized copies being clean. The stored original may still hold the GPS position | Clean the photo on the way in, then test by downloading the **original** |
| **Cloudinary replacing files** | Overwriting the same name. Copies can stay cached for up to 30 days [C3] | Give every upload a new name, save it, and delete the old one later. The page then shows the new file at once |
| **Cloudinary PDF download** | `<a download>`. Browsers ignore it for files on another site [W2] | Use Cloudinary's `fl_attachment` flag in the address |
| **Cloudinary PDF delivery** | Turning the setting on after the first test. The "blocked" reply can be cached [C1] | Turn it on before the first upload |
| **Cloudinary free allowance** | Too many image sizes. 25 credits a month [C4]. 1 credit is 1,000 changes, 1 GB stored or 1 GB delivered [C5]. Each browser format counts as another change [C6] | Use 4 or 5 fixed widths. Compress PDFs. Example: 1,000 downloads of a 5 MB bulletin use about 5 credits |
| **Cloudinary over the limit** | Assuming nothing happens. After repeated warnings the account can be **disabled** [C5]. Every photo and PDF would stop | Send warnings to a mailbox people read. Show usage in the maintenance check. Keep original PDFs elsewhere too |
| **Cloudinary uploads** | Browser upload with an open preset | The server signs each upload, or sends it. Direct upload also needs `connect-src https://api.cloudinary.com`. Avoid the ready-made upload widget with a strict CSP |
| **Content Security Policy** | Testing it in development. Vite's development page uses inline scripts, and builds turn small files into `data:` addresses [N10] | Test the **production build** in Playwright and fail on any violation. Set `build.assetsInlineLimit: 0` |
| **Rich text editor** | Tiptap adds a `<style>` tag by default (`injectCSS: true`) [N11]. The CSP blocks it | Set `injectCSS: false` and move those rules into Tailwind's entry file, or choose an editor that adds none. Clean pasted Word text on the server too |
| **Server-written page details (S-07)** | An inline script or style slips into the HTML | Only `<title>` and `<meta>`, always encoded. Titles come from staff input |
| **GitHub schedule** | Running on the hour, when delays and dropped runs are most likely [G5] | Choose an odd minute. Allow a slow first reply and retry. Keep S-08. Turning the schedule back on is a written owner step |
| **Dependabot** | Ignoring major versions for good | A yearly owner check of skipped majors |

---

## 6. Philippine Data Privacy Act (RA 10173): facts for a small parish

**This is not legal advice.** The regulator's site refused my tool, so the law was read on Lawphil and the rest comes from law-firm pages. Ask the diocese or a lawyer to confirm.

| Fact | Source | What it touches here |
|---|---|---|
| **Religious affiliation and health are "sensitive personal information"** (Sec. 3(l)) | [P1] | A sick person's name on a parish site can show both |
| Processing sensitive information is prohibited unless an exception applies. One is specific consent given beforehand (Sec. 13(a)). Another covers noncommercial organizations handling their own members' data, with consent and no sharing with third parties (Sec. 13(d)) | [P1] | A public web page goes beyond "members only". Consent is the safer reading |
| The organization stays responsible for data handed to others, in the country or abroad (Sec. 21) | [P1] | The host, Cloudinary and the mail server. I found no rule that data must stay in the Philippines, but this was not checked fully |
| It must name one or more people accountable for compliance, and say who on request (Sec. 21) | [P1] | The parish must choose someone. The app can show a contact on the Privacy page |
| Registration is required with 250 or more employees, sensitive data on 1,000 or more people, or processing likely to pose a risk. Others file a sworn declaration instead | [P2] | A few staff accounts are far below this. The parish's **paper and office records** may not be |
| Serious breaches must be reported to the regulator and the people affected, within 72 hours | [P3], timing from secondary sources | Needs a written plan and a way to find who was affected |
| A new circular on privacy impact assessments is dated 2026-11-24 | [P4], summary only, not read in full | Ask whether a small parish must do one |

**What goes wrong in practice**

1. **Names in notices.** The design's own sample says "Please pray for the sick of our parish". Staff will type names. **PROPOSAL X-11:** show a short reminder in the notice and news editors: "Do you have permission to publish these names?"
2. **Bulletin PDFs.** Names of the sick, Mass intentions, donors and children sit inside the PDF, where the app cannot see them. They stay in the public archive and in search engines. Decide how long past bulletins stay public.
3. **Photos of children.** Altar servers and First Communion. The office needs consent.
4. **"Deleted" is not gone.** Cached copies remain for up to 30 days. Removal must also clear Cloudinary's cache.
5. **The audit log is personal data.** It names staff and what they did. D-23's 2-year limit helps. Store addresses only if needed. Never copy notice text into the log, or a removed name lives on for 2 years.
6. **The Privacy page.** It must match reality: what is kept, where, for how long and who to contact. Agents must not invent it. The parish approves the text.

**Phase to address:** 3 (staff data), 4 (audit content), 5 (Privacy page), 7 and 8 (names), 10 (breach plan)

---

## 7. Hosting distance

- No direct Manila measurement was found. Singapore to Los Angeles takes about 168 ms there and back, and Singapore to Frankfurt about 152 ms [H7]. Expect Manila to be similar or slower. This is an estimate.
- A new secure connection needs about three trips, so roughly half a second passes before any content, plus the app's wake-up time.
- **Ask the owner:** which data center is the account in, and can it move to Asia? Moving before launch is easy. Moving later is not. Whether Basic can use Asia is **not verified**.
- Reduce trips: one API call for the home page, compressed replies, long caching for named assets, photos from Cloudinary's network.

**Phase to address:** 1 (ask), 2 (measure)

---

## 8. Technical debt patterns

| Shortcut | Immediate benefit | Long-term cost | When acceptable |
|---|---|---|---|
| Keeping sessions, limits or the email queue in memory | Less code | Lost at every idle stop | Never, except the P-06 limiter |
| Access rules by role name | Quick | Breaks custom roles (ROLE-02) | Only the IT Admin guard in ROLE-07 |
| Mocking the database in tests | Fast tests | Misses real SQL behavior | Pure logic only |
| Adding a CSP exception to make a library work | The page works | The policy slowly means nothing | Only with the owner's yes, by name |
| Turning off a flaky test | Green build | The flake was often real | Only with a recorded issue and an end date |
| Hiding expired notices in the daily job | Simple query | Old notices when the job stops | Never (OPS-03) |

## 9. Performance traps

At parish scale the limits are the host's memory and the distance, not traffic.

| Trap | Symptoms | Prevention | When it breaks |
|---|---|---|---|
| First visit after a quiet hour | 5 to 15 blank seconds (estimate) | Send real HTML with the title and main text first. Ask support about idle time. Do not keep the app awake with pings unless the host allows it | Every morning |
| Christmas and Holy Week | Everyone looks at once on phones | Cache public replies for a short time and clear them on save. The plan allows 200 connections [H1] | A few hundred visitors at once |
| Home page makes many small calls | Slow on mobile | One combined call | At once, because of distance |
| Audit log growth in 1 GB | Slow lists, full database | Paging, an index on date, short entries | Years away, if entries stay small |

## 10. Security mistakes

| Mistake | Risk | Prevention |
|---|---|---|
| Emailed code hashed without a server key | One million guesses is instant | S-04, approved. Keep the key outside the database |
| A role edit that raises one's own power | A Parish Admin gains more access | Check D-20 on the server for role changes, invitations **and** role edits |
| Resending an invitation to an IT Admin | Bypasses ROLE-07 | Cover every user endpoint in the ROLE-09 table |
| Same email in different letter case | Two accounts, or a "taken" message | Use Identity's normalized email. Email change always gives the same reply |
| Maintenance key in the address | Appears in logs | Send it in a header (OPS-02) |
| Draft photos | Public to anyone with the address | Accept with long random names, or upload on publish. Ask the owner |

## 11. UX pitfalls

| Pitfall | User impact | Better approach |
|---|---|---|
| "Session expired" while writing a news post | Lost work, lost trust | Keep the text, ask to sign in again on the same page, then save |
| Next Mass hides a Mass that began 5 minutes ago | Late arrivals think there is none | Ask the owner how long to show "Started at 5:30 PM" |
| A "replaces regular times" switch with no preview | A whole day vanishes by mistake | Show the resulting day before saving |
| Error text with technical words | Volunteers stop using the portal | Plain sentences, tested with one real staff member |
| Times without AM or PM | A wrong arrival | Always show AM or PM (design spec) |

---

## 12. "Looks done but isn't" checklist

- [ ] **Sign-in:** restart the app between password and code. Does it still work?
- [ ] **Sign-in:** open the reset link twice before submitting. Does it still work?
- [ ] **Deploy:** are you still signed in afterward? (AUTH-14)
- [ ] **Deploy:** an old tab still opens the next page
- [ ] **Role change:** it applies on the very next request, not 30 minutes later
- [ ] **Hidden Mass times:** missing from the API reply, the page source and the counts
- [ ] **Bulletin replaced:** the public link gives the new file within a minute
- [ ] **Photo location:** gone from the original, not only from the resized copy
- [ ] **Merge script:** refuses a PR body with no checkboxes
- [ ] **`gate result`:** fails when the main job is cancelled, not only when it fails
- [ ] **CSP:** present on `index.html`, error pages and API replies
- [ ] **Backup:** restored once into a scratch database, not only downloaded
- [ ] **Rollback:** done with a package older than the newest one

## 13. Recovery strategies

| Pitfall | Recovery cost | Recovery steps |
|---|---|---|
| IT Admin locked out | HIGH without a plan, LOW with one | The written break-glass step. Then new authenticator, new codes, end all sessions |
| Secret in public git | HIGH | Change the secret first. Cleaning history does not recall copies |
| Lost Data Protection keys | MEDIUM | Everyone signs in again. Encrypted authenticator keys must be set up again |
| Cloudinary account disabled | MEDIUM | Wait for the 30-day window or upgrade, with the owner's decision. Serve PDFs from the kept originals |
| Bad migration | HIGH | Stop, restore the backup, redeploy the earlier package |
| Names published without consent | MEDIUM | Unpublish, replace the PDF, clear the cache, note who asked and when |
| Schedule turned off by GitHub | LOW | Turn the workflow back on and run it once |

---

## 14. Pitfall-to-phase mapping

| Pitfall | Phase | How to verify |
|---|---|---|
| 1. Phase 1 never ends | Roadmap, 1 | A visible page exists within the first two phases |
| 2. Late first deploy | 2 | The empty app answers `/health` on the real host |
| 3. Memory | 1, 2, 5, 10 | Under 200 MB in a load test on the host |
| 4. Lost in-memory work | 3 | A test restarts the app with an email waiting |
| 5. Visitor address | 2, 3 | A faked header does not change the limit |
| 6. Identity's defaults | 3 | A used code is refused. No readable codes in the database |
| 7. Refresh race | 3 | Parallel and dropped-reply tests pass |
| 8. Only IT Admin locked out | 3, 4, 10 | Break-glass drill recorded |
| 9. Email delivery | 3 | SPF, DKIM and DMARC pass at three providers |
| 10. Links used by scanners | 3, 4 | Opening a link does not spend it |
| 11. Wrong "today" | 1, 6, 7 | Tests pass in three zones at five clock times |
| 12. Special dates | 6 | The owner-approved example table passes |
| 13. Public leaks | 1, 2, all | The first deploy log shows only masked values |
| 14. Missing design | 2, all with screens | A fresh clone builds and tests with no `design/` |
| 15. Tests bent to fit | 1, all | CI flags lowered thresholds and removed tests |
| Privacy | 3, 4, 5, 7, 8, 10 | Privacy text approved by the parish |

**Ordering notes for the roadmap**

- AUDIT-01 records sign-ins, but the audit log arrives in phase 4 and sign-in in phase 3. Build the audit table and writer in 3, and its screen in 4.
- ROLE-08 (default-deny) is needed as soon as the first endpoint exists, so move it to phase 1 or 3.
- The CSP starts in phase 1, but the editor that tests it arrives in phase 7. Try the editor under the CSP early.

---

## 15. Proposals waiting for the owner

| ID | Proposal | Changes |
|---|---|---|
| X-01 | Split phase 1 into "core gates" and "extra gates" | Section 14 |
| X-02 | Move most deploy requirements to the end of phase 2 | Section 14. Needed for S-06 |
| X-03 | One server-side session instead of rotating tokens. If no: add a 30-second grace window | AUTH-10, part of D-18 |
| X-04 | Known devices are not blocked by strangers' wrong tries | How P-05 works |
| X-05 | A "special date" record that owns the "replaces" choice | Data model, fits D-10 |
| X-06 | Unfixed security findings stay in private advisories | SEC-01, SEC-02, D-13 |
| X-07 | Commit reference screenshots of the design | D-13 |
| X-08 | Weekly mutation tests on permissions, dates, sessions and special dates | New tool |
| X-09 | License exceptions for `minimatch`, `caniuse-lite` and the `lightningcss` platform packages | D-05 |
| X-10 | Lighthouse performance blocks only on a median of 5 runs | How P-11 works |
| X-11 | A consent reminder in the notice, news and bulletin editors | New UI text |
| X-12 | Keep the last few deploy packages longer than 90 days, for example as GitHub Release files. They would be public | DEP-10 |
| X-13 | Let the merge script handle Dependabot PRs: the owner adds the checklist, or a shorter list applies | GATE-03 |
| X-14 | Set the planning tool to use a branch per phase | `.planning/config.json` |

## 16. Questions for host support and the owner

**Host support**
1. Which edition of SQL Server 2025 is on Basic?
2. Which exact .NET 10 patch is installed, and how soon are updates applied?
3. What is the idle timeout, and is there a daily recycle?
4. What are the hourly and daily email limits?
5. Is there a proxy or load balancer, and what is its address range?
6. Can the app write to a folder outside the site folder that Web Deploy does not touch?
7. Is 256 MB measured as private memory, and what happens at the limit?
8. Is the Asia data center open to Basic, and can an account move?

**Owner**
1. Do any parish mailboxes on this domain live outside this host?
2. Who can be the second IT Admin?
3. Who in the parish is accountable for privacy?

## 17. What could not be checked

- The host's idle timeout, email limits, proxy, memory rule and data center choice for Basic
- Official regulator pages (access refused) and the full text of the November 2026 circular
- The exact container setting for SQL Server's Standard Developer edition
- Whether Dependabot always updates NuGet lock files when versions are central
- Artifact storage limits for public repos on Free
- A direct speed measurement from Manila

---

## Sources

Read on 2026-12-22 unless noted. "Summary" means only a search or tool summary was read.

**GitHub**
- [G1] Concurrency: https://github.com/github/docs/blob/main/data/reusables/actions/actions-group-concurrency.md and the changelog of 2026-05-07: https://blog.github.com/changelog/2026-05-07-github-actions-concurrency-groups-now-allow-larger-queues/
- [G2] actionlint 1.7.12 (2026-03-30) rejects `queue`: https://github.com/rhysd/actionlint/issues/657 (2026-05-11, open), https://github.com/rhysd/actionlint/pull/654 (open)
- [G3] Retention: https://github.com/github/docs/blob/main/data/reusables/actions/about-artifact-log-retention.md
- [G4] Plan limits: https://github.com/github/docs/tree/main/data/reusables/gated-features (`repo-rules`, `environments`, `dependency-review`, `secret-scanning`)
- [G5] Schedules: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- [G6] Required checks: https://github.com/github/docs/blob/main/content/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks.md
- [G7] Fork approval: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository
- [G8] npm `min-release-age`: https://github.com/npm/cli/blob/latest/workspaces/config/lib/definitions/definitions.js
- [G9] Dependabot options: https://github.com/github/docs/blob/main/content/code-security/reference/supply-chain-security/dependabot-options-reference.md
- [G10] ZAP baseline action: https://github.com/zaproxy/action-baseline
- [G11] betterleaks releases: https://github.com/betterleaks/betterleaks/releases

**This repo and package registries**
- [R1] `olmcp.client/package-lock.json`: 219 packages. Not on the allowed list: 12 MPL-2.0, 2 BlueOak-1.0.0, 1 CC-BY-4.0, 1 with no license
- [R2] NuGet package file of `Microsoft.Data.SqlClient.SNI.runtime`: https://www.nuget.org/packages/Microsoft.Data.SqlClient.SNI.runtime

**Host**
- [H1] Plans: https://www.smarterasp.net/hosting_plans
- [H2] SQL Server 2025: https://www.smarterasp.net/sql_2025_hosting
- [H3] .NET versions: https://www.smarterasp.net/support/kb/a1986/supported-versions-of-_net-core.aspx
- [H4] SMTP ports: https://www.smarterasp.net/support/kb/a2272/how-to-send-smtp-email-using-mailkit.aspx
- [H5] Let's Encrypt: https://www.smarterasp.net/support/kb/a1885/do-you-support-lets-encrypt-free-ssl-tls-certificates-in-shared-hosting.aspx
- [H6] DKIM, written for an older mail version: https://www.smarterasp.net/support/kb/a1781/set-up-dkim-and-domain-key.aspx
- [H7] Distances (2026, summary): https://hatsnet.io/docs/network/latency/pairs/sin-lax-rtt and https://hatsnet.io/docs/network/latency/pairs/sin-fra-rtt

**.NET and frontend**
- [N1] Identity source, release 10.0: https://github.com/dotnet/aspnetcore/tree/release/10.0/src/Identity (`EmailTokenProvider`, `Rfc6238AuthenticationService`, `AuthenticatorTokenProvider`, `UserStoreBase`, `SignInManager`, `SecurityStampValidatorOptions`)
- [N2] Memory: https://learn.microsoft.com/aspnet/core/performance/memory
- [N3] Garbage collector settings: https://learn.microsoft.com/dotnet/core/runtime-config/garbage-collector
- [N4] Rate limiting: https://learn.microsoft.com/aspnet/core/performance/rate-limit
- [N5] Proxies: https://learn.microsoft.com/aspnet/core/host-and-deploy/proxy-load-balancer
- [N6] Idempotent scripts (summary): https://github.com/dotnet/efcore/issues/12911 and https://github.com/dotnet/efcore/issues/29530 (closed 2023-01-05)
- [N7] SQL Server 2025 editions (summary): https://learn.microsoft.com/en-us/sql/sql-server/editions-and-components-of-sql-server-2025
- [N8] EF Core 10 breaking changes: https://learn.microsoft.com/ef/core/what-is-new/ef-core-10.0/breaking-changes
- [N9] Data Protection defaults: https://learn.microsoft.com/aspnet/core/security/data-protection/configuration/default-settings
- [N10] Vite, CSP and load errors: https://vite.dev/guide/features and https://vite.dev/guide/build
- [N11] Tiptap source: https://github.com/ueberdosis/tiptap/blob/main/packages/core/src/Editor.ts
- [W1] MDN cookies: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies
- [W2] MDN `download`: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a

**Sign-in and email**
- [A1] Auth0 refresh token rotation (summary): https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-rotation
- [A2] OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- [A3] NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html
- [E1] SmarterMail, domain hosted elsewhere (summary): https://portal.smartertools.com/kb/a3109/mark-a-domain-as-hosted-externally.aspx
- [E2] Gmail sender rules (summary): https://support.google.com/mail/answer/81126
- [E3] Links used up by scanners (summary): https://supabase.com/docs/guides/troubleshooting/otp-verification-failures-token-has-expired-or-otp_expired-errors

**Cloudinary**
- [C1] PDF delivery: https://cloudinary.com/documentation/image_delivery_options
- [C2] Limits: https://cloudinary.com/pricing/compare-plans
- [C3] Cached copies: https://cloudinary.com/documentation/invalidate_cached_media_assets_on_the_cdn
- [C4] Free plan credits (summary): https://cloudinary.com/pricing
- [C5] Credits and disabled accounts: https://cloudinary.com/documentation/billing_and_plans. The page describes plans in general, not Free alone
- [C6] What counts as a change: https://cloudinary.com/documentation/transformation_counts

**Testing**
- [L1] Lighthouse variability: https://github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md
- [L2] Deque study, March 2021 (summary): https://www.deque.com/blog/automated-testing-study-identifies-57-percent-of-digital-accessibility-issues and DWP manual (summary): https://accessibility-manual.dwp.gov.uk/best-practice/manual-accessibility-testing

**Philippine privacy law**
- [P1] RA 10173 (2012): https://lawphil.net/statutes/repacts/ra2012/ra_10173_2012.html
- [P2] NPC Circular 2022-04, law-firm summary of January 2023: https://www.globalcompliancenews.com/2023/01/14/https-insightplus-bakermckenzie-com-bm-technology-media-telecommunications_1-philippines-new-npc-circular-on-registration-of-data-protection-officers-and-data-processing-systems-takes-effect_0111202/
- [P3] NPC Circular 16-03 on breaches (summary): https://privacy.gov.ph/?p=553 and a law-firm note of June 2026 (summary): https://www.bakermckenzie.com/en/insight/publications/2026/06/philippines-data-breach-notification-procedure-further-clarified
- [P4] NPC Circular 2026-01 (summary): https://www.bakermckenzie.com/en/insights/philippines-npc-guidelines-on-privacy-impact-assessments-updated

---
*Pitfalls research for: parish website and staff admin portal*
*Researched: 2026-12-22*
