---
phase: 03-design-system-shells-and-early-deploy
plan: "30"
created: "2026-12-29T19:01:54-06:00"
updated: "2026-12-29T19:01:54-06:00"
status: complete
subsystem: testing
tags: [launch-check, lighthouse, size-budgets, coverage, zap, node]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: the two page lists (03-03, 03-07), the size and lock checks (03-07, 03-25), the finished layouts and their specs (03-28, 03-29)
provides:
  - "The mark `ready` in both page lists"
  - "tools/launch-check/not-ready.mjs, the check before launch (D-248)"
  - "Fresh results of every limit on the finished layouts"
affects: [the launch phase, every plan that builds a page]
commits: 2
plan_head_before: 32f858b2aeb4469986e6094b2caaab3ae498f0f3
plan_head_after: 4de9f55d2e9d125625e0db6f484d3277001876ba
actuals:
  tokens: 4166
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns:
    - "A page that gets built is marked `ready` in its list, and only then stops showing the note"
key-files:
  created:
    - tools/launch-check/not-ready.mjs
    - tools/launch-check/not-ready.test.mjs
  modified:
    - olmcp.client/src/core/routes/pageList.ts
    - olmcp.client/src/core/routes/router.tsx
    - olmcp.client/src/modules/admin/pages/adminPageList.ts
    - olmcp.client/e2e/heads.spec.ts
    - README.md
key-decisions:
  - "The public routes of the not ready page are made from the entries without the mark"
  - "The admin mark is held to the page by a test in the admin folder, because public files may not import admin code"
requirements-completed: [WEB-06, LOAD-04, NET-04]
coverage:
  - id: D1
    description: "One command lists every page that is not ready, ends with 1 while one is left, 0 with none, and 2 when a list is empty or unreadable"
    verification:
      - kind: unit
        ref: "tools/launch-check/not-ready.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "A page shows 'This page is not ready yet.' exactly when its mark says it is not ready, and the server keeps it out of search results"
    verification:
      - kind: unit
        ref: "olmcp.client/src/core/routes/router.test.tsx"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/modules/admin/pages/AdminNotReadyPage.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/heads.spec.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The size limits, the Lighthouse limits and the coverage limits hold on the finished layouts, with no limit changed"
    requirement: NET-04
    verification:
      - kind: other
        ref: "node tools/gates/size-budgets.mjs TestResults/client-report OLMCP.Server/wwwroot"
        status: pass
      - kind: other
        ref: "node tools/gates/lighthouse-scores.mjs <reports> https://127.0.0.1:7218/"
        status: pass
    human_judgment: false
  - id: D4
    description: "The ZAP plan needs no new exception"
    verification: []
    human_judgment: true
    rationale: "ZAP does not run on this PC. This is a reading of the plan and of the answers of the app. The run on GitHub decides"
---

# Phase 3 Plan 30: Launch check and all limits Summary

One command now lists every page that is not ready, and every limit holds on the finished layouts with no limit changed.

**Duration:** about 45 minutes (18:16 to 19:01 on 2026-12-29).

## What was built

- Both page lists have the mark `ready`. Today only home has it. The router makes the "not ready" page for the public entries without it.
- `tools/launch-check/not-ready.mjs` reads both lists with Node, prints each address that is not ready and ends with 1. With none left it ends with 0. With an empty or unreadable list it ends with 2.
- One line in `README.md` says to run it before the lock is switched off for the launch. It is not a step of `ci.yml`.
- The heads test compares the mark with `noindex` in the server's answer.

## The launch check today

```
$ node tools/launch-check/not-ready.mjs
/mass-times
/news
/bulletin-board
/sacraments
/about
/contact
/give
/plan-a-visit
/mass-intentions
/privacy
/staff-sign-in
/sign-out
/admin
/admin/parish-information
/admin/pages-and-links
/admin/mass-schedule
/admin/news-and-bulletin-board
/admin/weekly-bulletins
/admin/users-and-roles
19 pages are not ready. The lock stays on until none is left.
```

Exit code 1. 19 addresses, as the plan says.

## The limits

All on the code of 4de9f55.

| Check | Result | Limit |
|---|---|---|
| Public first-load JavaScript | 117.6 KB | 150 KB |
| Admin first-load JavaScript | 120.7 KB | 250 KB |
| Admin code in public files | 4 files searched, 0 findings | none |
| Lighthouse performance, five runs | 100, 100, 99, 100, 100 (middle 100) | 90 |
| Lighthouse accessibility, lowest | 100 | 100 |
| Lighthouse best practices, lowest | 100 | 95 |
| Lighthouse SEO, lowest | 100 | 95 |
| Client coverage | lines 100%, branches 98.38%, statements 99.2%, functions 99.06% | lines 85%, branches 80% |
| Server coverage | lines 704 of 710 (99.15%), branches 283 of 310 (91.29%) | 90% and 85% |
| Script tests under `tools/` | 1689 passed, 0 failed, 0 skipped | |
| Lint rule test | 54 passed | |
| Server tests | 596 passed, 0 failed, 0 skipped | 45 at least |
| Client tests | 764 passed, 3 expected fail, 53 files | |
| Browser tests, Chromium | 738 passed (369 desktop, 369 phone) | |
| Built stylesheet | 116 tokens, 0 findings | |
| Deploy package | 437 files, 0 findings. Notices: 53 packages, 0 findings | |

Also passed: client typecheck, lint and format check, `dotnet format` for both projects, `npm audit` (0 vulnerabilities), the license, package age, runtime pack, NuGet license, client layout and commit title checks, and the reports of both test runners as CI reads them. Both browser halves said the code is in no report.

## ZAP

Read, not run. `tools/zap-plan.yaml` did not change, and I find no need for a new exception:

- The served page has no link and no form, so the spider reads what that page names, and its usual files. The new pages are reached only by the app's own scripts.
- The published app answered `/`, `/robots.txt`, `/favicon.svg`, `/news`, `/admin`, `/sitemap.xml` (404), `/no-such-page` (404) and `/admin/no-such-page` (404), each with the security policy and `nosniff`.
- The form is on the lock page only. The scan runs with the lock off (D-263), and `/preview` then answers 404.
- Since the last green run on GitHub (8f680ed, plan 35), the server's files differ only in the style of the lock page and one comment, and the start page got its "This page could not load" message.

So ZAP looks at much less than the whole site. See "Open for the owner".

## Task commits

| Commit | What |
|---|---|
| 8acdd3e | test(03-30): each page is marked ready or not, and a launch check lists the rest |
| 4de9f55 | feat(03-30): a launch check lists every page that is not ready (D-248) |

Task 2 found no fault, so it changed no file. Its record is this summary.

## TDD Gate Compliance

- RED before GREEN (8acdd3e, then 4de9f55).
  - Script tests: 15 of 15 failed, with no script yet (`RED_EVIDENCE_OK`).
  - Client tests: "only home is marked as ready" and "no admin page is marked as ready" failed on the missing mark (`RED_EVIDENCE_OK` from the JUnit report; the TAP report was refused, because some values span lines). The home row of the router test failed too.
  - Heads test: the home row failed (1 robots tag expected, 0 found), 14 passed.
- No refactor commit.

## Deviations from the plan

1. **[Rule 3] The admin mark test is in `AdminNotReadyPage.test.tsx`.** The lint rule refuses admin code in the router's test, and it was not switched off.
2. **[Rule 3] `NotReadyPage.test.tsx` changed.** Its made-up page needs `ready: false` for the type.
3. **The heads test was written in Task 1**, with the other tests of the mark.
4. **The browser suite ran as two halves at once**, not as one `npm run e2e`. Same tests.
5. **More checks than the plan names** ran: the other checks of CI that work on this PC.

**Older tests that changed:** `NotReadyPage.test.tsx` (point 2), `heads.spec.ts` (now also reads the robots tag). New tests were added to `pageList.test.ts`, `adminPageList.test.ts`, `router.test.tsx` and `AdminNotReadyPage.test.tsx`.

## Issues

- The first start of the desktop half failed before any test: the download of NuGet's vulnerability list timed out, and that warning stops the build (NU1900). The second start passed. It was the network, not a test.
- `dotnet format --verify-no-changes` failed on `OLMCP.Server/Shared/Hosting/ProxyReport.cs`: the copy on this PC had Windows line endings. Git holds it with the right ones. I rewrote the local copy, which changes nothing in git, and the check passed.

## For whoever builds a page

Set `ready` in its list and give it a route. For a public page, also give it its file in `pageFiles.ts` and its loading shape: those two still go by the list of inner pages, not by the mark. For an admin page, the router goes by `adminNotReadyAddresses`, and the tests hold that list to the marks.

## Requirements

- **WEB-06** is complete. `lucide-react` is the only icon package, lint rules refuse other icon sources, and the lint rule test passed. The logo mark and the ridgeline are drawings, not icons (UI contract).
- **NET-04** is complete. The size check searched every public file and found no admin code, and it has its own tests.
- **LOAD-04** is complete. Early loading stops with data saver on or on 2G (tests in `PageLink.test.tsx` and `loading.spec.ts`), and the early read of data refuses a save by its type. No page reads real data yet, so the data part is proven with stand-ins.
- NET-01, NET-02, WEB-07, A11Y-03 (D-344) and LOAD-02 were not touched.

## Not run

- ZAP: it needs Docker (D-52).
- Firefox and WebKit: GitHub only (D-137). Nothing was run on Linux.
- CodeQL, the database script against the SQL Server image, and the new part of that script: GitHub only.
- The pipeline itself: nothing was pushed.

## Known Stubs

The 19 pages above are stubs on purpose (D-248). The launch check lists them.

## Threat Flags

None. No new endpoint, file access or data.

## Open for the owner

**Should the ZAP scan look at more than the start page?** Today it reads the start page and the files it names. The other pages, "page not found" and the code page are not scanned. Their headers are covered by server tests and by this plan's read of the answers.

- A (recommended, because those answers hold little that the scan could judge and nothing changes before launch): leave it as it is.
- B: add a few start addresses to the scan plan (one inner page, one unknown address, the code page with the lock on) in a small later round. It may raise new findings to judge.

## Self-Check: PASSED

The files of this plan exist, both commits are in the branch, and the launch check ends with 1 today.
