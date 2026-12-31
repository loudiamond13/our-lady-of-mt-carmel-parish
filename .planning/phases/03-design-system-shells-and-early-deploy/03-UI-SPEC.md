---
phase: "03"
slug: "design-system-shells-and-early-deploy"
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-27T14:54:20-06:00"
updated: "2026-12-30T21:38:49-06:00"
---

# Phase 03: UI Design Contract

> Visual and interaction contract for the design system, both shells and the early deploy.

**How to read this file**

- **D-xx** is an owner ruling in `.planning/PROJECT.md`. The newest ruling wins.
- **Spec** is the design document. **Screens** are the designed screens, measured at 1440, 834 and 390 px. Both live in `design/`, which is not in git.
- **UP-xx** was a UI proposal, numbered only in this file. The owner chose option A for all 47 on 2026-12-27, and each row names its ruling (D-272 to D-295). So every value marked UP-xx is decided. "UP" keeps these apart from P-01 to P-15 in `PROJECT.md`, which are approved numbers (D-14) and mean other things. The full list is in [What the owner decided](#what-the-owner-decided).
- This file holds words and numbers only (D-261).

---

## What the owner decided

The owner chose option A in every row. The other options are kept as a record.

### A. Shells and welcome area

| ID | Question | Options (recommended first) | Why |
|----|----------|-----------------------------|-----|
| UP-01 | **Decided: A (D-272).** The designed welcome area holds a "Next Mass" bar (a card on phones). There is no Mass data until Phase 8. | **A.** Leave it out until Phase 8. **B.** Show the bar with "Mass times are not ready yet." **C.** Show made-up times on development machines only | Nothing made up is shown, and no empty box |
| UP-02 | **Decided: A (D-273).** The phone screen has no footer, but D-249, D-252 and D-265 need one. | **A.** Show the same footer on phones, above the bottom menu. **B.** Put its links in the More sheet. **C.** Both | Privacy, Mass Intentions and Staff sign in stay reachable on phones |
| UP-03 | **Decided: A (D-290).** Order of the footer links, now that Mass Intentions joins them (D-252). | **A.** Mass Intentions, Privacy, Staff sign in. **B.** Privacy, Mass Intentions, Staff sign in | Parishioner links first, staff link last |
| UP-04 | **Decided: A (D-290).** Office hours. D-250 asks for the design's placeholder, but the design has hours that look real. | **A.** "Parish office: [OFFICE HOURS]". **B.** The design's text, "Parish office: Mon to Fri, 9:00 AM to 4:00 PM" | Nobody can mistake it for the real hours |
| UP-05 | **Decided: A (D-274).** Does the public header stay on screen while scrolling? The design lets it scroll away at every size. D-271 names only very low screens. | **A.** It always scrolls away, as designed. **B.** It stays on taller screens and scrolls away on very low ones | Matches the screens, and leaves the most room |
| UP-06 | **Decided: A (D-291).** Which height counts as "very low" (D-271)? | **A.** Below 500 px. **B.** Below 600 px. **C.** Below 430 px | Covers phones held sideways, but not tablets |
| UP-07 | **Decided: A (D-275).** Many phones held sideways are 768 px wide or more. UI-02 gives them the tablet layout, which has no bottom menu. D-271 speaks of a bottom menu. | **A.** Tablet layout from 768 px, whatever the height. The bottom menu of D-271 then applies below 768 px only. **B.** Phone layout on every very low screen, with the bottom menu | One simple rule by width, and the menu takes no room on a low screen |
| UP-08 | **Decided: A (D-290).** "Plan a Visit" is not on the phone home page in the design. | **A.** Keep it as designed. **B.** Add it to the More sheet. **C.** Show both welcome buttons on phones too | The design is the contract |
| UP-09 | **Decided: A (D-293).** D-08 adds "Pages and Links" to the admin menu. The design has no place, icon or short label for it. | **A.** Add it now, after Parish Information, icon `PanelsTopLeft`, short label "Pages". **B.** The same, in Phase 7 when the page exists. **C.** Add it now, last in the list | The menu is tested once with its final size |
| UP-10 | **Decided: A (D-276).** The admin sidebar and icon strip. In the screens they stretch with the page, so "Sign out" can be far down. | **A.** They stay in view while the page scrolls, and scroll by themselves on low screens. **B.** They stretch with the page, as drawn | The menu and Sign out are always in reach |
| UP-11 | **Decided: A (D-293).** The phone admin header is 92 px deep at the bottom to make room for the dashboard numbers, which come in Phase 11. | **A.** Use 20 px until the numbers exist, and 28 px above the page content. **B.** Use 92 px now | No empty blue area |
| UP-12 | **Decided: A (D-294).** Hover, pressed and disabled looks. The spec asks for them, but the screens show only link hover. | **A.** The table in [Control states](#control-states). **B.** No hover change on buttons, only the pointer and focus ring | Every control answers in the same way |
| UP-13 | **Decided: A (D-294).** How the public main menu marks the page you are on. | **A.** Gold text with a 2 px gold line under it. **B.** No visible mark, only for screen readers | Uses the design's own hover color |
| UP-14 | **Decided: A (D-295).** The menu of the public header slides since D-352, and the admin menu of a phone since D-354. How menus open and close. | **A.** At once, with no movement. They close on Escape, on choosing a link, on pressing outside, on tabbing out, when the window changes to another size range, and on the button, which then shows a cross. Only one menu is open at a time. **B.** The same, with a short slide of 150 ms | Fast, and nothing to switch off for reduced motion |
| UP-15 | **Decided: A (D-295).** A "Skip to main content" link, hidden until it has keyboard focus. | **A.** Add it to both shells. **B.** Leave it out | Keyboard users need not pass the menu on each page |
| UP-16 | **Decided: A (D-277).** What the arched picture shows (D-251). | **A.** A simple church front with a cross, hills behind it and a gold star. **B.** Hills and a gold star only. **C.** A plain blue arch | It stands in for the church photo the design asks for |
| UP-17 | **Decided: A (D-278).** Header of pages other than home. The design shows only the home page. | **A.** The navy strip and menu row, then a light page with the title in dark text. **B.** A navy title band with a low ridgeline under it | Quiet, quick to load, and keeps the ridgeline special to the home page |
| UP-18 | **Decided: A (D-291).** The ridgeline on screens wider than 1440 px. | **A.** It stretches to both edges at the same height, as it does in the design. **B.** It keeps its shape and repeats at the sides | No seams, and it follows D-269 |
| UP-19 | **Decided: A (D-291).** Size of the welcome heading on desktop. The spec says 76 px. The screen grows from 42 to 76 px with the window. | **A.** As the screen: about 69 px at 1280, and 76 px from about 1408. **B.** Always 76 px | The heading fits narrow desktops |
| UP-20 | **Decided: A (D-293).** Readable width of admin forms on wide screens (D-270). | **A.** 720 px. **B.** 640 px. **C.** 800 px | Two fields fit side by side, and lines stay short |
| UP-21 | **Decided: A (D-294).** The border of white secondary buttons is faint (1.73 to 1 on white). The words name the button, so the rule is met. | **A.** Keep the design's `#B9C5DF`. **B.** Use the input border `#7886A6` | The design is the contract, and no rule is broken |
| UP-22 | **Decided: A (D-294).** The screens use a border color that the spec's list does not name: `#6F86CC`, on the outlined button on navy. | **A.** Add it as a named color. **B.** Use `#C3D0F5` from the list instead | Keeps the exact designed look |
| UP-23 | **Decided: A (D-292).** Web addresses of the pages. | **A.** The list in [Pages and titles](#pages-and-titles). **B.** Your own words for any of them | Short plain words, the same as the menu |
| UP-24 | **Decided: A (D-292).** Tab titles. Home is fixed by D-105. | **A.** "News \| Our Lady of Mt. Carmel Parish", and "Mass Schedule \| OLMC Admin" in the admin portal. **B.** The parish name first | The page name still shows in a narrow tab |
| UP-25 | **Decided: A (D-292).** Search description of pages that are not built yet (PUB-14). | **A.** "[Page title] at Our Lady of Mt. Carmel Parish." **B.** The home description on all of them | Each page has its own, with nothing made up |
| UP-26 | **Decided: A (D-295).** After choosing a link, where do focus and scroll go? | **A.** To the top, with focus on the page heading. Back returns to the old scroll place. **B.** To the top, with the title read out and focus left alone | Screen reader users hear the new page at once |
| UP-27 | **Decided: A (D-290).** The year in the footer. | **A.** The current year in the Philippines. **B.** Always 2026 | It never becomes out of date |
| UP-44 | **Decided: A (D-293).** On tablet, the screen readers' names for two admin items do not hold the word that shows: "Home" is named "Dashboard", and "View site" is named "View public site". WCAG (2.5.3) asks for the visible words to be in the name, so that voice control works. | **A.** Name them "Home, Dashboard" and "View site, public". What people see does not change. **B.** Show "Dashboard" and "Public site" on the strip. **C.** Keep the design, and accept that this rule is not met | Meets A11Y-01 with no change to the look |
| UP-46 | **Decided: A (D-282).** Where the menu links and "See Mass Times" go. In the screens they jump to parts of the home page, which are not there in Phase 3. | **A.** Each opens its own page. **B.** The same for now. Once the home page has that part, the link jumps to it | One address for each subject, and D-248 already works this way for pages that are not built |
| UP-47 | **Decided: A (D-291).** Letter spacing of the parish name beside the logo on desktop and tablet. The spec says about -0.02em. The screens have none. | **A.** None, as in the screens. **B.** -0.02em, as in the spec and on the phone screen | Matches the drawn header |


### B. Screens with no design (D-25)

| ID | Question | Options (recommended first) | Why |
|----|----------|-----------------------------|-----|
| UP-28 | **Decided: A (D-284).** Skeleton wait. D-267 says about a fifth of a second. | **A.** 200 ms. **B.** 250 ms | It is exactly a fifth of a second |
| UP-29 | **Decided: A (D-284).** Skeleton fade speed. | **A.** 1.8 seconds for a full fade out and back, down to 55%. **B.** 2.4 seconds. **C.** 1.4 seconds | Soft and slow, but clearly alive |
| UP-30 | **Decided: A (D-284).** Skeleton look. | **A.** Plain rounded shapes in the design's pale blues, each the exact size of the text or part it stands for. **B.** The same in grey | Uses only the design's colors |
| UP-31 | **Decided: A (D-284).** What a screen reader hears while loading. | **A.** "Loading." once, after the wait. **B.** Nothing | People who cannot see the shapes know to wait |
| UP-32 | **Decided: A (D-285).** The "not ready yet" page. | **A.** The title and the sentence only. **B.** Also a "Go to the home page" button | Exactly D-248. The menu is already there |
| UP-33 | **Decided: A (D-285).** The look of "page not found". | **A.** Text at the left of the light page, as in [Page not found](#page-not-found). **B.** Centered, with the logo mark above | Same place as every other page title |
| UP-34 | **Decided: A (D-285).** An unknown address inside the admin portal. | **A.** The same words inside the admin layout, in a white panel, with one button, "Go to the dashboard", and the tab title "Page not found \| OLMC Admin". **B.** The public page of D-265 | Staff stay in their own menu |
| UP-35 | **Decided: A (D-286).** The load error. | **A.** The first sentence is the heading and the second is normal text, with the button below. In the admin portal the text and button sit in a white panel. On the home page the message uses the light page of the other public pages, not the navy welcome area. **B.** Both sentences as one line of text | Easy to scan, with no word changed |
| UP-36 | **Decided: A (D-279).** The look of "Coming soon". | **A.** A full navy page: logo mark, name, sentence, and the ridgeline at the bottom. **B.** The same without the ridgeline. **C.** A light page with a white panel | It looks like the parish site from the first day |
| UP-37 | **Decided: A (D-280).** The look and words of the code page. | **A.** As in [Code page](#code-page): a white panel on the light page, with a hidden code and a "Show code" box. **B.** The same, but the code is always visible. **C.** Your own words | A long code is easy to check, and nobody reads it over your shoulder |
| UP-38 | **Decided: A (D-287).** Length of the code. | **A.** 20 letters and digits, shown to you in groups of 5, with no look-alikes. **B.** 16. **C.** 6 random words | Far too many to guess, and can still be typed on a phone |
| UP-39 | **Decided: A (D-281).** Limit on tries. It must be shared by everyone, because the site may see all visitors as one address (D-85). | **A.** 20 wrong tries in 15 minutes, then all new tries wait until the 15 minutes end. **B.** 10 wrong tries in 15 minutes. **C.** After 20 wrong tries, one try every 10 seconds | Room for your own typing mistakes. Downside of A and B: a stranger could make you wait. Unlocked browsers are never affected |
| UP-40 | **Decided: A (D-287).** Address of the code page, and where you land after it. | **A.** `/preview`, then the home page. **B.** Another word of your choice, then the home page | Easy to remember. The code protects the site, not the address |
| UP-41 | **Decided: A (D-288).** The look of the offline page. | **A.** A plain navy page, words only, in the device's own font. The parish name is the heading, so its period is dropped. **B.** The same on a light page. **C.** All three sentences as one text, with every period | One small file with nothing to load |
| UP-42 | **Decided: A (D-289).** The share card picture (D-247). | **A.** 1200 by 630 px, navy, with the parish name only. **B.** The same with the logo mark above the name | It is exactly "a plain navy picture with the parish name" |
| UP-43 | **Decided: A (D-289).** The share picture of pages after launch, when they have none of their own (PUB-19). | **A.** The same navy picture. **B.** Decide in the launch phase | One picture to keep, and no page without one |
| UP-45 | **Decided: A (D-286).** How long may a page load before the load error shows? NET-01 asks for a time limit but gives no number. | **A.** 15 seconds. **B.** 10 seconds. **C.** 30 seconds | Slow phone connections get a fair chance, and nobody waits half a minute |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none. shadcn is not allowed (D-260) |
| Preset | not applicable |
| Component library | none. The shared parts are built in this project (WEB-07) |
| Styling | Tailwind CSS 4.3.5, with theme tokens. Tailwind's own palette is not used (WEB-04) |
| Icon library | `lucide-react` 1.90.0 only (WEB-06, D-260) |
| Font | Red Hat Display and Red Hat Text 5.3.1, served by the app (WEB-08, D-260) |

Nothing inline is allowed: no style attribute, inline style block or inline script. The content policy blocks them. The offline page is the only exception, because the app does not serve it.

---

## Color

### Tokens

| Token | Value | Use | Source |
|-------|-------|-----|--------|
| `navy` | `#0B1B45` | Public header, hero, footer, phone admin header, link hover | Spec 3 |
| `ink` | `#0B1736` | Headings and main text, text on gold | Spec 3 |
| `primary` | `#2446E0` | Main buttons, links, active bottom menu item | Spec 3 |
| `primary-small` | `#1F3DC4` | Small blue text on pale blue, active admin item | Spec 3 |
| `gold` | `#FFC857` | Main action on navy, eyebrow, star, cross | Spec 3 |
| `page-public` | `#F7F9FD` | Public page background | Spec 3 |
| `page-admin` | `#F1F4FB` | Admin page background | Spec 3 |
| `surface` | `#FFFFFF` | Panels, sidebar, bottom menu, sheet | Spec 3 |
| `pale-blue` | `#E4ECFF` | Active admin item, hover on white | Spec 3 |
| `selected-row` | `#EDF2FF` | Selected table row | Spec 3 |
| `day-column` | `#EAEFFA` | Schedule day column | Spec 3 |
| `placeholder-light` | `#DCE6FF` | Picture space on light, skeletons on the page | Spec 3 |
| `placeholder-navy` | `#2B4598` | Picture space on navy, arch background | Spec 3 |
| `text-secondary` | `#51607F` | Secondary text | Spec 3 |
| `text-body` | `#3D4B69` | Body text on light | Spec 3 |
| `text-nav-admin` | `#33415F` | Admin menu text | Spec 3 |
| `text-tab` | `#46536F` | Inactive tabs, inactive bottom menu items | Spec 3 |
| `on-navy` | `#D5DEF8` | Body text on navy | Spec 3 |
| `on-navy-small` | `#C3D0F5` | Small text on navy | Spec 3 |
| `border-panel` | `#DCE3F0` | Panel, sidebar and bottom menu borders | Spec 3 |
| `divider` | `#E6ECF8` | Row lines, public tab track | Spec 3 |
| `divider-pale-blue` | `#B3C3EE` | Lines on pale blue | Spec 3 |
| `divider-navy` | `#263A75` | Lines on navy | Spec 3 |
| `border-input` | `#7886A6` | Input borders, switch off | **D-07**, replaces `#8D9AB8` |
| `border-secondary` | `#B9C5DF` | Secondary button border | Spec 3 (UP-21) |
| `border-on-navy` | `#6F86CC` | Outlined button on navy | Screens only (UP-22) |
| `tab-track-admin` | `#DFE6F5` | Admin tab track | Spec 3 |
| `ridge-back` | `#1C3789` | Ridgeline back layer, menu button fill | Spec 3, screens |
| `ridge-back-facet` | `#284AB0` | Ridgeline back facets | Spec 3 |
| `ridge-middle` | `#3E63EE` | Ridgeline middle layer | Spec 3 |
| `ridge-middle-facet` | `#6E8CF6` | Ridgeline middle facets | Spec 3 |
| `published` / `published-bg` | `#125C38` / `#DBF2E5` | Published label | Spec 3 |
| `draft` / `draft-bg` | `#664600` / `#FFE9B5` | Draft label. The fill is also the Adoration block | Spec 3, 4.3 |
| `pinned` / `pinned-bg` | `#1F3DC4` / `#DCE6FF` | Pinned label | Spec 3 |
| `success` | `#17784A` | Upload complete | Spec 3 |
| `attention` | `#8A3A00` | Attention text | Spec 3 |
| `dot-urgent` / `dot-notice` | `#C2410C` / `#E0A100` | Attention dots | Spec 3 |
| `error` | `#B3261E` | Error text, destructive actions | Spec 3 |
| `confession` | `#D3DEFF` | Confession block | Spec 4.3 |
| `focus-light` / `focus-navy` | `#2446E0` / `#FFC857` | Focus ring | **D-07**, replaces `#7C97FF` |

Colors that only later screens use (`#1A3482`, `#5B7CF4`, `#F6B8CF`, `#E3B4B0`) join the tokens with those screens.

### Balance

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `#F7F9FD` public, `#F1F4FB` admin, `#FFFFFF` panels | Page and panels |
| Secondary (30%) | `#0B1B45` public and phone admin header, `#FFFFFF` with `#DCE3F0` for the admin sidebar | Header, hero, footer, sidebar |
| Accent (10%) | `#FFC857` on navy, `#2446E0` on light | Only the list below |
| Destructive | `#B3261E` | Destructive actions and errors. No destructive action exists in Phase 3 |

**Exception:** the public home page is mostly navy at the top. The design wins over the 60/30/10 rule.

**Gold is reserved for:** the "See Mass Times" button, the "Welcome home" eyebrow, the cross in the logo mark on navy, the star in the arched picture (UP-16), link hover on navy, the current page in the public main menu (UP-13), the "More" button while its sheet is open (D-347), and the focus ring on navy.
**Blue `#2446E0` is reserved for:** main buttons on light, links on light, the cross in the logo mark on white, the current bottom menu item, bottom menu hover (UP-12), and the focus ring on light.

### Contrast, computed

WCAG AA needs 4.5 to 1 for text, and 3 to 1 for control borders and focus rings. **No text pair fails.**

| Pair | Ratio | Result |
|------|-------|--------|
| `ink` on `page-public` / `surface` / `page-admin` / `gold` | 16.74 / 17.65 / 16.03 / 11.47 | Pass |
| `text-body` on `surface` / `page-public` | 8.72 / 8.27 | Pass |
| `text-secondary` on `surface` / `page-public` / `page-admin` | 6.31 / 5.98 / 5.73 | Pass |
| `primary` on `surface` / `page-public` / `page-admin` / `pale-blue` | 6.94 / 6.58 / 6.30 / 5.86 | Pass |
| White on `primary` / `primary-small` / `ridge-back` | 6.94 / 8.32 / 10.73 | Pass |
| `primary-small` on `pale-blue` | 7.03 | Pass |
| `text-nav-admin` on `surface` / `pale-blue` | 10.18 / 8.60 | Pass |
| `text-tab` on `surface` | 7.70 | Pass |
| White / `gold` / `on-navy` / `on-navy-small` on `navy` | 16.71 / 10.86 / 12.44 / 10.87 | Pass |
| `error` on `surface` / `page-public` / `page-admin` | 6.54 / 6.20 / 5.94 | Pass |
| Published / draft / attention text on its fill or white | 6.83 / 7.20 / 7.82 | Pass |
| Ring: `focus-light` on `surface` / `page-public` / `page-admin` | 6.94 / 6.58 / 6.30 | Pass |
| Ring: `focus-navy` on `navy` / `ridge-back` | 10.86 / 6.98 | Pass |
| `border-input` on `surface` / `page-public` / `page-admin` | 3.65 / 3.46 / 3.31 | Pass |
| `border-on-navy` on `navy` | 4.74 | Pass |
| `border-secondary` on `surface` / `page-admin` | 1.73 / 1.57 | Below 3. The words name the button, so it is allowed (UP-21) |
| Menu button fill on `navy` | 1.56 | Below 3. Its white icon has 10.73, so it is allowed |
| `dot-notice` on `surface` | 2.27 | Below 3. The text beside it says the same. Phase 11 |
| Skeleton shapes | 1.08 to 1.92 | Decoration only |
| `navy` on `pale-blue` ("Give Online" hover, UP-12) | 14.11 | Pass |
| Gold words on white ("Give Online" hover in the screens) | 1.54 | **Fails. Not used** |
| Wrong ring on wrong surface: blue on navy / gold on white | 2.41 / 1.54 | **Fails. The ring color must follow the surface** |

**High contrast mode (D-359):** the system replaces the colors. Buttons then show a border, and the lines of the logo take the text color. A busy button is grey, as a disabled one. A line stands around the current page in the bottom menu and the admin menus, around an open "More", at the edge of the side panel (D-381) and at the top of the More sheet (D-398). On "Coming soon" the lines of the logo take the text color too. The normal look does not change.

---

## Typography

| Role | Size | Weight | Line height | Letter spacing |
|------|------|--------|-------------|----------------|
| Eyebrow, desktop and tablet | 18 px | Text 500 | 1.5 | 0 |
| Hero, desktop | 42 to 76 px, 5.4% of the window width (UP-19) | Display 700 | 1.02 | -0.035em |
| Hero, tablet | 58 px | Display 700 | 1.02 | -0.035em |
| Hero, phone | 44 px | Display 700 | 1.03 | -0.035em |
| Section and public page heading | 46 / 40 / 32 px (desktop / tablet / phone) | Display 700 | 1.1, 1.15 on phones | -0.03em, -0.02em on phones |
| Admin page heading | 34 px, all sizes | Display 700 | 1.15 | -0.02em |
| Admin panel heading | 21 px | Display 700 | 1.2 | -0.02em |
| Code page heading, phone (UP-37) | 28 px | Display 700 | 1.15 | -0.02em |
| Parish name beside the logo, desktop and tablet | 18 px | Display 700 | 1.2 | 0 (UP-47) |
| Parish name beside the logo, phone | 17 px | Display 700 | 1.15 | -0.02em |
| "OLMC Admin" | 18 px | Display 700 | 1.25 | -0.02em |
| Welcome paragraph, desktop / tablet | 19 / 18 px | Text 400 | 1.55 | 0 |
| Welcome paragraph, phone | 17 px | Text 400 | 1.5 | 0 |
| Text on inner pages (UP-17) | 17 px, 16 px on phones | Text 400 | 1.5 | 0 |
| Body | 16 px | Text 400 | 1.5 | 0 |
| Welcome buttons | 16 px | Text 700 gold, 600 outlined | 1.5 | 0 |
| Tablet header: "Mass Times", "Give Online", open menu | 16 px | Text 600 | 1.5 | 0 |
| Phone header menu, More sheet | 16 px | Text 600 | 1.5 | 0 |
| Desktop main menu | 15 px | Text 500, "Give Online" 600 | 1.5 | 0 |
| Admin sidebar items | 15 px | Text 500, current 600 | 1.5 | 0 |
| Footer | 15 px | Text 400 | 1.5 | 0 |
| Small buttons and field labels | 15 px | Text 600 | 1.5 | 0 |
| Small | 14 px | Text 400 | 1.5 | 0 |
| Bottom menu labels | 13 px | Text 500, current 700 | The font's own normal height, as in the screens | 0 |
| Tablet strip labels | 13 px | Text 500, current 600 | 1.2 | 0 |

- Red Hat Display falls back to `sans-serif`. Red Hat Text falls back to `'Segoe UI', sans-serif`.
- The fallback text shows first and the real font replaces it. Text is never hidden while a font loads.
- Nothing is smaller than 13 px.
- The design sizes section headings this way. Using the same for the title of inner public pages is part of UP-17. The design gives no line height for panel headings, so 1.2 is a working value.

**Exception:** the design uses more than four sizes and the weights 400, 500, 600 and 700. The design wins (spec 3, screens). Later screens add these sizes from the design: 20, 22, 23, 24, 25, 30. The offline page and the share picture have their own sizes, given with them.

---

## Spacing Scale

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon gaps, admin menu gap |
| sm | 8px | Small gaps |
| md | 16px | Default gap |
| lg | 24px | Desktop side padding, hero text gap |
| xl | 32px | Tablet side padding, admin page padding |
| 2xl | 48px | Space above a page title on desktop |
| 3xl | 64px | Space below page content on desktop |

Exceptions: the design uses measures outside this list, and the design wins. From the design: 2, 3, 6, 10, 11, 12, 14, 15, 20, 22, 26, 28, 36, 40, 56, 72, 196 and 236 px. Two more come from this file: 88 px of scroll space on phones, and 100 px around the words of the share picture (UP-42). Do not round them.

### Shape

| Item | Value | Source |
|------|-------|--------|
| Buttons and inputs | Radius 10 to 12 | Spec 3 |
| Admin panels | Radius 18, white, 1 px `border-panel`, no shadow | Spec 3 |
| Public feature panels | Radius 20 to 24 | Spec 3 |
| Status labels | Radius 7 | Spec 3 |
| Tabs | Radius 9 in a track of 12 | Spec 3 |
| Arch, desktop / tablet / phone | Top radius 230 / 150 / 140, square bottom | Screens |
| More sheet | Radius 20 at the top | Screens |
| Shadow: Next Mass bar | 0, 24, blur 60, spread -24, navy at 35% | Spec 3. Phase 8 (UP-01) |
| Shadow: More sheet | 0, -16, blur 40, spread -16, navy at 35% | Spec 3 |

There are no other shadows and no pill shapes.

### Focus ring

- 3 px solid. Offset 3 px on public desktop and tablet, 2 px on public phone and admin (screens).
- Color by surface: `focus-light` on light, `focus-navy` on navy (D-07).
- It shows for keyboard focus. It is never removed.
- The fixed bottom menu must not cover the focused item. Leave at least 128 px of scroll space at the bottom on phones (D-394).

---

## Control states

The Normal column comes from the design. The other columns are UP-12, except the cells marked "screens".

| Control | Normal | Hover | Pressed | Disabled |
|---------|--------|-------|---------|----------|
| Main button on light | `primary`, white text | `primary-small` | `navy` | `divider` fill, `text-secondary` text |
| Main button on navy (gold) | `gold`, `ink` text | White | `on-navy` | Not used |
| White button on navy (Give Online) | White, `navy` text (screens) | `pale-blue`, `navy` text | `on-navy` | Not used |
| Outlined button on navy | 1 px `border-on-navy`, white text | `ridge-back` fill | `placeholder-navy` fill | Not used |
| Secondary button on light | White, 1 px `border-secondary`, `ink` text | `pale-blue` | `placeholder-light` | `divider` fill, `text-secondary` text |
| Menu button | `ridge-back`, white icon | `placeholder-navy` | `ridge-back-facet` | Not used |
| Link on light | `primary` (screens) | `navy` (screens) | `navy` | Not used |
| Desktop main menu link, tablet open menu link | White (screens) | `gold` (screens) | `gold` | Not used |
| Other links on navy: identity, tablet "Mass Times", phone header menu, footer | White (screens) | `gold` | `gold` | Not used |
| Admin menu item, at every size (D-354) | `text-nav-admin` | `page-admin` fill | `pale-blue` | Not used |
| Admin menu item, current | `pale-blue`, `primary-small`, weight 600 (screens) | Same | Same | Not used |
| Bottom menu item | `text-tab`, weight 500 (screens) | `primary` | `primary` | Not used |
| Bottom menu item, current | `primary`, weight 700 (screens) | Same | Same | Not used |
| "More", while its sheet is open (D-347) | `gold` fill, radius 10, `ink` text | Same | Same | Not used |

- States change at once, with no movement. There are two exceptions. The menu of the public header (D-352) slides open and shut in 200 ms, and the three lines of its button turn into the cross and back. On a screen lower than 500 px it opens at once. The admin menu of a phone (D-354) slides in from the left in 200 ms, with the same button.
- Every target is at least 44 by 44 px (UI-03). Links with a smaller look get padding to reach it.
- A button that is working keeps its size, cannot be pressed twice, and tells screen readers that it is busy. It has the look of a disabled button (D-365). "Open the website" on the code page is the exception: it may be pressed twice (D-400).

---

## Screen sizes

| Range | Width | Public | Admin |
|-------|-------|--------|-------|
| Phone | Below 768 px | Header, header menu, bottom menu, More sheet | Navy header with menu |
| Tablet | 768 to 1279 px | Header with menu button. No bottom menu (spec 13) | Icon strip, 96 px |
| Desktop | 1280 px and above | Full header | Sidebar, 280 px |

- No sideways scroll from 320 to 1920 px, upright or sideways (UI-01).
- Check at 320, 390, 767, 768, 834, 1180, 1279, 1280, 1440 and 1920 px, and at 844 by 390.
- **Wider than 1440 px, public (D-269):** navy bands and the ridgeline reach both edges (UP-18). The content keeps its designed place: the 1240 px column stays centered.
- **Beside a notch, a phone held sideways (D-377):** the colors of the header, the welcome area with its hills, the footer and the admin portal run to the edge of the screen. Words and buttons stay clear of the notch.
- **Wider than 1440 px, admin (D-270):** the sidebar stays 280 px at the left. The work area grows. Forms stop at 720 px (UP-20).
- **Very low, below 500 px high (D-271, UP-06):** no header is fixed. Only the bottom menu is, and only below 768 px wide (UP-07). An open menu or sheet scrolls inside itself and never runs off the screen.
- Text may be enlarged to 200% with nothing cut off. Labels wrap and rows grow.

---

## Public shell

Order in the page: skip link (UP-15), header, main, footer (UP-02), bottom menu (phone only). There is one main area per page.

### Icons

| Item | lucide name | Size |
|------|-------------|------|
| Menu / close | `Menu` / `X` (UP-14). The lines of `Menu` turn into the cross (D-352, D-354) | 22 px |
| Home, Mass, News, Bulletin, More | `House`, `Clock`, `Newspaper`, `File`, `Ellipsis` | 22 px |

The line width of menu icons is 1.9, except the "More" dots at 3.4, as in the screens. Icons are hidden from screen readers. The words name the control. The logo mark is a drawing of the project, not an icon: circle and mountain in white with a 2 px line, and a gold cross.

### Header, desktop

- Navy, scrolls away with the page (UP-05). Inner column at most 1240 px, side padding 24.
- **Strip:** 14 px `on-navy-small`, padding 12 0, bottom line `divider-navy`, wraps with gaps of 4 and 24.
  - Left: "Parish office: [OFFICE HOURS]" (UP-04). Right: "[PARISH PHONE] · [PARISH EMAIL]" (D-250). Plain text, not links, until real values exist.
- **Main row:** padding 20 0, gaps of 12 and 32.
  - Identity link to home: logo 44 px, gap 12, "Our Lady of Mt. Carmel" 18 px Display 700, and "Parish" 14 px `on-navy-small` under it (D-21).
  - Menu, named "Main", 15 px weight 500, gap 26, padding 11 0: **Mass Times, News, Bulletin Board, Sacraments, About, Contact**, then **Give Online** as a white button, padding 11 20, radius 10, weight 600.

### Header, tablet

- The same strip, with side padding 32.
- The current page is gold with a 2 px gold line, in the open menu and at "Mass Times" (D-398).
- Row: identity as on desktop, then with a gap of 10: "Mass Times" (16 px, weight 600, padding 11 12), "Give Online" (16 px, weight 600, white button, padding 11 20, radius 10), menu button of 46 by 46, radius 12, `ridge-back`, white icon of 22 px.
- The open menu sits inside the header and pushes the page down. Three equal columns, column gap 24, bottom padding 12, bottom line `divider-navy`. Items: 16 px, weight 600, padding 14 0, top line `divider-navy`: **Mass Times, News, Bulletin Board, Sacraments, About, Contact**.

### Header, phone

- No strip. Row padding 14 20. Logo 40 px, gap 12, name 17 px in two lines: "Our Lady of" and "Mt. Carmel".
- Menu button 44 by 44, radius 12, `ridge-back`.
- Open menu inside the header, named "Menu", padding 4 20 16. Rows at least 48 px, 16 px text, weight 600, bottom line `divider-navy`: **Sacraments, About, Contact, Give Online**.

### Bottom menu, phone

- Always at the bottom of the screen, above the content. White, top line `border-panel`, padding 4 6 8, plus the device's safe area. Named "Sections".
- Five equal items, at least 60 px high, icon over a 13 px label, gap 3: **Home, Mass, News, Bulletin, More**.
- The first four are links. "Mass" opens Mass Times. "Bulletin" opens Bulletin Board, as in the screens.
- "More" is a button. It opens the More sheet, and is yellow while the sheet is open (D-347).

### More sheet, phone

- Sits right above the bottom menu. White, radius 20 at the top, padding 14 20 8, the sheet shadow. Named "More".
- Rows at least 48 px, 16 px text, `ink`, weight 600, line `divider`: **Sacraments, About, Contact, Give Online**. The header menu holds the same four links, as designed.
- It is not a dialog. The page behind stays usable.

### Footer

- Navy, `on-navy`, 15 px. Column at most 1240. Padding 28 24 on desktop, 24 32 on tablet, 24 20 on phones (UP-02). Wraps with gaps of 8 and 32.
- Left: "© 2026 Our Lady of Mt. Carmel Parish", with the year from UP-27.
- Right, gap 28, white, underlined, padding 10 0, and at least 44 px high: **Mass Intentions, Privacy, Staff sign in** (UP-03).
- On phones the bottom menu sits below it and never covers it.
- The list is named "Footer" for screen readers.

### Keyboard and screen reader rules, both shells

| Action | Result |
|--------|--------|
| First Tab on a page | "Skip to main content" appears at the top left. Enter moves focus to the main area (UP-15) |
| Tab | Follows the order on screen. A closed menu is not reachable |
| Enter or Space on a menu button | Opens or closes the menu. Focus stays on the button. The button tells its state |
| Tab with a header menu open | Goes from the button into the first item |
| Tab with the More sheet open | Goes from "More" into the first item. The sheet comes after the button in reading order |
| Escape in an open menu | Closes it, and focus returns to its button (UP-14) |
| Choosing a link | Closes the menu, opens the page, and puts focus on its heading (UP-26) |
| Pressing outside, or tabbing out of the last item | Closes the menu. Focus is not pulled back (UP-14) |
| Opening one menu | Closes the other (UP-14) |
| The window changes to another size range | Any open menu closes (UP-14) |

- Menu button name: "Menu" on public and admin. The name does not change. Only the open or closed state does.
- The current page is marked for screen readers in every menu that lists it.
- Each menu has its own name, so they can be told apart.
- The page language is English (D-06).

---

## Welcome area of the home page

Phase 3 shows only this, between the real header and footer (D-249). The header and hero are one navy block.

| Item | Desktop | Tablet | Phone |
|------|---------|--------|-------|
| Outer padding | 56 24 0, column 1240 | 36 32 0 | 28 20 0 |
| Columns | Two equal, gap 40 and 72, bottom aligned | Text, then 300 px, gap 36 | One |
| Eyebrow | "Welcome home", 18 px, 500, gold | Same | None |
| Heading | 42 to 76 px (UP-19) | 58 px | 44 px |
| Paragraph | 19 px, at most 480 px wide | 18 px, at most 420 px wide | 17 px, 14 px above |
| Buttons | Two, gap 12, 8 px above | Same | None (UP-08) |
| Text to the bottom edge | 236 px | 196 px | Not used |
| Arch | At most 460 wide, 460 by 600 | 300 wide, 300 by 470 | 280 by 350, centered, 32 px above |
| Ridgeline height | 250 px | 200 px | 170 px |

**Copy**

| Element | Text |
|---------|------|
| Eyebrow | "Welcome home" |
| Heading, the only top-level heading | "Our Lady of Mt. Carmel Parish" (D-21, D-105) |
| Paragraph, desktop and tablet | "A Catholic community gathered in faith, prayer and service. Join us for Mass, the sacraments and parish life." |
| Paragraph, phone | "A Catholic community gathered in faith, prayer and service." |
| Main button | "See Mass Times": gold, `ink`, 16 px, weight 700, padding 15 26, radius 12. Opens `/mass-times` (UP-46) |
| Second button | "Plan a Visit": outlined, white, 16 px, weight 600, padding 14 24, radius 12. Opens `/plan-a-visit`, the page of D-19 |

- Text gap 24. The heading breaks into balanced lines. Paragraph color `on-navy`.
- The "Next Mass" bar and card are left out until Phase 8 (UP-01). On phones the arch then follows the paragraph.

### Arched picture (D-251, UP-16)

- An own drawing in its own file. Background `placeholder-navy`. A simple church front with a cross, two layers of hills, one gold star.
- Colors only from this list: `placeholder-navy`, `ridge-back`, `ridge-middle`, `ridge-middle-facet`, `placeholder-light`, `gold`.
- The ridgeline covers its lower part. Keep the church and star in the top half.
- It is decoration: screen readers skip it. It replaces the design's words "Church exterior photo".
- It loads at once, not lazily (LOAD-02). Its space is kept, so nothing jumps.

### Ridgeline

- Full width, at the bottom of the navy block, 2 px below its edge. In front of the arch, behind the text. It ignores the pointer, and screen readers skip it.
- Drawn on a height of 300, and stretched to the width. Tablet shows the middle 960 of 1440, phone the middle 720.
- The points are in [Drawing numbers](#drawing-numbers).
- The front layer has the color of the page below it, `page-public`.
- The block's last 12 px (10 px on phones) use the page color, so that no thin navy line shows.

---

### Drawing numbers

All points are "across, down" from the top left corner. Shapes are closed, with straight sides and no outline unless named.

**Ridgeline**, on a drawing of 1440 by 300. Measured in the screens. Desktop, tablet and phone use the same points. Only the visible part differs: tablet 240 to 1200 across, phone 360 to 1080 across. Drawn in this order:

| # | Shape | Color | Points |
|---|-------|-------|--------|
| 1 | Back layer | `ridge-back` | (0, 190) (140, 120) (230, 160) (420, 90) (560, 170) (735, 20) (900, 170) (1010, 130) (1180, 200) (1330, 120) (1440, 180) (1440, 286) (0, 286) |
| 2 | Back facet | `ridge-back-facet` | (735, 20) (900, 170) (820, 210) (760, 130) |
| 3 | Back facet | `ridge-back-facet` | (420, 90) (560, 170) (470, 190) |
| 4 | Back facet | `ridge-back-facet` | (1330, 120) (1440, 180) (1370, 200) |
| 5 | Back facet | `ridge-back-facet` | (140, 120) (230, 160) (170, 180) |
| 6 | Middle layer | `ridge-middle` | (0, 240) (180, 190) (330, 230) (520, 165) (690, 235) (860, 180) (1040, 240) (1220, 190) (1440, 235) (1440, 286) (0, 286) |
| 7 | Middle facet | `ridge-middle-facet` | (520, 165) (690, 235) (580, 250) |
| 8 | Middle facet | `ridge-middle-facet` | (860, 180) (1040, 240) (920, 252) |
| 9 | Middle facet | `ridge-middle-facet` | (1220, 190) (1440, 235) (1290, 250) |
| 10 | Middle facet | `ridge-middle-facet` | (180, 190) (330, 230) (230, 240) |
| 11 | Front layer | `page-public` | (0, 262) (260, 238) (480, 266) (760, 234) (1020, 268) (1240, 240) (1440, 262) (1440, 300) (0, 300) |

The dark layers end at 286 and the front layer at 300, so no thin dark line shows (spec 3).

**Logo mark**, on a drawing of 44 by 44. Lines only, 2 px wide, nothing filled. It is 44 px in the desktop and tablet public header, and 40 px everywhere else in the shells.

| Part | Numbers | On navy | On white |
|------|---------|---------|----------|
| Circle | Center (22, 22), radius 20 | White | `navy` |
| Mountain, closed line with round corners | (8, 32) (18, 18) (23, 24) (28, 16) (36, 32) | White | `navy` |
| Cross, upright | (22, 6) to (22, 14) | `gold` | `primary` |
| Cross, bar | (18, 10) to (26, 10) | `gold` | `primary` |

---

## Visual anchor and order

The anchor is the one thing the eye should land on first. For the shells and the welcome area this only names what the design already does. For the seven screens with no design it is part of their own proposal.

| Screen | Anchor | Then, in order |
|--------|--------|----------------|
| Welcome area, desktop and tablet | The heading, the largest text on the page | "See Mass Times" in gold, the arch with the ridgeline at its foot, the paragraph, "Plan a Visit", the header |
| Welcome area, phone | The heading | The arch with the ridgeline, the paragraph, the bottom menu |
| Public shell, inner pages (UP-17) | The page title | The page content, the menu, "Give Online" |
| Admin shell | The page title | The page content, the current menu item, the rest of the menu |
| Skeletons | The title shape | The shapes below it |
| "Not ready yet" (UP-32) | The page title | The sentence |
| Page not found (UP-33) | The heading | The button, the text, the two links |
| Load error (UP-35) | The heading | "Try again", the text |
| "Coming soon" (UP-36) | The parish name | The sentence, the logo mark, the ridgeline |
| Code page (UP-37) | The code field, in the white panel | The heading, the button, "Show code" |
| Offline page (UP-41) | The parish name | The sentence |
| Share picture (UP-42) | The parish name | Nothing else |

Each screen has one filled button at most in its content. On navy it is gold, and on light it is blue.

---

## Other public pages

The design shows no inner page. All of this is UP-17.

| Item | Desktop | Tablet | Phone |
|------|---------|--------|-------|
| Header | Strip and main row, straight navy edge | Same | Row only |
| Content column | 1240 px, side padding 24 | Side padding 32 | Side padding 20 |
| Space above the title | 48 px | 40 px | 28 px |
| Title | 46 px, `ink` | 40 px | 32 px |
| Text below the title | 17 px, `text-body`, at most 640 px wide, 12 px above | Same | 16 px |
| Space below the content | 64 px | 56 px | 40 px |

The footer sits at the bottom of the screen when the page is short.

---

## Admin shell

There is no sign-in yet, and anyone with the preview code may open it (D-253). It shows no names and no numbers (D-254).

### Menu items

| Order | Full name | Short label, tablet | lucide name |
|-------|-----------|---------------------|-------------|
| 1 | Dashboard | Home | `LayoutGrid` |
| 2 | Parish Information | Parish | `House` |
| 3 | Pages and Links (D-08, UP-09) | Pages | `PanelsTopLeft` |
| 4 | Mass Schedule | Mass | `Clock` |
| 5 | News and Bulletin Board | News | `Newspaper` |
| 6 | Weekly Bulletins (PDF) | Bulletins | `File` |
| 7 | Users and Roles | Users | `Users` |
| Bottom group | View public site | View site | `ExternalLink` |
| Bottom group | Sign out | Sign out | `LogOut` |

On tablet, screen readers hear the full name (screens). Two items need a small change: "Home, Dashboard" and "View site, public" (UP-44). "View public site" opens the public home page in the same tab, as in the screens.

### Desktop

- **Sidebar:** 280 px, white, right line `border-panel`, padding 24 16, gap 28. It stays in view and scrolls by itself when low (UP-10).
- **Brand:** padding 0 8, gap 12, logo 40 px (navy lines, blue cross), also when the text grows (D-379), "OLMC Admin" 18 px Display 700, "Parish website" 14 px `text-secondary`.
- **Menu "Admin":** gap 4. Items at least 46 px, padding 0 14, radius 10, icon 20, gap 12, 15 px, weight 500.
- **Bottom group:** at the bottom, top line `divider`, 12 px above the items.
- **Work area:** padding 32, then 16 to 40 at the sides (2.6% of the window), then 40. Heading 34 px. Description `text-secondary`, 6 px below. 26 px below the heading block.

### Tablet

- **Strip:** 96 px, white, right line, padding 20 8 16, gap 22. Logo 40 px, which screen readers call "OLMC Admin". Stays in view (UP-10).
- **Items:** gap 6, at least 62 px, radius 12, icon 23 over a 13 px label, gap 4.
- **Bottom group:** top line, 10 px above, gap 4.
- With seven items the strip is about 730 px high, so it must scroll by itself on lower screens.
- **Work area:** padding 28 28 32.

### Phone

- **Header:** navy, scrolls away, padding 14 20 20 (UP-11), also while it loads (D-398). Logo 40 px (white, gold cross), "OLMC Admin" 18 px, "Parish website" 14 px `on-navy-small`. Menu button 44 by 44, also when the text grows (D-380).
- **Open menu (D-354):** a white side panel at the left, named "Admin", 280 px wide and as high as the screen. It leaves at least 76 px at the right, for the button. Inside it looks like the desktop sidebar: brand, the seven items with icons, and the bottom group. The current page is `pale-blue`. The rest of the page is under `ink` at 55% and does not scroll. The menu button stays above it and shows the cross. The cross, a press on the dark area, Escape or a chosen link closes it. It scrolls by itself on a low screen.
- The page heading sits in the navy header, 34 px, white, 26 px below the row. Main has padding 28 20.
- There is no bottom menu in the admin portal.

The public pages never load admin code (NET-04).

---

## Pages and titles

Addresses, titles and descriptions are UP-23, UP-24 and UP-25. Every menu link opens the address of its page (UP-46). The page heading is the real title.

| Address | Heading | Tab title | Phase 3 content |
|---------|---------|-----------|-----------------|
| `/` | Our Lady of Mt. Carmel Parish | Our Lady of Mt. Carmel Parish (D-105) | Welcome area |
| `/mass-times` | Mass Times | Mass Times \| Our Lady of Mt. Carmel Parish | Not ready |
| `/news` | News | News \| ... | Not ready |
| `/bulletin-board` | Bulletin Board | Bulletin Board \| ... | Not ready |
| `/sacraments` | Sacraments | Sacraments \| ... | Not ready |
| `/about` | About | About \| ... | Not ready |
| `/contact` | Contact | Contact \| ... | Not ready |
| `/give` | Give (D-30) | Give \| ... | Not ready |
| `/plan-a-visit` | Plan a Visit | Plan a Visit \| ... | Not ready |
| `/mass-intentions` | Mass Intentions | Mass Intentions \| ... | Not ready |
| `/privacy` | Privacy | Privacy \| ... | Not ready |
| `/staff-sign-in` | Staff sign in | Staff sign in \| ... | Not ready (D-254) |
| `/sign-out` | Sign out | Sign out \| ... | Not ready (D-254) |
| `/admin` | Dashboard | Dashboard \| OLMC Admin | Not ready (D-254) |
| `/admin/parish-information` | Parish Information | ... \| OLMC Admin | Not ready |
| `/admin/pages-and-links` | Pages and Links | ... \| OLMC Admin | Not ready |
| `/admin/mass-schedule` | Mass Schedule | ... \| OLMC Admin | Not ready |
| `/admin/news-and-bulletin-board` | News and Bulletin Board | ... \| OLMC Admin | Not ready |
| `/admin/weekly-bulletins` | Weekly Bulletins (PDF) | ... \| OLMC Admin | Not ready |
| `/admin/users-and-roles` | Users and Roles | ... \| OLMC Admin | Not ready |
| Any other | We could not find that page. | Page not found \| ... In the admin portal: Page not found \| OLMC Admin (UP-34) | Not found, and the server answers 404 |

"..." stands for the parish name. The home description is the one of D-145.

---

## Screens with no design

The owner approved the look of these seven on 2026-12-27 (D-25, D-279, D-280, D-284 to D-288).

### Skeletons

- **When:** nothing for the first 200 ms (UP-28). Then the shapes. When the content is ready, it replaces them at once.
- **Motion:** opacity 100% to 55% and back in 1.8 s, soft start and end, all shapes together (UP-29). With reduced motion they stand still at 100% (D-267).
- **Shapes (UP-30):** a text shape has radius 6 and covers one line of text. Blocks have the radius of the real part.

| Surface | Shape color |
|---------|-------------|
| Light page | `placeholder-light` |
| White panel or sidebar | `divider` |
| Navy | `placeholder-navy` |

**Rule for size (LOAD-01).** The words of every Phase 3 page are fixed and known before it loads. So each skeleton uses the same layout, sizes and words as the real page. The words are hidden from sight and from screen readers, and a shape covers each line. It then wraps the same way at every width, and nothing moves when the real page comes. A shape is about as tall as the letters, so the lines of a big title do not touch (D-367).

| Skeleton | Shapes | Height |
|----------|--------|--------|
| Home welcome area, desktop and tablet | On navy: eyebrow, each line of the heading, each line of the paragraph, two buttons, the arch. The ridgeline is drawn as it is | The same as the real welcome area |
| Home welcome area, phone | On navy: each line of the heading, each line of the paragraph, the arch. The ridgeline is drawn as it is | The same as the real welcome area |
| Public page | One title and one sentence, nothing more | Title line of 51 / 44 / 37 px (desktop / tablet / phone), 12 px gap, sentence line of 26 px (24 px on phones) |
| Admin page, tablet and desktop | One title, then a white panel with one sentence. No description line | Title line of 39 px, 26 px gap, panel of about 74 px |
| Admin page, phone | One title in the navy header, then a white panel with one sentence | The same title line, panel of about 74 px |
| Admin shell, before its code arrives, desktop | White sidebar of 280 px: brand, seven items of 46 px, two bottom items | As the real sidebar |
| The same, tablet | White strip of 96 px: logo, seven items of 62 px, two bottom items | As the real strip |
| The same, phone | Navy header: brand and menu button | As the real header |

- Pages with more content get their own skeleton in the phase that adds the content. Phase 3 builds none of those.
- If a page turns out to be "not found" or a load error, its message starts at the same place as the title shape. The home page is the exception (UP-35). The page area always fills the screen, so on these short pages the footer does not move.
- The header, footer and menus never turn into skeletons after the first load. Only the page area does.
- The space is kept from the start, also in the first 200 ms.
- **Screen reader:** the shapes are hidden. The page area is marked as busy. "Loading." is said once, politely, after the wait (UP-31).
- **Keyboard:** nothing in a skeleton takes focus. The menus keep working.

### "Not ready yet" page

- **Copy (D-248):** the real title as the heading, then "This page is not ready yet." Nothing else (UP-32).
- **Layout:** as in [Other public pages](#other-public-pages). In the admin portal, see [Messages in the admin layout](#messages-in-the-admin-layout).
- **Screen reader:** focus goes to the heading (UP-26). The tab title has the real title.
- Search engines are told not to list it.

### Page not found

Fixed by D-265. Look: UP-33.

| Element | Text | Look |
|---------|------|------|
| Heading | "We could not find that page." | Page title, 46 / 40 / 32 px |
| Text | "It may have moved, or the address may be mistyped." | 17 px, 16 px on phones, `text-body` |
| Button | "Go to the home page" | `primary`, white, 600 15 px, at least 44 px, padding 0 20, radius 10, 24 px above. Full width on phones |
| Links | "Mass Times", "News" | `primary`, underlined, weight 600, gap 24, 16 px above, at least 44 px high |

- Inside the normal header and footer. No menu item is marked as current.
- The page itself answers 404 (D-104, PUB-13).
- **Admin (UP-34):** the same heading and text inside the admin layout, with one button, "Go to the dashboard". No links. See [Messages in the admin layout](#messages-in-the-admin-layout).
- **Screen reader:** the button is a link, because it opens a page. Focus goes to the heading.

### Load error

Fixed by D-266. Look: UP-35.

| Element | Text | Look |
|---------|------|------|
| Heading | "This page could not load." | Page title. In admin, 34 px |
| Text | "Check your connection and try again." | 17 px, 16 px on phones, `text-body` |
| Button | "Try again" | As the button above |

- Header, menu and footer stay and keep working. The tab title keeps the page's own name.
- Used when the page's code or its data cannot load, or when that takes longer than 15 seconds (UP-45). The app never retries by itself (D-266).
- **Home page (UP-35):** the message uses the layout of [Other public pages](#other-public-pages), on the light page. The navy welcome area does not show.
- **Admin (UP-35):** see [Messages in the admin layout](#messages-in-the-admin-layout).
- **On "Try again":** the button shows it is busy and cannot be pressed twice. After 200 ms the skeleton appears. On success, focus goes to the page heading. On another failure the page opens fresh from the server (D-307). When the browser says it has no connection, the message returns instead, and focus goes back to its heading, so it is heard again (D-366).
- **Screen reader:** the message is announced when it appears.

### Messages in the admin layout

One layout for "not ready", "page not found" (UP-34) and the load error (UP-35).

| Part | Phone | Tablet and desktop |
|------|-------|--------------------|
| Heading | In the navy header, 34 px, white, where the page title is. Focus ring `focus-navy` | At the top of the work area, 34 px, `ink`. Focus ring `focus-light` |
| Panel | White, 1 px `border-panel`, radius 18, padding 24, below the header, full width less 20 at each side | The same, full width of the work area |
| Text | In the panel, 16 px, `text-body` | The same |
| Button | In the panel, 24 px below the text, full width of the panel, `primary`, white, 15 px, 600, at least 44 px high, radius 10. Ring `focus-light` | The same, at the left, as wide as its words plus 20 at each side |

"Not ready" has no button. Its panel is about 74 px high: one line of 24 px, padding of 48 and the border.

### "Coming soon"

Words fixed by D-246. Look: UP-36.

| Item | Phone | Tablet | Desktop |
|------|-------|--------|---------|
| Page | Navy, full screen | Same | Same |
| Logo mark | 56 px | 64 px | 64 px |
| Heading "Our Lady of Mt. Carmel Parish" | 44 px, white | 58 px | 58 px |
| Text "Our new website is coming soon." | 17 px, `on-navy`, 14 px above | 18 px, 24 px above | 19 px, 24 px above |
| Ridgeline at the bottom | 170 px high | 200 px | 250 px |
| Side padding | 20 | 32 | 24, column 1240 |

- Text is centered, at most 720 px wide, in the middle of the space above the ridgeline. The lines of the heading are about the same length (D-361). On very low screens the ridgeline is 100 px high and the page may scroll.
- No header, menu, footer or link. No mention of the preview address (D-246).
- It shows at every address until launch, except the code page, the health check, `robots.txt` and the few files these two pages need.
- It works without scripts. Its style, fonts, icon and ridgeline are separate files, because no style or script may be inline. The logo is a drawing in the page, so that high contrast can color it (D-398).
- Tab title: "Our Lady of Mt. Carmel Parish". Description: "Our new website is coming soon." The tab shows the icon of the site, here and on the code page (D-360).
- Search engines are told not to list it (DEP-12).
- **Screen reader:** one main area, one heading, one sentence. The logo mark and ridgeline are skipped. Nothing takes focus.

### Code page

Address `/preview` (UP-40). All words are UP-37.

| Element | Text |
|---------|------|
| Heading and tab title | "Preview the new website" |
| Text | "Enter the code to see the website before it opens." |
| Label | "Preview code" |
| Check box | "Show code" |
| Button | "Open the website" |
| Error, empty | "Enter the code." |
| Error, wrong | "That code is not right. Check it and try again." |
| Error, too many tries | "Too many tries. Wait 15 minutes, then try again." The number follows UP-39 |

- **Layout:** light page, white panel, 1 px `border-panel`, radius 18. Panel 440 px wide with padding 32 on tablet and desktop. On phones, full width less 20 at each side, padding 20. Centered on the page.
- Heading 34 px (28 px on phones). Label 15 px, 600. Field at least 48 px high, 16 px text, 1 px `border-input`, radius 10. Button full width, at least 48 px.
- **Code (UP-38):** 20 letters and digits. It leaves out 0, O, 1, I and L. Spaces, dashes and small letters are accepted. Pasting is allowed, and a password manager may fill it in.
- **Privacy (D-244):** the code is sent in the form body only. It never appears in an address, in the history, in a log, or in the page that comes back after a mistake.
- **After the right code:** the home page opens, and the browser stays unlocked for 30 days (D-245). An unlocked browser that opens this address goes straight to the home page.
- **After a mistake:** the field is empty and has focus. The error is above the field, 15 px, `error`, tied to the field, and the field border is `error`. The tab title starts with "Error: ".
- **Too many tries (UP-39):** the field and button stay, and the error explains the wait. A right code is also refused until the wait ends. Unlocked browsers are not affected.
- It works without scripts. "Show code" appears only when scripts run.
- **Keyboard:** field, "Show code", button. Enter sends the form. Focus starts at the top of the page, not in the field.
- Search engines are told not to list it.

### Offline page

Words fixed by D-256. Look: UP-41.

| Element | Text |
|---------|------|
| Heading and tab title | "Our Lady of Mt. Carmel Parish" |
| Text | "We are updating our website. Please try again in a few minutes." |

- One self-contained file that loads nothing else. The host shows it, not the app, so its small style block sits inside the file.
- Navy, text centered, at most 560 px wide, side padding 20. The device's own font.
- Heading white, 700, 1.1: 32 px on phones, 46 px on tablet and desktop. Text `on-navy`, 17 px on phones, 19 px above that, 16 px below the heading.
- No logo, picture, link, button or automatic reload.
- **Screen reader:** English page, one main area, one heading. Nothing takes focus.

### Share card (D-247)

| Part | Before launch |
|------|---------------|
| Card title | "Our Lady of Mt. Carmel Parish" |
| Card text | "Our new website is coming soon." |
| Picture | 1200 by 630 px, `navy`, the parish name centered in white, Red Hat Display 700, about 84 px, in two lines, at least 100 px from each edge (UP-42) |
| Picture words for screen readers | "Our Lady of Mt. Carmel Parish" |

- The card is the same for every address before launch. No unfinished page shows in it.
- After launch, each page sends its own title and description. Its picture is this one unless it has its own (UP-43).

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary CTA | "See Mass Times" (design) |
| Empty state heading | The page's real title (D-248) |
| Empty state body | "This page is not ready yet." (D-248) |
| Error state | "This page could not load. Check your connection and try again." with "Try again" (D-266) |
| Site cannot start | The parish name, then "This page could not load. Check your connection and try again." No button (D-296) |
| Not found | "We could not find that page." "It may have moved, or the address may be mistyped." "Go to the home page" (D-265) |
| Destructive confirmation | None. Phase 3 has no destructive action. "Sign out" only opens a "not ready" page (D-254) |

- Plain English, short sentences. No long dashes in any text that people see.
- The name is always "Our Lady of Mt. Carmel", with "Parish" where the design has it (D-21).
- Words in square brackets stay until staff can enter the real ones (D-250).

---

## Loading and early loading

- A page's code and data start to load on hover, focus or touch of its link (LOAD-03).
- This is off when data saver is on, or the browser reports 2G. Where the browser reports neither, it is on (D-268).
- Nothing on screen shows that early loading is running.
- With reduced motion, nothing moves at all (A11Y-04).

---

## Parts to build

There is no component library, so there is no inventory to count. These are the shared parts Phase 3 needs. Inputs, tables, dialogs and cards join in the phase that first uses them, unless the plan needs them earlier for WEB-07.

| Part | Used by |
|------|---------|
| Button and button link: main, gold, white, outlined, secondary | Header, hero, error pages |
| Icon button | Menu buttons |
| Logo mark: on navy, on white | Both shells, Coming soon |
| Ridgeline | Hero, Coming soon |
| Skip link | Both shells |
| Public header, footer, bottom menu, More sheet | Public shell |
| Admin sidebar, strip, phone header | Admin shell |
| Page heading that takes focus | Every page |
| Panel | Admin pages, code page |
| Skeleton line and block | Page and admin loading |
| Message page: heading, text, action, links | Not ready, not found, load error |
| Start message, held in the page itself | Shown when the site cannot start (D-296) |

---

## Where the sources disagree

| # | Conflict | Outcome |
|---|----------|---------|
| 1 | Focus ring and input border: design against D-07 | D-07 used |
| 2 | "Mount Carmel" in the design against D-21 | D-21 used |
| 3 | US address in the design against D-09 | D-09 used. No address shows in Phase 3 |
| 4 | "Give Online" hidden while empty (D-19) against a Give page (D-30) | D-30 used. The link always shows, and the page is titled "Give" |
| 5 | Office hours: placeholder (D-250) against real-looking hours in the design | UP-04 |
| 6 | No footer on the phone screen against D-249, D-252, D-265 | UP-02 |
| 7 | "Next Mass" bar in the welcome area against no Mass data and no made-up content | UP-01 |
| 8 | D-271 suggests a header that can stay. The design never fixes it | UP-05 |
| 9 | Phone held sideways: tablet layout (UI-02, spec 13) against a bottom menu (D-271) | UP-07 |
| 10 | D-269 says 1440 px of content. In the screens the text column is 1240 px inside the 1440 px page | Confirmed by D-283: the 1440 layout is centered, with its 1240 column |
| 11 | D-08 adds an admin item the design does not have | UP-09 |
| 12 | Hero heading: 76 px in the spec, 42 to 76 px in the screen | UP-19 |
| 13 | `#6F86CC` is in the screens, not in the spec | UP-22 |
| 14 | "Plan a Visit" is on desktop and tablet, not on phones | UP-08 |
| 15 | The spec asks for hover, pressed and disabled states. The screens show only link hover | UP-12 |
| 16 | The design has the home page only, but Phase 3 needs inner pages | UP-17 |
| 17 | Tablet admin names for "Home" and "View site" against WCAG 2.5.3 (A11Y-01) | UP-44 |
| 18 | The words of D-256 have a period after the name. A heading has none | UP-41 |
| 19 | On desktop, the screens turn the words of "Give Online" gold on hover, on a white button. That is 1.54 to 1 and fails WCAG AA | The gold words are not used. The hover look is UP-12: `pale-blue` fill, `navy` text, 14.11 to 1 |
| 20 | Menu links and "See Mass Times" jump to parts of the home page in the screens. Phase 3 has no such parts | UP-46. "Plan a Visit" has its own page by D-19 |
| 21 | Letter spacing of the parish name: about -0.02em in the spec, none in the desktop and tablet header | UP-47 |
| 22 | General rules (four sizes, two weights, steps of 4, 60/30/10) against the design | The design wins. Exceptions are recorded above |

---

## UI Considerations

The probe raised 33 points on 8 parts of the screen. They are grouped here. The words themselves are in the [Copywriting Contract](#copywriting-contract) and the part of each screen.

Applicable state considerations resolved: 10 covered, 2 backstop, 0 unresolved

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| loading | Page areas, both shells, welcome area | ✅ covered | After 200 ms a skeleton shows with the same words, sizes and layout as the page that replaces it, so nothing moves (D-284). Menus and footer stay after the first load |
| loading | Code form | ✅ covered | The browser shows its own progress. The form works without scripts |
| loading, error | Arched picture | ✅ covered | The arch keeps its size and shows `placeholder-navy`. No broken picture icon (D-298) |
| error | Page areas | ✅ covered | The load error shows after 15 seconds or at once on failure, and the shell keeps working (D-266, D-286) |
| error | Both shells and the footer, when the site cannot start | ✅ covered | After 15 seconds, or with scripts off, the page itself shows the parish name and "This page could not load. Check your connection and try again." (D-296). Nothing inline is used |
| error | Code form | ✅ covered | Empty, wrong and too many tries each have a message (D-280). A lost connection shows the browser's own page (D-297) |
| empty | Code form | ✅ covered | The field starts empty, with its label above. Sending it empty shows "Enter the code." |
| empty, populated | Arched picture | ✅ covered | The drawn church front shows until the parish has a photo (D-277) |
| partial | Code form, contact strip | ✅ covered | A code that is too short counts as a wrong code. The strip shows placeholders until staff enter real values (D-250) |
| overflow | Admin sidebar, icon strip, open menus, More sheet | ✅ covered | They scroll inside themselves on low screens (D-276, D-271) |
| overflow | Header, footer, welcome area, messages, "Coming soon" and offline page, 320 to 1920 px | 🧪 backstop | A test finds no sideways scroll at each width in [Screen sizes](#screen-sizes) |
| long-text | All menus, buttons, messages and forms, at 320 px and 200% text | 🧪 backstop | Words wrap and rows grow, with nothing cut off. A visual check proves it |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| None | None | Not applicable. No registry is allowed (D-260) |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** checker 7 of 7 and owner, 2026-12-27
