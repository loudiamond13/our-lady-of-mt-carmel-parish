# Feature Research

*Created: 2026-12-22T21:26:54-06:00 · Updated: 2026-12-22T21:26:54-06:00*

**Domain:** Catholic parish website and staff admin portal, Philippines
**Researched:** 2026-12-22
**Confidence:** MEDIUM. See "How sure are we" near the end.

**How to read this file**

- An ID such as `MASS-03` means the item is already in the PRD. `D-10` means the owner has ruled on it.
- **PROPOSAL** means it is not in the PRD or a ruling. Do not build it until the owner says yes.
- `G-01` to `G-17` are open questions for the owner, listed in order of importance under "Gaps".
- Nothing here states a fact about this parish. Its real Mass times, chapels, fiesta and phone numbers must come from the parish.

## Short answer

The PRD covers the basics of a parish site well. Its scope is sound and nothing in it should be removed. The weak spots come from the design's US background:

1. **"Give Online" is ruled to be a web address (D-19).** Philippine parishes often give a bank account or a GCash QR code, which has no web address.
2. **"Replaces regular times" is all or nothing (D-10).** Real parishes drop only some regular Masses during Simbang Gabi.
3. **A special entry has one date.** Simbang Gabi and a fiesta novena run nine days, so staff would type the same entry nine times or more.
4. **The fixed lists (D-22) are not written down yet.** Holy Week and Undas need service types and places that the design does not show.
5. **There is no Facebook link anywhere** in the PRD or the design.

## Feature Landscape

### Table Stakes (Users Expect These)

| Feature | Why expected | Complexity | PRD status and notes |
|---|---|---|---|
| Next Mass and Mass times on the home page | Vendor and diocesan guides name Mass times as the top reason to visit a parish site [1][2] | HIGH | PUB-02, PUB-03. The rules on holy days need more detail: G-02, G-05, G-06 |
| Regular weekly schedule with language shown | One Manila parish mixes Tagalog and English Masses through Sunday [3] | MEDIUM | MASS-01, MASS-03. The language list must include Filipino (PROJECT.md) |
| "First Friday only" entries | Seen at three parishes: a midday Mass, a Holy Hour, and one more Holy Hour [3][4][5] | MEDIUM | MASS-08, D-11. Fits all three |
| Saturday evening Mass that counts for Sunday | Listed as "Anticipated Mass" at the parishes read [3][4][5] | LOW | MASS-03. The design says "Vigil Mass": G-15 |
| Special times for Simbang Gabi, Christmas, New Year, Holy Week, Ash Wednesday, All Saints, All Souls and the fiesta | Parishes and national news publish these lists every season [6][7][8][9] | HIGH | MASS-02, PUB-05, D-10. G-02, G-03 and G-04 |
| Services that are not Masses: Stations of the Cross, Seven Last Words, processions, Salubong, novenas | Good Friday listings hold several of these and no Mass [8][9] | MEDIUM | **Ambiguous.** Types are a fixed list (D-22), but the list is not written: G-04, G-10 |
| Confession and Adoration times | Confession times appear at several of the parishes read [4][20][22] | LOW | PUB-03, PUB-04 |
| Baptism and wedding times, requirements and offerings | A large part of most of the parish sites read [4][10][11][22] | LOW | D-19 sacrament pages. Plain text and lists are enough. No new feature needed |
| Address, map link, office hours, tap to call | Named in every guide [1][2] | LOW | PUB-10, INFO-01, D-09, D-19 |
| More than one phone number | Three of five parish sites list a landline plus one or more mobiles [10][11][13] | LOW | **Missing.** INFO-01 has one phone. PROPOSAL: G-13 |
| Link to the parish Facebook page | Four of five parish sites link to one [10][11][12][13]. Meta's ad figures reach about 95.8 million people in the Philippines, and 65.8 million on Messenger [14] | LOW | **Missing.** PROPOSAL: G-07 |
| How to give: bank account, GCash or QR code | Parish pages list a bank account [13]. News reports show GCash QR codes on benches, Facebook and livestreams [15] | MEDIUM | **Conflict with D-19.** PROPOSAL: G-01 |
| How to ask for a Mass intention | One parish has a home page banner for it [12]. Another uses a form with a cut-off at noon the day before [16] | LOW as text | **Missing.** PROPOSAL: G-12 |
| News, notices and a weekly bulletin that stay current | One major church's page showed 2021 as its latest news when read [11] | MEDIUM | PUB-06 to PUB-09, BOARD-03, ADM-04. The auto-expiry is a real strength |
| Privacy page | Philippine law requires telling people how their data is used [17] | LOW | D-19. The content is still unwritten: G-17 |
| Clergy and staff names | Common on parish sites | LOW | INFO-02 |

### Differentiators (Competitive Advantage)

| Feature | Value | Complexity | PRD status and notes |
|---|---|---|---|
| A Next Mass answer that is right on holy days | Most sites read show a static table. A wrong answer sends people to a Mass that is not happening | HIGH | PUB-02, D-10, D-11. This is the product's main strength. Spend the test effort here |
| Notices that hide themselves | Stops the stale-news problem | LOW | BOARD-03, OPS-03 |
| "Needs attention" warns about missing holy day times | Staff are reminded before parishioners notice | MEDIUM | ADM-04. Needs a defined list of days: G-11 |
| Staff can edit everything without a developer | Fits volunteers and changing staff | HIGH | Core value |
| News links look right when shared on Facebook and Messenger | Most sharing happens there | LOW | S-07, approved by D-26. Rank it high in this market |
| Small, fast pages on a phone | Kinder to people on limited mobile data | MEDIUM | P-10, P-11, IMG-01, LOAD-04. Data limits themselves are **not verified** |
| Show the PDF size beside "Download PDF" | People can decide before spending data on up to 10 MB | LOW | PROPOSAL: G-16. The size is known at upload |
| Accessible site and forms | No parish site read makes a claim about this | MEDIUM | A11Y-01 to A11Y-05. Filipino text raises G-09 |
| Extra care when payment details change | Dioceses often warn about fake GCash requests made in a priest's name [18] | LOW | PROPOSAL, only if G-01 is approved. Uses D-17 and AUDIT-01, which already exist |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why requested | Why problematic | Do this instead |
|---|---|---|---|
| Taking donations on the site | Convenience | Out of scope. Adds payment, refund and fraud duties | Show or link to where to give: G-01 |
| Online Mass intention or sacrament booking forms | Saves an office visit | Collects names of the sick and dead, and needs follow-up, payment and spam control. Sacrament registration is out of scope | A short "how to ask" text: G-12 |
| Contact form | Seems modern | Spam, stored personal data and another email flow. Not in the PRD | `tel:` and `mailto:` links (PUB-10) |
| Embedded Facebook feed or Messenger chat box | Everyone uses Facebook | Loads third-party scripts, shares visitor data and breaks the strict security policy (SEC-03). The same reason ruled out the map in D-19 | A plain link: G-07 |
| Embedded livestream | Common since 2020 | Same as above, plus heavy data use | The Facebook link leads there |
| Public searchable prayer or sick list | Pastoral care | Health data is "sensitive" under Philippine law. See the privacy section | "Call the office to add a name", as in the design |
| Online marriage banns with full names | Tradition of posting banns | No Philippine guidance found either way. Search engines keep names for years | Keep banns on the church door |
| Holy days worked out and published automatically | Saves typing | Church authorities can move a day or lift the obligation. In 2024 the December 8 feast moved to December 9, and the Archdiocese of Manila said the obligation did not apply [19] | Warn staff, and let them enter it (ADM-04) |
| Machine translation of the site | Many readers prefer Filipino | Out of scope (D-06). Prayers and Church terms translate badly | Staff write in the language they choose |
| Photo galleries of children's events | Popular on Facebook | Consent duties for minors, and storage growth | One cover photo per post (NEWS-02) |
| Staff-edited categories, types and places | Flexibility | Out of scope (D-22) | Get the fixed lists right the first time: G-04 |

## Philippine patterns and what they mean here

| Pattern | What was found | Effect on the PRD |
|---|---|---|
| **Simbang Gabi** | Dawn Masses run December 16 to 24, often at 4:00 to 5:30 AM. Evening ones run December 15 to 23. Many churches do both [6][7] | Up to 18 special entries in 10 days. G-03 |
| **Simbang Gabi and regular Masses** | One cathedral's 2025 list drops only the 6:00 PM Mass on December 15, both the 6:00 AM and 6:00 PM on most days, and only the 6:00 AM on December 21 and 24 [7] | D-10 cannot say this without retyping. G-02 |
| **Christmas Eve** | Several churches list one or two evening Masses, between 6:00 and 10:00 PM [6][7] | December 24 can hold a dawn Mass, dropped regular Masses and an evening Mass on the same day |
| **Holy Week** | Good Friday listings show no Mass at four large Manila churches. They show Stations, Seven Last Words, the 3:00 PM Passion service and processions [8] | Next Mass on Good Friday is the Easter Vigil on Saturday night. G-04, G-10 |
| **Salubong** | Easter Sunday dawn, for example 4:00 or 5:30 AM [8][9] | A procession, a Mass, or both. The type list must allow it |
| **Undas (November 1 and 2)** | Parishes announce extra Masses for both days. Current cemetery Mass schedules were **not found** | A cemetery may be needed as a location. G-04 |
| **First Friday** | Listed at three parishes [3][4][5] | D-11 works. It lands on Good Friday (April 3, 2026) and on New Year's Day (January 1, 2027) |
| **Other monthly patterns** | "Second Saturday" for Confirmation [10]. "Wednesday before First Friday" for Confession [20] | D-11 cannot hold these. Use the note, or special entries. No change recommended |
| **Fiesta** | The feast of Our Lady of Mount Carmel is July 16. Shrines and parishes under that name hold a novena from July 7 to 15 [21] | Nine more days of entries. **Ask the parish for its real fiesta date** |
| **Barangay chapels** | One parish lists three chapels, each with its own Sunday times [4] | Chapels are locations. "Next Mass" and "Directions" could point to the wrong building. G-06 |
| **Office hours** | A midday break, a closed Monday and an open Sunday are all common [10][11][12] | Keep office hours as free text. Do not assume "Mon to Fri" |
| **Confession "30 minutes before Mass"** | Seen at one parish [22] | Staff enter each time, or use the note. No change recommended |
| **Mobile data** | Median mobile download speed is about 60 Mbps [14]. No good figure was found for data limits | Speed is fine for most. Page and PDF size still matter |

### Holy days: which ones to expect

- **Holy days of obligation in the Philippines are three:** January 1 (Mary, Mother of God), December 8 (Immaculate Conception) and December 25 (Christmas) [19][23].
- Parishes also publish special times for Ash Wednesday, Palm Sunday, the Triduum, Easter, All Saints, All Souls, Simbang Gabi, New Year's Eve and the fiesta. This is an observed pattern, not a rule.
- I found no parish site with a permanent "holy days" page. Schedules appear each season, usually as posts or posters. A "Full schedule and holy days" page (PUB-05) is therefore better than what most parishes offer.
- December 8 next falls on a Sunday in 2030. Staff must be able to move it by hand.

## How "Next Mass" should behave

D-10 and D-11 give the base. The steps below are derived from them, except where marked.

**For any date, in Manila time:**

1. Take visible regular entries whose days include that weekday.
2. If an entry is "first week only", keep it only when the day of the month is 1 to 7.
3. If the special date says "replaces regular times", drop all of those.
4. Add the visible special entries for that date.
5. Keep only types that count as a Mass. Confession, Adoration, Stations and the Good Friday service do not. **PROPOSAL: see G-04.**
6. Pick the earliest start time that is still ahead. If there is none, try the next day.

**Edge cases for phase 6 tests**

| Case | Suggested result | Status |
|---|---|---|
| Regular 6:00 PM and special 7:30 PM, "add" | Both show. Next Mass is the 6:00 PM | D-10 |
| Same date, time and place entered as both regular and special | Show once, and warn staff when saving | PROPOSAL |
| Good Friday, "replaces", no Mass entered | Next Mass is Saturday's Easter Vigil: "Tomorrow, 8:00 PM" | D-10 |
| First Friday falls on Good Friday | "Replaces" also drops First Friday Adoration | D-10, D-11. Confirm in G-02 |
| First Friday falls on January 1 (as in 2027) | The holy day choice decides | D-10, D-11 |
| Christmas on a Saturday (2027), "replaces" | The Saturday evening Mass for Sunday is dropped too, unless staff add it back. Easy to miss | Warn staff: PROPOSAL |
| Next Mass is 2 to 6 days away | "Saturday, 5:30 PM" | PUB-02 |
| Next Mass is 7 or more days away | "Saturday, January 9, 5:30 PM", so nobody reads it as this week | PROPOSAL |
| No Mass found in the next 60 days | Hide the time and show the schedule link and office phone | PROPOSAL |
| Mass already started, no end time | Move on to the next one at the start time: G-06 | PROPOSAL |
| Entry with an end time | The end time is for display only. It does not affect Next Mass | PROPOSAL |
| Midnight Mass | Entered as 12:00 AM on December 25. People read that as the wrong night. Show "Midnight, December 24 to 25" or have staff use 11:59 PM | PROPOSAL |
| End time after midnight (vigils) | An end time earlier than the start means the next day, or is refused | PROPOSAL |
| Two Masses at the same time in two places | See G-06 | PROPOSAL |
| Visitor abroad, or phone set to another time zone | Always use Manila time, never the phone's | D-06, API-09 |
| Page left open for hours | Work it out again when the visitor returns to the page | PROPOSAL, needed for PUB-02 to stay true |
| All entries on a date are hidden, but the date says "replaces" | Regular times stay dropped only if at least one special entry is visible, or the date itself is marked "No Mass" | PROPOSAL, part of G-02 |

## Philippine address and phone formats (D-09)

### Address

| Field | Required? | Rule |
|---|---|---|
| Street, with house number, subdivision or purok | Yes | Free text |
| Barangay | Suggested: optional | Some Manila addresses use a district name instead [24] |
| City or municipality | Yes | Free text |
| Province | Suggested: optional | Metro Manila has no province: G-14 |
| ZIP code | Suggested: optional | Exactly 4 digits, stored as text. Use is recommended, not required [25] |

- Outside Metro Manila, a common form is: street, then `Barangay, City`, then `ZIP Province` [24].
- In Metro Manila, a common form is: street, then `ZIP City, Metro Manila` [24].
- A bill for a new 7-character code is pending. It is not in force [25].
- Do not add a lookup of official place names. One address does not justify the data or the upkeep.

### Phone

Remove spaces, dashes and brackets first. Store the international form. Show the local form.

| Kind | Typed as | Stored as | Digits after +63 |
|---|---|---|---|
| Mobile | `0912 345 6789` or `+63 912 345 6789` | `+639123456789` | 10, starting with 9 |
| Landline, area 02 (Metro Manila, Rizal and nearby) | `(02) 8123 4567` | `+63281234567` | 9: the 2, then 8 digits |
| Landline, elsewhere | `(032) 123 4567` | `+63321234567` | 9: a 2-digit area code, then 7 digits |

- **Trap:** area 02 numbers grew from 7 to 8 digits in October 2019 [26]. One parish site still shows an old 7-digit number. Refuse it with a helpful message, such as "Metro Manila landlines now have 8 digits."
- **Trap:** `+63 (02)` is a common mistake. Drop the 0 when saving, or the call fails from abroad.
- Toll-free and short numbers are not covered by D-09. Refuse them in v1.
- The examples are made up. The official numbering order was **not verified**. These rules come from Wikipedia, telecom notices and news.

## Privacy

This is not legal advice. The parish should confirm with its diocese. The law is the Data Privacy Act of 2012 (RA 10173).

| Topic | What was found | Suggested rule |
|---|---|---|
| **Names of the sick** | Health and religious affiliation are both "sensitive personal information". It is generally prohibited to process it without specific consent given beforehand, or another listed ground [17] | Do not publish names of the sick without consent. The design's sample notice already avoids names. G-08 |
| **The clause for non-commercial groups** | It covers their own members only, needs consent, and forbids passing data to third parties [17] | A public web page cannot rely on it. This is my reading, not a ruling |
| **Prayer notices with no end date** | The design's prayer notice shows "Always" | If a name is ever published, require an end date. Part of G-08 |
| **Photos of minors** | For schools with no other official rule, the National Privacy Commission advised consent from the guardian before posting. This comes from a news column, not the original [27]. No rule for parishes was found | Remind staff at upload that they need a parent's permission. G-08 |
| **Church rules on minors** | The bishops' conference was drafting national safeguarding guidelines in October 2026 [28]. No published text was found | Check again before launch |
| **Staff names** | Name and role are normal to publish. Scammers do use priests' names [18] | Publish names and roles only. Never personal mobile numbers. INFO-02 already holds only these |
| **Registering with the Commission** | The Commission's summary covers bodies with 250 or more persons, or sensitive data on 1,000 or more people, or risky processing [29]. The original was **not opened** | The website alone is probably below this. The parish's sacrament registers may not be. G-17 |
| **Photo location data** | Not a parish-specific finding | Already removed by IMG-03 |

## Gaps: questions for the owner

In order of importance. Each has a recommendation. **None is decided.**

**G-01. Where should "Give Online" go?** D-19 makes it a web address. A bank account number or a GCash QR code has no web address, so the button would stay hidden.
- (a) A staff-edited "Give" page showing bank details and QR images. *Recommended: it matches how Philippine parishes really receive gifts, and nothing is processed on the site.*
- (b) Keep it as a web address only, such as a diocesan giving page.
- (c) Both: the page, with an optional outside link on it.

If (a) or (c): should changing the payment details ask for the password again and email the IT Admin? *Recommended: yes, because a changed account number would silently steal gifts.*

**G-02. On a special date, can staff drop only some regular Masses?** D-10 drops all of them or none.
- (a) Three choices: add, replace all, or untick the ones that are not happening. *Recommended: it fits Simbang Gabi, a sick priest and a typhoon.*
- (b) Keep D-10. Staff choose "replace" and retype the Masses that stay.

Also, may a date say "No Mass today" with a note and no times? *Recommended: yes.* The design currently requires a time.

And does "replace" drop Confession and Adoration too? *Recommended: yes, as Good Friday shows.*

**G-03. Can one special entry cover several days in a row?** For example "December 16 to 24, 5:00 AM".
- (a) Yes: a first date and an optional last date. *Recommended: one entry instead of nine, so fewer typing errors.*
- (b) No: add a "copy to more dates" button.
- (c) No: staff enter each date.

**G-04. What exactly is on the fixed lists?** D-22 fixes them but nobody has written them. A missing item needs a new release.
- **Types**, with "counts as Mass" in brackets: Sunday Mass (yes), Weekday Mass (yes), Anticipated or Vigil Mass (yes), Simbang Gabi (yes), Holy Day Mass (yes), Confession (no), Adoration (no), Novena (no), Stations of the Cross (no), Holy Week service (no), Procession (no), Other (no, uses the note). *Recommended as a starting list.*
- **Languages:** English, Filipino, and which regional language, if any?
- **Locations:** which chapels does the parish really serve? Should "Cemetery" be there for Undas? *Recommended: include it, plus "Other, see note".*

**G-05. In the seven-day schedule, which week is shown?** On a Saturday, is the Sunday column yesterday's week or tomorrow? And does Christmas Day replace the regular times in its column?
- (a) Each column is the next date for that weekday, starting today, with special times applied. The order stays Sunday to Saturday, as designed. *Recommended: nobody sees a time that will not happen.*
- (b) The regular week only, with a line saying that special times are coming.

If (a), is it fine for a "First Friday only" entry to appear only in the week it applies? *Recommended: yes on the home page, and always on the full schedule page.*

**G-06. Three small Next Mass rules:**
- When a Mass has just started, show the next one at once, or "Started at 8:00 AM" for 15 minutes? *Recommended: the next one at once, because most entries have no end time.*
- Should Next Mass include chapel Masses, or only the Main Church? *Recommended: Main Church first, chapels only on the schedule.* The "Directions" button leads to one place, so a chapel Mass would send people to the wrong building.
- If two Masses start together, which shows? *Recommended: the Main Church.*

**G-07. May the site link to the parish Facebook page?** It needs an address staff can set and a place in the footer and the "More" menu. The design has neither.
- (a) A plain link, hidden while empty. *Recommended: four of the five parish sites read have one, and a link shares no visitor data.*
- (b) No social links.

**G-08. What are the rules for names and photos of private people?**
- Names of the sick: never publish, or publish only with consent and an end date? *Recommended: never, and keep the design's "call the office" wording.*
- Photos of children: show staff a short reminder about a parent's permission when they upload a photo? *Recommended: yes. It is one line of text.*

**G-09. How should the site mark text written in Filipino?** Screen readers read it with an English voice unless the page says otherwise. WCAG 3.1.2 requires this at level AA, which A11Y-01 promises [30].
- (a) A language choice on each post, notice and page, set to English by default. *Recommended: one small field meets the rule.*
- (b) Ask staff to write in English only.

**G-10. On phones, where do Holy Week services go?** The four tabs are Weekend, Weekday, Confession and Adoration. Stations of the Cross or a procession fits none of them.
- (a) Show them only on the full schedule page, with a "Special times this week" line above the tabs. *Recommended: the designed tabs stay as they are.*
- (b) Add a fifth tab. This changes the design.

**G-11. Which days should "Needs attention" watch, and how early?** ADM-04 says "missing holy day times" but gives no list.
*Recommended:* January 1, Ash Wednesday, Palm Sunday to Easter, November 1 and 2, December 8, December 15 to 25, December 31, and the parish fiesta. Warn 30 days ahead. Stop when the date has any entry or is marked "regular times apply". The fiesta date must come from the parish.

**G-12. Should the site explain how to ask for a Mass intention?** Two of the parishes found online offer a way to ask.
- (a) A short staff-edited text on an existing page or a new "Mass Intentions" page. *Recommended: a new page in "Pages and Links", with no form.*
- (b) Leave it out.

**G-13. May the parish list more than one phone number?** *Recommended: two, a landline and a mobile, each with its own tap-to-call link.* Three of the five parish sites read list both kinds.

**G-14. Must Province be filled in?** Metro Manila has none. *Recommended: optional, and show "Metro Manila" when staff choose it.* Barangay and ZIP would also be optional.

**G-15. "Vigil Mass" or "Anticipated Mass"?** The design says "Vigil Mass". The Philippine parishes read say "Anticipated Mass". *Recommended: "Anticipated Mass", keeping "Easter Vigil" for Holy Saturday.* This changes designed copy.

**G-16. Show the file size beside "Download PDF"?** For example "Download PDF (2.1 MB)". *Recommended: yes.* It is a small copy change. Also test the download inside Facebook and Messenger, because people report that their built-in browsers block some downloads [31].

**G-17. Who will write the privacy page and answer privacy requests?** It must say what the site keeps: staff accounts, the audit log and visitor addresses used for security limits. It also needs a contact for having a name or photo removed. *Recommended: ask the diocese whether it has a data protection officer and a standard notice.*

## Feature Dependencies

```
Fixed lists: types, languages, locations (D-22, G-04)
    └──required by──> Mass schedule entries (MASS-01 to MASS-03)
                          ├──required by──> Special dates and "replaces" (MASS-02, D-10, G-02, G-03)
                          │                     ├──required by──> Next Mass (PUB-02)
                          │                     ├──required by──> Seven-day view (PUB-03, G-05)
                          │                     └──required by──> "Needs attention" (ADM-04, G-11)
                          └──required by──> First-week entries (MASS-08, D-11)

Parish information (INFO-01, D-09, G-13, G-14)
    └──required by──> Contact details, Directions, Next Mass bar (PUB-10, D-19)

"Pages and Links" (D-08, D-19)
    ├──required by──> Give page (G-01), Mass intentions (G-12), Facebook link (G-07), Privacy (G-17)
    └──requires──> Password check for sensitive changes (D-17), if payment details are stored

Photo upload (IMG-01 to IMG-04) ──required by──> QR images on the Give page (G-01)
Language field (G-09) ──touches──> News, notices, pages and parish information
Embedded Facebook feed ──conflicts──> Strict security policy (SEC-03)
```

### Dependency notes

- **Settle G-02, G-03 and G-04 before phase 6 planning.** They change the database tables. Changing them after launch means a migration on a host with no rehearsal database.
- **Settle G-09 before phase 5.** It adds a field to every content type. Adding it later touches all of them.
- **Settle G-01, G-07, G-12, G-13 and G-14 before phase 5.** They shape parish information and "Pages and Links".
- **Next Mass depends on Directions.** If chapels count for Next Mass, one Directions link is no longer enough.
- **Phase 6 needs its own time budget.** It is the core value and has the most edge cases.

## MVP Definition

The owner has already set the v1 scope. This section only says where to put the proposals.

### Launch With (v1)

- [ ] All PRD requirements and rulings, unchanged
- [ ] G-01 to G-05: without them, giving, Christmas and Holy Week do not work well
- [ ] G-06, G-08, G-09, G-10, G-11 and G-17: small rules that finish requirements already approved
- [ ] G-07, G-13, G-14, G-15 and G-16: small fields or wording

### Add After Validation (v1.x)

- [ ] G-12, Mass intentions, if the parish has no text ready. Trigger: the office gets many calls about it
- [ ] More monthly patterns, such as "second Saturday". Trigger: staff ask for them more than once

### Future Consideration (v2+)

- [ ] A calendar file that people can add to their phone. No request for it was seen
- [ ] A Filipino version of the site's own text. Out of scope for v1 (D-06)

## Feature Prioritization Matrix

| Feature | User value | Cost | Priority |
|---|---|---|---|
| Next Mass right on holy days (PUB-02, D-10, G-02, G-06) | HIGH | HIGH | P1 |
| Give page with bank details and QR (G-01) | HIGH | MEDIUM | P1 |
| Date range for special entries (G-03) | HIGH | MEDIUM | P1 |
| Complete fixed lists (G-04) | HIGH | LOW | P1 |
| Seven-day view shows real dates (G-05) | HIGH | MEDIUM | P1 |
| Facebook link (G-07) | HIGH | LOW | P1 |
| Rules for names and photos (G-08) | HIGH | LOW | P1 |
| Language field (G-09) | MEDIUM | LOW | P1, because A11Y-01 needs it |
| Phone tabs and special services (G-10) | MEDIUM | LOW | P1 |
| "Needs attention" day list (G-11) | MEDIUM | MEDIUM | P1, because ADM-04 needs it |
| Privacy page content (G-17) | MEDIUM | LOW | P1 |
| Second phone, address fields (G-13, G-14) | MEDIUM | LOW | P2 |
| Wording and PDF size (G-15, G-16) | LOW | LOW | P2 |
| Mass intentions text (G-12) | MEDIUM | LOW | P2 |

P1: needed for launch. P2: should have. P3: later. These are suggestions for the owner.

## Comparison with Philippine parish sites

Five sites were read on 2026-12-22, one or two pages of each. So "not seen" does not mean "not there".

| Feature | What the sites do | Our approach |
|---|---|---|
| Mass times | Static text. None showed the next Mass | Live Next Mass and a week view |
| Mass language | One of five showed it [3] | Shown on each entry |
| Chapels | One of five gave chapel times [4] | Locations: G-04, G-06 |
| Sacraments | Long lists of papers, times and offerings [10][11][22] | Staff-edited pages (D-19) |
| Giving | A bank account, or a menu item [12][13] | G-01 |
| Mass intentions | One home page banner [12] | G-12 |
| Bulletin | A quarterly newsletter at one. No weekly PDF seen | Weekly PDF and archive (BULL-01 to BULL-04) |
| Facebook | Four of five link to it | G-07 |
| Upkeep | One had old news. One had spam links in its footer, which suggests it was hacked | Auto-expiry, ADM-04, and the security work in SEC |

## How sure are we

| Area | Confidence | Why |
|---|---|---|
| Simbang Gabi, Christmas and Holy Week patterns | MEDIUM | Several news lists agree. The lists were read by an automated tool |
| Three holy days of obligation | MEDIUM | News and Wikipedia agree. No bishops' conference page was opened |
| Giving, Facebook and phone habits | MEDIUM | Five sites and several news reports. Mostly Metro Manila, so provinces may differ |
| Address and phone rules | MEDIUM | Several sources agree. No official source was opened |
| What the privacy law says | MEDIUM | Read from a copy of the law, partly summarized |
| How the privacy law applies to parishes | LOW | No parish guidance was found, and the Commission's site refused our reader |
| Undas cemetery Masses, data limits | LOW | Not verified |
| PDF downloads inside Messenger | LOW | User reports only. Test on a real phone |

## Sources

All read on 2026-12-22. "Search" means only the search summary was seen.

1. Parish website guide, 4LPi (search): https://4lpi.com/blog/the-first-things-visitors-look-for-on-catholic-church-websites
2. Website tips, Archdiocese of Washington (search): https://digital.adw.org/wp-content/uploads/2019/10/WebsiteTips.pdf
3. Malate Church schedule: https://malatecatholicchurch.org/schedule.html
4. Sto. Niño de Taguig activities: https://stoninodetaguigparish.odoo.com/church-activities
5. Barasoain Church Masses (search, the page did not load): https://barasoainchurch.org/services/eucharistic-masses
6. Simbang Gabi 2025 around the country, GMA News: https://www.gmanetwork.com/news/topstories/nation/969661/2025-simbang-gabi-mass-schedule-of-major-churches-around-ph/story
7. Simbang Gabi 2025 in Metro Manila, GMA News: https://www.gmanetwork.com/news/topstories/metro/969645/simbang-gabi-mass-schedule-in-metro-manila-churches/story
8. Holy Week 2026 schedules, Daily Tribune: https://tribune.net.ph/2026/03/31/list-holy-week-2026-mass-schedules-and-activities-across-metro-churches
9. Holy Week 2026 at a provincial parish: https://news.parishph.com/2026/04/holy-week-schedule-of-sto-nino-parish.html
10. Novaliches Cathedral sacraments: https://novalichescathedral.com/sacraments
11. Manila Cathedral: https://manilacathedral.com.ph/ and https://manilacathedral.com.ph/requirements.aspx (second page: search)
12. Christ the King Parish home page: https://christthekingparish.ph/
13. Sto. Niño de Taguig giving page: https://stoninodetaguigparish.odoo.com/donate
14. Digital 2026 Philippines, DataReportal: https://datareportal.com/reports/digital-2026-philippines
15. QR and GCash giving in parishes (search): https://interaksyon.philstar.com/?p=231049 and https://newsinfo.inquirer.net/?p=1277170
16. A parish Mass intention form (search). Link left out because it is a live form
17. Data Privacy Act of 2012, sections 3, 11 to 13, 16 and 20: https://lawphil.net/statutes/repacts/ra2012/ra_10173_2012.html
18. Church scam warnings (search): https://mb.com.ph/2022/6/3/parish-warns-public-against-scam and https://www.pna.gov.ph/articles/1197946
19. December 8 moved in 2024: https://www.philstar.com/nation/2024/11/30/2403938/catholics-may-skip-december-9-mass
20. Malate Church services: https://malatecatholicchurch.org/services.html
21. Feast of Our Lady of Mount Carmel (search): https://mb.com.ph/2023/7/16/solemnity-of-our-lady-of-mount-carmel-on-july-16 and https://lifestyle.inquirer.net/?p=55323
22. Christ the King Parish service times: https://christthekingparish.ph/?p=906
23. Holy days of obligation: https://en.wikipedia.org/wiki/Holy_day_of_obligation
24. Philippine addresses: https://en.wikipedia.org/wiki/Postal_addresses_in_the_Philippines
25. Philippine ZIP codes: https://en.wikipedia.org/wiki/ZIP_codes_in_the_Philippines
26. Philippine phone numbers: https://en.wikipedia.org/wiki/Telephone_numbers_in_the_Philippines, and the 2019 change (search): https://cms.pldt.com/drupal/article/just-add-8
27. Column on Commission Advisory Opinion 2020-046: https://www.sunstar.com.ph/baguio/opinion/does-your-school-have-a-data-privacy-policy
28. Safeguarding guidelines in progress (search): https://interaksyon.philstar.com/trends-spotlights/2026/10/20/320771/bishop-urges-church-abuse-prevention-lasting-culture/
29. Commission Circular 2022-04 on registration (search): https://privacy.gov.ph/wp-content/uploads/2023/05/Circular-2022-04.pdf
30. WCAG 2.2, Language of Parts: https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html
31. Downloads blocked in Messenger's browser (search): https://www.dropboxforum.com/discussions/101001012/i-cant-download-a-shared-file-via-link-when-opening-it-via-facebook-messengers-b/837202

Easter, First Friday and weekday dates for 2026 to 2030 were calculated, not looked up.

---
*Feature research for: Catholic parish website and staff admin portal, Philippines*
*Researched: 2026-12-22*
