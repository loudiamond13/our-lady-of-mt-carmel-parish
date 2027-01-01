# Phase 4: Roles data, audit writer and email - Discussion Log

*Created: 2026-12-30T23:27:32-06:00 · Updated: 2026-12-30T23:27:32-06:00*

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log keeps the alternatives considered.

**Date:** 2026-12-30
**Phase:** 04-roles-data-audit-writer-and-email
**Areas discussed:** What the audit log holds, Waiting emails and retries, Mail package and test inbox, Roles and email look and threat model

"(R)" marks the option that was recommended.

---

## What the audit log holds

| Question | Options | Owner's choice |
|---|---|---|
| May it hold names and email addresses? | Names yes, emails no (R) / Names, and emails partly hidden / Only account numbers | Names yes, emails no |
| How much detail? | Item and field names, plus key values (R) / Item and field names only / Old and new values for everything | Item and field names, plus key values |
| What happens to a removed person's name? | Keep until 2 years (R) / "Former staff member" / Keep, remove on written request | Keep until 2 years |
| Keep the IP address? | Only for sign-in events (R) / Never / Every entry | Only for sign-in events |
| How are automatic changes shown? | "System" (R) / Not recorded / Every row | "System" |
| What if the audit entry was forgotten? | Refuse to save (R) / Save with a general entry / Refuse in tests only | Refuse to save |

## Waiting emails and retries

| Question | Options | Owner's choice |
|---|---|---|
| Where do emails wait? | Database, no readable code (R) / Memory only / Send while the person waits | Database |
| How often to retry? | By type of email (R) / 3 tries in 5 minutes / 5 tries over a day | By type of email |
| Who learns of a failure? | Technical log now, admin screen later (R) / Technical log only / Technical and audit log | Technical log now, admin screen later |
| How long do rows stay? | 30 days (R) / Sent at once, failed 30 days / 7 days | 30 days |
| What happens near the hourly limit? | Codes and resets first (R) / In order / No limit | Codes and resets first |
| What if the reason is gone? | Drop it (R) / Send anyway | Drop it |

## Mail package and test inbox

| Question | Options | Owner's choice |
|---|---|---|
| Which MailKit version? | 5.1.1 (R) / 5.1.0 / Wait for 5.2.1 / None | 5.1.1 |
| How are test emails seen? | Mailpit 1.35.1 (R) / Fake server in the tests / Files in a folder | Mailpit 1.35.1 |
| What stops real email in development? | App refuses an outside server (R) / Settings only | App refuses |
| Wrong mail settings on the live site? | Site runs, emails wait (R) / Site refuses to start | Site runs, emails wait |
| How does the inbox start? | With the dev command (R) / Own command | With the dev command |
| Keep test emails after a stop? | No (R) / Yes | No |

## Roles, email look and threat model

| Question | Options | Owner's choice |
|---|---|---|
| What does Parish Admin start with? | 8 of 10 (R) / 9, with the audit log / All 10 | 8 of 10 |
| How do emails look? | Simple styled (R) / Plain text only / Full design with pictures | "simple html styled" |
| Which emails are made now? | Shared layout and one test email (R) / All of them | First the test email, then changed to all email layouts |
| Where is the threat model? | Public, open holes private (R) / Fully private / Fully public | Public, open holes private |
| What happens with replies? | Not read, show the parish contact (R) / To the parish office | Not answered, still open |
| Which language? | English only (R) / English and Filipino | English only |
| When is the threat model approved? | End of this phase (R) / Before any code | End of this phase |

## Claude's Discretion

Names in code, the wait between tries, how rows are claimed, how near the limit counts as near, and how CI runs Mailpit.

## Deferred Ideas

- The privacy notice mentions names and sign-in IP addresses in the audit log.
- "Invitation not sent" in the user list of Phase 6.
