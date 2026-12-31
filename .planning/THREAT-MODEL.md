# Threat model: sign-in, roles, audit log and email

*Created: 2026-12-31T04:05:28-06:00 · Updated: 2026-12-31T11:03:57-06:00*

This file says what could go wrong, what we do about it, and what is still left. It is for the owner to judge before sign-in is planned (SEC-02, D-425). It is a draft until the approval line at the end has a date.

This file is public. Holes that are not fixed yet are only counted here (D-424). The file does name limits of some defenses. No stranger can use one today, because there is no sign-in and no screen that changes data. You ruled that such limits may stand here (D-432).

It follows the four questions of OWASP, a free and well known security project.

## 1. What are we working on?

### What is covered

- Sign-in with a password and a second step: a code by email, an authenticator app, or a recovery code.
- "Forgot password", invitations, and a change of email address.
- Sessions, which means staying signed in.
- The first IT Admin account.
- Roles and permissions.
- The audit log, which records who changed what.
- Emails that wait to be sent, and the mailboxes of staff.
- The host, which is the service that runs the app and the database.

### What is not covered

- The public pages.
- Uploads of pictures and files.
- The deploy, and the checks on the repo. One row below names the test inbox in CI.
- The temporary "Coming soon" lock that is used before launch.

These are left out on purpose. They are not forgotten.

### What exists today

Nobody can sign in yet. The app can send email, but nothing in it asks for one yet, so none is sent. No screen changes data, so no real audit entry is written yet.

These parts are in the code now:

- Every address of the server is refused unless it says who may use it.
- Roles and permissions are stored in the database.
- A save of audited data without its audit entry is refused.
- A log cleaner removes private values from the app's log.
- Emails can wait in a table, and a background part sends them, with TLS or not at all.
- The mail settings are checked when the app starts.

### Where the data goes

```mermaid
flowchart LR
  staff[Browser of a staff member]
  stranger[Anyone on the internet]
  subgraph host [Web host]
    app[The app]
    worker[Email sender in the background]
    logs[(Log files)]
  end
  db[(Database)]
  mail[Mail server]
  box[Mailbox of a staff member]
  staff -->|HTTPS| app
  stranger -->|HTTPS| app
  app -->|roles, audit log, waiting emails| db
  worker --> db
  app --> logs
  worker -->|TLS| mail
  mail -.-> box
  box -.->|code or link| staff
```

A border is a place where we must not trust what arrives:

1. Between the internet and the app.
2. Between the app and the database.
3. Between the app and the mail server.
4. Between the mail server and the mailbox. We do not control this part.

## 2. What can go wrong, and what do we do about it?

### How to read the table

**STRIDE** sorts threats into six kinds:

- **S, spoofing:** someone pretends to be someone else.
- **T, tampering:** someone changes what they must not change.
- **R, repudiation:** someone does something, and no record can show it.
- **I, information disclosure:** someone sees what they must not see.
- **D, denial of service:** someone stops others from using the app.
- **E, elevation of privilege:** someone gets more rights than they were given.

**ATT&CK** (numbers that start with T) and **CAPEC** are public lists from MITRE of how attacks work. "None fits" means a fault or a mistake, not an attack.

**State** has four values:

- **built:** the whole defense in the row is in the code, and the named tests hold it.
- **planned:** part or all of it is not built. The row says what is built now.
- **accepted (D-nn):** you accepted the risk in that ruling.
- **proposed, waiting for the owner (B-nn):** a risk that stays, also when a defense is built. You have not accepted it. The number is the backlog item that asks you.

### The threats

| # | What could go wrong | STRIDE | ATT&CK or CAPEC | What we do about it | Requirement | How it is tested | State |
|---|---|---|---|---|---|---|---|
| | **Signing in and accounts** | | | | | | |
| 1 | Someone guesses a password, or tries passwords leaked from other sites | S | T1110, T1110.004, CAPEC-600 | Planned: a limit on tries, a lock of the account, a second step, and a password rule that refuses common passwords | AUTH-01, AUTH-02, AUTH-06, AUTH-21, SEC-07 | Phase 5: tests of the limit, the lock, the second step and the password rule | planned |
| 2 | Someone guesses a 6-digit code | S | T1110, CAPEC-112 | Planned: few tries, a short life, works once, a new code ends the old one, and a limit for each account | AUTH-04, AUTH-06, AUTH-16, SEC-07 | Phase 5: tests of the end time, of a second use and of the limits | planned |
| 3 | Codes can be predicted | S | CAPEC-59 | Planned: codes come from a cryptographic random number generator | AUTH-03 | Phase 5: a test of where codes come from | planned |
| 4 | Someone can read a staff member's mailbox, and so their codes and links | S, I | T1114, T1111 | Planned: an authenticator app and recovery codes. IT Admins must set them up. After the setup, an emailed code no longer works for an IT Admin (D-434) | AUTH-15, AUTH-02 | Phase 5: tests of the setup and of sign-in with the app | planned |
| 5 | An emailed code is a weaker second step than an app (ASVS 5.0, 6.3.6) | S | T1111 | Emailed codes stay in use. The app is optional for people who are not IT Admins | AUTH-02 | Not tested: it is a choice | accepted (D-451) |
| 6 | A false sign-in page passes on the password and the code | S | T1557, T1111 | Nothing stops this, with an emailed code or an app code. "Passkeys" could stop it later | AUTH-02 | Not tested | accepted (D-451) |
| 7 | Someone floods a person with codes | D | T1621, CAPEC-125 | Planned: a new code only after a wait, and a limit for each account | AUTH-16, SEC-07 | Phase 5: tests of the wait and the limit | planned |
| 8 | Someone uses "Forgot password" to use up the email limit of the hour, so that codes wait | D | T1499, CAPEC-125 | Built now: the app counts the emails of the last hour, and near the limit only codes and resets go. This alone does not stop it. Planned: limits for each account and address, nothing sent for an unknown account, and an authenticator app that needs no email. The page does not ship without these limits (D-433) | SEC-07, AUTH-07, AUTH-15, MAIL-03 | `EmailLimitTests` for the built part. Phase 5 for the rest | planned |
| 9 | Someone finds out which email addresses have accounts | I | T1589.002, CAPEC-575 | Planned: the same answer and the same work in both cases, also in the time it takes | AUTH-08, AUTH-07 | Phase 5: tests of the replies and their timing | planned |
| 10 | A stranger makes an account | S, E | T1136 | Built now: a server address is refused unless it says who may use it, and a test holds the list of public ones. Planned: sign-in with no sign-up page | ACCT-01, ROLE-08 | `EndpointPolicyTests`. Phase 5 for sign-in | planned |
| 11 | A reset link is stolen, used twice, or opened by a mail scanner | S | CAPEC-50 | Built now: the secret part of a link stands after `#`, which a browser does not send to a server. Planned: only a hash is stored, the link works once and ends, and it is used only when the person sends the form | AUTH-07 | `EmailLinkTests`. Phase 5 for the rest | planned |
| 12 | A reset link points to a false website name | S, T | CAPEC-50 | Built now: links are made from a setting, and the link maker cannot see the request. Planned: every email uses it, and the real host accepts only the real site names (D-389) | AUTH-07 | `EmailLinkTests`. Phase 5 and 6 for the rest | planned |
| 13 | Setting up the first IT Admin leaves a password in git, code or a log | E | T1078.001 | Planned: a one-time step that puts no password in any of them | ACCT-09 | Phase 5: a test of the step | planned |
| 14 | An invitation goes to the wrong address | E | T1078 | Planned: the link ends after a set time, an admin can cancel it, and the admin sees the role | ACCT-03, ACCT-04 | Phase 6: tests of the end time and of cancel | planned |
| 15 | Someone takes over an account by changing its email address | S, E | T1098 | Planned: the current password is asked, the new address must confirm, and the old address is told. Built now: the waiting notice keeps the old address and erases it when it ends | ACCT-06, ACCT-07 | `EmailQueueTests`, `EmailEndingTests`. Phase 6 for the rest | planned |
| 16 | A removed person, or one with a smaller role, keeps access | E | T1078 | Planned: deactivating ends all sessions, and a role change counts on the next request | ACCT-08, ROLE-12 | Phase 6: tests of both | planned |
| 17 | A stranger's wrong tries lock staff out on purpose | D | T1499, T1531 | Planned: the lock ends by itself, and tries are also limited by address. Questions 26 and 27 of the roadmap are open | AUTH-06, SEC-07 | Phase 5: tests of the lock | planned |
| 18 | Hostile input on the sign-in forms | T | T1190 | Built now: the build refuses SQL text in the app. Planned: the server checks every field, and the browser uses the same rules and limits | UI-04, UI-05, UI-06 | The build. Phase 5: a test that both sides agree | planned |
| | **Sessions and the connection** | | | | | | |
| 19 | A sign-in cookie is stolen and used | S | T1539, T1550.004, CAPEC-60 | Planned: scripts cannot read it, it goes over HTTPS only, it changes on every use, use of an old one ends the whole session, sign out here or everywhere, and a password change ends the others | AUTH-10, AUTH-11, AUTH-12, AUTH-18, SEC-05 | Phase 5: tests of each of these | planned |
| 20 | A computer stays signed in and another person uses it | S | T1078 | Planned: without "Remember me" the session ends with the browser or after 12 hours. Sign out. Sensitive actions ask for the password again | AUTH-09, AUTH-17, AUTH-19 | Phase 5: tests with a test clock | planned |
| 21 | Someone plants a session before the person signs in | S | CAPEC-61 | Planned: a new session is made at sign-in | AUTH-10, AUTH-18 | Phase 5: a test of it | planned |
| 22 | Another website makes the browser send a request in the staff member's name | T | CAPEC-62 | Planned: `SameSite` cookies and anti-forgery protection | SEC-05, SEC-06 | Phase 5: a request without the protection is refused | planned |
| 23 | A planted script acts as the signed-in person | T, E | CAPEC-63 | A strict Content Security Policy: no script written into the page and none from another site | SEC-03 | `SecurityHeaderTests` | built |
| 24 | Someone on the network reads a password or a cookie | I | T1040 | HTTPS only, and the browser is told to keep using it (HSTS, for a short time at first, D-58) | SEC-04 | `SecurityHeaderTests` | built |
| 25 | Staff are signed out by accident: two tabs, a restart or a deploy | D | None fits | Planned: a short grace time for two tabs, one refresh and one retry, and sign-in keys kept outside the folder that a deploy replaces | AUTH-10, AUTH-13, AUTH-14, NET-03 | Phase 5: tests of each | planned |
| 26 | Someone gets the keys that protect sign-in, and makes a false session or code | S | T1552.004, CAPEC-196 | Planned: keys are never in git. Where they are kept is question 25 of the roadmap | AUTH-14, AUTH-20, SEC-08 | Phase 5 | planned |
| 27 | A false visitor address gets past the limits | S | CAPEC-194 | Built now: the app's code reads no forwarded address. Planned: limits that trust only the host's own proxy | SEC-09, SEC-07 | Phase 5: a test with a false address | planned |
| | **Roles and permissions** | | | | | | |
| 28 | A Parish Admin gets more rights, or touches an IT Admin account | E | T1098, T1078 | Built now: IT Admin has every permission by a mark on the role, not by its name. Planned: the server refuses changes to IT Admins, a person gives no role with more rights than their own, the last IT Admin stays, and a role change asks for the password | ROLE-07, ROLE-10, ROLE-13, AUTH-17 | `RolePermissionsTests`. Phase 6 for the rest | planned |
| 29 | A server address is left open by mistake | E | CAPEC-87 | It is refused unless it says who may use it | ROLE-08 | `EndpointPolicyTests` | built |
| 30 | Code decides access by the name of a role, so a new name changes who may do what | E | CAPEC-1 | Permissions are read by the id of the role. The build refuses the usual calls that ask for a role name. It does not see code that compares the text of a role name | ROLE-02 | `RolePermissionsTests` for reading by id. `BannedSymbolTests` for the list of refused calls | accepted (D-451) |
| | **Audit log** | | | | | | |
| 31 | Someone hides what they did by changing or removing entries | R | T1070 | Built now: the app refuses to change or delete an entry. Planned: only the daily job removes old ones, and no screen edits them | AUDIT-02 | `AuditCheckTests`, `BulkCallGuardTests`. Later phases for the job | planned |
| 32 | A change is saved with no entry, because the code forgot it | R | None fits | In the usual ways of saving, the save is refused, on the live site too. The change and its entry are saved together or not at all. The build or a test stops the unusual ways that we know (D-447). A second database class would not be checked, and none exists | AUDIT-01, AUDIT-04 | `AuditCheckTests`, `AuditTogetherTests`, `ModelRuleTests`, `TrackerWriteTests`, `BannedSymbolTests` | accepted (D-453) |
| 33 | A change of many rows at once skips that check | R, T | None fits | Such a change is refused for every kind of data except waiting emails. The bulk copy of the database driver, which only adds rows, is not seen. No code uses it | AUDIT-04 | `BulkCallGuardTests` | accepted (D-451) |
| 34 | A break-in is not seen, because sign-ins, lockouts and role changes are not recorded | R | T1078 | Built now: the table and the way to write such an entry. Planned: record them, with the IP address for sign-ins and lockouts only (D-406) | AUDIT-01 | `AuditEntryTests`. Phase 5 and 6 for the rest | planned |
| 35 | The audit log itself holds private values | I | T1213 | Values are kept only for listed fields. The app reads them itself. Addresses and long tokens are removed from names. A short private value in a name stays | AUDIT-03 | `AuditRulesTests`, `AuditEntryTests` | accepted (D-451) |
| | **Email, logs and stored data** | | | | | | |
| 36 | A code, link, token or email address ends up in the log, or a code or link ends up in the table of waiting emails | I | T1552.001 | A cleaner checks every log entry. The table has no column for a code or a link. A failed send logs ids and the kind of error only. A code inside a sentence, or a short private value inside a whole object, is missed | SEC-10, AUTH-05, MAIL-03 | `LogSafetyTests`, `PrivateTextTests`, `EmailQueueTests`, `EmailRetryTests` | accepted (D-451) |
| 37 | A long token that stands in the path of an address is written to the log | I | T1552.001 | Our own links put the secret after `#`, not in the path. The log still keeps a long token in a path, and the tests hold that. You ruled that it stays | SEC-10 | `EmailLinkTests`, `LogSafetyTests` | accepted (D-437) |
| 38 | Someone reads the database or a backup | I | T1213 | Built now: the table of waiting emails holds no code and no link. Planned: passwords, codes and links are kept only as hashes, codes with a secret server key. Recovery codes and app keys are question 28 of the roadmap | AUTH-05, AUTH-20 | `EmailQueueTests`. Phase 5 for the rest | planned |
| 39 | A backup made while the "address was changed" notice waits holds the old address | I | T1213 | The address is erased as soon as the notice is sent or has failed (D-429). A backup made before that keeps it. If the mail settings are missing, the notice waits without an end, and so does the address | ACCT-07 | `EmailEndingTests` for the erasing. Backups are not tested | accepted (D-451) |
| 40 | Someone with direct access to the database, or to the hosting account, changes data or the audit log | T, R | T1565.001, T1078 | The app cannot stop this | AUDIT-02 | Not tested | accepted (D-451) |
| 41 | Someone reads or changes an email on its way to the mail server | T, I | T1557 | The settings allow a server on another machine only with TLS. The sending part never falls back to an open connection and checks the certificate. A send over TLS that works is first seen in Phase 6 | MAIL-01 | `MailSettingsTests`, `MailpitTests` | built |
| 42 | A mail server that hangs, or is hostile, stops the site or the email | D | T1499.004 | No page waits for email, a slow send is cut off and its connection closed, tries have a fixed number, one faulty email costs only its own try, and a failed round or a failed clean-up does not stop the app. The mail package is the version that fixes its published problems (D-431) | MAIL-03 | `EmailWorkerTests`, `EmailRetryTests`, `MailpitTests` | built |
| 43 | The mail password gets into git, a log or an error | I | T1552.001 | It is only a setting on the PC or the host. A message names the setting, never its value. Every commit is scanned for secrets | SEC-08, SEC-10 | `MailSettingsTests`, `MailStartTests`, `tools/hooks/pre-commit.test.mjs` | built |
| 44 | False emails in the parish's name | S | T1566.002, CAPEC-98 | Built now: short emails with no pictures and a plain-text version. Planned: SPF, DKIM and DMARC records, which let other mail services spot a false sender | MAIL-02, MAIL-05 | `EmailLayoutTests`, `EmailSampleTests`. Phase 6 for the records | planned |
| 45 | A name that someone typed turns into a link or code inside our email | T | CAPEC-242 | Built now: no value can add HTML to the email body. The mail package writes the email headers, and a line break cannot add one. A web address typed as a name can still become a link in a mail app. Planned: names are checked where they are saved (D-441) | MAIL-05 | `EmailLayoutTests`, `EmailMessageTests` | planned |
| 46 | A test or a development run emails real people | I | None fits | In development and in tests the app does not start with a mail server on another machine. A run marked as production sends nothing unless a setting also says that it is the live site (D-442). Test apps do not run the background email part, unless a test turns it on, and read no private settings | MAIL-04 | `MailStartTests`, `MailSettingsTests`, `AppFactoryTests` | built |
| 47 | Two copies of the app send the same email, or pass the hourly limit | D | None fits | One copy claims an email before it sends it. The limit is not exact: each copy can still go one over it | MAIL-03 | `EmailClaimTests` | accepted (D-451) |
| 48 | An email arrives more than once after a crash, a database failure or a slow mail server | D | None fits | The app sends at least once, not exactly once. A mail server that takes an email but answers after 8 seconds can get it again, up to 3 or 5 times. Later phases make a new code for each try, and the email says that only the newest one works | MAIL-03 | `EmailRetryTests` for a new try. A database failure right after a send is not tested | accepted (D-451) |
| 49 | Waiting emails stay unsent while the host has stopped an idle app | D | None fits | They are kept in the database and go when the app runs again | MAIL-03 | `EmailRetryTests` | accepted (D-451) |
| 50 | The test inbox program that CI downloads is harmful | E | T1195.002 | One exact version, checked against a written checksum. The job that runs it can only read, and holds no stored secret | MAIL-04 | `tools/get-tools.test.mjs`, `tools/gates/workflow-content.test.mjs` | accepted (D-451) |
| 51 | An audit entry is not complete, or tells of a change that did not happen | R | None fits | Built now: a change and its entry are saved together. A role cannot be deleted before its permissions are read (D-439). An entry with no change of its item is refused (D-440). A second entry for the same change is refused (D-452). The entry must fit what is saved: name, fields and values (D-457). Data that was not read from the database first cannot be changed or removed (D-459). App code starts no transaction of its own (D-463) and never switches off the one of a save (D-467). Planned for the role screen in Phase 6: a change of the permissions alone compares the version of the role too, so the entry never shows an old name (D-462). An entry of a background job names fields only | AUDIT-01, AUDIT-04 | `AuditTogetherTests`, `AuditEntryTests`, `AuditCheckTests`, `AuditReadTests`, `BannedSymbolTests` | planned |

## 3. What risks stay?

### Accepted by the owner

You accepted these on 2026-12-31, each for the reason beside it.

| Risk | Why it seems small enough | Ruling |
|---|---|---|
| An emailed code is a weaker second step than an app, for people who are not IT Admins (row 5, ASVS 5.0, 6.3.6) | It keeps sign-in easy. IT Admins must use the app | D-451, D-434 |
| A sign-in code works for 15 minutes, and ASVS 5.0, 6.5.5 says 10 at most (row 2) | Email can be slow on shared hosting, and the few tries protect the code more | D-435 |
| A false sign-in page (row 6) | It takes an attack aimed at this parish. Passkeys, a sign-in that works only on the real site, can be added later | D-451 |
| The same email more than once after a crash, a database failure or a slow mail server (row 48) | Sending twice is safer than not sending. Only the newest code or link works, once built | D-451 |
| Emails wait while the host is idle (row 49) | Nothing is lost. A person who asks for a code is using the site, so the app is running | D-451 |
| Direct access to the database or the hosting account (row 40) | It needs a private login. Nothing inside the app can stop someone who has one | D-451 |
| An old address in a backup (row 39) | The address is kept only while the notice waits. That is short when email works. Without mail settings it has no end | D-451 |
| The test inbox program in CI (row 50) | It is checked before use, runs only in tests, and the job can only read | D-451 |
| Two copies of the app can each go one over the hourly limit (row 47) | Two copies run together only for a short time | D-451 |
| Rare coding mistakes that no check catches: a role name used for access, a private value inside a longer text, a bulk copy with no entry (rows 30, 33, 35 and 36) | No code does this today, and code is reviewed | D-451, D-449 |
| With an hourly limit of 20 or less, other emails can use the room kept for codes (row 8) | It cannot happen with the normal limit of 50. The real limit is checked in Phase 6 | D-451, D-449 |
| A long token in the path of a request stays in the log (row 37) | Our own links never put a secret there, and the log stays useful | D-437 |
| The audit check covers the one database class of the app. A second one would not be checked (row 32) | There is only one, and code is reviewed | D-453 |

Risks about the repo, its checks and the deploy are outside this file. Their rulings, such as D-106, stay as they are.

### Proposed, waiting for the owner

Nothing now.

## Open questions

These are not risks that anyone accepted. They wait for your answer in the backlog.

Sign-in also has questions that are asked when Phase 5 is planned. They stand under that phase in `ROADMAP.md`. Two of them matter most here: how to stop the only IT Admin from being locked out for good (26), and whether a stranger's wrong tries may block a person (27).

ASVS is the checklist of OWASP for app security. The two points named here are from its stricter levels. This project aims at level 1.

## 4. Did we do a good job?

### What was checked

- Each "built" row was compared with the code and names tests that exist.
- On 2026-12-31, on the development PC, all 1305 server tests passed, and so did all 1766 tests of the tools.
- Code reviews and a security check read the code of all 15 plans. Their results are in `04-REVIEW.md` and `04-SECURITY.md` of Phase 4.
- The ids of ATT&CK and CAPEC were checked against the MITRE pages.

### What was not checked

- Nothing here was tested against a real attack.
- Nothing was tested on the real host, which does not exist yet.
- The tests have not run in CI for this phase, because nothing was pushed.
- No email went to a real mail server. Only the test inbox and servers made by the tests got one.
- A send over TLS that works was not seen. The tests show only that nothing goes without it.
- The last fixes, after the second code review, had no reviewer of their own.
- No person outside the project has read this file.

### When to update this file

- A new way to sign in.
- A new kind of email.
- A new role or permission.
- Uploads of pictures or files.
- A new host, or a new service that the app talks to.
- A new way to write to the database.
- A "planned" row is built, or a phase adds a screen that changes data.

### Open holes

Open holes: 1

Counted on 2026-12-31 from the records in the repo (D-101). The repo holds no description of it.

### Approval

Only the owner fills in this line (D-425). Phase 5 is not planned before it has a date.

Approved by the owner on: 2026-12-31 (D-460, D-464, D-468)
