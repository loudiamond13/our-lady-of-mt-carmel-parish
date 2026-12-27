---
phase: "3"
slug: "design-system-shells-and-early-deploy"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-27T16:36:27-06:00"
updated: "2026-12-27T16:36:27-06:00"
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

**Estimated runtime:** not measured yet.

---

## Sampling Rate

- **Per task commit:** the quick command of the changed side, plus `npm run typecheck` and `npm run lint` for client work.
- **Per wave merge:** the full suite, on a machine with no other project running.
- **Phase gate:** full suite green in CI, the size and Lighthouse limits met, then the manual checks, before `/gsd-verify-work`.

---

## Per-Task Verification Map

The task, plan and wave of each row are filled in once the plans exist. Every row is pending.

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| WEB-04 | Built CSS has our tokens and no default palette name | tool | `node --test tools/gates/theme-tokens.test.mjs` | No, Wave 0 |
| WEB-05 | Sizes, colors and words of the contract | browser, plus owner's look | `npm run e2e -- design.spec.ts` | No, Wave 0 |
| WEB-06 | No icon source besides `lucide-react` | lint or tool | `npm run lint` | Rule missing |
| WEB-07 | Pages use the shared parts | component | `npm run test -- src/ui` | No |
| WEB-08 | Fonts load from the app only, notices hold both texts | browser, tool | `npm run e2e -- fonts.spec.ts`, `node --test tools/gates/notices.test.mjs` | Partly |
| WEB-09 | The name on every screen, head and offline page | unit, browser | `npm run e2e -- pages.spec.ts` | No |
| NET-01 | JSON, time limit, cancel, typed errors, steps | unit | `npm run test -- src/core/api` | No |
| NET-02 | Only `core/api` calls `fetch` | lint | `npm run lint` | Rule missing |
| NET-04 | No admin code in public files, with a planted failure | tool | `node --test tools/gates/size-budgets.test.mjs` | Extend |
| LOAD-01 | Skeleton and page have the same boxes, 200 ms wait | component | `npm run test -- src/layouts` | No |
| LOAD-02 | Page files load only when opened, arch picture is not lazy | browser | `npm run e2e -- loading.spec.ts` | No |
| LOAD-03 | Hover, focus and touch start the load | browser | same file | No |
| LOAD-04 | Data saver and 2G switch it off | unit | `npm run test -- src/core/routes` | No |
| UI-01 | No sideways scroll at 320, 390, 767, 768, 834, 1180, 1279, 1280, 1440, 1920 and at 844 by 390 | browser | `npm run e2e -- widths.spec.ts` | No |
| UI-02 | The right layout on both sides of 768 and 1280 | browser | same file | No |
| UI-03 | Every visible control is at least 44 by 44 | browser | `npm run e2e -- targets.spec.ts` | No |
| A11Y-01 | axe finds nothing on each page, open menu, skeleton, error and lock page | browser | `npm run e2e -- axe.spec.ts` | Home only |
| A11Y-02 | Tab order, Escape, ring color by surface | browser | `npm run e2e -- keyboard.spec.ts` | No |
| A11Y-03 | "Loading." once, errors announced, focus on the heading | component | `npm run test -- src/hooks` | No |
| A11Y-04 | Nothing animates with reduced motion | browser | `npm run e2e -- loading.spec.ts` | No |
| A11Y-05 | Keyboard and screen reader check | **manual**, by the owner | none: a person has to listen | Record in UAT |
| ADM-01 | Sidebar, strip, header menu | browser | `npm run e2e -- admin-shell.spec.ts` | No |
| PUB-13 | Unknown address: words and status 404 | server, browser | `--filter-class *PageAnswerTests`, `npm run e2e -- home.spec.ts` | Change the 200 test |
| PUB-14 | Own title and description per page, same on both sides | server, tool | `--filter-class *PageListTests` | No |
| PUB-19 | Share tags without scripts, encoded, site address from the setting | server | `--filter-class *PageHeadTests` | No |
| DEP-01 | Only `workflow_dispatch` | tool | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| DEP-02 | Wrong SHA, failed run, missing scan, expired or changed package all stop it. No build step | tool | `node --test tools/deploy/find-package.test.mjs` | No |
| DEP-03 | Order of steps, also when one fails | tool with a fake Web Deploy | `node --test tools/deploy/deploy.test.mjs` | No |
| DEP-04 | Each option does only its part | tool | same file | No |
| DEP-05 | Job names `production`, settings script limits it to `main` | tool | `node --test tools/repo-settings/repo-settings.test.mjs` | Extend |
| DEP-06 | Self-contained `win-x64` starts | server | `--filter-trait "Category=Published"` | Yes |
| DEP-07 | The box must be ticked (D-302) | tool, manual | `node --test tools/deploy/deploy.test.mjs` | No |
| DEP-08 | One group, no cancel | tool | `node --test tools/gates/workflow-content.test.mjs` | Extend |
| DEP-09 | Keep rules with real Web Deploy between two temporary folders | tool, Windows only | `node --test tools/deploy/keep-rules.test.mjs` | No |
| DEP-11 | Healthy on the host, second deploy keeps the marker | **manual**, by the owner | none: needs the real host | Checklist |
| DEP-12 | Lock covers pages, scripts and pictures. Tries, 30 days, changed code, `noindex` | server, browser | `--filter-class *PreviewLockTests`, `npm run e2e -- lock.spec.ts` | No |

`DEP-09` needs Windows. CI already has a Windows job, `published-app`. A skipped script test fails the Linux job (D-84), so put this test where only the Windows job runs it.

The lock browser test needs the app with the lock on, while all others need it off. Use a second Playwright project with its own server and port.

---

## Wave 0 Requirements

- [ ] Shared browser test helper: the console and policy watcher of `home.spec.ts`, moved out so every new file uses it
- [ ] A list of pages, widths and states that the width, axe and target tests share
- [ ] The lock setting set to off in all present runs, before the lock exists
- [ ] A second Playwright project with the lock on
- [ ] `tools/deploy/` with a fake Web Deploy and a fake GitHub API for tests
- [ ] A server test helper with a small page file that holds the marker. `PageFolder` is the start
- [ ] `size-budgets.mjs` with lists of start files, and fixtures for a planted admin import
- [ ] Font exceptions in `package-exceptions.json`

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

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency is measured and written down
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
