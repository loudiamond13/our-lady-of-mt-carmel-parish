---
phase: "1"
slug: "core-gates"
status: verified
# threats_open counts the open threats rated high or above. They block the security step.
threats_open: 0
asvs_level: 1
created: "2026-12-24T00:45:42-06:00"
updated: "2026-12-24T06:34:30-06:00"
---

# Phase 1: Security

> The threats that the 15 plans named, and whether the code handles them. Checked at `0cab1af` by reading the code and running the gates. The last open threat was closed after that. Level 1: each measure is present, not traced through every path.

## Result

| Threats | Closed | Open | Open and blocking |
|---|---|---|---|
| 64 | 64 | 0 | 0 |

One lower finding, outside this list, waits for a later phase. The owner has it in private (D-45, D-101).

No secret is known to be exposed. All four history checks passed at `0cab1af`, over 164 commits.

## Trust Boundaries

| Boundary | What crosses it |
|---|---|
| Visitor to the server | Requests, which are not trusted |
| Server to the database | Queries and saved data |
| Server to its log files | Entries that must hold no private value |
| PC to the public repo | Commits, which cannot be recalled |
| Package registries to the build | Packages, checked for version, age and license |
| Pull request to GitHub's runs | Code and titles, which are not trusted |

## Threat Table

Line numbers are from `0cab1af`. Short forms: `S/` is `OLMCP.Server/`, `T/` is `OLMCP.Server.Tests/`, `G/` is `tools/gates/`, `P/` is this folder. `ci` and `hygiene` are the files in `.github/workflows/`. `T-01-SC` is the package threat, which each plan has for its own packages.

| Threat | Plan | Kind | Part | Severity | Plan was to | Status | Proof |
|---|---|---|---|---|---|---|---|
| T-01-01 | 01 | Info | Commits | high | mitigate | closed | `tools/gates/scan-text.mjs`, in both hooks and in `hygiene.yml` |
| T-01-02 | 01 | Info | Names and paths scanners miss | high | mitigate | closed | `G/private-details.mjs:22-62,96-119`; `pre-commit:33-34`; `tools/hooks/commit-msg:11`; word list is configured |
| T-01-03 | 01 | Tampering | Downloaded scanner | high | mitigate | closed | `tools/get-tools.sh:43-44` checks the hash before unpacking (46-50) |
| T-01-04 | 01 | Repudiation | Skipped hook | medium | accept | closed | Accepted by the owner (D-106) |
| T-01-SC | 01 | Tampering | Tool installs | high | mitigate | closed | `get-tools.sh:11-12` fixed version and hash (D-43, D-59) |
| T-01-05 | 02 | Info | `/health` | high | mitigate | closed | `S/Shared/Health/HealthResponse.cs:7-8`; `T/Health/HealthTests.cs:101-118` |
| T-01-06 | 02 | EoP | Endpoint with no policy | high | mitigate | closed | `S/Program.cs:54-57`; `T/Shared/Security/EndpointPolicyTests.cs:71-83` |
| T-01-07 | 02 | DoS | Slow database check | medium | mitigate | closed | `S/Shared/Health/DatabaseHealthCheck.cs:8,14` (3 s); `HealthTests.cs:137-151` |
| T-01-08 | 02 | Tampering | Second package source | high | mitigate | closed | `nuget.config:3-6`; content hashes in both lock files; `ci.yml:52,121,152` locked mode |
| T-01-SC | 02 | Tampering | NuGet installs | high | mitigate | closed | `Directory.Packages.props:9-24` matches `P/01-CONTEXT.md`; `ci.yml:51-54` |
| T-01-09 | 03 | Tampering | Freshly published bad version | high | mitigate | closed | `G/package-age.mjs:21,44-45,55-56,231-237`; `ci.yml:51,102,146` |
| T-01-10 | 03 | Tampering | Exceptions file changed quietly | medium | mitigate | closed | `package-age.mjs:46`; `.github/CODEOWNERS:1` |
| T-01-11 | 03 | DoS | Registry down in CI | low | accept | closed | Accepted by the owner (D-106) |
| T-01-SC | 03 | Tampering | .NET tool installs | high | mitigate | closed | `.config/dotnet-tools.json:5-14`; `ci.yml:53` |
| T-01-12 | 04 | Tampering | `commit-titles.mjs` | high | mitigate | closed | `G/commit-titles.mjs:13-22,50`; `hygiene.yml:52-57` |
| T-01-13 | 04 | EoP | Workflow permissions | high | mitigate | closed | `G/workflow-rules.mjs:252-255,259`; `hygiene.yml:58`; run now, exit 0 |
| T-01-14 | 04 | Tampering | Moved action tag | high | mitigate | closed | `workflow-rules.mjs:14-19,182-195` |
| T-01-15 | 05 | Tampering | Raw SQL in the app | high | mitigate | closed | `BannedSymbols.txt:11-24,32-37`; `Directory.Build.props:15,19`; no suppression or raw SQL in `S/` |
| T-01-16 | 05 | DoS | Database drop outside the guard | high | mitigate | closed | `BannedSymbols.txt:7-10,29-31`; only the guard suppresses: `T/Support/TestDatabase.cs:101-103,240-242,255-257` |
| T-01-17 | 05 | Tampering | Wrong ID in banned list | medium | mitigate | closed | `P/01-05-SUMMARY.md:138-151` (24 errors) |
| T-01-SC | 05 | Tampering | NuGet installs | high | mitigate | closed | `Directory.Packages.props:14,19,22` (D-41) |
| T-01-18 | 06 | Tampering | Dropping another project's database | high | mitigate | closed | `TestDatabase.cs:109-117,132-151,221`; `T/Unit/Support/TestDatabaseRefusalTests.cs:47-115` |
| T-01-19 | 06 | Tampering | Tests against development database | high | mitigate | closed | `T/Support/AppFactory.cs:30,83-88,110-121`; `TestSqlSettings.cs:26`; `HealthTests.cs:53-72` |
| T-01-20 | 06 | Info | Instance name in output | high | mitigate | closed | `DatabaseRecord.cs:26-33`; `TestSqlSettings.cs:64`; `DatabaseFixture.cs:56-68`; `private-details.mjs:42` |
| T-01-21 | 06 | DoS | Too many databases | low | mitigate | closed | Created one at a time (`TestDatabase.cs:35,50`) and dropped (`DatabaseFixture.cs:31`) |
| T-01-22 | 07 | EoP | Undeclared endpoint | high | mitigate | closed | `Program.cs:57`; `EndpointPolicyTests.cs:16-43,131-134` |
| T-01-23 | 07 | Tampering | Injected script | high | mitigate | closed | `S/Shared/Security/SecurityHeaders.cs:9-11,34`; `SecurityHeaderTests.cs:13-15,45` |
| T-01-24 | 07 | Info | Plain HTTP | high | mitigate | closed | `Program.cs:20-32,84-89`; `SecurityHeaderTests.cs:48,85-100` |
| T-01-25 | 07 | Spoofing | Forwarded headers | medium | mitigate | closed | No forwarded headers handling in `S/`; recorded in D-85 |
| T-01-26 | 07 | Spoofing | Page framed by another site | medium | mitigate | closed | `SecurityHeaders.cs:11` `frame-ancestors 'none'` |
| T-01-27 | 08 | Info | Error answers | high | mitigate | closed | `S/Shared/Errors/ErrorResponses.cs:46-64`; `ErrorResponseTests.cs:53-66` (Production) |
| T-01-30 | 08 | Tampering | Lost save | high | mitigate | closed | `ErrorResponses.cs:87-100`; `Program.cs:37`; `T/Support/SampleNotes.cs:26,87`; `SaveConflictTests.cs:57-77` |
| T-01-32 | 09 | Tampering | npm install scripts | high | mitigate | closed | `olmcp.client/.npmrc:4-6`; npm 11.19.0 reads all three |
| T-01-33 | 09 | Tampering | Bad package in lock file | high | mitigate | closed | `ci.yml:101-104,145-147`: gates run before `npm ci` |
| T-01-34 | 09 | Tampering | Inline code in built page | medium | mitigate | closed | `olmcp.client/vite.config.ts:50`; `olmcp.client/e2e/home.spec.ts:31-47` fails on blocked content; `ci.yml:125` |
| T-01-SC | 09 | Tampering | npm installs | high | mitigate | closed | `olmcp.client/package.json` exact approved versions; `.npmrc:2` |
| T-01-35 | 10 | Tampering | Code inside the icon | medium | mitigate | closed | `G/project-settings.test.mjs` |
| T-01-36 | 10 | Tampering | Unlocked install by Visual Studio | medium | mitigate | closed | `olmcp.client/olmcp.client.esproj:5` |
| T-01-37 | 10 | Tampering | Development database | high | mitigate | closed | Owner ran it by hand (`.planning/BACKLOG.md:59-69`); the app never migrates by itself |
| T-01-SC | 10 | Tampering | Client SDK download | medium | mitigate | closed | `esproj:1`; `G/licenses.mjs:102-117,172-185` (run now, exit 0); D-60 |
| T-01-38 | 11 | Tampering | Policy loosened | medium | mitigate | closed | `home.spec.ts:33,40,47` |
| T-01-39 | 11 | DoS | Other projects' programs | medium | mitigate | closed | `playwright.config.ts:44`; `vite.config.ts:40,54`; `T/Publishing/PublishedAppTests.cs:206-222` |
| T-01-40 | 11 | Info | Test certificate left behind | low | mitigate | closed | `PublishedAppTests.cs:44-46,97-99,191-204,225-239`; leftover Windows key file accepted (D-79) |
| T-01-SC | 11 | Tampering | NuGet installs | high | mitigate | closed | `S/OLMCP.Server.csproj:25`; `PublishedAppTests.cs:38`; `ci.yml:54,157-160` |
| T-01-41 | 12 | EoP | Outside PR uses CI rights | high | mitigate | closed | `ci.yml:9,17-18,82-83,130-131`; `hygiene.yml:9,17-18`; no stored secrets; `tools/repo-settings/settings.json:65-66`; `--check` |
| T-01-42 | 12 | Tampering | PR title runs as command | high | mitigate | closed | `hygiene.yml:51-57,60` (zizmor) |
| T-01-43 | 12 | Tampering | Changed action, image, tool | high | mitigate | closed | `ci.yml:22,42-48`; `get-tools.sh:43-44`; `hygiene.yml:58` |
| T-01-44 | 12 | Repudiation | Skipped job looks like pass | high | mitigate | closed | `ci.yml:163-178`; `workflow-rules.mjs:218-233` |
| T-01-45 | 12 | Tampering | Settings tool acts early | medium | mitigate | closed | `tools/repo-settings/repo-settings.mjs:267` (default is `--plan`) |
| T-01-46 | 13 | Info | Secret in an old commit | high | mitigate | closed | `P/01-FIRST-PUSH.md:13-15` |
| T-01-47 | 13 | Info | Records describe an open hole | high | mitigate | closed | No tracked file describes the open items; `BACKLOG.md:80-86` |
| T-01-48 | 13 | EoP | Publishing without a yes | high | mitigate | closed | `P/01-FIRST-PUSH.md:82-93`; D-91 |
| T-01-49 | 13 | Info | Owner login in `CODEOWNERS` | low | accept | closed | Accepted in `P/01-13-PLAN.md`; `01-FIRST-PUSH.md:45`; D-91 |
| T-01-50 | 14 | Tampering | `main` open before the rule | medium | mitigate | closed | `P/01-13-SUMMARY.md:138`; `--check` exit 0 |
| T-01-51 | 14 | EoP | Going around required checks | high | mitigate | closed | `tools/repo-settings/ruleset.json:5,26-27`; `--check` confirms on GitHub |
| T-01-52 | 14 | EoP | Owner edits the rule | medium | accept | closed | Accepted by the owner (D-106) |
| T-01-53 | 14 | Tampering | Trial change reaches `main` | high | mitigate | closed | Remote has only `main` (`8e0f113`) and the phase branch; `P/01-GITHUB-PROOF.md:78-94` |
| T-01-54 | 14 | Info | Support answers hold details | medium | mitigate | closed | `P/01-HOST-QUESTIONS.md`; D-85; private details history check exit 0 |
| T-01-55 | 14 | Tampering | Trial package installed or merged | high | mitigate | closed | `.npmrc:4`; `ci.yml:101-104`; D-88; lock file holds the approved versions |
| T-01-56 | 14 | Info | Unscanned commit goes public | high | mitigate | closed | `P/01-GITHUB-PROOF.md:15-27` |
| T-01-28 | 15 | Info | Log files | high | mitigate | closed | `S/Shared/Logging/LogSetup.cs:51,91-95`; `SafeSink.cs:25-29,49-51`; `T/Shared/Logging/LogSafetyTests.cs:161-197` |
| T-01-29 | 15 | DoS | Logs fill the disk | medium | mitigate | closed | `LogSetup.cs:15-16,103-105`; `LogSafetyTests.cs:45-79` |
| T-01-31 | 15 | Tampering | Fake log lines | medium | mitigate | closed | `LogSetup.cs:51,100`; `LogSafetyTests.cs:423-442` |
| T-01-SC | 15 | Tampering | NuGet installs | high | mitigate | closed | `Directory.Packages.props:21` (D-46) |

## Accepted Risks Log

| Threat | Risk | Accepted by |
|---|---|---|
| T-01-04 | A commit can skip the hook. GitHub scans it again | Owner (D-106) |
| T-01-11 | A registry that is down fails the age check. It tries three times | Owner (D-106) |
| T-01-49 | The owner's login is public in `CODEOWNERS` | Owner (D-91) |
| T-01-52 | The owner's account can change the rule on `main`. `repo-settings --check` shows it | Owner (D-106) |

## Security Audit Trail

| Date | Threats | Closed | Open | Run by |
|---|---|---|---|---|
| 2026-12-24 | 64 | 62 | 2 | gsd-security-auditor |
| 2026-12-24 | 64 | 63 | 1 | Main session: one missing test was added |
| 2026-12-24 | 64 | 64 | 0 | Main session: the last open threat was fixed, tests first |

## Sign-Off

- [x] All threats have a disposition
- [x] The owner confirmed the accepted risks (D-106)
- [x] `threats_open: 0`
- [x] `status: verified`

**Approval:** the owner accepted the risks on 2026-12-24. The final check of the phase looks at the fix again.
