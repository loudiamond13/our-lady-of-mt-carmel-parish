---
phase: "03"
slug: "design-system-shells-and-early-deploy"
created: "2026-12-30T18:27:00-06:00"
updated: "2026-12-30T19:28:52-06:00"
baseline: "03-UI-SPEC.md and the rulings in PROJECT.md"
score: "20/24"
---

# Phase 3: UI review

**Audited:** 2026-12-30
**Baseline:** `03-UI-SPEC.md`, with the newer rulings of `.planning/PROJECT.md`
**Screenshots:** not captured. This was a code-only audit, as asked. Nothing was started.
**Interaction captures:** off

Every finding below comes from reading the code. None was seen on a screen. The owner already looked at the screens (`03-OWNER-CHECK.md`) and accepted them. The points below are ones that check did not cover.

## Pillar scores

| Pillar | Score | Key finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | The words match the contract. No defect found |
| 2. Visuals | 3/4 | No current page mark on a tablet. The More sheet has no edge in high contrast |
| 3. Color | 3/4 | The logo on "Coming soon" can vanish in high contrast |
| 4. Typography | 4/4 | Sizes and weights match. One small line height note |
| 5. Spacing | 3/4 | Two edge cases: the admin first load and "Coming soon" beside a notch |
| 6. Experience design | 3/4 | The code page button can be pressed twice |

**Overall: 20/24.** No blocker. Six warnings.

## Top 3 fixes

1. **UI-01, logo on "Coming soon" in high contrast.** It can be invisible on a light theme.
2. **UI-02, current page on a tablet.** Nothing shows which page is open.
3. **UI-03, More sheet in high contrast.** It runs into the page behind it.

Each change of look is the owner's call. The questions are with the findings.

## Detailed findings

### Pillar 1: Copywriting (4/4)

- The welcome, "not ready", "not found", load error, menu, footer and code page words match the contract word for word. Examples: `pageList.ts:57-59`, `LoadError.tsx:11,71`, `WelcomeArea.tsx:14,65`, `PreviewForm.cs:404-408`, `preview.html:34-40`, `coming-soon.html:13-14`, `app_offline.htm:48-49`.
- No finding.

### Pillar 2: Visuals (3/4)

**UI-02 (warning): no visible current page on a tablet.**
- Proof: `PublicHeader.tsx:15-16` gives the gold mark to the desktop menu only. The tablet "Mass Times" link (`:88-93`) and the tablet open menu (`:125-134`), which is named "Main", have none.
- Rule: D-294 says "The current public menu item is gold with a gold line". The contract (UP-13) speaks of "the public main menu". Neither limits it to desktop.
- Effect: on a tablet at `/mass-times` or `/about`, nothing in the header or the open menu shows where the visitor is.
- On a phone, Sacraments, About, Contact and Give also have no mark. The contract does not ask for one there, apart from the bottom menu.
- **Question to the owner:**
  - A (recommended): mark the tablet "Mass Times" link and the tablet menu as on desktop. It follows D-294 as written.
  - B: keep it as built, and record that the mark is for desktop only.
  - C: as A, and also mark the four pages in the phone menu and More sheet.

**UI-03 (warning): the More sheet has no edge in high contrast.**
- Proof: `MoreSheet.tsx:13` draws the top edge with `shadow-sheet` only. High contrast removes shadows, and no `forced-colors` border takes its place.
- Rule: D-359 and D-381 keep shapes and edges visible in that mode. D-381 names the side panel edge, not the sheet. It is the same kind of gap as the one it fixed.
- Effect: the first row of the sheet sits straight under page text, with no line between them.
- **Question to the owner:**
  - A (recommended): a line at the top of the sheet, in high contrast only.
  - B: keep it as built.

### Pillar 3: Color (3/4)

- The React components use only the theme colors (`index.css:10-70`). The two locked pages copy the same values (`preview.css:23-36`). No wrong use of gold or blue was found.

**UI-01 (warning): the logo on "Coming soon" keeps white lines in high contrast.**
- Proof: `coming-soon.html:12` shows `logo.svg` as a picture. The file has fixed white and gold strokes (`Files/logo.svg`). `preview.css` has no `forced-colors` rule. The browser does not recolor the inside of a picture.
- Rule: D-359 says "the logo keeps its lines". The app does this (`LogoMark.tsx:1-10`). The owner's check L10 looked at the home page only.
- Effect: with a light contrast theme the page turns light, so the white circle and mountain disappear. This is the first page the public sees. Not tried on a screen.
- **Question to the owner:**
  - A (recommended): make the logo take the text color in high contrast only. The normal look does not change.
  - B: keep it. The parish name below still names the page.

### Pillar 4: Typography (4/4)

- The sizes, weights and letter spacing in `index.css:75-133` match the table of the contract. `e2e/design.spec.ts` also checks many of them.
- Note, not counted: the small line under a brand name uses a line height of 1.2 or 1.25 (`PublicHeader.tsx:43`, `AdminSidebar.tsx:34`, `AdminPhoneHeader.tsx:27`). The "Small" row of the contract says 1.5. A visitor would hardly notice, and the owner accepted these screens.

### Pillar 5: Spacing (3/4)

- Header, footer, menu, sheet, page column, sidebar, strip and panel spaces match the contract. No finding there.

**UI-04 (warning): no room under the admin phone header on first load.**
- Proof: `AdminFirstLoad.tsx:61` has `pt-3.5` and no bottom padding, and the page area is empty (`:79`). In the loaded page the navy below the row comes from the heading block (`AdminMessage.tsx:17`).
- Rule: the contract gives this header 14 20 20 (UP-11). D-368 keeps the page area empty. It does not speak of the header.
- Effect: while an admin page first loads on a phone, the menu button shape touches the bottom edge of the navy. The navy then grows when the page comes.
- **Question to the owner:**
  - A (recommended): give the loading header 20 px below its row.
  - B: keep it. It shows only briefly.

**UI-05 (warning, not tried on a device): "Coming soon" beside a notch.**
- Proof: `coming-soon.html:5` has no `viewport-fit=cover`, unlike `index.html`. So a phone held sideways keeps the whole page, hills included, inside the safe area.
- Rule: D-377 says the colors run to the edge of the screen. The contract's list of parts does not name "Coming soon".
- Effect: the hills and their light foot would likely stop short of the screen edges, with plain navy beside them.
- **Question to the owner:**
  - A (recommended): check it in the phone check of plan 06-02, then decide.
  - B: let the colors run to the edge now, with the words kept clear.
  - C: keep it as built.

### Pillar 6: Experience design (3/4)

- Loading, "not ready", "not found", load error, busy and menu closing states are all present (`PageArea.tsx:35-61`, `LoadError.tsx:37-80`, `useMenu.ts:26-65`, `Button.tsx:19-26`). Phase 3 has no destructive action.

**UI-06 (warning, low): "Open the website" can be pressed twice.**
- Proof: `preview.html:40` is a plain form button. `show-code.js:11-14` handles the send but does not block a second one. `PreviewForm.cs:439` judges each send.
- Rule: the contract says a working button "cannot be pressed twice" and looks disabled (D-365).
- Effect: on a slow line the button seems dead. A second press with a wrong code uses two of the 20 tries. Only the owner is likely to meet this.
- **Question to the owner:**
  - A (recommended): keep it as built and record it. Only the owner uses this page.
  - B: block the second send and show the pale button, when scripts run.

## Registry safety

Skipped. shadcn is not used (D-260).

## Files audited

- `olmcp.client/index.html`, `src/index.css`, `src/App.tsx`, `src/main.tsx`
- `olmcp.client/src`: the source files in `ui`, `components`, `layouts`, `hooks`, `core/routes`, `modules/public` and `modules/admin`, apart from tests and `ridgelineShapes.ts`
- `olmcp.client/e2e/design.spec.ts`
- `OLMCP.Server/Shared/Preview`: the two pages, `preview.css`, `show-code.js`, `ridgeline.svg`, `logo.svg`, `PreviewLock.cs`, `PreviewForm.cs`, `PreviewFiles.cs`
- `tools/deploy/app_offline.htm`
- `03-UI-SPEC.md`, `03-OWNER-CHECK.md`, `03-CONTEXT.md`, `03-REVIEW.md`, and the related rulings

## Outcomes (owner, 2026-12-30)

| Finding | Outcome |
|---|---|
| UI-01 to UI-04 | Fixed before the merge (D-398) |
| UI-05 | Looked at in the phone check of plan 06-02 (D-399) |
| UI-06 | Accepted (D-400) |
| Note: line height of the small line under the brand names | Kept. It is a label of one line beside a logo, and the owner accepted the headers (`03-OWNER-CHECK.md`, rows L1, L2 and L5) |
