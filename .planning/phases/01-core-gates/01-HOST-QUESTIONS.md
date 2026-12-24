# Questions for host support

*Created: 2026-12-22T23:05:00-06:00 · Updated: 2026-12-23T23:21:42-06:00*

The owner sent this, and support answered on 2026-12-23. The answers are below without server names, site names or account details (HOST-01, D-49).

## Message to send

> Hello,
>
> I am on the Basic plan and will host an ASP.NET Core 10 app, published as self-contained for win-x64. Could you please answer these questions?
>
> 1. After how many minutes without visitors does the app pool stop? Can I change this?
> 2. What are the email sending limits for each hour and each day, and the limit on recipients for each message?
> 3. Is there a proxy or load balancer in front of my site? If so, which IP address range does it use, and does it send the X-Forwarded-For and X-Forwarded-Proto headers?
> 4. Do you support self-contained ASP.NET Core apps on this plan, both in-process and out-of-process?
> 5. Which SQL Server version and edition does the plan's database use?
> 6. Is there a private folder outside the website folder that my app can write to?
> 7. How is the 256 MB memory limit measured, and what happens when an app passes it?
> 8. Can an account be moved to your Asia data center? Is there a cost or any downtime?
>
> Thank you.

## Answers

Questions 1 to 3 are needed before Phase 1 is done. Question 4 checks that D-48 works on this plan. Questions 5 to 8 are for Phase 3.

Support's words are shortened. "Not answered" means that support did not say, and nothing here is guessed.

| # | Support's answer | Date |
|---|---|---|
| 1 | Unclear. Support said there is no such limit, but did not say that the app never stops | 2026-12-23 |
| 2 | 50 emails an hour for each domain, and 10 recipients for each message. Daily limit: not answered | 2026-12-23 |
| 3 | Unsure. Support thinks there is no proxy. Address range and headers: not answered | 2026-12-23 |
| 4 | Not answered | 2026-12-23 |
| 5 | Not answered | 2026-12-23 |
| 6 | All files go in the site's root folder. No private folder was offered | 2026-12-23 |
| 7 | The app pool restarts when it passes the limit. How the memory is measured: not answered | 2026-12-23 |
| 8 | No. Shared hosting has no Asia data center, so the account cannot move there | 2026-12-23 |

## What another site on the same plan type saw

The owner runs another site on the Basic plan. Its notes were read on 2026-12-23. The parish site uses a separate account (D-86), which may be on another server. So these are good signs, not proof for this site.

| # | Seen there | Seen on |
|---|---|---|
| 3 | No proxy. The app saw the visitor's own address and HTTPS directly, and no forwarded headers arrived | 2026-10-16 |
| 4 | A self-contained `win-x64` app runs in-process, in a 64-bit app pool. That site is live this way | 2026-10-17 |
| 5 | A new database can be SQL Server 2025, Standard edition, compatibility level 170, collation `SQL_Latin1_General_CP1_CI_AS` | 2026-10-16 |
| 6 | The app can create a `logs` folder inside the site folder and write to it | 2026-10-16 |
| - | A certificate file loads only through the machine key store. The other ways failed. This matters for the sign-in keys | 2026-10-16 |
| - | Settings can be app pool environment variables. Web Deploy is offered. Email leaves through port 587 | 2026-10-17 |

Its notes say nothing on idle time or a daily email limit.

## Plan and limits

The plan is Basic (D-03): 256 MB of memory, one SQL Server database, 1 GB of database space and no scheduled tasks. The app restarts when it passes 256 MB.

## What we build for (D-85)

- The app may stop when nobody visits. Nothing may depend on it staying awake.
- Forwarded headers are not trusted. The visitor's address is the one the connection shows.
- Email stays within 50 an hour and 10 recipients for each message. The daily limit is treated as unknown.
- Files that the app writes sit inside the site folder, so visitors must be blocked from them.
- The first deploy in Phase 3 measures idle time, the proxy, self-contained hosting and the database version on the parish account.
