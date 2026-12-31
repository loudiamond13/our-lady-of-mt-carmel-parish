# Phase 3: Design system, shells and early deploy - Context

*Created: 2026-12-27T14:38:25-06:00 · Updated: 2026-12-27T17:52:45-06:00*

**Gathered:** 2026-12-26 and 2026-12-27
**Status:** Ready for the UI contracts, then planning

<domain>
## Phase Boundary

Visitors and staff see the designed public and admin layouts on any screen from 320 to 1920 px, and the empty app runs on the real host behind a "Coming soon" page. This covers the design tokens, shared parts, both layouts, page loading, skeletons, "page not found", per-page titles and share images, and the manual deploy.

No sign-in, no real parish content, no home page sections below the welcome area, and no dashboard. Those belong to later phases.

</domain>

<decisions>
## Implementation Decisions

The IDs are the project's own rulings in `.planning/PROJECT.md`. The owner made D-244 to D-259 on 2026-12-26 and D-260 to D-271 on 2026-12-27.

### Coming soon page
- **D-244:** The owner gets past the page by opening a preview address and typing one long code. The code is never in an address, the browser history or a log. The number of tries is limited. Changing the code locks every browser.
- **D-245:** A browser stays unlocked for 30 days.
- **D-246:** The page reads "Our Lady of Mt. Carmel Parish" and "Our new website is coming soon." It has no link to the preview address.
- **D-247:** Before launch, a shared link shows the parish name, "Our new website is coming soon." and a plain navy picture with the parish name. Unfinished pages never show in a card.

### Menus and pages that are not built
- **D-248:** A link to a page that is not built opens a simple page with its real title and "This page is not ready yet." A check before launch makes sure none is left.
- **D-249:** The public home page shows only the designed welcome area, inside the real header and footer.
- **D-250:** Office hours, phone and email show the design's own placeholders, such as `[PARISH PHONE]`, until staff can enter them.
- **D-251:** The arched photo space shows a plain drawn picture in the design's colors, made for this project.
- **D-252:** The Mass Intentions link (D-33) goes in the footer. The main menu stays as designed.

### Admin layout before sign-in
- **D-253:** Until Phase 5, anyone with the preview code may open the empty admin layout on the real host.
- **D-254:** "Staff sign in" and "Sign out" open the simple page of D-248. The admin start page has the title "Dashboard" and "This page is not ready yet." No made-up names or numbers.

### First deploy
- **D-255:** When the health check fails after a deploy, the site stays offline and the run fails. The owner then deploys an earlier package.
- **D-256:** While offline, visitors read: "Our Lady of Mt. Carmel Parish. We are updating our website. Please try again in a few minutes."
- **D-257:** A deploy removes old files, except a named keep list such as logs and keys. A dry listing is checked first, and a marker file proves that kept files survive.
- **D-258:** The owner measures the speed to the Philippines with a free online test that has a test point in or near Manila.
- **D-259:** Logs are read only in the host's file manager. The website refuses every request for a log.
- **D-264 [informational]:** The parish account is in a United States data center. Record no server name.

### Packages, pictures and limits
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

### Errors
- **D-265:** "Page not found" sits inside the normal header and footer. It reads "We could not find that page." and "It may have moved, or the address may be mistyped." It has a "Go to the home page" button and links to Mass Times and News.
- **D-266:** When a page cannot load, the header and menu stay. The page area reads "This page could not load. Check your connection and try again." with a "Try again" button. The app does not retry silently.

### Loading and motion
- **D-267:** Skeletons appear after a short wait of about a fifth of a second. They fade softly and slowly, and stand still when the device asks for reduced motion.
- **D-268:** Early loading on hover, focus or touch is off when data saver is on or the browser reports a very slow (2G) connection. Where a browser reports neither, it stays on.

### Sizes the design does not show
- **D-269:** On public pages wider than 1440 px, colored bands reach both edges and the content keeps its 1440 px design width in the middle.
- **D-270:** In the admin portal wider than 1440 px, the sidebar keeps its fixed width at the left and the work area grows. Forms keep a readable width.
- **D-271:** On very low screens, such as a phone held sideways, the header scrolls away with the page. Only the bottom menu stays fixed.

### Answers to the research questions
- **D-299:** The app uses the smaller .NET memory mode from now on. Memory is then measured on the real host.
- **D-300:** The deploy fetches the stored package with GitHub's own command line tool, which is already on the build machine. Our script checks the digest. No new action is added.
- **D-301:** The preview code and the switch for the "Coming soon" page are app settings in the host's control panel, next to the database connection. The owner has seen that the account offers such settings (D-317).
- **D-302:** The Run window of the deploy has a tick box: "I ran the database script of this version". Without it the deploy stops.
- **D-303:** Our settings script creates the `production` environment on GitHub, limited to `main`. The owner types the secrets. Pressing Run is the approval, with no second click.
- **D-304:** The keep list has two folders: `logs` and a new one named `keep`. `keep` holds the test marker and is the folder for the write test of question 25. Where the sign-in keys live is still open.
- **D-305:** The script checks the dry listing. It stops when a kept folder is on the list, or when far more files than usual would go. For the first deploy only, the owner also looks at the folder in the host's file manager.
- **D-306:** After a deploy the site goes online and is checked for up to 2 minutes. When the check fails, it goes offline again and the run fails.
- **D-307:** "Try again" tries once more. When that fails too, it opens the page fresh from the server.
- **D-308:** The count of wrong preview codes is kept in memory. A restart of the app sets it back to zero, and that is accepted.
- **D-309:** The website address for share pictures is a setting on the host, never in the repo. When it is missing, the card has no picture.
- **D-310:** The fetch client gets the place for sign-in refresh now, tested with a stand-in. Phase 5 adds the real part, and NET-01 is marked done then.

### Answers after the plan check
- **D-311:** The "Coming soon" page answers with status 200, a normal page.
- **D-312:** Phase 3 builds the shared parts its pages use. Each later part is built with the first page that needs it, and WEB-07 is marked done when all of them exist.
- **D-313:** In Development on a PC the lock is off when nothing is set, and it can be switched on to test it. Everywhere else it is on when nothing is set.
- **D-314:** The deploy stops when it would remove more files than half the number of files in the new package.
- **D-315:** After too many wrong preview codes the page answers with status 429.
- **D-316:** The code review and the security review of Phase 3 come before its merge to `main`, so before the first deploy.
- **D-317:** The host's control panel offers app settings: the owner has seen the place. The plans still test that a setting really reaches the app, and stop with options for the owner when it does not.
- **D-318:** After the deploy parts are built, the plan stops and asks the owner whether the branch may be pushed, so the checks that run only on GitHub run early. Without a yes nothing is pushed.
- **D-319:** NET-02 stays open after Phase 3. It is marked done when the first real public and admin data calls exist and are proven separate.
- **D-320:** The small second change after the first deploy also gets a code review and a security review before its own merge.

### Still open
- **Question 24:** keeping packages longer than 90 days waits for the launch phase (D-126).
- **Question 25:** the first deploy only tests whether the app can write to a private folder. The owner decides where the sign-in keys live before Phase 5.
- **UI contracts:** answered on 2026-12-27. The owner approved the UI contract, `03-UI-SPEC.md`, with rulings D-272 to D-298. D-275 narrows D-271: the fixed bottom menu is for screens under 768 px wide only. D-283 makes D-269 exact: the text column stays 1240 px.

### Claude's Discretion
None was given. How to build the above is for planning, inside these rulings. The exact wait, fade speed, the height that counts as "very low", the length of the code and the limit on tries are proposals for the owner to see in the UI contract or the plans.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Rules and scope
- `.planning/PROJECT.md` - all rulings. The newest wins. Above all D-05, D-07, D-09, D-12, D-21, D-25, D-33, D-36, D-48, D-85, D-104, D-126 and D-145
- `.planning/REQUIREMENTS.md` - WEB-04 to WEB-09, NET-01, NET-02, NET-04, LOAD-01 to LOAD-04, UI-01 to UI-03, A11Y-01 to A11Y-05, ADM-01, PUB-13, PUB-14, PUB-19, DEP-01 to DEP-09, DEP-11, DEP-12
- `.planning/ROADMAP.md`, Phase 3 - success criteria, waits and notes
- `OLMCP-PRD.md` - the original quality and performance limits

### Design (not in git: read by path in the main working folder)
- `design/OLMC-Parish-Design-Spec-for-GSD-Core.md` - the design contract. Section 13 covers screen sizes
- `design/OLMC-Parish-Screens-v2.html` - the designed screens
- `design/React.ts File Structure.txt` - the client folders, followed exactly (D-12)

### Host and deploy
- `.planning/phases/01-core-gates/01-HOST-QUESTIONS.md` - what host support answered
- `.planning/research/ARCHITECTURE.md` - "Deploy Architecture", "Data Protection Keys and Secrets" and "Staying Under 200 MB"
- `.planning/research/PITFALLS.md`, `.planning/research/STACK.md` - known traps and tool notes. Versions there are proposals only

### Earlier phases
- `.planning/phases/01-core-gates/01-CONTEXT.md` - approved versions and Phase 1 decisions
- `.planning/phases/02-extra-gates/02-CONTEXT.md` - CI, package and check decisions

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `tools/gates/`: small Node scripts, each with a test beside it. New gates follow this shape
- `tools/gates/size-budgets.mjs`: limits of 150,000 bytes public and 250,000 bytes admin
- `olmcp.client/index.html`: the static title and description. `olmcp.client/public/robots.txt` allows everything

### Established Patterns
- `OLMCP.Server/Program.cs`: access is denied unless allowed. `/health` and static files are open. An unknown `/api` path or missing file answers 404. Every other address gets `index.html`
- `SecurityHeaders.cs`: the content policy starts from `default-src 'none'`, allows only the site itself, and allows nothing inline
- `olmcp.client/vite.config.ts` has `assetsInlineLimit: 0` for the same reason

### Integration Points
- `olmcp.client/src/App.tsx` is a placeholder with one heading, and `index.css` only imports Tailwind. There is no router and no `core/`, `layouts/` or `modules/` folder yet
- The "Coming soon" lock and each page's title, description and share image connect at the fallback in `Program.cs`

### Traps for planning
- `size-budgets.mjs` has `adminEntry = null` and fails when an admin chunk exists without a named entry. It counts only files loaded at once, so D-262 needs a change
- The lock must cover static files too, or the unfinished site can still be read. It must leave `/health` open for the deploy check
- Forwarded headers are not trusted (D-85). If the host has a proxy, all visitors share one address, so a limit on tries by address could lock out the owner
- `app_offline.htm` cannot use the app's files or headers, so it is one plain page
- Use `react-router` without its loaders. An open report says that `%2F` in a route value is read as `/`
- Do not use `useQueries` with `combine`: its bug is fixed only in 5.108.10
- The package waits for `ci` only. The deploy checks both the `ci` and the `codeql` run of the commit, and the digest of the package
- The repo is public. The deploy log must show no server, site, account or domain name
- An unknown address shows "page not found" (PUB-13). Check that it also answers 404, not 200

</code_context>

<specifics>
## Specific Ideas

- "Page not found", as shown to the owner:

```
We could not find that page.
It may have moved, or the address may be mistyped.
[ Go to the home page ]
Mass Times · News
```

- The owner went through all earlier answers again on 2026-12-27 and kept every one

</specifics>

<deferred>
## Deferred Ideas

None. The discussion stayed within the phase.

</deferred>

---

*Phase: 03-design-system-shells-and-early-deploy*
*Context gathered: 2026-12-26 and 2026-12-27*
