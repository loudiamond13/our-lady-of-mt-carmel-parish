---
phase: 03-design-system-shells-and-early-deploy
created: "2026-12-29T19:42:31-06:00"
updated: "2026-12-30T18:24:32-06:00"
reviewed: "2026-12-29T19:39:27-06:00"
depth: standard
files_reviewed: 233
files_reviewed_list:
  - .claude/CLAUDE.md
  - .github/workflows/ci.yml
  - .github/workflows/deploy.yml
  - .github/workflows/hygiene.yml
  - .gitignore
  - OLMCP.Server.Tests/Hosting/HostReportTests.cs
  - OLMCP.Server.Tests/Hosting/ProxyReportTests.cs
  - OLMCP.Server.Tests/Preview/ComingSoonTests.cs
  - OLMCP.Server.Tests/Preview/PreviewFormTests.cs
  - OLMCP.Server.Tests/Preview/PreviewLockTests.cs
  - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
  - OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs
  - OLMCP.Server.Tests/Shared/Pages/PageAnswerTests.cs
  - OLMCP.Server.Tests/Shared/Pages/PageHeadTests.cs
  - OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs
  - OLMCP.Server.Tests/Shared/Security/SecurityHeaderTests.cs
  - OLMCP.Server.Tests/Support/AppFactory.cs
  - OLMCP.Server.Tests/Support/AppFactoryTests.cs
  - OLMCP.Server.Tests/Support/CapturedLogs.cs
  - OLMCP.Server.Tests/Support/PageFolder.cs
  - OLMCP.Server.Tests/Support/RepositoryFiles.cs
  - OLMCP.Server.Tests/Support/TestApp.cs
  - OLMCP.Server.Tests/Unit/Shared/Pages/SiteAddressTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Preview/PreviewPassTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Preview/PreviewSettingsTests.cs
  - OLMCP.Server.Tests/Unit/Shared/Preview/TryCounterTests.cs
  - OLMCP.Server/OLMCP.Server.csproj
  - OLMCP.Server/Program.cs
  - OLMCP.Server/Shared/Hosting/HostReport.cs
  - OLMCP.Server/Shared/Hosting/KeepFolder.cs
  - OLMCP.Server/Shared/Hosting/ProxyReport.cs
  - OLMCP.Server/Shared/Logging/SafeSink.cs
  - OLMCP.Server/Shared/Pages/PageAnswer.cs
  - OLMCP.Server/Shared/Pages/PageHead.cs
  - OLMCP.Server/Shared/Pages/PageList.cs
  - OLMCP.Server/Shared/Pages/SiteAddress.cs
  - OLMCP.Server/Shared/Preview/Files/coming-soon.html
  - OLMCP.Server/Shared/Preview/Files/preview.css
  - OLMCP.Server/Shared/Preview/Files/preview.html
  - OLMCP.Server/Shared/Preview/Files/show-code.js
  - OLMCP.Server/Shared/Preview/PreviewFiles.cs
  - OLMCP.Server/Shared/Preview/PreviewForm.cs
  - OLMCP.Server/Shared/Preview/PreviewLock.cs
  - OLMCP.Server/Shared/Preview/PreviewPass.cs
  - OLMCP.Server/Shared/Preview/PreviewSettings.cs
  - OLMCP.Server/Shared/Preview/TryCounter.cs
  - OLMCP.Server/web.config
  - README.md
  - olmcp.client/.oxlintrc.json
  - olmcp.client/e2e/accessibility.spec.ts
  - olmcp.client/e2e/admin-pages.spec.ts
  - olmcp.client/e2e/admin-shell.spec.ts
  - olmcp.client/e2e/codeSearch.spec.ts
  - olmcp.client/e2e/design.spec.ts
  - olmcp.client/e2e/heads.spec.ts
  - olmcp.client/e2e/health.spec.ts
  - olmcp.client/e2e/home.spec.ts
  - olmcp.client/e2e/keyboard.spec.ts
  - olmcp.client/e2e/loadError.spec.ts
  - olmcp.client/e2e/loading.spec.ts
  - olmcp.client/e2e/lock.spec.ts
  - olmcp.client/e2e/pages.spec.ts
  - olmcp.client/e2e/public-menus.spec.ts
  - olmcp.client/e2e/public-shell.spec.ts
  - olmcp.client/e2e/screens.spec.ts
  - olmcp.client/e2e/support/adminPages.ts
  - olmcp.client/e2e/support/codeSearch.ts
  - olmcp.client/e2e/support/contrast.ts
  - olmcp.client/e2e/support/mainFrame.ts
  - olmcp.client/e2e/support/pages.ts
  - olmcp.client/e2e/support/screens.ts
  - olmcp.client/e2e/support/watch.ts
  - olmcp.client/e2e/targets.spec.ts
  - olmcp.client/e2e/welcome.spec.ts
  - olmcp.client/index.html
  - olmcp.client/package.json
  - olmcp.client/playwright.config.ts
  - olmcp.client/src/App.test.tsx
  - olmcp.client/src/App.tsx
  - olmcp.client/src/components/Announcer.test.tsx
  - olmcp.client/src/components/Announcer.tsx
  - olmcp.client/src/components/LogoMark.test.tsx
  - olmcp.client/src/components/LogoMark.tsx
  - olmcp.client/src/components/MessagePage.test.tsx
  - olmcp.client/src/components/MessagePage.tsx
  - olmcp.client/src/components/PageArea.test.tsx
  - olmcp.client/src/components/PageArea.tsx
  - olmcp.client/src/components/PageHeading.test.tsx
  - olmcp.client/src/components/PageHeading.tsx
  - olmcp.client/src/components/Ridgeline.test.tsx
  - olmcp.client/src/components/Ridgeline.tsx
  - olmcp.client/src/components/SkipLink.test.tsx
  - olmcp.client/src/components/SkipLink.tsx
  - olmcp.client/src/components/ridgelineShapes.ts
  - olmcp.client/src/core/api/client.test.ts
  - olmcp.client/src/core/api/client.ts
  - olmcp.client/src/core/api/errors.test.ts
  - olmcp.client/src/core/api/errors.ts
  - olmcp.client/src/core/api/queryClient.test.ts
  - olmcp.client/src/core/api/queryClient.ts
  - olmcp.client/src/core/routes/AdminLoadError.tsx
  - olmcp.client/src/core/routes/FirstLoad.test.tsx
  - olmcp.client/src/core/routes/FirstLoad.tsx
  - olmcp.client/src/core/routes/LoadError.test.tsx
  - olmcp.client/src/core/routes/LoadError.tsx
  - olmcp.client/src/core/routes/PageLink.test.tsx
  - olmcp.client/src/core/routes/PageLink.tsx
  - olmcp.client/src/core/routes/lazyPage.test.tsx
  - olmcp.client/src/core/routes/lazyPage.ts
  - olmcp.client/src/core/routes/openFresh.ts
  - olmcp.client/src/core/routes/pageFiles.test.ts
  - olmcp.client/src/core/routes/pageFiles.ts
  - olmcp.client/src/core/routes/pageList.test.ts
  - olmcp.client/src/core/routes/pageList.ts
  - olmcp.client/src/core/routes/router.test.tsx
  - olmcp.client/src/core/routes/router.tsx
  - olmcp.client/src/hooks/keptFocus.ts
  - olmcp.client/src/hooks/useArrival.test.tsx
  - olmcp.client/src/hooks/useArrival.ts
  - olmcp.client/src/hooks/useMenu.test.tsx
  - olmcp.client/src/hooks/useMenu.ts
  - olmcp.client/src/hooks/useScreenRange.test.tsx
  - olmcp.client/src/hooks/useScreenRange.ts
  - olmcp.client/src/hooks/useWaited.ts
  - olmcp.client/src/index.css
  - olmcp.client/src/layouts/AdminFirstLoad.test.tsx
  - olmcp.client/src/layouts/AdminFirstLoad.tsx
  - olmcp.client/src/layouts/AdminLayout.test.tsx
  - olmcp.client/src/layouts/AdminLayout.tsx
  - olmcp.client/src/layouts/PublicLayout.test.tsx
  - olmcp.client/src/layouts/PublicLayout.tsx
  - olmcp.client/src/layouts/RootLayout.test.tsx
  - olmcp.client/src/layouts/RootLayout.tsx
  - olmcp.client/src/main.test.tsx
  - olmcp.client/src/modules/admin/components/AdminMessage.test.tsx
  - olmcp.client/src/modules/admin/components/AdminMessage.tsx
  - olmcp.client/src/modules/admin/components/AdminPhoneHeader.test.tsx
  - olmcp.client/src/modules/admin/components/AdminPhoneHeader.tsx
  - olmcp.client/src/modules/admin/components/AdminSidebar.test.tsx
  - olmcp.client/src/modules/admin/components/AdminSidebar.tsx
  - olmcp.client/src/modules/admin/components/AdminSkeletons.test.tsx
  - olmcp.client/src/modules/admin/components/AdminSkeletons.tsx
  - olmcp.client/src/modules/admin/components/adminMenu.test.ts
  - olmcp.client/src/modules/admin/components/adminMenu.ts
  - olmcp.client/src/modules/admin/pages/AdminNotFoundPage.test.tsx
  - olmcp.client/src/modules/admin/pages/AdminNotFoundPage.tsx
  - olmcp.client/src/modules/admin/pages/AdminNotReadyPage.test.tsx
  - olmcp.client/src/modules/admin/pages/AdminNotReadyPage.tsx
  - olmcp.client/src/modules/admin/pages/DashboardPage.test.tsx
  - olmcp.client/src/modules/admin/pages/DashboardPage.tsx
  - olmcp.client/src/modules/admin/pages/adminPageList.test.ts
  - olmcp.client/src/modules/admin/pages/adminPageList.ts
  - olmcp.client/src/modules/public/components/ArchPicture.test.tsx
  - olmcp.client/src/modules/public/components/ArchPicture.tsx
  - olmcp.client/src/modules/public/components/BottomMenu.test.tsx
  - olmcp.client/src/modules/public/components/BottomMenu.tsx
  - olmcp.client/src/modules/public/components/MoreSheet.test.tsx
  - olmcp.client/src/modules/public/components/MoreSheet.tsx
  - olmcp.client/src/modules/public/components/PublicFooter.test.tsx
  - olmcp.client/src/modules/public/components/PublicFooter.tsx
  - olmcp.client/src/modules/public/components/PublicHeader.test.tsx
  - olmcp.client/src/modules/public/components/PublicHeader.tsx
  - olmcp.client/src/modules/public/components/PublicSkeletons.test.tsx
  - olmcp.client/src/modules/public/components/PublicSkeletons.tsx
  - olmcp.client/src/modules/public/components/WelcomeArea.test.tsx
  - olmcp.client/src/modules/public/components/WelcomeArea.tsx
  - olmcp.client/src/modules/public/components/publicMenus.test.ts
  - olmcp.client/src/modules/public/components/publicMenus.ts
  - olmcp.client/src/modules/public/pages/HomePage.test.tsx
  - olmcp.client/src/modules/public/pages/HomePage.tsx
  - olmcp.client/src/modules/public/pages/NotFoundPage.test.tsx
  - olmcp.client/src/modules/public/pages/NotFoundPage.tsx
  - olmcp.client/src/modules/public/pages/NotReadyPage.test.tsx
  - olmcp.client/src/modules/public/pages/NotReadyPage.tsx
  - olmcp.client/src/ui/Button.test.tsx
  - olmcp.client/src/ui/Button.tsx
  - olmcp.client/src/ui/IconButton.test.tsx
  - olmcp.client/src/ui/IconButton.tsx
  - olmcp.client/src/ui/Panel.test.tsx
  - olmcp.client/src/ui/Panel.tsx
  - olmcp.client/src/ui/Skeleton.test.tsx
  - olmcp.client/src/ui/Skeleton.tsx
  - olmcp.client/src/ui/buttonClasses.test.tsx
  - olmcp.client/src/ui/buttonClasses.ts
  - olmcp.client/test/contract.ts
  - olmcp.client/test/listeners.ts
  - olmcp.client/vite.config.ts
  - tools/accepted-findings.json
  - tools/deploy/app-offline.test.mjs
  - tools/deploy/app_offline.htm
  - tools/deploy/deploy.mjs
  - tools/deploy/deploy.test.mjs
  - tools/deploy/download-package.mjs
  - tools/deploy/download-package.test.mjs
  - tools/deploy/find-package.mjs
  - tools/deploy/find-package.test.mjs
  - tools/deploy/keep-list.json
  - tools/deploy/keep-rules.check.mjs
  - tools/deploy/wait-for-health.mjs
  - tools/deploy/wait-for-health.test.mjs
  - tools/deploy/web-deploy.mjs
  - tools/deploy/web-deploy.test.mjs
  - tools/gates/findings.test.mjs
  - tools/gates/licenses.test.mjs
  - tools/gates/lint-rules.check.mjs
  - tools/gates/notices.mjs
  - tools/gates/notices.test.mjs
  - tools/gates/package-age.test.mjs
  - tools/gates/package-content.mjs
  - tools/gates/package-content.test.mjs
  - tools/gates/package-exceptions.json
  - tools/gates/project-settings.test.mjs
  - tools/gates/size-budgets.mjs
  - tools/gates/size-budgets.test.mjs
  - tools/gates/theme-tokens.mjs
  - tools/gates/theme-tokens.test.mjs
  - tools/gates/workflow-content.test.mjs
  - tools/get-tools.sh
  - tools/get-tools.test.mjs
  - tools/launch-check/not-ready.mjs
  - tools/launch-check/not-ready.test.mjs
  - tools/preview-code/preview-code.mjs
  - tools/preview-code/preview-code.test.mjs
  - tools/repo-settings/repo-settings.mjs
  - tools/repo-settings/repo-settings.test.mjs
  - tools/repo-settings/settings.json
  - tools/run-lighthouse.mjs
  - tools/run-lighthouse.test.mjs
  - tools/share-picture/arch-colors.test.mjs
  - tools/share-picture/share-picture.mjs
  - tools/share-picture/share-picture.test.mjs
  - tools/with-app.mjs
  - tools/with-app.test.mjs
findings:
  critical: 0
  warning: 14
  info: 15
  total: 29
status: resolved
---

# Phase 03: Code Review Report

## Summary

Four reviewers read the 233 files at the same time, at commit `25ec037` against `ecaaebb`: the server, the client, the client's tests, and the tools with the workflows. This page holds their merged results. The security review is in `03-SECURITY.md`.

There were no critical findings, 14 warnings and 15 notes. The reviewers read the code. They ran no build and no test suite.

Every finding has an outcome. Those with a number such as B-115 wait in `.planning/BACKLOG.md` for the owner.

## Critical Issues

None.

## Warnings

| Id | File | What was wrong | Outcome | Commits |
|---|---|---|---|---|
| WR-01 | `OLMCP.Server.Tests/Hosting/HostReportTests.cs` | A search for the port number could match other digits in a log line. | The test looks for the port with its colon | `e0993f8` |
| WR-02 | `OLMCP.Server.Tests/Hosting/HostReportTests.cs` | The test of a silent database could end before the app had asked the database. | The test waits until the app has asked the database | `e0993f8` |
| WR-03 | `olmcp.client/src/core/api/client.ts` | A web page in place of an API answer, such as "Coming soon", counted as success when the caller checks no value. | A web page in place of an answer is an error of its own kind | `9b3c573` |
| WR-04 | `olmcp.client/src/core/api/client.ts` | A sign-in refresh that is itself refused waited for itself for 15 seconds. | A call can say that it must not start a refresh. The sign-in work of Phase 5 has to use it for its own calls | `9b3c573` |
| WR-05 | `olmcp.client/src/modules/admin/pages/AdminNotReadyPage.test.tsx` | The report said that no test ties the admin pages to their "ready" mark. | Not a fault. `AdminNotReadyPage.test.tsx` already checks each admin page against its mark | none |
| WR-06 | `olmcp.client/src/core/routes/pageFiles.ts` | When an inner page is built, no test would show that its file and its loading shapes were forgotten. | Two tests follow the "ready" mark over all inner pages | `9b3c573` |
| WR-07 | `olmcp.client/e2e/welcome.spec.ts` | The test that nothing jumps used a measure that only Chromium has, so it would fail in Firefox and WebKit. | The places of four parts are compared in every browser. The other measure is used only where it exists | `b719e72`, `ebb9bc1` |
| WR-08 | `olmcp.client/e2e/support/pages.ts` | Some tests passed on a phone project without measuring anything. | A test must have at least one size to measure | `b719e72` |
| WR-09 | `olmcp.client/src/modules/admin/components/AdminSidebar.test.tsx` | The test of the pressed color never pressed. | The menu item is pressed with a real mouse in the browser tests | `b719e72` |
| WR-10 | `olmcp.client/e2e/public-menus.spec.ts` | The notch test could pass with no element measured. | The test must find parts to measure | `b719e72` |
| WR-11 | `olmcp.client/e2e/support/watch.ts` | The watch for page errors asked every browser for a message that Chromium writes. | The message is asked of Chromium only. Not yet proven in Firefox and WebKit, which run only on GitHub | `b719e72` |
| WR-12 | `tools/gates/package-content.mjs` | The package check missed three ways to open the "Coming soon" lock in `web.config`. | All three ways are refused, with samples in the test | `ef34b7a`, `ebb9bc1` |
| WR-13 | `tools/gates/theme-tokens.mjs` | The comment claims more than the check does. | The check refuses colors and screen widths outside the design (D-386) | `f1ad5f1` |
| WR-14 | `.gitignore` | The login file of the host is not ignored by git. | Git ignores both files, and a test checks it (D-387) | `cb6e438` |

## Info

| Id | File | What was wrong | Outcome | Commits |
|---|---|---|---|---|
| IN-01 | `OLMCP.Server.Tests/Preview/PreviewLockTests.cs` | A test about log lines did not show that the lines it reads are the right ones. | The test looks for a line that must be there | `e0993f8` |
| IN-02 | `OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs` | Another way to steady the database tests of backlog item B-82. | Kept with B-82 | none |
| IN-03 | `(given in private)` | One note was given to the owner in private (D-45, D-101). | Accepted by the owner (D-383) | none |
| IN-04 | `olmcp.client/src/core/routes/LoadError.tsx` | "Try again" loads the page file again, not data that failed. No page reads data yet. | Put off to the first plan that reads data. The owner decides then (D-322, B-78) | none |
| IN-05 | `olmcp.client/src/core/routes/router.tsx` | A break in a layout would show the technical error page of the router. | The approved message shows there too, on its own (D-384) | `143e028` |
| IN-06 | `olmcp.client/src/components/Announcer.tsx` | The word "Loading." stayed in the hidden line for screen readers after the page had come. | The word is taken off when the page has come | `9b3c573`, `ebb9bc1` |
| IN-07 | `olmcp.client/src/App.tsx` | In development two routers were made and one was never used. | The router is made once, outside the app part | `9b3c573` |
| IN-08 | `olmcp.client/.oxlintrc.json` | A lint exception for the admin layout also covered a public file. | The exception names the admin files only | `9b3c573` |
| IN-09 | `olmcp.client/e2e/admin-shell.spec.ts` | One test could not fail. | Renamed to what it shows. The rule itself (D-326) is proven in `AdminPhoneHeader.test.tsx` | `b719e72` |
| IN-10 | `olmcp.client/e2e/accessibility.spec.ts` | The contrast helper gave no fault when it had measured no words. | No words measured is now a fault | `b719e72` |
| IN-11 | `olmcp.client/e2e/targets.spec.ts` | The button size helper gave no fault when it had found no buttons. | No controls found is now a fault, except in a named list of screens that have none | `b719e72` |
| IN-12 | `olmcp.client/src/modules/admin/components/AdminSidebar.tsx` | The logo mark in the sidebar grows with large text. D-341 says 40 px. | Fixed after the owner's answer (D-379) | `8fa0dd1` |
| IN-13 | `olmcp.client/src/core/api/queryClient.test.ts` | Four tests wait a fixed time to show that nothing happens. | All but two wait for an event. Both are named, each with its reason beside it (D-385) | `fa86693` |
| IN-14 | `tools/deploy/web-deploy.mjs` | A deploy that is stopped with Ctrl+Break ended at once, without its cleanup. | Ctrl+Break is cleaned up after, in both deploy scripts | `ef34b7a` |
| IN-15 | `tools/repo-settings/settings.json` | Nothing checks that the host login is stored in the environment and not for the whole repo. | The settings check reports it. It reads names only (D-388) | `3c678bc` |

## The fixes, looked at once more

One reviewer read all changed lines, `dd0c9a4` to `b719e72`, against the findings. The reviewer found no fault in the app and four in the new tests and this record. All four are fixed.

| What was wrong | Outcome |
|---|---|
| The new check that nothing jumps compared places before and after the fonts came, so it depended on the fonts of the computer | Fixed in `ebb9bc1`: the places are taken after the fonts and before the picture. The jump of the fonts is measured in Chromium only |
| The test that a message is taken back never had another message waiting | Fixed in `ebb9bc1`. It fails when the whole line is cleared |
| No test showed that a harmless variable in `web.config` still passes | Fixed in `ebb9bc1`. It fails when the pattern is too wide |
| This report described WR-10 wrongly | Corrected here |

Two notes of the reviewer change nothing now:

- `tools/with-app.mjs` does not clean up after Ctrl+Break either. It is a test helper, not a deploy script. It is in `deferred-items.md`.
- The page watch still asks Firefox and WebKit for the dropped request. Only the weekly run on GitHub can show if that holds.

## The second look, after the owner's check

One reviewer read the changes made during the owner's check, `ebb9bc1` to `79f8f61`. No critical finding, 2 warnings and 6 notes. The numbers start with S2, because this report already has a WR-01.

| Id | What was wrong | Outcome |
|---|---|---|
| S2-01 | The logo in the side panel of the admin phone grew to 80 px with large text, against D-341, and left too little room for the name | Fixed in `d33fc2c`. The sidebar and the tablet strip followed after the owner's answer (D-379) |
| S2-02 | With text at 200% the side panel covers a part of the menu button | Fixed after the owner's answer (D-380) |
| S2-03 | In high contrast a busy button did not look like a disabled one (D-365) | Fixed in `d33fc2c` |
| S2-04 | In high contrast the side panel has no edge | Fixed after the owner's answer (D-381), with the marks of the current page |
| S2-05 | Each client test got the styles of the site without asking for them | Fixed in `d33fc2c` |
| S2-06 | Loading shapes can be too large when the browser has a smallest font size | Accepted by the owner (D-382) |
| S2-07 | The tests of the sliding menus could fail on a slow computer | Fixed in `d33fc2c`. The movement is stopped in the same moment as the press |
| S2-08 | A failed test could leave the next ones "offline", and one place of the notch test was measured above the footer link | Fixed in `d33fc2c` |

## The third look, after the last answers

One reviewer read the changes for D-384 to D-393, `863db7e` to `6e2f5f5`. No critical finding, 4 warnings and 6 notes. The full check found two more (S3-11 and S3-12).

| Id | What was wrong | Outcome |
|---|---|---|
| S3-01 | Plan 06-01 proved `AllowedHosts` with a made-up name, which the web server of the host may refuse by itself | Fixed in the plan: one real name is left out for a moment, and must be refused |
| S3-02 | The stylesheet check missed a color after an escaped quote | Fixed, with two samples in the test |
| S3-03 | It missed a color function with deep brackets | Fixed, with a sample in the test |
| S3-04 | A fixed wait in `Skeleton.test.tsx` had no reason beside it (D-385) | Fixed: the reason is there |
| S3-05 | Plan 06-01 still spoke of ten answers | Fixed: twelve |
| S3-06 | The test of the ignored login files could pass because of the user's own ignore list | Fixed: that list does not count |
| S3-07 | When a layout broke, the line that reads out messages was new, and a screen reader could miss its words | Fixed: the same line stays, and a test checks it. Not heard in a screen reader yet. A break in the first shapes still brings a new line |
| S3-08 | A test in `LoadError.test.tsx` waited for something earlier than what it needs | Fixed: it waits until the try is drawn |
| S3-09 | The flight mode step in plan 06-02 could show nothing, because the page file was already loaded | Fixed in the plan |
| S3-10 | The settings check looked only at logins stored for the whole repo, and D-388 says any place other than `production` | Fixed: it looks in the other environments too |
| S3-11 | `layoutBreak.test.tsx` had no file of its name beside it, and the layout check refused it | Fixed: the message has its own part, `MessageAlone.tsx` |
| S3-12 | A browser test failed once in the full check. It was a real fault: when a sliding menu was opened again in the instant its closing ended, the first Tab passed by all its links, the menu closed, and Escape did not bring the focus back | Fixed: an opening menu no longer waits with its display. With quick keys at that instant the focus was lost 7 times in 532 before, and never in 532 after |
| S3-13 | The browser run in Firefox found it: at 640 by 320 px the phone bottom menu covered 4 px of the ring of three footer links | Fixed (D-394): the free space is 128 px. A test checks that it holds the menu, a whole link and its ring. Firefox passed all its tests with it. In WebKit the space did not grow with larger text, so it is now set in em. WebKit passed all its tests with it (weekly run 52863023712) |

## The fourth look, right before the merge

The session read every line changed since the third look, `6e2f5f5` to `cc5199a`, outside `.planning`. No new finding. The list of files is in `03-MERGE-PROOF.md`.
