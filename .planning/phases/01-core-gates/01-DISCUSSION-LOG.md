# Phase 1: Core gates - Discussion Log

*Created: 2026-12-22T23:05:00-06:00 · Updated: 2026-12-22T23:05:00-06:00*

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log keeps the alternatives considered.

**Date:** 2026-12-22
**Phase:** 01-core-gates
**Areas discussed:** Stack; Tools and safety; Starter, repo and host; Development database and message wording

The roadmap required answers to research questions 10 to 17 and the Serilog part of 22, so the owner was asked all of them instead of picking areas.

---

## Stack

| Question | Options offered | Owner's choice |
|---|---|---|
| Client code checker (10) | Oxlint (recommended); ESLint | Oxlint |
| Two Microsoft SQL client files (11) | Approve both, keep file 2 out (recommended); approve only file 1; discuss first | Approve both, keep file 2 out |
| Microsoft 10.0.16 family (12) | Yes, from Dec 23 (recommended); wait for a later version | Yes, from Dec 23 |
| Where server tests live (13) | In each feature folder (recommended); in a separate project | **In a separate project** |

**Notes:** the last answer differs from the recommendation and changes API-03.

---

## Tools and safety

| Question | Options offered | Owner's choice |
|---|---|---|
| Test and checking tools (14) | Approve the table (recommended); approve without BannedApiAnalyzers; one by one | Approve the table |
| Client core versions | Approve the versions (recommended); one by one | Approve the versions |
| betterleaks version (15) | 1.10.1 now, 2.x later (recommended); wait for 2.x | 1.10.1 now, 2.x later |
| Where open security holes are written down (17) | Private GitHub advisory (recommended); private file; public repo | Private GitHub advisory |

---

## Starter, repo and host

| Question | Options offered | Owner's choice |
|---|---|---|
| Starter cleanup (16) | Clean, keep F5 (recommended); clean, no F5 helper; keep devtools | Clean, keep F5 |
| Log files (22, part) | Serilog 10.0.0 (recommended); write our own | Serilog 10.0.0 |
| GitHub repo | Claude creates it after a final yes (recommended); owner creates it | **Owner creates it** |
| Host support answers | Plan anyway (recommended); wait; owner has the answers | Free text: "Publish app as standalone" |

**Notes:** the free text was read back as "always self-contained", with its cost: each .NET security fix needs a new build and deploy. The owner confirmed.

---

## Development database and message wording

Asked in plain text. The owner replied "all recommended".

| Question | Options offered | Owner's choice |
|---|---|---|
| Standalone publishing | Yes, always (recommended); meant something else | Yes, always |
| Remaining support answers | Plan now, record before Phase 1 is done (recommended); wait | Plan now |
| Development database | SQL Server 2025 in Docker (recommended); own LocalDB instance | First Docker, then changed to **the owner's existing LocalDB instance** |
| Server error and save conflict wording | One proposed text for each | Approved as proposed |

**Notes:** the owner changed the database answer right after. The instance is shared with another project, so this project gets its own database on it. A check showed that it runs SQL Server 2025.

---

## Claude's Discretion

The owner did not hand over any decision. CONTEXT.md lists the technical details left to planning.

## Deferred Ideas

None.
