# Phase 3: your look at the finished layouts

*Created: 2026-12-29T19:33:10-06:00 · Updated: 2026-12-30T07:59:58-06:00*

This takes about half an hour. It has two tables, "Look" and "Keyboard and screen reader".

- In "Your answer" write "fine", or what is different. You may also just say it, with the row number.
- Leave "Outcome" empty. It is filled in afterwards, once for each remark.
- A number such as B-47 is an open question in `.planning/BACKLOG.md`. The row shows the thing, so you can answer it while you look. A is the recommended answer there.

## Before you start

**Two copies of the site.**

- **Copy 1:** start the app with F5, as usual. Its address is `https://localhost:65319`.
- **Copy 2:** a second copy with the "Coming soon" lock on, at `https://127.0.0.1:7220`. The session that helps you starts it and tells you a made-up code. Open it in a private window (InPrivate or Incognito), so it starts locked.

**The design.** Open the screens file in the `design` folder in a second browser window.

**To set a width.** Press F12, then Ctrl, Shift and M. At the top choose "Responsive", type the width in the first box and press Enter. Phone is 390, tablet is 834, desktop is 1440.

**"All three sizes"** below means 390, 834 and 1440.

## Look

| Row | What to open | How to get there | What to look for | UI contract | Your answer | Outcome |
|---|---|---|---|---|---|---|
| L1 | Home page with the arch drawing, all three sizes | Copy 1. It opens on this page | Does it match the design? Do you like the arch drawing as it is? It stands in for the photo you add later. The colors of its hills are B-49. On a tall screen there is empty light space below the hills: the other home sections come in later phases | Welcome area of the home page | "fine" (as the page opened), "fine at both sizes" (390 and 834) | |
| L2 | Phone menu and More sheet (390), tablet menu (834) | Copy 1, home. At 390 press the square button at the top right, then close it and press "More" at the bottom. At 834 press the square button | Entries, order, spacing, the cross on the button. "More" looks the same while its sheet is open (B-96). Point at a word in the sheet with the mouse: you see hardly any change (B-98) | Header, tablet; Header, phone; More sheet | "fine, keep both as they are" (B-96, B-98). Later, on "More": "change color to yellow when its open". After it was built: "yellow is good". On the square button: "add animation when opening and closing this hamburger" | "More" fixed in `9fa00b9` (D-347). The movement is built in `6b9ef83` (D-352): "movement good" |
| L3 | A page that is not ready, all three sizes | Copy 1. Press "News": at the bottom on a phone, in the menu on the others. Then press "Give Online" (on a phone it is in the top menu) | Title and one sentence. No design picture exists. On the desktop, "News" is gold in the menu and "Give Online" has no mark (B-80). Where the title starts on the desktop is B-58 | Other public pages; "Not ready yet" page | "pages fine, keep both as they are" (B-80, B-58) | |
| L4 | Page not found, all three sizes | Copy 1. Type `https://localhost:65319/xyz` | Heading, one sentence, a blue button, two links. No design picture exists. Size of the two links (B-57). Hand pointer on the button (B-48) | Page not found | "fine, keep both as they are" (B-57, hand pointer of B-48) | |
| L5 | Admin start page, all three sizes | Copy 1. Type `https://localhost:65319/admin` | Sidebar on the desktop, narrow icon strip on the tablet, navy header on the phone. Title "Dashboard" and one note | Admin shell | "admin fine" | |
| L6 | Admin menu on a phone | Copy 1, `/admin` at 390. Press the square button | Nine entries. A white side panel, with the current page in pale blue (D-354) | Admin shell, Phone | "move the admin menu too, no mark" (B-85). Then: "can we do like side navebar for admin?" Then: "white with icons, mark the current page in pale blue". After it was built: "side panel good" | Built (D-354) |
| L7 | Home at 320 wide with text at 200% | Set the width to 320. In a new tab open `chrome://settings/fonts` (in Edge `edge://settings/fonts`). Note the font size, set it to 32, and go back. Then look at `/admin` too. **Put the font size back afterwards** | Is anything cut off or covered that you cannot scroll to? The big heading splits "Carmel" into "Carm" and "el". The bottom menu takes two rows (B-97). The admin title splits "Dashboard" (B-101) | Screen sizes; UI Considerations, long-text | "fine, keep two rows and leave the admin title" (B-97, B-101) | |
| L8 | Offline page, 390 and 1440 | No app needed. In File Explorer open the project folder, then `tools`, then `deploy`, and double-click `app_offline.htm` | Navy, words only, in the device's own font. The words sit in the middle (B-44). No design picture exists | Offline page | "fine, keep the words in the middle" (B-44) | |
| L9 | Picture for shared links | No app needed. Open `olmcp.client`, then `public`, and double-click `share-card.png` | The parish name on two lines. Where the line breaks (B-50) | Share card | "fine, keep the name break as it is" (B-50) | |
| L10 | Windows high contrast, tried in the browser | Copy 1, home at 1440. In F12 press Ctrl, Shift and P, type "Show Rendering" and press Enter. Set "forced-colors" to "active". Set it back afterwards | "See Mass Times" and "Give Online" lose their button shape, and the lines of the logo go (B-95) | Color; Logo mark | "fine, fix both the buttons and the logo now" (B-95) After the repair: "high contrast good" | Repaired (D-359) |
| L11 | "Coming soon", all three sizes | Copy 2, in the private window. Type `https://127.0.0.1:7220` | Navy, logo, name, one sentence, hills. No link. No design picture exists. "Parish" alone on the second line (B-63). Gap under the logo and the letters of the name (B-64). Light strip at the bottom (B-65). No icon in the tab (B-62) | "Coming soon" | "fine, all A" (B-62, B-63, B-64, B-65) | The tab icon and the balanced name are built (D-360, D-361) |
| L12 | Code page with an error, all three sizes | Copy 2. Type `https://127.0.0.1:7220/preview`. Type a wrong word and press "Open the website". Also press it with the box empty | White panel, red sentence above the box, red border. Gaps, check box, no logo (B-66). No design picture exists. **Afterwards type the made-up code** | Code page | "fine, keep the code page as it is" (B-66) | |
| L13 | The message when a page cannot load, public and admin | Copy 2, after the code. Stay on the home page.<br>1. Press F12 and open the tab "Network". Tick "Disable cache", and reload the page with F5.<br>2. In the list that says "No throttling", choose "Offline". Press "News" in the menu.<br>3. Choose "No throttling" in the same list, and only then press "Try again".<br>4. Open `/admin`, reload it, and do steps 2 and 3 with "Parish Information" ("Parish" on a tablet; on a phone open the menu first) | You should see the message, with the header or the admin menu still in place. Change the width to see the other sizes. "Try again" should open the page. The button does not look busy (B-46). Pressed while still offline, the browser shows its own page (B-72) | Load error; Messages in the admin layout | "fine, pale button and show our message again" (B-46, B-72) | Both are built (D-365, D-366) |
| L14 | "Loading." on a slow page | Copy 2, F12 open with "Disable cache" still ticked. Choose "No throttling" and reload the home page. Then choose "3G" (or the slowest in the list) and press "News".<br>After that, keep "3G" and press F5 on the home page at 390, then on `/admin` at 1440. Both stay empty for some seconds first, and the shapes show only briefly.<br>Choose "No throttling" at the end | Pale blue shapes for a moment, then the page. Nothing should jump. The two big title shapes run together on the phone (B-47). The admin page area stays empty on the first load (B-105), and the two bottom shapes of its menu touch (B-106) | Skeletons | "fine, make the title shapes shorter, keep the other two" (B-47, B-105, B-106) | The shorter shapes are built (D-367) |

## Keyboard and screen reader

Use the screen reader that comes with Windows, Narrator. Nothing is installed.

- Date: 2026-12-30
- Screen reader: Narrator, for the rows that say so under "Outcome"

**How to do a row.** Set the width. Click once on the page, press F5, and put the mouse away. Use Tab, Shift and Tab, Enter, Space and Escape. Do the rows once like this. Then press Windows, Ctrl and Enter to start Narrator, and do them again. The same three keys stop it.

In each row ask: Can you always see where you are? Can you reach everything? Is what you hear clear?

| Row | What to open | How to get there | What to look and listen for | UI contract | Your answer | Outcome |
|---|---|---|---|---|---|---|
| K1 | The skip link, on home and on News | Copy 1 at 1440 and at 390, on the home page and on `https://localhost:65319/news`. Press Tab once, then Enter | "Skip to main content" shows at the top left (its look is B-51). After Enter a blue line frames the page area, and Tab goes on from there. On a long page the bottom of the frame shows after scrolling (B-93). A mouse press and then an arrow key also shows it (B-94) | Keyboard and screen reader rules; Focus ring | "Yes" (B-51, B-93, B-94) | Works with the keyboard alone. With Narrator: "all clear in Narrator" |
| K2 | Header menu on a phone | Copy 1 at 390. Tab to the square button, press Enter, Tab into the menu, then press Escape | It says open or closed. Escape closes it and you are back on the button. The home link is read without "Parish" (B-81) | Keyboard and screen reader rules | "Yes" (B-81) | Works with the keyboard alone. With Narrator: "all clear in Narrator" |
| K3 | More sheet | Copy 1 at 390. Tab to "More", press Enter, Tab, then Escape | The same, with the sheet at the bottom | Keyboard and screen reader rules; More sheet | "Yes" | Works with the keyboard alone. Not done with a screen reader. The tests check the names it reads |
| K4 | Header menu on a tablet | Copy 1 at 834. Tab to the square button, press Enter, Tab, then Escape | The same | Keyboard and screen reader rules; Header, tablet | "Yes" | Works with the keyboard alone. Not done with a screen reader. The tests check the names it reads |
| K5 | The heading after a link | Copy 1 at 1440: Tab to "News" and press Enter. At 390: open the menu, Tab to "About" and press Enter | The menu closes, you land on the heading of the new page, and you hear that a new page opened | Keyboard and screen reader rules | "both work, keep the full name, keyboard only" | Works with the keyboard alone. With Narrator: "all clear in Narrator" |
| K6 | Admin portal | Copy 1, `/admin` at 1440, 834 and 390 (there open the menu). Tab through, press Enter on a page, and try Escape on the phone menu | Every entry can be reached, and the new title is read. On the tablet Narrator says the full names, such as "Weekly Bulletins (PDF)" for "Bulletins" (B-83) | Admin shell; Keyboard and screen reader rules | "both work, keep the full name, keyboard only" (B-83) | Works with the keyboard alone. Not done with a screen reader. The tests check the names it reads |
| K7 | Error of the code page | Copy 2. Close all private windows, open a new one and type `https://127.0.0.1:7220/preview`. Tab to the box, type a wrong word, press Enter. Type the made-up code afterwards | The error is read, and you are back in the box | Code page | "wrong code, slow page and offline work" | Works with the keyboard alone. With Narrator: "yes, heard the red sentence, Loading and News" |
| K8 | "Loading." on a slow page | Copy 2, F12 open, "Disable cache" ticked, at 1440. Press F5 on the home page. Then choose "3G" (or the slowest). Click once on "Parish office" at the top left, Tab to "News" and press Enter. Choose "No throttling" at the end | You hear "Loading." once, then the new page | Skeletons | "wrong code, slow page and offline work" | Works with the keyboard alone. With Narrator: "yes, heard the red sentence, Loading and News" |
| K9 | The message when a page cannot load | As K8, but choose "Offline" in place of "3G". Choose "No throttling" before you press Enter on "Try again" | The message is read when it shows, and "Try again" is easy to reach | Load error | "wrong code, slow page and offline work" | Works with the keyboard alone. Not done with a screen reader. The tests check the names it reads |

## For the session that helps the owner

The owner runs no commands. Do the busy check of `03-31-PLAN.md` first. The owner's own F5 copy on ports 65319, 7116 and 5019 is expected, and is not to be stopped.

**Start copy 2.** In Git Bash, from the project folder, run all of this as one background task. It prints the folder and a new made-up code. Tell the owner the code. Never write it into a file of the project.

```bash
npm --prefix olmcp.client run build &&
OUT="$(mktemp -d)" &&
dotnet publish OLMCP.Server/OLMCP.Server.csproj -c Release --disable-build-servers -o "$OUT" &&
CODE="$(node -e "import('./tools/preview-code/preview-code.mjs').then((m) => process.stdout.write(m.makeCode()))")" &&
echo "Folder: $OUT" && echo "Made-up code: $CODE" &&
cd "$OUT" &&
ASPNETCORE_ENVIRONMENT=Production ASPNETCORE_URLS=https://127.0.0.1:7220 \
  Preview__Lock=on Preview__Code="$CODE" Logs__Folder="$OUT/logs" \
  dotnet OLMCP.Server.dll --contentRoot "$OUT"
```

- It is ready when `https://127.0.0.1:7220` answers. No database is set, so `/health` answers 503. No page needs a database.
- It uses the developer certificate of this PC, which covers `127.0.0.1`.
- The settings above live in this one process only.

**Stop copy 2** when the owner is done with both tables. In PowerShell, find its process id by the port, read its command line, and stop that id only:

```powershell
$id = (Get-NetTCPConnection -State Listen -LocalPort 7220).OwningProcess | Select-Object -First 1
(Get-CimInstance Win32_Process -Filter "ProcessId=$id").CommandLine   # must name OLMCP.Server.dll
Stop-Process -Id $id
```

Then delete the folder that was printed, in Git Bash: `rm -rf` and the folder.

**The answers.** Write each one in the owner's own words. Never fill one in. A remark that differs from the UI contract is a fault. A wish for something new is a change of the design: ask for a ruling, with options. Then give each remark an outcome: fixed, put off with a reason, or accepted by the owner.
