---
phase: "3"
slug: "design-system-shells-and-early-deploy"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-27T16:36:27-06:00"
updated: "2026-12-30T18:32:27-06:00"
---

# Phase 3: Validation Strategy

> How each part of this phase is checked while it is built. It comes from "Validation Architecture" in `03-RESEARCH.md`.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| Server | xunit.v3 on Microsoft.Testing.Platform, `OLMCP.Server.Tests` |
| Client | Vitest 5.1.2 in browser mode, config in `olmcp.client/vite.config.ts` |
| Browser | Playwright 1.66.0 against the published app, `olmcp.client/playwright.config.ts` |
| Tools | `node --test`, one test file beside each script |
| Quick run command | `npm run test` in `olmcp.client`, or `node tools/server-tests.mjs --filter-class <name>`, or `node --test tools/deploy/<name>.test.mjs` |
| Full suite command | `node tools/server-tests.mjs`, then `npm run typecheck`, `npm run lint`, `npm run test:coverage`, `npm run build`, `npm run e2e` in `olmcp.client`, then `node --test "tools/**/*.test.mjs"` |

Before a server run, a build or an end-to-end run on the owner's PC, check that no other project is busy.

**Measured runtime (2026-12-30):** the full check on the PC takes 11 to 14 minutes. In it: client 93 s, server 95 s, tool scripts 399 s, browser tests 11 minutes for each size, some of them at the same time. The weekly run on GitHub takes about 20 minutes.

---

## Sampling Rate

- **Per task commit:** the quick command of the changed side, plus `npm run typecheck` and `npm run lint` for client work.
- **Per wave merge:** the full suite, on a machine with no other project running.
- **Phase gate:** full suite green in CI, the size and Lighthouse limits met, then the manual checks, before `/gsd-verify-work`.

---

## Per-Task Verification Map

"08-T2" means Plan 08, Task 2. The waves follow the plans of the row. The state of each row is from 2026-12-30. Plans 32 and 33 are now 06-01 and 06-02 in Phase 6 (D-337), so waves 13 and 14 are there too. File names are those of the plans, which differ from the first draft in a few places. A server filter is used with `node tools/server-tests.mjs`. Browser tests need `npm --prefix olmcp.client run build` first.

| Req ID | Behavior | Test Type | Plan and Task | Wave | Automated Command | File Exists? | Status |
|--------|----------|-----------|---------------|------|-------------------|-------------|--------|
| WEB-04 | Built CSS has our tokens and no default palette name | tool | 08-T2, 08-T3, 28-T3 | 2, 9 | `node --test "tools/gates/theme-tokens.test.mjs"` | Yes | green |
| WEB-05 | Sizes, colors and words of the contract | browser, plus owner's look | 11-T1, 11-T2, 18-T1, 18-T2, 20-T1, 21-T1, 22-T1, 28-T3, 31-T2 | 3, 6, 7, 9, 12 | `npm --prefix olmcp.client run e2e -- design.spec.ts` | Yes | green |
| WEB-06 | No icon source besides `lucide-react`. The shell stays while pages change | lint, component | 03-T3, 08-T1, 34-T2, 18-T1, 26-T1, 30-T2 | 1, 2, 5, 6, 8, 11 | `node --test "tools/gates/lint-rules.check.mjs"`, after `npm ci` | Yes | green |
| WEB-07 | Pages use the shared parts of this phase. Stays open after it (D-312) | component | 10-T1, 10-T2 | 3 | `npm --prefix olmcp.client run test -- src/ui` | Yes | green, stays open (D-312) |
| WEB-08 | Fonts load from the app only, notices hold both texts | browser, tool | 02-T3, 08-T1, 28-T3 | 1, 2, 9 | `node --test "tools/gates/notices.test.mjs"`, `npm --prefix olmcp.client run e2e -- design.spec.ts` | Yes | green |
| WEB-09 | The name on every screen, head and offline page | unit, browser | 09-T3, 12-T1, 16-T1, 19-T1, 24-T2 | 2, 3, 4, 5, 7 | `npm --prefix olmcp.client run e2e -- heads.spec.ts` | Yes | green for the screens, emails later (B-103) |
| NET-01 | JSON, time limit, cancel, typed errors, steps. Stays open until Phase 5 (D-310) | unit | 03-T1, 03-T2 | 1 | `npm --prefix olmcp.client run test -- src/core/api` | Yes | green, stays open until Phase 5 (D-310) |
| NET-02 | Only `core/api` calls `fetch`. The two service folders come with the first real calls. Stays open after this phase (D-319) | lint | 03-T3 | 1 | `node --test "tools/gates/lint-rules.check.mjs"`, after `npm ci` | Yes | green, stays open (D-319) |
| NET-04 | No admin code in public files, with a planted failure | tool | 03-T3, 07-T1, 07-T2, 20-T1, 20-T3, 30-T2 | 1, 2, 6, 11 | `node --test "tools/gates/size-budgets.test.mjs"` | Yes | green |
| LOAD-01 | Skeleton and page have the same boxes, 200 ms wait | component | 26-T1 | 8 | `npm --prefix olmcp.client run test -- src/components src/layouts src/modules` | Yes | green |
| LOAD-02 | Page files load only when opened, arch picture is not lazy | browser | 01-T3, 16-T1, 21-T2, 26-T3 | 1, 4, 6, 8 | `npm --prefix olmcp.client run e2e -- loading.spec.ts` | Yes | green for page files, pictures in Phase 7 (D-391) |
| LOAD-03 | Hover, focus and touch start the load | browser | 34-T2, 26-T3 | 5, 8 | `npm --prefix olmcp.client run e2e -- loading.spec.ts` | Yes | green for code, data later (D-392) |
| LOAD-04 | Data saver and 2G switch it off | unit | 34-T1, 34-T2, 24-T1, 26-T3, 30-T2 | 5, 7, 8, 11 | `npm --prefix olmcp.client run test -- src/core/routes` | Yes | green with stand-ins, data later (D-392) |
| UI-01 | No sideways scroll at 320, 390, 767, 768, 834, 1180, 1279, 1280, 1440, 1920 and at 844 by 390 | browser | 06-T2, 21-T2, 22-T2, 28-T1 | 2, 6, 7, 9 | `npm --prefix olmcp.client run e2e -- screens.spec.ts` | Yes | green |
| UI-02 | The right layout on both sides of 768 and 1280 | browser | 12-T2, 18-T2, 22-T2, 28-T1 | 3, 6, 7, 9 | `npm --prefix olmcp.client run e2e -- screens.spec.ts` | Yes | green |
| UI-03 | Every visible control is at least 44 by 44 | browser | 10-T1, 22-T1, 28-T2 | 3, 7, 9 | `npm --prefix olmcp.client run e2e -- targets.spec.ts` | Yes | green |
| A11Y-01 | axe finds nothing on each page, open menu, skeleton, error and lock page | browser | 29-T1 | 10 | `npm --prefix olmcp.client run e2e -- accessibility.spec.ts` | Yes | green |
| A11Y-02 | Tab order, Escape, ring color by surface | browser | 12-T1, 12-T2, 16-T2, 18-T1, 29-T2 | 3, 4, 6, 10 | `npm --prefix olmcp.client run e2e -- keyboard.spec.ts` | Yes | green |
| A11Y-03 | "Loading." once, errors announced, focus on the heading | component, server | 12-T1, 25-T2, 26-T1, 29-T1 | 3, 7, 8, 10 | `npm --prefix olmcp.client run test -- src/hooks src/components`, `--filter-class "*PreviewFormTests"` | Yes | green, saving and deleting later (D-344) |
| A11Y-04 | Nothing animates with reduced motion | browser | 10-T1, 26-T3, 29-T1 | 3, 8, 10 | `npm --prefix olmcp.client run e2e -- loading.spec.ts` | Yes | green |
| A11Y-05 | Keyboard and screen reader check | **manual**, by the owner | 31-T3, 06-02 T1 | 12, 14 | none: a person has to listen | Record in `03-OWNER-CHECK.md`, then UAT | done by the owner, `03-OWNER-CHECK.md` (D-393) |
| ADM-01 | Sidebar, strip, header menu | browser | 20-T1, 20-T2, 20-T3, 24-T1, 29-T2 | 6, 7, 10 | `npm --prefix olmcp.client run e2e -- admin-shell.spec.ts` | Yes | green |
| PUB-13 | Unknown address: words and status 404 | server, browser | 01-T2, 16-T1, 19-T1, 24-T1 | 1, 4, 5, 7 | `--filter-class "*PageAnswerTests"`, `npm --prefix olmcp.client run e2e -- pages.spec.ts` | Yes | green |
| PUB-14 | Own title and description per page, same on both sides | server, browser | 01-T1, 11-T3, 19-T1 | 1, 3, 5 | `--filter-class "*PageAnswerTests"`, `npm --prefix olmcp.client run e2e -- heads.spec.ts` | Yes | green |
| PUB-19 | Share tags without scripts, encoded, site address from the setting | server | 01-T1, 19-T2 | 1, 5 | `--filter-class "*PageHeadTests"` | Yes | green, news posts in Phase 9 |
| DEP-01 | Only `workflow_dispatch` | tool | 17-T1, 17-T2, 35-T1, 06-01 T3 | 4, 5, 13 | `node --test "tools/gates/workflow-content.test.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-02 | Wrong SHA, failed run, missing scan, expired or changed package all stop it. No build step | tool | 04-T1, 04-T2, 17-T2, 06-01 T3 | 1, 4, 13 | `node --test "tools/deploy/find-package.test.mjs"`, `node --test "tools/deploy/download-package.test.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-03 | Order of steps, also when one fails | tool with a fake Web Deploy | 14-T1, 14-T2, 06-01 T3 | 3, 13 | `node --test "tools/deploy/deploy.test.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-04 | Each option does only its part | tool | 09-T1, 14-T2, 15-T1, 35-T2, 06-01 T3 | 2, 3, 5, 13 | `node --test "tools/deploy/deploy.test.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-05 | Job names `production`, settings script limits it to `main` | tool, manual | 05-T1, 05-T2, 17-T2, 06-01 T2 | 1, 4, 13 | `node --test "tools/repo-settings/**/*.test.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-06 | Self-contained `win-x64` starts | server, manual | 02-T2, 06-01 T3 | 1, 13 | `--filter-trait "Category=Published"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-07 | The box must be ticked (D-302) | tool, manual | 14-T2, 17-T2, 06-01 T2 | 3, 4, 13 | `node --test "tools/deploy/deploy.test.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-08 | One group, no cancel | tool | 17-T1, 17-T2, 06-02 T3 | 4, 14 | `node --test "tools/gates/workflow-content.test.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-09 | Keep rules with real Web Deploy between two temporary folders | tool, Windows only | 02-T2, 09-T2, 14-T2, 15-T1, 35-T2, 27-T1, 06-01 T3, 06-02 T3 | 1, 2, 3, 5, 8, 13, 14 | `node --test "tools/deploy/keep-rules.check.mjs"` | Yes | green, the host part is in Phase 6 (D-337) |
| DEP-11 | Healthy on the host, second deploy keeps the marker | **manual**, by the owner | 27-T1, 06-01 T3, 06-02 T1, 06-02 T3 | 8, 13, 14 | none: needs the real host | `06-HOST-PROOF.md` | waits for the host, Phase 6 (D-337) |
| DEP-12 | Lock covers pages, scripts and pictures. Tries, 30 days, changed code, `noindex` | server, browser | 06-T1, 13-T1, 13-T2, 23-T1, 23-T2, 25-T1, 25-T3, 27-T2, 06-01 T3 | 2, 3, 6, 7, 8, 13 | `--filter-class "*PreviewLockTests"`, `npm --prefix olmcp.client run e2e -- lock.spec.ts` | Yes | green, the host part is in Phase 6 (D-337) |

`DEP-09` needs Windows. CI already has a Windows job, `published-app`. A skipped script test fails the Linux job (D-84), so put this test where only the Windows job runs it.

The lock browser test needs the app with the lock on, while all others need it off. Use a second Playwright project with its own server and port.

---

## Wave 0 Requirements

- [x] Shared browser test helper: the console and policy watcher of `home.spec.ts`, moved out so every new file uses it
- [x] A list of pages, widths and states that the width, axe and target tests share
- [x] The lock set to off by the shared test app and in all present runs, before the lock exists
- [x] A second Playwright project with the lock on
- [x] `tools/deploy/` with a fake Web Deploy and a fake GitHub API for tests
- [x] A server test helper with a small page file that holds the marker. `PageFolder` is the start
- [x] `size-budgets.mjs` with lists of start files, and fixtures for a planted admin import
- [x] Font exceptions in `package-exceptions.json`

No framework install is needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The look matches the design | WEB-05 | The owner judges the look | Compare each screen with the design at the widths of `03-UI-SPEC.md` |
| Keyboard and screen reader check | A11Y-05 | A person has to listen | Go through each page and the menu with the keyboard, then with a screen reader. Record it in the UAT file |
| The database script is applied before a deploy | DEP-07 | The owner runs it by hand | Apply the script of that version, then tick the box in the Run window (D-302) |
| The app is healthy on the real host, and a second deploy keeps the marker | DEP-11 | It needs the real host | Follow the first deploy checklist of `03-RESEARCH.md`. The first time, also look at the folder in the host's file manager (D-305) |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies. Of 79 tasks, three have none, because each is a step of the owner: 03-31 T2 and T3, and 03-35 T1
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency is measured and written down
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** 2026-12-30. Checked by the session at `cc5199a`: every named test file exists. On GitHub `ci`, `codeql` and `hygiene` passed, and so did the weekly run 52863023712, with 754 browser tests each in Chromium, Firefox and WebKit, none skipped.

## Validation Audit 2026-12-30

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
