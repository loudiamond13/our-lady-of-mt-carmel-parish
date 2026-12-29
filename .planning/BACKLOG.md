# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-29T05:58:22-06:00*

Questions, approvals and manual checks parked while the owner is away. Nothing here is decided. Each answer becomes a dated ruling in `PROJECT.md`.

## Waiting for an answer

- **B-38, one gap in the icon rule (Phase 3, plan 03-03, 2026-12-27):** loading all of `lucide-react` on demand, with `import('lucide-react')`, brings in the whole icon set and makes the page heavy. The lint rule cannot refuse that and still allow icons by name. No code does it today. It blocks nothing.
  - A (recommended): leave it, and let code review catch it. It is rare and costs nothing.
  - B: add a small script check for it.
- **B-39, the second secret scanner on the Windows deploy machine (plan 03-04, 2026-12-27). Needed before plan 03-17:** the deploy checks the package again with two scanners, betterleaks and gitleaks. We only have an approved download of gitleaks for Linux, and the deploy runs on Windows. There the check would stop with "gitleaks is missing".
  - A (recommended): add the Windows file of the same gitleaks 8.30.1, with its checksum. It is free (MIT), and the check stays the same everywhere. It is a new download, so it needs your yes. Its checksum and open bugs are not looked up yet.
  - B: use only betterleaks on the deploy machine. CI has already run both scanners on the same files.
- **B-40, going back to an older package (plan 03-04, 2026-12-27). Needed before the first deploy, plan 03-32:** the deploy checks every package against the rules and the settings file of today. When those change later, an older good package can be refused. D-255 counts on going back to an earlier package when a deploy fails.
  - A (recommended): check an older package against the rules and settings of its own commit. Then going back keeps working. An old package then also skips any newer rule.
  - B: keep it as built. A problem is then fixed with a new commit instead of going back.
- **B-41, admin code inside a public page (plan 03-07, 2026-12-27). Blocks nothing:** the new size check stops the build when a public file loads admin code. It misses one case: an admin file that only one public page uses is folded into that page's file and loses its name. The lint rules do refuse that case, and CI runs them, so it is still stopped. The agent tried it on a real build: the size check passed it and lint refused it.
  - A (recommended): keep it as it is. Two checks together cover it.
  - B: also list the source files inside each built file and check that list. It closes the gap, but adds code and a build setting to look after.
  - C: search for more admin-only words. Cheap, but it only finds files that hold those words.
- **B-42, the data package TanStack Query 5.108.7 (plan 03-08, 2026-12-27). Needed before the shared data part of plan 03-34, and so before the menus and the admin portal (03-18, 03-20, 03-21, 03-22 and later):** you approved it in D-260. The check on the day of the install found new things, so it is not installed. [Version 5.108.11](https://github.com/TanStack/query/blob/main/packages/query-core/CHANGELOG.md) came out on 2026-12-27 and fixes faults in 5.108.7 around picking a part of the data (`select`), resetting, and saving data in the browser. A new [open report](https://github.com/TanStack/query/issues/12929) says a reset can bring old starting data back, for example after sign-out. No security notice. No code uses any of this today.
  - A (recommended): install 5.108.7 as approved, with a rule: no `initialData`, no `select`, no query reset and no saving in the browser, and sign-out empties all stored data. Nothing planned needs these, and D-321 treated the router the same way.
  - B: wait for 5.108.11. It is 15 days old on 2027-01-11 and then needs a new check and your yes.
  - C: do without this package in Phase 3. The plan for loading data then changes.
- **B-43, the icon package lucide-react 1.90.0 (plan 03-08, 2026-12-27). Needed before the menus (03-18, 03-20, 03-22 and later):** you approved it in D-260. New reports showed, so it is not installed. Building the icons from their own source [fails on Windows](https://github.com/lucide-icons/lucide/issues/5494), and the tools for its contributors [have faults](https://github.com/lucide-icons/lucide/issues/5493). Version 1.95.0 also [fixes a style name](https://github.com/lucide-icons/lucide/pull/5376) of six "3d" icons. We use the ready-built package and none of those icons, so none of it touches this site. No security notice.
  - A (recommended): install 1.90.0 as approved.
  - B: wait for 1.95.0. It is 15 days old on 2027-01-06 and then needs a new check and your yes.
  - C: wait for a version that also fixes the build on Windows. There is no date for it.
- **B-44, where the words of the offline page sit (plan 03-09, 2026-12-27). Blocks nothing:** the design says the text is centered, but not how high on the screen. It is in the middle now.
  - A (recommended): keep the middle, the same as the "Coming soon" page.
  - B: near the top, with a gap you choose.
- **B-45, the hosting site name on Web Deploy's command line (plan 03-09, 2026-12-27). Please answer before the first deploy, plan 03-32:** the plan says login values never go on the command line. User name, password and server address do not. The site name does, because Web Deploy needs it as the place to copy to. Our script never prints or stores it, and on GitHub it is only seen inside one machine that is thrown away after the run.
  - A (recommended): accept it.
  - B: let a later plan try to hide it in a settings file for Web Deploy. It is not proven to work and needs a test with the real program.
- **B-46, how a busy button looks (plan 03-10, 2026-12-27). Needed before the button "Try again" in plan 03-34:** the design says the button shows that it is busy, but not how. Now a screen reader says it, and nothing changes to the eye.
  - A (recommended): use the look of a disabled button while it is busy: pale, with grey words. Those colors are in the design already, and no words change.
  - B: keep it as it is. The loading shapes show after a moment anyway.
  - C: keep the normal colors, but stop the changes on hover and press.
- **B-47, loading shapes on big titles touch each other (plan 03-10, 2026-12-27). Needed before the loading pages in plan 03-26:** the design gives round corners but no height for the shape of a line of text. On the phone home title two bars overlap by 13 px and look like one block. Normal text is fine.
  - A (recommended): make the shapes a little shorter, about as tall as the letters, so each line has its own bar. The page does not move.
  - B: keep it as it is.
- **B-48, two small choices on buttons (plan 03-10, 2026-12-27). Blocks nothing:** the design gives the secondary button its colors but no size. It now has the size of the button "Go to the home page". And every button shows the hand pointer of the mouse.
  - A (recommended): keep both.
  - B: change one or both. Say which.
- **B-49, the colors of the hills in the arch (plan 03-11, 2026-12-27). Blocks nothing. You look at the picture in plan 03-31:** the design gives the colors, but not which one is the ground and which are the hills.
  - A (recommended, built now): bright blue ground with dark hills. The ridgeline of the page then stays whole in front of it.
  - B: dark ground with bright hills. Calmer, but on the phone the middle mountain of the ridgeline is lost in the arch.
- **B-50, where the name breaks on the picture for shared links (plan 03-11, 2026-12-27). Blocks nothing. The picture is `olmcp.client/public/share-card.png`:** the design says two lines, but not where the break is.
  - A (recommended, built now): "Our Lady of" and "Mt. Carmel Parish". Both lines are about as long, and the phone header breaks there too.
  - B: "Our Lady of Mt. Carmel" and "Parish", as in the desktop header. The first line then comes close to the edge.
- **B-51, how the link "Skip to main content" looks (plan 03-12, 2026-12-27). Blocks nothing:** the design says where it shows, but not how it looks. Only people who use the Tab key see it. It is built as the white secondary button, 8 px from the top and the left.
  - A (recommended): keep it. The button exists already and reads well on navy and on white.
  - B: the gold button. It is harder to see on the white sidebar of the admin portal.
  - C: your own look.
- **B-52, an open menu when a visitor goes Back or Forward (plan 03-12, 2026-12-27). Please answer before the menus, plan 03-18:** D-295 lists what closes a menu, and Back is not on the list. So the menu now stays open over the new page.
  - A (recommended): every change of page closes the menu, so it never hangs over a new page.
  - B: keep it as it is built.
- **B-53, how strict the preview lock reads its two settings (plan 03-13, 2026-12-27). Blocks nothing. Good to know before you type them on the host, plan 03-32:** the lock goes off only for exactly `off` in small letters. The code on the host must be in capitals, or it counts as no code and nobody gets in. People who type the code on the page may use small letters, as D-287 says.
  - A (recommended, built now): keep both strict. A typing mistake then keeps the site closed, never open, and the log will say when the code does not count (plan 03-23).
  - B: accept small and capital letters in both settings.
- **B-54, the very first deploy will probably stop halfway (plan 03-14, 2026-12-27). Needed before the first deploy, plan 03-32:** a deploy puts up the offline page, then waits until the site answers "offline" (status 503), and only then copies the app. The host gives that answer only when the app's file `web.config` is already in the site folder. The first time the folder is empty, so the answer is probably "not found". The deploy then stops, copies nothing, and every new try stops the same way. This is not proven, because no host was used. The script is built as the plan says.
  - A (recommended): before the offline page, the script looks whether `web.config` is there. If not, there is no app to stop, and it skips the wait. It only reads. Later deploys work as planned.
  - B: keep it as built and see. If it stops, the repair needs both reviews and a merge in the middle of the first deploy.
  - C: copy even when the app does not stop. Files could then change under a running app.
- **B-55, what the log says when the app did not stop (plan 03-14, 2026-12-27). Blocks nothing. Good to have before plan 03-32:** the plan has one sentence for every failure after the offline page: "The website is offline. Deploy an earlier package." When the app did not stop, nothing was copied, and an earlier package is not needed.
  - A (recommended): for this one case say "The offline page is up. No app file was changed. Look at the website, or run the action online."
  - B: keep the one sentence for all.
- **B-56, new sentences in the deploy log (plan 03-14, 2026-12-27). Blocks nothing:** no ruling gives words for these cases.
  - "The offline page could not be put up again. The website may be online with a version that does not work. Run the action offline, or put app_offline.htm into the site folder by hand."
  - "The app was not changed, but the offline page may be up. Look at the website."
  - "The offline page may not be up. Look at the website."
  - "The offline page may still be up. Look at the website."
  - "Dry run: the login, the port and the certificate are fine. Nothing was written."
  - A (recommended): keep them.
  - B: your own words.
- **B-57, size of the two links on "We could not find that page." (plan 03-16, 2026-12-27). Blocks nothing:** the design contract gives no size for the links "Mass Times" and "News" below the button.
  - A (recommended, built now): 16 px, the size of normal text.
  - B: 17 px on tablet and desktop, like the sentence above them.
  - C: 15 px, like the button.
- **B-58, where the text starts on wide screens (plan 03-16, 2026-12-27). Good to have before plan 03-18, which builds the header:** the design screens count the 24 px space at each side inside the 1240 px column. One line of the contract says the text itself is 1240 px wide. The two differ by 24 px on each side.
  - A (recommended, built now): as the design screens show it. On a screen 1440 px wide the title starts 124 px from the left. The header then lines up the same way.
  - B: the text itself is 1240 px wide and starts at 100 px.
- **B-59, a slash at the end of the site address you type on the host (plan 03-19, 2026-12-28). Blocks nothing. Good to know before plan 03-32:**
  - A (recommended, built now): accept the address with or without one slash at the end. Browsers often copy it with one.
  - B: refuse it. Shared links then have no address and no picture until it is corrected.
- **B-60, the title on a shared link (plan 03-19, 2026-12-28). Blocks nothing:**
  - A (recommended, built now): the full tab title, such as "News | Our Lady of Mt. Carmel Parish". It shows whose page it is.
  - B: the page name only, such as "News".
- **B-61, share cards for admin addresses (plan 03-19, 2026-12-28). Blocks nothing:** the server sends a title and a description for them, such as "Mass Schedule | OLMC Admin". They hold no data.
  - A (recommended, built now): the same tags as other pages.
  - B: no share tags below `/admin`.
- **B-62, the small icon in the browser tab on "Coming soon" (plan 03-23, 2026-12-29). Blocks nothing:** the page has none now, because the icon file is behind the lock. The contract names an "icon" among the open files, and the logo mark was meant by that as we read it.
  - A (recommended): open a copy of the approved tab icon (D-62) too. The tab then looks finished, and the icon gives nothing away.
  - B (built now): no icon until launch.
- **B-63, the line break in the parish name on "Coming soon" (plan 03-23, 2026-12-29). Blocks nothing:** on tablet and desktop, "Parish" stands alone on the second line, because the text is at most 720 px wide.
  - A (recommended): let the browser make the two lines about the same length. No word or size changes.
  - B (built now): keep it as it is.
- **B-64, numbers the contract does not give for "Coming soon" (plan 03-23, 2026-12-29). Blocks nothing:** the gap between the logo and the name, and the weight and spacing of the letters in the name.
  - A (recommended, built now): the gap is the same as the one above the sentence (14 px on phones, 24 px on wider screens), and the letters are those of the home heading.
  - B: give your own numbers.
- **B-65, the front hill on "Coming soon" (plan 03-23, 2026-12-29). Blocks nothing:** it has the light page color, so a nearly white strip closes the navy page at the bottom.
  - A (recommended, built now): keep it. It is the drawing as you approved it.
  - B: make the front hill navy on this page.

## Answered

- **B-3, who may read the API description:** anyone, in Development only (D-96).
- **B-4, how a package's age counts:** full days, to the second (D-97).
- **B-5, usage reporting of the test tools:** off in the project's own scripts (D-98).
- **B-7 and B-8, gates that are stricter than the plans:** kept (D-99).
- **B-9, shared code in a feature area:** allowed in its own area folder (D-100).
- **B-24, six private findings:** five are fixed before the merge. The sixth waits for its feature and stays private (D-101).
- **B-26, unit test names:** `.test` only (D-102).
- **B-27, why the database check failed:** the log gets the kind of error and its number (D-103).
- **B-28, missing files and wrong methods:** 404 for a missing file. The other is decided in the first feature phase (D-104).
- **B-29, name and icon:** Parish is added, the icon stays (D-105).
- **B-30, three accepted risks:** accepted (D-106).
- **B-31, five requirements that grow later:** ticked with Phase 1 (D-107).
- **B-36, the server test that can fail on a busy PC:** made steady early in Phase 2 (D-115).
- **B-37, the private finding of the last Phase 1 check:** fixed early in Phase 2 (D-116).
- **B-23, the merge of Phase 1:** the owner told the session to merge it once the checks were green. Merged on 2026-12-24, and `ci` and `hygiene` pass on `main` (D-113).
- **B-25 and B-34, the two records and the 18 judged rules:** the owner read them all, and all are fine (D-112).
- **B-33, GitHub's own no-reply address:** allowed, that one exact address (D-110).
- **B-35, the database check:** it asks the database every time and stops after three seconds (D-111).
- **B-32, small missing tests:** planned for later phases (D-108).
- **B-20, two checks by hand:** the owner did both on 2026-12-23. F5 works, and `/health` says the database is ok.

- **B-1, open security findings:** seven are fixed, two are accepted (D-80).
- **B-2, host support's answers:** recorded, and the app is built for the cautious case (D-85).
- **B-6, merge commits:** skipped by the title check (D-63).
- **B-12, client lock file:** one exception, only to rewrite that file (D-64).
- **B-13, extra checks in the GitHub settings tool:** kept (D-65).
- **B-14, automation and pull requests:** may not approve them (D-66).
- **B-15, tab icon:** approved (D-62).
- **B-10, private database settings:** both are set, and the instance name is in the private word list.
- **B-11, record of a test database that was never made:** removed without asking (D-68).
- **B-16, test database that the clean-up may not remove:** one skipped test names it (D-69).
- **B-17, what other sites learn from a followed link:** nothing (D-70).
- **B-18, the short titles of error answers:** they stay for now, and the owner approves message wording with the first real form (D-72).
- **B-19, a reference on smaller errors:** only server errors carry one (D-73).
- **B-21, code that server coverage counts:** all but code marked as written by a tool (D-78).
- **B-22, key files of the published app test:** the test stays as it is (D-79). The files are not deleted without a yes.

## Good to know

- The client builds and passes its tests. The owner ran F5 on 2026-12-23 and it works. No test covers it.
- `nuget-license` 4.0.21 is out. Nobody has checked it, and the project stays on 4.0.20 (D-56).
