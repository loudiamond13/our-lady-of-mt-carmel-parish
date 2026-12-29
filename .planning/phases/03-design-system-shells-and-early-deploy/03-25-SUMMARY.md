---
phase: 03-design-system-shells-and-early-deploy
plan: "25"
created: "2026-12-29T06:32:00-06:00"
updated: "2026-12-29T06:32:00-06:00"
status: complete
subsystem: api
tags: [aspnet-core, preview-lock, form, cookie, rate-limit, playwright, security]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: PreviewLock and the Coming soon page (03-23), PreviewPass (03-06), TryCounter (03-13), PageHead (03-19)
provides:
  - The code page at /preview, the only address that takes POST without a pass
  - A second app with the lock on in every browser run, with a code made by chance
  - A search of every browser run for its code, which fails the run
affects: [03-28, 03-29, 03-31, 03-32]
actuals:
  tokens: 18250
  tasks: 3
  commits: 6
commits: 6
plan_head_before: c94f21a3414583b7281546836169e26a4b2579ea
plan_head_after: 6d8a5e1bde6b66d65b97cedff9320eed58b6f6d7
tech-stack:
  added: []
  patterns:
    - "A browser test that needs the lock sets baseURL to lockedOrigin"
    - "A spec that types the preview code switches traces off and presses one key at a time"
    - "All browser tests of a run share 20 wrong codes; a test that only needs an error sends an empty code"
key-files:
  created:
    - OLMCP.Server/Shared/Preview/PreviewForm.cs
    - OLMCP.Server/Shared/Preview/Files/preview.html
    - OLMCP.Server/Shared/Preview/Files/show-code.js
    - OLMCP.Server.Tests/Preview/PreviewFormTests.cs
    - olmcp.client/e2e/lock.spec.ts
    - olmcp.client/e2e/codeSearch.spec.ts
    - olmcp.client/e2e/support/codeSearch.ts
  modified:
    - OLMCP.Server/Shared/Preview/PreviewLock.cs
    - OLMCP.Server/Shared/Preview/PreviewFiles.cs
    - OLMCP.Server/Shared/Preview/PreviewPass.cs
    - OLMCP.Server/Shared/Preview/Files/preview.css
    - OLMCP.Server/Shared/Pages/PageHead.cs
    - OLMCP.Server.Tests/Preview/PreviewLockTests.cs
    - OLMCP.Server.Tests/Preview/ComingSoonTests.cs
    - olmcp.client/playwright.config.ts
    - olmcp.client/e2e/health.spec.ts
key-decisions:
  - "Only /preview, by its exact name, takes POST without a pass. Every other method and address stays closed"
  - "An empty code and a form the page could not have sent are not counted as tries"
  - "With no valid code set the code page still shows and every try is refused, so nobody can tell from outside"
requirements-completed: []
coverage:
  - id: D1
    description: "The right code gives a 30 day __Host- cookie and lands on the home page; a wrong one explains the mistake and returns no typed text"
    requirement: DEP-12
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Preview/PreviewFormTests.cs"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/lock.spec.ts"
        status: pass
    human_judgment: true
    rationale: "Plan 32 shows it on the real host."
  - id: D2
    description: "After 20 wrong codes every new try waits with status 429, and an open browser still sees the site"
    requirement: DEP-12
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Preview/PreviewFormTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The code page has the words, sizes and colors of the contract and works with the keyboard alone and without scripts"
    requirement: A11Y-03
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Preview/PreviewFormTests.cs"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/lock.spec.ts"
        status: pass
    human_judgment: true
    rationale: "The look is the owner's to judge (plan 31). Screen readers were not tried by a person."
  - id: D4
    description: "The preview code of a browser run is in no report, log or output, and the run fails when it is"
    requirement: DEP-12
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/codeSearch.spec.ts"
        status: pass
    human_judgment: false
duration: 26min
completed: 2026-12-29
---

# Phase 3 Plan 25: The code page Summary

**The owner can now type the preview code at `/preview` and see the unfinished site. Real browsers prove the lock, and every browser run searches itself for its code. No package was added.**

## Performance

- **Duration:** about 26 min
- **Started:** 2026-12-29T06:06:49-06:00
- **Completed:** 2026-12-29T06:32:00-06:00
- **Tasks:** 3
- **Files:** 7 new, 9 changed

## Accomplishments

- The code page with the words of the contract, "Show code", and the error above the field.
- The cookie is looked at before the counter. One counter for the whole app. An empty code never reaches it.
- The form is read by hand, up to 1 KB.
- With no valid code set, nobody gets in, whatever is typed.
- Playwright starts a second copy of the published app with the lock on, on port 7220.
- The two fonts of the lock are the same bytes, by SHA-256, as the latin files of the approved client packages.
- The content policy is unchanged. No inline style or script.

## Task Commits

| Task | Test (failing first) | Code |
|---|---|---|
| 1. The form that opens the site | `90baf9c` | `e4c8458` |
| 2. The code page | `c96d1aa` | `4f1c6c7` |
| 3. Real browsers with the lock on | `4693836` | `6d8a5e1` |

## Test first

| Task | Result before the code | Evidence check |
|---|---|---|
| 1 | 37 failed, 1 passed (38) | RED_EVIDENCE_OK |
| 2 | 16 failed, 61 passed (77) | RED_EVIDENCE_OK |
| 3, the code search | 7 failed, 1 passed (8) | RED_EVIDENCE_OK |

The lock tests in `lock.spec.ts` prove what tasks 1 and 2 built, so they were not expected to fail first. Two of them did fail once, in both browsers, on a mistake of their own: the sideways scroll check counted the ridgeline drawing, which its box cuts off on narrow screens. The check now measures the box. It first confirms that the box hides what is over the edge.

## The search for the code is proven to fail

For one temporary run, never committed, the search looked for a clearly fake marker in place of the code, and a temporary test planted that marker. The run ended with exit 1 and named four places: the output of the run, the report, the result folder and the log of an app. The same test with the real search ended with exit 0. Both temporary changes were removed. `codeSearch.spec.ts` also covers a missing report, a missing log and a missing code.

## Checks run, on the final code

| Check | Result |
|---|---|
| `node tools/server-tests.mjs --filter-class "*PreviewFormTests" --minimum-expected-tests 10` | 59 passed, 0 failed, 0 skipped |
| The same with `*ComingSoonTests`, minimum 16 | 77 passed, 0 failed, 0 skipped |
| All server tests with coverage, `--fail-skips on`, published test included | 553 passed, 0 failed, 0 skipped |
| Server coverage gate | lines 99.47% (limit 90), branches 90.8% (limit 85) |
| Release build of the server tests | 0 warnings, 0 errors |
| `dotnet format --verify-no-changes`, both projects | exit 0 |
| Script tests, as CI runs them | 1599 passed, 0 failed, 0 skipped |
| Lint rule check with planted files | 54 passed, 0 failed, 0 skipped |
| Client typecheck, lint, format check | no finding |
| Client tests with coverage | 289 passed, 3 expected fail, 0 failed; lines 100%, branches 98.41% |
| Client build, then `npm run e2e` (full) | 122 passed, 0 failed, 0 skipped; code search clean |
| Browser report gate, theme token check, client layout check | exit 0; 116 tokens, 0 findings |

## Browsers

- **Ran here:** Chromium, desktop and phone size.
- **Only on GitHub:** Firefox and WebKit, in the weekly or a by-hand run of all browsers. They have not run on these tests yet. Two points could differ there: the keyboard order in WebKit, and the dropped connection test. That test asserts the browser's own error page in Chromium only, and only the lost request elsewhere.

## The page, looked at

Chromium at 390 x 844, 1440 x 900, 320 x 568 and 844 x 390, with the lock on. Plain, "Enter the code.", code shown, wrong code, and "Too many tries". The pictures are not in the repository.

- A white panel in the middle of a light page: heading, one sentence, label, field, "Show code", one blue button across the panel.
- An error stands in red between the label and the field. The field has a red border and, with focus, a blue ring.
- At 320 px the heading takes two lines. The "Too many tries" sentence takes two lines on a phone.
- At 844 x 390 the page scrolls a little up and down. Nothing scrolls sideways.

## Decisions Made

No new ruling from the owner. See `key-decisions` above.

## Deviations from Plan

### Auto-fixed Issues

None.

### Other differences

- Task 1 already made `preview.html` and the code that serves it. The form needs a page to answer with.
- `PreviewPass.cs`: the 30 days are now readable by the form, which sets the cookie.
- `PageHead.cs`: the tab title can differ from the title of the share card. The error title must not reach a shared link.
- `ComingSoonTests.cs`: the exact list of colors in `preview.css` grew with the code page.
- `PreviewLockTests.cs`: `/preview` moved from the closed cases to its own, with more closed spellings and methods.
- `codeSearch.ts` and `codeSearch.spec.ts` are not in the plan's file list. The search has its own tests.
- `OLMCP.Server.csproj` is in the list but did not change. It already embeds every file of the folder.

## For later plans

- Plans 28 and 29: read the comment at the top of `lock.spec.ts` before adding a browser test that types a code.
- The code search is a reporter in `playwright.config.ts`. A run with `--reporter` on the command line replaces the list, so it is then not searched. CI runs `npm run e2e` with no such option.

## Issues Encountered

None open. No test was flaky.

## Open for the owner

The first choice in each is the recommended one. The page is built as the contract reads, so nothing waits on these.

1. **What the contract does not give for the code page.** Gaps between the parts (8, 24, 8 and 16 px), the error in normal weight between label and field, the browser's own check box, the main button style, 16 px body text, text aligned left, no logo.
   - A. Keep them.
   - B. Give other numbers or looks.
2. **A form the page could not have sent** (over 1 KB, another type, two codes). It gets "That code is not right" and is not counted as a try. The 1 KB limit is mine; the contract gives none.
   - A. Keep it.
   - B. Count these as tries too.
3. **No valid code set on the host.** The code page still shows and refuses every try.
   - A. Keep it. Nobody outside can tell whether a code is set.
   - B. Show "Coming soon" at `/preview` until a code is set.
4. **Link to `/preview` shared in a chat.** It shows the same card as any other address, with "Coming soon".
   - A. Keep it.
   - B. No share card for this page.

The tab icon question of plan 23 also covers this page: it has no tab icon.

DEP-12 stays open until it is seen on the real host. A11Y-03 is shared with later plans.

## Self-Check: PASSED

All 7 new files and all 6 commits are present.
