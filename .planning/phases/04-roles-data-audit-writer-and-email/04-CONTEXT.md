# Phase 4: Roles data, audit writer and email - Context

*Created: 2026-12-30T23:27:32-06:00 · Updated: 2026-12-30T23:51:05-06:00*

**Gathered:** 2026-12-30
**Status:** Ready for planning

<domain>
## Phase Boundary

The three things that sign-in depends on are in place: roles and permissions stored as data, a safe record of changes, and email that is ready to send. The owner also approves a written threat model for sign-in.

No screens and no sign-in. Nothing sends a real email: the first real one is in Phase 6 (D-338). The layouts of all emails are made here (D-422), but the features that send them come in later phases.

</domain>

<decisions>
## Implementation Decisions

The IDs are the project's own rulings in `.planning/PROJECT.md`. The owner made D-403 to D-425 on 2026-12-30.

### Audit log
- **D-403:** Entries may hold people's names, never email addresses. An email change says only that it changed. This answers question 32.
- **D-404:** An entry holds the item, its name at that time and the names of the changed fields. Old and new values are kept only for role, permissions, status and publish state. Content is never copied.
- **D-405:** When an account is removed, its name stays in older entries until each entry is 2 years old.
- **D-406:** The IP address is kept only for sign-ins, failed sign-ins and lockouts. The table gets the field now. Phase 5 fills it.
- **D-407:** Changes with no person behind them are recorded as "System", with one short entry for each job.
- **D-408:** A change to audited data with no audit entry is refused, on the live site too.

### Waiting emails
- **D-409:** Emails wait in a database table that holds what to send and for which account, never the readable code or link. The code or link is made at the moment of sending. A retry makes a new one and the older one stops working. This answers question 29.
- **D-410:** Sign-in codes and password resets: 3 tries within about 5 minutes. Invitations and notices: 5 tries over about a day.
- **D-411:** A final failure goes to the technical log, without code, link or full address, and is marked in the table. It is not an audit entry. The user list of Phase 6 can then show "invitation not sent".
- **D-412:** Finished and failed rows are kept for 30 days.
- **D-413:** The app counts the emails of the last hour. Near the limit, codes and resets go first and the others wait. The limit is a setting. The cautious guess is 50 an hour (D-85).
- **D-414:** Just before sending, the app checks that the email is still needed. If not, it is dropped and marked "not needed".

### Mail package and test inbox
- **D-415:** MailKit 5.1.1 with MimeKit.Core 5.1.1 is approved, both MIT. **Do not add it before 2026-12-31 16:29 UTC**, when it is 15 days old. This answers the MailKit part of question 22.
- **D-416:** Mailpit 1.35.1 (MIT) is the test inbox, on the PC as a Windows program and in CI. It listens only on the same machine. Do not use the 1.34.1 named in the research: versions up to 1.35.0 have a published security problem.
- **D-417:** Outside the live site, the app refuses to start when the mail server is not on the same machine.
- **D-418:** On the live site, missing or wrong mail settings do not stop the site. Emails wait and the log says why.
- **D-419:** The dev command starts and stops the test inbox together with the app. The project's tool script downloads it once and checks the file. It starts empty each time.

### Roles
- **D-420:** Parish Admin starts with 8 of the 10 permissions: all except "manage roles" and "view audit log". IT Admin always has all ten.

### Emails
- **D-421:** Emails are simple styled HTML with no pictures: the parish name, short text, one large code or button, and a short footer. Each also has a plain-text version (MAIL-05).
- **D-422:** This phase makes the layouts of all emails, not only a test email. The list is under Specific Ideas. The owner approves how they look and read.
- **D-423:** Emails are in English only.

### Threat model
- **D-424:** The threats and defenses are in the public repo. A hole that is not fixed yet goes in a private GitHub advisory, and the public file says only how many are open (D-45).
- **D-425:** The owner approves it at the end of this phase. Phase 5 is not planned before that. Other work in this phase does not wait.

### Answers given on 2026-12-30, after the discussion
- **D-426:** "Confirm your new email address" retries like sign-in codes: 3 tries within about 5 minutes.
- **D-427:** Nobody reads replies. The footer of every email says so and gives the parish contact.
- **D-428:** `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.16 is approved, with `Microsoft.Extensions.Identity.Stores` 10.0.16 that it brings in. Use them in this phase only if the plans need them.
- **D-429:** The notice to an old email address keeps that address in its own waiting row, erased as soon as the email is sent or finally fails. This is the only exception to D-409.
- **D-430:** While the owner is away, the phase is planned, checked and built on this branch, as far as nothing needs the owner. Park questions, approvals and manual checks in `.planning/BACKLOG.md`. No push and no merge.

### Found by the research, waiting for the owner
Nothing here is decided. Work that depends on an answer waits. See `.planning/BACKLOG.md`.
- **B-139:** five security problems now cover MailKit 5.1.1, so the ground for D-415 changed. Add no MailKit or MimeKit version before the owner answers.
- **B-140:** how the app knows that it is the live site. Until then build option A, which sends nothing when in doubt.
- **B-141:** what the dev command of D-419 is. The start and stop module that the tests need can be built.
- **B-142:** where the parish contact in the footer comes from. The layouts take it as an input.
- **B-143** and **B-144:** needed by later phases, not by this one.
- **B-145** and **B-146:** the approvals of D-422 and D-425.

### Claude's Discretion
- Table and class names, the wait between tries within D-410, how rows are claimed, and how close to the limit "near" is in D-413.
- Whether CI runs Mailpit as a program or as a container of the same version.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Rules and scope
- `.planning/PROJECT.md`: all rulings. For this phase also D-14 (time limits), D-16 (a new code cancels the old), D-20 (one role), D-21 and D-397 (the name in emails), D-23 (how long data is kept), D-26, D-45, D-50 and D-52 (shared LocalDB, no Docker on the PC), D-71, D-74 to D-77 (logs), D-85 (cautious host limits), D-108 (row version, no dates as text).
- `.planning/REQUIREMENTS.md`: ROLE-01, 02, 05, 14; AUDIT-01, 03, 04; MAIL-03 to MAIL-05; SEC-02, SEC-10. WEB-09 is ticked with the first email.
- `.planning/ROADMAP.md`, Phase 4: success criteria and notes.
- `OLMCP-PRD.md` section 8.1: the data model.

### Research
- `.planning/research/ARCHITECTURE.md`: "Using ASP.NET Core Identity", "Permissions: Default Deny", "Audit in the Same Save", "Background Email on a Host That Stops Idle Apps".
- `.planning/research/PITFALLS.md`: pitfalls 4, 6, 8, 9 and 10, and section 6 on the Philippine Data Privacy Act.
- `.planning/research/STACK.md` sections 2.4 and 2.5. Its MailKit and Mailpit versions are replaced by D-415 and D-416.

### Design (not in git: read by path in the main working folder)
- `design/OLMC-Parish-Design-Spec-for-GSD-Core.md`: colors and type for the emails.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `OLMCP.Server/Shared/Logging/SafeSink.cs` cleans every log entry. It does not remove email addresses, codes or tokens yet. SEC-10 needs that.
- `OLMCP.Server.Tests/Support/SampleNotes.cs` holds the only row version comparison. It is test code.
- `SaveConflictFilter`, `TimeProvider.System` and `ParishClock` are already set up in `Program.cs`.
- `tools/get-tools.sh` and `tools/with-app.mjs` are the places to look first for D-419.

### Established Patterns
- Every endpoint is refused unless it declares a policy (ROLE-08).
- Package versions are in `Directory.Packages.props`.

### Integration Points
- `OLMCP.Server/Data/AppDbContext.cs` is empty, with one first migration. This phase adds the first real tables.
- There is no `Features/` folder yet.

### Traps for planning
- `ExecuteUpdate` and `ExecuteDelete` skip the check of D-408. They need their own test or rule.
- The notice to an old email address needs that address after the account has the new one. D-429 keeps it in the waiting row until then.
- "Forgot password" for an unknown address also saves a row, so that the reply looks the same (AUTH-08). Delete that row at once.
- An error in the email worker must not stop the app. Two copies of the app can run for a short time, so a row must be claimed before sending.
- The connection must require TLS on the real host. It must never fall back to an open one.
- Each migration must work with the release before it (DEP-10).

</code_context>

<specifics>
## Specific Ideas

The emails that the requirements name, for D-422:

| Email | Goes to | Needs |
|---|---|---|
| Sign-in code | The person signing in | AUTH-02 |
| Password reset link | The account's owner | AUTH-07 |
| Invitation | The new user | ACCT-03 |
| Confirm the new email address | The new address | ACCT-06 |
| Your email address was changed | The old address | ACCT-07 |
| Payment details were changed | The IT Admin | INFO-07 |

- The texts say "use the newest email", because a retry can send a second one.
- An audit entry reads like "Maria Santos changed the role of Juan Cruz" (made-up names).

</specifics>

<deferred>
## Deferred Ideas

- The privacy notice should say that the audit log keeps staff names for 2 years and IP addresses of sign-ins (D-405, D-406). For the phase that writes it.
- "Invitation not sent" with a resend in the user list: Phase 6 (D-411).

</deferred>

---

*Phase: 04-roles-data-audit-writer-and-email*
*Context gathered: 2026-12-30*
