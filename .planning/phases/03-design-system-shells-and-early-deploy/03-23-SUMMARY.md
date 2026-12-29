---
phase: 03-design-system-shells-and-early-deploy
plan: "23"
created: "2026-12-29T05:57:00-06:00"
updated: "2026-12-29T05:57:00-06:00"
status: complete
subsystem: api
tags: [aspnet-core, middleware, preview-lock, noindex, open-graph, security]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: PreviewSettings and PreviewPass (03-06), share picture (03-11), test apps with the lock off (03-06), SiteAddress and PageHead (03-19)
provides:
  - PreviewLock, the step that answers first and shows "Coming soon" to everyone without a pass
  - The "Coming soon" page with its style, drawings and two fonts, held inside the program
  - A package check that refuses settings that could open the lock
affects: [03-25, 03-28, 03-31, 03-32]
actuals:
  tokens: 12650
  tasks: 3
  commits: 6
commits: 6
plan_head_before: fef0da1d416358ad49de1d33c5e5946ad4c1d7c5
plan_head_after: 5b88e4dd0915b227fb20105fda2e12fbfe629d3c
tech-stack:
  added: []
  patterns:
    - "Every address that opens without a pass stands in one exact list in PreviewLock"
    - "A file the locked page needs is embedded in the server and added to PreviewFiles.OfThePage"
    - "A test that needs a tracked file reads it through RepositoryFiles"
key-files:
  created:
    - OLMCP.Server/Shared/Preview/PreviewLock.cs
    - OLMCP.Server/Shared/Preview/PreviewFiles.cs
    - OLMCP.Server/Shared/Preview/Files/coming-soon.html
    - OLMCP.Server/Shared/Preview/Files/preview.css
    - OLMCP.Server/Shared/Preview/Files/ridgeline.svg
    - OLMCP.Server/Shared/Preview/Files/logo.svg
    - OLMCP.Server/Shared/Preview/Files/red-hat-display.woff2
    - OLMCP.Server/Shared/Preview/Files/red-hat-text.woff2
    - OLMCP.Server.Tests/Preview/PreviewLockTests.cs
    - OLMCP.Server.Tests/Preview/ComingSoonTests.cs
    - OLMCP.Server.Tests/Support/RepositoryFiles.cs
  modified:
    - OLMCP.Server/Program.cs
    - OLMCP.Server/OLMCP.Server.csproj
    - OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs
    - tools/gates/package-content.mjs
    - tools/gates/package-content.test.mjs
key-decisions:
  - "Only GET and HEAD open anything. Another method without a pass gets Coming soon, also on an open address"
  - "The lock serves the share card itself, read once from the web root, so it needs no client build to be tested"
  - "The package check also refuses a web.config that sets Preview, Site or the environment name"
  - "The share card's address is the home address for every locked address"
requirements-completed: []
coverage:
  - id: D1
    description: "Without a pass, every address but the named ones answers the whole Coming soon page with status 200, noindex, no-store and all security headers"
    requirement: DEP-12
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Preview/PreviewLockTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "A fresh host shows Coming soon before anyone sets anything, and the package brings no setting that opens it"
    requirement: DEP-12
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Preview/PreviewLockTests.cs#TheLockIsOnUnlessSwitchedOffOrInDevelopmentWithNothingSet"
        status: pass
      - kind: unit
        ref: "tools/gates/package-content.test.mjs"
        status: pass
    human_judgment: true
    rationale: "Plan 32 shows it on the real host. The package check runs on the real package in CI."
  - id: D3
    description: "The page matches the contract and names only its own files, all of which open without a pass"
    requirement: DEP-12
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Preview/ComingSoonTests.cs"
        status: pass
    human_judgment: true
    rationale: "The look is the owner's to judge (plan 31)."
  - id: D4
    description: "The preview code and the pass reach no log, and a lock without a valid code logs one line that names the setting only"
    requirement: DEP-12
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Preview/PreviewLockTests.cs#TheCodeAndThePassReachNoLog"
        status: pass
    human_judgment: false
duration: 18min
completed: 2026-12-29
---

# Phase 3 Plan 23: The lock and the Coming soon page Summary

**The server now answers every address with the navy "Coming soon" page unless the visitor holds a valid pass, and it is on before anyone sets anything. No package was added.**

## Performance

- **Duration:** about 18 min. An earlier run was cut off by a usage limit and left no file.
- **Started:** 2026-12-29T05:39:03-06:00
- **Completed:** 2026-12-29T05:57:00-06:00
- **Tasks:** 3
- **Files:** 11 new, 5 changed

## Accomplishments

- One step after the HTTPS redirect and before routing. Built files, pages and API calls are all behind it.
- Open without a pass: `/health`, `/robots.txt`, `/share-card.png`, `/preview` and the five files below `/preview-files/`. Each is compared letter by letter.
- `/preview` shows "Coming soon" until plan 25 builds the code page.
- The page has the logo mark, the parish name, the sentence and the ridgeline. No script, no inline style, no link. The content policy is unchanged.
- The two font files are byte for byte the latin files of the approved packages, version 5.3.1.

| Font file | SHA-256, same in the program and in the package |
|---|---|
| `red-hat-display.woff2` | `f7a7830b81e351f89b91f0201de71c8d937e25df5a3e31ecca9b4ee877abedb7` |
| `red-hat-text.woff2` | `59826f39dcb265c6aa94d978cc0941a083df5acc7f447324ecf6f58ad19d6b7c` |

## Task Commits

| Task | Test (failing first) | Code |
|---|---|---|
| 1. The lock answers first | `23b3897` | `4784bf6` |
| 2. The page and its files | `5366226` | `63a86eb` |
| 3. All other runs still see the real site | `e401b41` | `5b88e4d` |

## Test first

| Task | Result before the code | Evidence check |
|---|---|---|
| 1 | 65 failed, 15 passed | RED_EVIDENCE_OK |
| 2 | 16 failed, 2 passed | RED_EVIDENCE_OK |
| 3 | 12 failed, 138 passed | RED_EVIDENCE_OK |

The task 1 tests had two mistakes of their own. The test web folder had no `robots.txt`, and in Development the framework served the built page. Both were fixed. The final tests were then run again with the lock line taken out of `Program.cs`: 63 of 80 failed. The line was put back.

## Checks run, on the final code

| Check | Result |
|---|---|
| `node tools/server-tests.mjs --minimum-expected-tests 45 --fail-skips on` with coverage, published test included | 487 passed, 0 failed, 0 skipped |
| Server coverage gate | lines 99.35% (limit 90), branches 88.73% (limit 85) |
| Release build of the server tests | 0 warnings, 0 errors |
| `dotnet format --verify-no-changes`, both projects | exit 0 |
| Script tests, as CI runs them | 1599 passed, 0 failed, 0 skipped |
| Client build, then `npm run e2e` (full) | 80 passed, 0 failed, 0 skipped |
| Published app through `with-app.mjs` (lock off) | `/` and `/news` give the real page, files answer as before |
| The same published app as `Production` with nothing set | Coming soon on `/`, `/news`, `/index.html`, `/favicon.svg`, `/preview`, a real script address and `/api/v1/x`; health, `robots.txt`, share card and the stylesheet answer themselves |
| Published `web.config` and `appsettings.json` against the new patterns | no match |

## The page, looked at in a real browser

Chromium at 320 x 568, 390 x 844, 768 x 1024, 1440 x 900, 1920 x 1080 and 844 x 390, with the lock on in Development. The pictures are not in the repository.

- Navy page, white logo mark with a gold cross, the name in white, the sentence in pale blue, hills along the bottom.
- Both fonts load. No console message, no failed request, no sideways scroll, nothing to focus.
- Only the 390 px high screen scrolls, which the contract allows. The hills are 100 px high there.
- The name breaks into two lines on a phone and three on a 320 px phone. On tablet and desktop the word "Parish" stands alone on the second line.

## Decisions Made

No new ruling from the owner. See `key-decisions` above.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] The package check also reads `web.config`**
- **Found during:** Task 3
- **Issue:** The plan names `appsettings.json` only. `web.config` also ships, and a variable or start argument there could switch the lock off on the host.
- **Fix:** A package whose `web.config` sets `Preview`, `Site` or the environment name is refused. Comments do not count.
- **Files modified:** `tools/gates/package-content.mjs`, `tools/gates/package-content.test.mjs`
- **Commits:** `e401b41`, `5b88e4d`

### Other differences

- Task 1 already made `PreviewFiles.cs`, the embed line in the project file and a page with words only, which the plan lists under Task 2. The lock needs a page to answer with.
- `OLMCP.Server.Tests/Support/RepositoryFiles.cs` is not in the plan's file list. Two test classes read tracked files.

## Issues Encountered

None open. No test was flaky.

## Open for the owner

The first choice in each is the recommended one. The page is built as the contract reads, so nothing waits on these.

1. **Tab icon.** The contract says the page's "style, fonts, icon and ridgeline are separate files". I read "icon" as the logo mark, so the locked page has no tab icon: `favicon.svg` is behind the lock.
   - A. Add a copy of the approved tab icon (D-62) as one more open file.
   - B. Leave it without one.
2. **Line break of the name.** On tablet and desktop "Parish" stands alone, because the text is at most 720 px wide.
   - A. Balance the two lines. One line of style, with no change of words or sizes.
   - B. Keep it as it is.
3. **Numbers the contract does not give for this page.** The gap between logo mark and name is the same as the gap above the sentence (14 px phone, 24 px wider). The name has the weight, line height and letter spacing of the home page heading.
   - A. Keep them.
   - B. Give other numbers.
4. **Front hill.** It has the light page color, as the drawing numbers say, so a light strip closes the navy page.
   - A. Keep it as drawn.
   - B. Make the front hill navy.

## Known Stubs

None. `/preview` answering with "Coming soon" is what this plan asks for. Plan 25 puts the code page there.

## Threat Flags

None. The new open addresses are the ones in the plan's threat model.

## User Setup Required

None now. Before the first use on the host, `Preview:Code` and `Site:Address` must be set there (plan 32). Without a valid code, nobody gets past the page.

## Next Phase Readiness

- Plan 25 must let `POST /preview` through the lock. Today every method but GET and HEAD stops at it.
- Plan 25 also adds the automated compare of the two font copies with the packages.
- Plan 03-08 stays halted: two packages wait for the owner.
- DEP-12 stays open until plan 25 and the check on the real host.

Not run: Firefox and WebKit, Lighthouse, ZAP, client unit tests, typecheck and lint (no client file changed), the package check on a full package (CI does it), CI on GitHub (nothing is pushed), a real share preview in a chat app, and the real host.

## Self-Check: PASSED

All 11 new files exist and all 6 task commits are on the branch.
