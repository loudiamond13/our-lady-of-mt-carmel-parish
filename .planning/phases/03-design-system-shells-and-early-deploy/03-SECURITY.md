---
phase: "3"
slug: "design-system-shells-and-early-deploy"
status: verified
# threats_open counts the open threats rated high or above. They block the security step.
threats_open: 0
asvs_level: 1
created: "2026-12-29T19:39:27-06:00"
updated: "2026-12-30T20:52:22-06:00"
---

# Phase 3: Security

> The threats that the plans of Phase 3 named, and those of plans 06-01 and 06-02 (moved to Phase 6 by D-337), and whether the code handles them. Read at commit `25ec037`. The code was read. The app, the builds, the test suites and the browsers were not run.

## Result

| Threats | Closed | Waits (Phase 6) | Accepted by ruling | Open | Open and blocking |
|---|---|---|---|---|---|
| 107 | 91 | 14 | 2 | 0 | 0 |

- The 107 rows are 72 named threats and the package row T-03-SC once for each of 35 plans.
- "Waits (Phase 6)" means that only the real host, or the GitHub environment that the owner makes in Phase 6, can prove the row. These rows are not closed. 10 are high, 3 medium and 1 low. They are not in `threats_open`, because nothing is deployed and the place for the host login does not exist yet. The security step of Phase 6 has to close them.
- T-03-61 (low) was open at `25ec037`, because plan 03-31 had not run. It was closed against commit `11580bc`.

## Trust Boundaries

| Boundary | What crosses it |
|---|---|
| Visitor to the "Coming soon" lock and the code form | An address, a method, headers, a cookie and a typed code, none of them trusted |
| Visitor to the host's web server | Requests for files, logs and kept folders |
| Run window to the deploy workflow | An action, a commit id and a tick, typed by hand |
| GitHub's storage to the deploy | The package, fetched over the network |
| GitHub environment to one job | The login of the host |
| Deploy script to the public log | Words that anyone can read |
| PC to the public repo | Commits, which cannot be recalled |

## Threat Register

Line numbers are from `25ec037`. Short forms: `Shared/` is `OLMCP.Server/Shared/`, `tests/` is `OLMCP.Server.Tests/`, `client/` is `olmcp.client/`, `deploy/` is `tools/deploy/`, `gates/` is `tools/gates/`, `wf/` is `.github/workflows/`.

| Threat | Plan | Category | Part | Severity | Plan was to | Status | Proof |
|---|---|---|---|---|---|---|---|
| T-03-01 | 03-01 | Tampering | `PageHead.cs` | high | mitigate: head values from the page list, encoded, never the asked address | closed | `Shared/Pages/PageHead.cs:45-50`, `PageAnswer.cs:39-42`. `tests/Shared/Pages/PageAnswerTests.cs:163`, `PageHeadTests.cs:97` |
| T-03-02 | 03-01 | Elevation of privilege | Fallback in `Program.cs` | medium | mitigate: GET and HEAD only, exact public list in a test | closed | `OLMCP.Server/Program.cs:129-138`. `tests/Shared/Security/EndpointPolicyTests.cs:44` |
| T-03-03 | 03-02 | Information disclosure | Logs and kept files in the site folder | high | mitigate: hidden segments, files from `wwwroot` only, package check | closed | `OLMCP.Server/web.config:9-12`, `Program.cs:106`, `gates/package-content.mjs:23,132-134`. `gates/package-content.test.mjs:327`. What IIS really refuses: T-03-57, T-03-65 |
| T-03-04 | 03-02 | Denial of service | Memory over 256 MB | medium | mitigate: smaller memory mode, measured on the host | waits (Phase 6) | Mode set: `OLMCP.Server.csproj:8-9`. Memory lines: `Shared/Hosting/HostReport.cs`. Not measured |
| T-03-05 | 03-03 | Tampering | `client.ts` answers | medium | mitigate: the caller's shape check on every answer | closed | `client/src/core/api/client.ts:119-125`, `client.test.ts:140-149`. No page calls the client yet |
| T-03-06 | 03-03 | Information disclosure | Calls to other sites | medium | mitigate: base fixed to our site, other forms refused | closed | `client.ts:17,21,78`, `client.test.ts:77-84` |
| T-03-07 | 03-03 | Denial of service | Endless sign-in refresh | low | mitigate: one refresh, one more try | closed | `client.ts:104-111`, `client.test.ts:310` |
| T-03-08 | 03-04 | Tampering | The typed commit id | high | mitigate: strict pattern first, through the environment only | closed | `wf/deploy.yml:44-46,72-74`, `deploy/find-package.mjs:25,82`. `deploy/find-package.test.mjs:91` |
| T-03-09 | 03-04 | Tampering | The stored package | high | mitigate: SHA-256, one entry, content check | closed | `deploy/download-package.mjs:70-76,122`, `find-package.mjs:89-96`. `download-package.test.mjs:208,254` |
| T-03-10 | 03-04 | Spoofing | A package of another branch or pull request | high | mitigate: `main`, `push`, exact commit, both runs passed | closed | `deploy/find-package.mjs:63-84`. `find-package.test.mjs:116-156` |
| T-03-11 | 03-05 | Elevation of privilege | A run of another branch reads the login | high | mitigate: environment allows `main` only, `--check` reports other rules | waits (Phase 6) | Built: `tools/repo-settings/settings.json:74-102`, `repo-settings.test.mjs:441,587`. GitHub lists no environment (read on 2026-12-29), so no rule is in place and no login is stored. Plan 06-01 applies it |
| T-03-12 | 03-05 | Information disclosure | Secrets in the script's output | high | mitigate: the script never asks for values | closed | `tools/repo-settings/repo-settings.test.mjs:643`. `repo-settings.mjs` asks GitHub only for the names of secrets, never a value (D-388) |
| T-03-13 | 03-06 | Information disclosure | The lock switch in the package | high | mitigate: set in test processes only, package settings compared | closed | `Preview__Lock` is set only in `client/playwright.config.ts`, `tools/with-app.mjs:184` and server tests. `gates/package-content.mjs:123-131`. See finding N-1 |
| T-03-14 | 03-07 | Information disclosure | Admin screens in public files | medium | mitigate: follow all imports, search the built text | closed | `gates/size-budgets.mjs:159-193`, run at `wf/ci.yml:169`. `size-budgets.test.mjs:510-611` |
| T-03-15 | 03-08 | Information disclosure | Fonts from another site | medium | mitigate: own copies, content policy, stylesheet check | closed | `gates/theme-tokens.mjs:171,195`, run at `wf/ci.yml:170`. `theme-tokens.test.mjs:136,151`. `Shared/Security/SecurityHeaders.cs:9-11` |
| T-03-16 | 03-09 | Information disclosure | Web Deploy output in a public log | high | mitigate: output in memory, only counts and known codes | closed | `deploy/web-deploy.mjs:103-142,173-175`, `deploy.mjs:33-36`. `web-deploy.test.mjs:479` |
| T-03-17 | 03-09 | Information disclosure | Login on a command line or left in a file | high | mitigate: temporary file, removed in every case | closed | `deploy/web-deploy.mjs:162-168,180`. `web-deploy.test.mjs:155,200,215`. The site name is on the command line (backlog B-45) |
| T-03-18 | 03-09 | Spoofing | A false server takes the login | high | mitigate: certificate always checked | closed | `deploy/web-deploy.mjs` has no option for an untrusted certificate, `web-deploy.test.mjs:179`. `wait-for-health.mjs:36`. The connection itself is first seen in the dry run of Phase 6 |
| T-03-19 | 03-09 | Denial of service | A sync removes logs, keys or too many files | high | mitigate: skip rules from one list, judged dry listing | closed | `deploy/web-deploy.mjs:38-41,187-215`, `keep-list.json`. `web-deploy.test.mjs:108,518-581` |
| T-03-20 | 03-10 | Tampering | Text treated as HTML | low | mitigate: no part takes raw HTML | closed | A search of `client/src` finds no `dangerouslySetInnerHTML`, `innerHTML` or `eval` |
| T-03-21 | 03-11 | Information disclosure | Hidden text in the PNG | medium | mitigate: only the picture's own parts | closed | `tools/share-picture/share-picture.test.mjs:76`. The file read in this review holds IHDR, IDAT and IEND only |
| T-03-22 | 03-11 | Tampering | An SVG with a script | low | mitigate: test and content policy | closed | `tools/share-picture/arch-colors.test.mjs:71`. No tracked SVG holds a script or an outside address |
| T-03-23 | 03-12 | Denial of service | Listeners that stay | low | mitigate: each removed, a test counts them | closed | `client/src/hooks/useMenu.ts:60-63`, `useScreenRange.ts:12`. `useMenu.test.tsx:411`, `useScreenRange.test.tsx:58` |
| T-03-24 | 03-13 | Spoofing | A made-up pass | high | mitigate: HMAC, fixed-time compare, end time signed | closed | `Shared/Preview/PreviewPass.cs:32,51-67`. `tests/Unit/Shared/Preview/PreviewPassTests.cs:23,49,60`, `tests/Preview/PreviewLockTests.cs:227` |
| T-03-25 | 03-13 | Spoofing | Guessing the code | high | mitigate: about 99 bits, 20 wrong tries in 15 minutes for all | closed | `PreviewPass.cs:13,22`, `tools/preview-code/preview-code.mjs:12-16`, `TryCounter.cs:13,23-49`, `PreviewForm.cs:52`. `TryCounterTests.cs:21,142` |
| T-03-26 | 03-13 | Denial of service | Somebody uses up the tries | low | accept | accepted by ruling | D-281, D-308. R-01 |
| T-03-27 | 03-13 | Elevation of privilege | A missing setting opens the site | high | mitigate: on when nothing is set, closed with no valid code | closed | `Shared/Preview/PreviewSettings.cs:17-18`, `PreviewLock.cs:50`. `PreviewLockTests.cs:172,273` |
| T-03-28 | 03-14 | Denial of service | A half-copied version stays online | high | mitigate: offline page stays on failure, exact health answer | closed | `deploy/deploy.mjs:65-85,161-163`, `wait-for-health.mjs:51`. `deploy.test.mjs:299,315,330` |
| T-03-29 | 03-14 | Tampering | A deploy without its database script | high | mitigate: tick checked before the host changes | closed | `deploy/deploy.mjs:100-103`. `deploy.test.mjs:179` |
| T-03-30 | 03-14 | Information disclosure | The site address in a public log | medium | mitigate: fixed words only | closed | `deploy/wait-for-health.mjs:62-86`. `wait-for-health.test.mjs:115,162` |
| T-03-31 | 03-15 | Denial of service | A wrong rule deletes logs and keys | high | mitigate: real program, real list, planted mistake | closed | `deploy/keep-rules.check.mjs:161,198`, run at `wf/ci.yml:281`. `03-EARLY-CHECKS.md`: 13 of 13 passed on GitHub |
| T-03-32 | 03-16 | Tampering | A typed address shown on the page | low | mitigate: never repeated | closed | `client/src/modules/public/pages/NotFoundPage.tsx:12-37`. `client/src/core/routes/router.test.tsx:167` |
| T-03-34 | 03-17 | Elevation of privilege | Another workflow or branch reads the login | high | mitigate: environment limited to `main`, one job, exact secret names, test | waits (Phase 6) | Built: `wf/deploy.yml:50-52,80-84`, `gates/workflow-content.test.mjs:1040-1041`. The environment does not exist yet (T-03-11) |
| T-03-35 | 03-17 | Tampering | A typed value runs as a command | high | mitigate: inputs as environment values only | closed | `wf/deploy.yml`: no `${{` in any `run` line. `gates/workflow-content.test.mjs:1001,1042,1246` |
| T-03-36 | 03-17 | Denial of service | Two deploys mix their files | medium | mitigate: one group, never cancelled | closed | `wf/deploy.yml:23-25` |
| T-03-37 | 03-18 | Information disclosure | Real contact details in the repo | medium | mitigate: exact placeholders, commit hook | closed | `client/src/modules/public/components/PublicHeader.tsx:26-27`, `PublicHeader.test.tsx:149-150`, `tools/hooks/pre-commit` |
| T-03-38 | 03-19 | Spoofing | A false `Host` header changes the share card | medium | mitigate: address from the setting only | closed | `Shared/Pages/SiteAddress.cs:7-22`. `tests/Shared/Pages/PageHeadTests.cs:78` |
| T-03-39 | 03-19 | Tampering | A value breaks out of a tag | medium | mitigate: all encoded, typed address never written | closed | `Shared/Pages/PageHead.cs:45-50`. `PageHeadTests.cs:97`, `PageAnswerTests.cs:163` |
| T-03-40 | 03-19 | Information disclosure | The site address in a log or the repo | medium | mitigate: the line names the setting only | closed | `Shared/Pages/SiteAddress.cs:25-28`. `PageHeadTests.cs:61`. Tests use `example.org` |
| T-03-41 | 03-20 | Information disclosure | Admin layout open without sign-in | medium | accept | accepted by ruling | D-253. R-02. No data and no action: `OLMCP.Server` has no controller, and no page calls the API client |
| T-03-42 | 03-20 | Elevation of privilege | An admin address before sign-in exists | high | mitigate: no API address added | closed | `Program.cs:124-138`. `EndpointPolicyTests.cs:44` |
| T-03-43 | 03-21 | Information disclosure | A picture of the design or church in the repo | medium | mitigate: own drawing only | closed | The tracked pictures are the two logo and ridge drawings of the lock page, `favicon.svg`, `share-card.png` and `arch.svg`. `/design/` is ignored |
| T-03-44 | 03-22 | Spoofing | A fixed menu covers a control | low | mitigate: boxes compared at every Tab stop | closed | `client/e2e/public-menus.spec.ts:108`, `keyboard.spec.ts:61,181` |
| T-03-45 | 03-23 | Elevation of privilege | An address form that passes the lock | high | mitigate: exact compare, before routing, odd forms tested | closed | `Shared/Preview/PreviewLock.cs:26,47,58`, `Program.cs:100-102`. `PreviewLockTests.cs:63,109` |
| T-03-46 | 03-23 | Information disclosure | Unfinished pages in search or share cards | medium | mitigate: `noindex` twice, `no-store`, one card | closed | `PreviewLock.cs:68-69`, `PreviewFiles.cs:24`, `PageHead.cs:31-34`. `PreviewFormTests.cs:469` |
| T-03-47 | 03-23 | Elevation of privilege | A missing setting on the host opens the site | high | mitigate: on by default, package refuses a `Preview` part | closed | `PreviewSettings.cs:17`, `gates/package-content.mjs:127-131`. `PreviewLockTests.cs:172`. See finding N-1 |
| T-03-48 | 03-23 | Information disclosure | The code in a log | high | mitigate: the line names the setting, planted code searched | closed | `PreviewLock.cs:86-89`. `PreviewLockTests.cs:273,295` |
| T-03-49 | 03-24 | Information disclosure | Admin words through the shared error part | medium | mitigate: no admin import, built text searched | closed | `client/src/core/routes/LoadError.tsx:1-9`, `gates/size-budgets.mjs:159-193`. The built first-load file of this PC holds no admin title |
| T-03-50 | 03-25 | Information disclosure | The code in a log, address, page or report | high | mitigate: body only, empty field, planted codes searched | closed | `Shared/Preview/PreviewForm.cs:71-90`, `PreviewFiles.cs:29-37`. `PreviewFormTests.cs:261,297`, `client/e2e/lock.spec.ts:123`, `e2e/support/codeSearch.ts` |
| T-03-51 | 03-25 | Spoofing | Many tries | high | mitigate: counter asked before the compare | closed | `TryCounter.cs:23-49`, `PreviewForm.cs:52`. `PreviewFormTests.cs:122`, `TryCounterTests.cs:142` |
| T-03-52 | 03-25 | Denial of service | Very large or broken forms | medium | mitigate: small limit, read by hand | closed | `PreviewForm.cs:11,71-90`. `PreviewFormTests.cs:212,243` |
| T-03-53 | 03-25 | Tampering | A cookie taken over by a site or script | medium | mitigate: `__Host-`, `Secure`, `HttpOnly`, `SameSite=Lax` | closed | `PreviewLock.cs:6`, `PreviewForm.cs:58-66`. `PreviewFormTests.cs:53` |
| T-03-54 | 03-26 | Denial of service | A removed page file breaks an open tab | medium | mitigate: load error, fresh page the second time | closed | `client/src/core/routes/LoadError.tsx:49`. `LoadError.test.tsx:179` |
| T-03-33 | 03-34 | Information disclosure | Error details on the load error page | low | mitigate: fixed words | closed | `LoadError.tsx:11,70-75`. The error is compared, never shown |
| T-03-55 | 03-27 | Information disclosure | Host names in the new log lines | medium | mitigate: numbers and yes or no | closed | `Shared/Hosting/HostReport.cs:31-42`, `ProxyReport.cs`. `tests/Hosting/HostReportTests.cs:313` |
| T-03-56 | 03-27 | Information disclosure | The new code kept in a file or log | high | mitigate: screen only | closed | `tools/preview-code/preview-code.mjs:24-25`. `preview-code.test.mjs:87` |
| T-03-57 | 03-27 | Information disclosure | Marker or keys opened from the web | high | mitigate: `web.config` refuses `keep` and `logs`, owner tries it | waits (Phase 6) | Setting present: `web.config:9-12`. The trial on the host has not happened |
| T-03-58 | 03-28 | Information disclosure | Requests to other addresses | medium | mitigate: a test fails on them | closed | `client/e2e/support/watch.ts:57-61`. Every spec file uses it |
| T-03-59 | 03-29 | Repudiation | A switched-off axe rule hides a fault | low | mitigate: search finds none | closed | Search of `client/e2e` run again: no hit. One component test turns off the rule `region` for a part drawn alone (`WelcomeArea.test.tsx:265`), outside the folder the plan names |
| T-03-60 | 03-30 | Information disclosure | Lock off with unfinished pages | low | mitigate: launch check, named in the readme | closed | `tools/launch-check/not-ready.mjs`, `not-ready.test.mjs:46`, `README.md:7`. It runs by hand |
| T-03-61 | 03-31 | Information disclosure | Local paths or design pictures in the record | low | mitigate: words only, staged change read | closed | `03-OWNER-CHECK.md` in commit `11580bc`: words only, no picture, no local path, scans clean |
| T-03-70 | 03-35 | Information disclosure | A secret in the pushed history | high | mitigate: full scans before each push | closed | `03-EARLY-CHECKS.md`, "What was pushed". Run again on all refs in this review: betterleaks, gitleaks and `private-details.mjs --history`, nothing found. Every later push was scanned the same way, up to `f489103` |
| T-03-71 | 03-35 | Elevation of privilege | A push or merge the owner did not allow | high | mitigate: blocking question, no merge | closed | D-335. `origin/main` is still `ecaaebb` |
| T-03-72 | 03-35 | Information disclosure | Open weaknesses in public notes | medium | mitigate: numbers and outcomes only | closed | `03-EARLY-CHECKS.md`. The text and comments of pull request 25 were read: no weakness described |
| T-03-62 | 06-01 | Information disclosure | Secret or host name in chat, file or log | high | mitigate: the owner types all values and reads the log signed out | waits (Phase 6) | No secret exists yet |
| T-03-63 | 06-01 | Information disclosure | Unfinished site open to visitors | high | mitigate: lock on by default, proven in step 5 | waits (Phase 6) | Default in code: T-03-27 |
| T-03-64 | 06-01 | Elevation of privilege | Another branch or a fork uses the login | high | mitigate: `main` only, proven with `--check` | waits (Phase 6) | No environment yet (T-03-11) |
| T-03-65 | 06-01 | Information disclosure | Logs opened from the web | high | mitigate: request filtering, tried in step 7 | waits (Phase 6) | Setting present: `web.config:9-12` |
| T-03-66 | 06-01 | Tampering | The first deploy removes files the owner needs | medium | mitigate: owner looks first, dry listing judged | waits (Phase 6) | Judge in code: T-03-19 |
| T-03-67 | 06-02 | Information disclosure | The proof file names the host or site | medium | mitigate: numbers and yes or no | waits (Phase 6) | File not written yet |
| T-03-68 | 06-02 | Information disclosure | A speed test publishes the address | low | mitigate: a test that keeps results private | waits (Phase 6) | Not run yet |
| T-03-69 | 06-02 | Tampering | A deploy removes the folder for keys | high | mitigate: marker and logs checked after a second deploy | waits (Phase 6) | Rules in code: T-03-19, T-03-31 |
| T-03-SC (33 rows) | 03-01 to 03-31, 03-34, 03-35 | Tampering | Package installs | high | mitigate: only D-260, exact versions, lock file, checks, no install script | closed | `client/package.json` and `package-lock.json` against `ecaaebb`: 8 packages added, exactly those of D-260, all from the npm registry with a hash, none with an install script. `client/.npmrc` keeps `ignore-scripts` and `save-exact`. No NuGet, action, image or tool version changed. Plan 03-31 adds no code |
| T-03-SC (2 rows) | 06-01, 06-02 | Tampering | Package installs | high | mitigate: as above | waits (Phase 6) | The plans have not run |

## Accepted Risks Log

| Risk | Threat | Why | Accepted by | Date |
|---|---|---|---|---|
| R-01 | T-03-26 | A stranger can use up the 20 tries, again and again, so new tries wait, for the owner too. Browsers that are open stay open. A restart sets the count to zero | Owner (D-281, D-308) | 2026-12-27 |
| R-02 | T-03-41 | Until Phase 5, anyone with the preview code may open the empty admin layout on the real host. It holds no data | Owner (D-253) | 2026-12-26 |
| R-03 | none (N-3, and IN-03 of the code review) | Two low findings given in private. One is looked at again before launch (B-125) | Owner (D-383) | 2026-12-30 |

## Findings beyond the list

### N-1. The package check misses three ways in which `web.config` could open the lock.

- **Severity:** low. It needs a changed `web.config` on `main`, so a visitor cannot use it.
- **File:** `tools/gates/package-content.mjs:52`.
- **What happens:** these pass the check, though each would open the site: a variable named `ASPNETCORE_Preview__Lock` or `DOTNET_Preview__Lock` with the value `off` (the app reads settings with these prefixes too), `--environment Development` on the start command (with nothing set, Development is open), and an attribute written in single quotes.
- **How confirmed:** the pattern was run on the four samples with `node -e`. That prefixed variables reach the app's settings is shown by `tests/Publishing/PublishedAppTests.cs:120-121`. The opened site was not tried on a running app.
- **Smallest fix:** match the names with any prefix and either quote, and refuse `--environment` in `web.config`. First add the samples to the list at `gates/package-content.test.mjs:451`.
- **Needs the owner:** no. The fix makes the check do what its own comment says.
- **Outcome:** fixed in `ef34b7a` (WR-12 in `03-REVIEW.md`).

### N-2. Two deploy rules noted in Phase 1 are in no plan of Phase 6.

- **Severity:** low.
- **File:** `OLMCP.Server/appsettings.json:14`, `OLMCP.Server/Program.cs:21`, `OLMCP.Server/web.config`.
- **What happens:** `01-CWE-REVIEW.md` asks to set the real host names in `AllowedHosts` (still `*`), and to check on the first deploy whether the host's web server adds `Server` or `X-Powered-By`. The setting that hides the name works on the app's own web server only, not inside IIS. Neither step is in plan 06-01 or 06-02 or in the backlog. The package check refuses `appsettings.Production.json`, so `AllowedHosts` would have to be a setting on the host.
- **How confirmed:** read the plans and searched `.planning`. The headers of IIS were not seen.
- **Smallest fix:** two lines in the steps of plan 06-01. If the headers show, remove them in `web.config`.
- **Needs the owner:** yes (a host setting).
- **Outcome:** both are steps of plan 06-01 now, as the owner decided on 2026-12-30 (D-389).

### N-3. One finding was given to the owner in private.

- **Severity:** low.
- **Outcome:** accepted by the owner (D-383).

## Unregistered Flags

None. The summaries that have a "Threat Flags" section say "None". 21 of the 32 summaries have no such section.

## Also looked at

- **Lock:** nothing answers before it but the redirect to HTTPS, the error answer and the log lines. Without a pass, only `GET` and `HEAD` of `/health`, `/robots.txt`, `/share-card.png` and the lock page's files, and the code page, give anything but "Coming soon" (`PreviewLock.cs:26-82`). Other letter case, double slashes, a slash at the end and other methods stay outside.
- **Code form:** the compare takes the same time for a wrong and a right code. Broken and empty forms are not compared. The form has no anti-forgery token. A forged post cannot unlock anything without the code, and can only use up tries, which a stranger can do directly (D-281). Visitors with a pass are never counted.
- **Headers:** the content policy is unchanged and allows only our own files. The new fonts and drawings are served by the app. The two embedded fonts are byte for byte those of the approved packages. The offline page is served by the host without the app's headers, and holds words only.
- **Answers:** a page that is not found, an error and the health answer name no path, host or setting value.
- **Admin side in public:** the first-load JavaScript of the build on this PC holds the admin addresses and no admin title. It names the admin files, which are served like any file and hold the menu words. The server also writes the title of each known admin address into the page head (D-292). Behind the lock until launch, and no data is involved.
- **Logs:** method and path without the query, yes or no lines, memory numbers and the database version. No code, cookie, body or host name.
- **Workflows:** `deploy.yml` starts with no permissions, its jobs only read, the login is given to one step, and that job installs no package of the client. No new `pull_request_target`, no typed value in a command.
- **Deploy secrets:** the login file is temporary. The program's output is never printed.

## CWE Top 25 rows whose answer changed

The list is the one in `01-CWE-REVIEW.md`. Only rows that Phase 3 changed are here. CSRF is not one of its 25 rows and is covered above.

| ID | After Phase 1 | Now | Proof |
|---|---|---|---|
| CWE-79 | Yes. Static React text, proven on a placeholder page | Yes. The server now writes HTML too: page heads and the code page. All values are encoded or fixed | `PageHeadTests.cs:97`, `PageAnswerTests.cs:163`, `PreviewFormTests.cs:261`, `client/e2e/support/watch.ts` |
| CWE-78, CWE-77 | No in the app. Tools start programs with a list of arguments | No in the app. The deploy tools now start `msdeploy` with one built command line and PowerShell with a fixed command. Quote marks and line breaks are refused, paths go through the environment | `deploy/web-deploy.mjs:46-49,103-110`, `download-package.mjs` `unpack` |
| CWE-22 | No. No file name comes from a request | No in the app (the lock page's files come from a fixed list). The deploy now unpacks a zip and refuses names that leave the folder | `PreviewLock.cs:32-35`, `download-package.mjs:68-75`, `download-package.test.mjs:254` |
| CWE-20 | Yes, little. No form yet | Yes. The first form, a cookie, a host setting and a typed commit id are checked | `PreviewForm.cs:71-90`, `PreviewPass.cs:57-67`, `SiteAddress.cs:7-22`, `find-package.mjs:82` |
| CWE-502 | No. No request body is read | No. One form body is now read by hand, with a limit, and nothing is deserialized | `PreviewForm.cs:71-90` |
| CWE-287 | No. There is no sign-in | Yes, little. A shared code and a signed pass open the lock. Still no user sign-in | `PreviewPass.cs`, `PreviewFormTests.cs:53` |
| CWE-288 | Yes, little. Undeclared paths are refused | Yes. The lock is a gate that another path could pass. It stands before routing and compares exactly | `PreviewLockTests.cs:63,109` |
| CWE-284 | Public: health, page, static files, API 404 | Also public before a pass: the code page, its files, the share picture and `robots.txt` | `PreviewLock.cs:26-35`, `EndpointPolicyTests.cs:44` |
| CWE-306 | No critical function yet | The deploy is one: a press of Run on `main`. The environment that should guard the login is not made yet. The admin layout has no sign-in and no action | `wf/deploy.yml`, T-03-11, T-03-41 |
| CWE-269 | Yes, in CI only | Yes, CI and deploy | `wf/deploy.yml:21,32-34,55-57` |
| CWE-200 | Fixed health and error texts, clean logs | Also: share card address from a setting only, new log lines without values, a public deploy log with our own words. Server headers inside IIS not seen (N-2) | T-03-30, T-03-40, T-03-55 |
| CWE-693 | Headers, HTTPS, checks that fail closed | Also: the lock, the package check for lock settings and hidden folders (limit: N-1), hidden segments | T-03-03, T-03-27, T-03-47 |

## Not checked

- Anything on a real host: IIS behavior, its headers, the refusal of `logs` and `keep`, memory, and how Web Deploy reads `HOST_SERVER` (nothing refuses a value that starts with `http://`, and what the program then does was not found out).
- No app, build, test or browser run. Named tests were read, not run.
- GitHub: only the list of environments and pull request 25 were read. Not the Security tab, run logs or settings.
- Advisories, ages and licenses of the packages were not looked up again.
- The client's parts and styles that no threat names.
- Process promises such as "files are staged by path".

## Security Audit Trail

| Date | Commit | Threats | Closed | Open | Run by |
|---|---|---|---|---|---|
| 2026-12-29 | `25ec037` | 107 | 90 | 1 (14 more wait, 2 accepted) | gsd-security-auditor |
| 2026-12-29 | `11580bc` | 107 | 91 | 0 (14 more wait, 2 accepted) | the orchestrator, T-03-61 only |
| 2026-12-30 | `5cc2d80` | the lines changed since `25ec037` | no new problem | 0 | the orchestrator |
| 2026-12-30 | `cc5199a` | the lines changed since `5cc2d80` | no new problem | 0 | the orchestrator |
| 2026-12-30 | `f489103` | the lines changed since `cc5199a` | no new problem | 0 | the orchestrator |

The second look: the lock now also serves the tab icon, a fixed drawing without script. The deploy tools also stop on Ctrl+Break, and the package check became stricter (N-1). The client has no new address, storage or raw HTML. No package and no workflow changed.

The third look: a layout that breaks shows the approved message and no code details (D-384). Git ignores the login files of a host (D-387). The settings check reads the names of secrets, never a value, and prints only the five names of the host login (D-388). `ws` went to 8.23.4, which closes four published flaws (D-395). It is no part of the site. No address, storage, raw HTML or workflow changed.

## Sign-Off

- [x] All threats have a disposition
- [x] Accepted risks are in the log
- [x] `threats_open: 0` for Phase 3
- [x] The owner has answered the findings (N-2: D-389, N-3: D-383)
- [x] `status: verified` set in the frontmatter

**Approval:** 2026-12-30, after the owner answered both findings (D-383, D-389). The 14 rows that wait for the host are closed by the security step of Phase 6.
