---
phase: 03-design-system-shells-and-early-deploy
plan: "19"
created: "2026-12-28T00:16:30-06:00"
updated: "2026-12-28T00:16:30-06:00"
status: complete
subsystem: api
tags: [aspnet-core, static-assets, open-graph, seo, noindex, playwright]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: page answer and head markers (03-01), share picture (03-11), pageList of the public pages (03-16)
provides:
  - PageList with all 20 addresses, their titles and descriptions, and which may be listed
  - Share card tags on every known address
  - SiteAddress, the checked address from the setting Site:Address
  - The raw page file and its copies closed in the published app
affects: [03-20, 03-23, 03-24, 03-30, 03-32]
actuals:
  tokens: 9400
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 4b9074ea6d6351da274a34b8641f50e404c2cf4e
plan_head_after: 86d955dc5018319743e7f496e65c3468cfee7a7d
tech-stack:
  added: []
  patterns:
    - "A built page is made listable by Listed: true in PageList; every other page carries noindex"
    - "A new public page goes into PageList on the server and pageList.ts in the client; heads.spec.ts compares them"
    - "The site address is read once at start, from the setting only"
key-files:
  created:
    - OLMCP.Server/Shared/Pages/SiteAddress.cs
    - OLMCP.Server.Tests/Shared/Pages/PageHeadTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Pages/SiteAddressTests.cs
    - olmcp.client/e2e/heads.spec.ts
  modified:
    - OLMCP.Server/Program.cs
    - OLMCP.Server/Shared/Pages/PageList.cs
    - OLMCP.Server/Shared/Pages/PageHead.cs
    - OLMCP.Server/Shared/Pages/PageAnswer.cs
    - OLMCP.Server.Tests/Shared/Pages/PageAnswerTests.cs
    - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
    - olmcp.client/e2e/support/screens.ts
key-decisions:
  - "Admin tab titles are the page name with 'OLMC Admin', as UP-24 decided by D-292 shows"
  - "The card title is the tab title, and og:type is website; the owner has not ruled"
  - "Site:Address may end with one slash, as that is the same address; the owner has not ruled"
  - "Admin pages get the same card tags as public pages; the owner has not ruled"
  - "A missing or wrong Site:Address is logged once at start as a warning"
requirements-completed: [PUB-14]
coverage:
  - id: D1
    description: "Each of the 20 addresses answers 200 with its own title and description; other letter case and one slash at the end give the same page; unknown addresses answer 404"
    requirement: PUB-14
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Pages/PageAnswerTests.cs"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/heads.spec.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "A known address carries the share card; the address and picture come from the setting only, never from the request"
    requirement: PUB-19
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Pages/PageHeadTests.cs"
        status: pass
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Pages/SiteAddressTests.cs"
        status: pass
    human_judgment: true
    rationale: "No chat app has shown a card yet. That needs the real address on the host."
  - id: D3
    description: "/index.html, its packed copies and hashed names answer 404 in the published app, and every other file still answers"
    requirement: PUB-13
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Publishing/PublishedAppTests.cs#ThePublishedAppConnectsWithoutTheBannedLibrary"
        status: pass
    human_judgment: false
duration: 17min
completed: 2026-12-28
---

# Phase 3 Plan 19: Titles, share cards and the closed page file Summary

**The server now sends its own title, description, status and share card for all 20 addresses before any script runs, and the raw page file can no longer be opened. No package was added.**

## Performance

- **Duration:** about 17 min
- **Started:** 2026-12-28T00:00:00-06:00
- **Completed:** 2026-12-28T00:16:30-06:00
- **Tasks:** 3
- **Files:** 4 new, 7 changed

## Accomplishments

- 13 public and 7 admin addresses answer 200. `/news/` answers like `/news`. `/news//`, `/news/x` and `/admin/x` answer 404.
- Every page but home, and every 404, asks search engines not to list it.
- With `Site:Address` set, a card holds title, text, type, address, picture and picture words. Without it, it has no address and no picture.
- A false `Host` header changes nothing.
- The page file, its `.br` and `.gz` copies and hashed names answer 404 in any letter case.

## Task Commits

1. **Task 1: all 20 addresses** - `f748515` (test), `1a4529d` (feat)
2. **Task 2: share card and site address** - `42c104f` (test), `30e969a` (feat)
3. **Task 3: close the raw page file** - `2b8d97d` (test), `86d955d` (feat)

## Test first

`check tdd-red-evidence` answered `RED_EVIDENCE_OK` for a target of each task.

| Task | Before the code | Stand-ins used, not committed |
|---|---|---|
| 1, server | 29 failed, 33 passed | A `PageList.All` with the two old entries |
| 1, browser | 22 failed, 8 passed (404 for the 11 new addresses, on two screens) | none |
| 2 | 16 failed, 30 passed | `SiteAddress` that returns nothing |
| 3 | 1 failed: the list showed `index.<hash>.html` and its copies answering 200 | none |

## Proofs that the checks can fail

Both pieces of planted code were removed before the commits.

- One letter changed in a title on the server (`Sacramentz`). The browser run had 14 passed, 1 failed:
  `Expected: "Sacraments | Our Lady of Mt. Carmel Parish"`, `Received: "Sacramentz | Our Lady of Mt. Carmel Parish"`.
- The card address taken from the `Host` header: both false `Host` tests failed, with
  `og:url" content="https://other.example.org/news"` in the answer.

## Checks run, on the final code

| Check | Result |
|---|---|
| `node tools/server-tests.mjs --minimum-expected-tests 45 --fail-skips on` (with coverage, published test included) | 387 passed, 0 failed, 0 skipped |
| Server coverage gate | lines 99.25% (limit 90), branches 88.26% (limit 85) |
| Release build of the server tests | 0 warnings, 0 errors |
| `dotnet format --verify-no-changes`, both projects | exit 0 |
| Client build, then `npm run e2e` (full) | 80 passed, 0 failed, 0 skipped, 0 flaky |
| Client typecheck, lint, format:check | exit 0 |
| `npm run test:coverage` | 289 passed, 3 expected fail (older tests of the console rule) |
| Script tests, as CI runs them | 1585 passed, 0 failed, 0 skipped |

The plan's filtered server commands were also run during the tasks and passed.

Not run: Firefox and WebKit, Lighthouse, ZAP, the client size, theme and layout gates (no file under `src` changed), CI on GitHub (nothing is pushed), a real share preview in a chat app, and the real host.

## Decisions Made

See `key-decisions`. One reading needs a note. The UI contract says "..." stands for the parish name, and also writes six admin titles as "... | OLMC Admin". Read that way, all six would have the same title. UP-24, decided by D-292, gives "Mass Schedule | OLMC Admin", so the page name was used.

## Deviations from Plan

- **`e2e/support/screens.ts`** is not in the plan's file list. The dispatch asked for it: the mark `unknownToServer` is gone from 11 addresses and stays for `/no-such-page`.
- **"HEAD without a body"** is checked in the browser suite, not in the server test. The test server keeps the body; the real web server drops it.
- **"Another method is still refused"** answers 401, as before this plan.

**Total deviations:** none under the deviation rules. No change of scope.

## Issues Encountered

None.

## Open for the owner

Each was built as option A. Changing one is a few minutes.

**1. A slash at the end of `Site:Address`.** The plan says "`https` with a host name alone".
- A (recommended, built): `https://example.org/` is accepted, as it is the same address. Browsers often copy it that way.
- B: only without the slash. With it, the card has no address and no picture.

**2. The title on a shared card.**
- A (recommended, built): the tab title, such as "News | Our Lady of Mt. Carmel Parish".
- B: the page name alone, such as "News".

**3. Card tags on admin pages.**
- A (recommended, built): the same tags as other pages. They hold no data.
- B: none below `/admin`.

## Known Stubs

None added. The twelve public pages and the admin pages are not built yet (D-248).

## Threat Flags

None. The threats T-03-38 to T-03-40 of the plan are covered by tests. No package was added (T-03-SC).

## User Setup Required

`Site:Address` is set on the host in plan 32. Until then shared links have no picture, and each start writes one warning to the log. This also shows in Development and in test runs.

## Next Phase Readiness

- **Plans 20 and 24:** the app does not know the admin addresses yet. The server answers 200 with the admin title, then the app shows the public "page not found" and changes the title. The same holds for an unknown admin address until plan 24.
- **Plan 23:** the lock's card is separate. Reuse the site address that `Program.cs` reads, so the warning is not written twice.
- **A plan that builds a page:** set `Listed: true` for it in `PageList`, or search engines will not list it.
- 03-08 stays halted for the owner.
- PUB-13 and WEB-09 stay open, as later plans share them. PUB-19 stays open too: news posts do not exist yet, and the picture needs the setting on the host.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-28*

## Self-Check: PASSED

The four new files exist, and the six commits are in the branch history.
