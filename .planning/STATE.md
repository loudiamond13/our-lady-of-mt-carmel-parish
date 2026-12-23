---
gsd_state_version: '1.0'
status: planning
created: 2026-12-22T22:01:40-06:00
updated: 2026-12-22T22:46:42-06:00
progress:
  total_phases: 12
  completed_phases: 0
  total_plans: 0
  completed_plans: 0
  percent: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-22)

**Core value:** A parishioner can find the next Mass and current parish news within seconds on a phone, and parish staff can keep that information correct without a developer.
**Current focus:** Phase 1: Core gates

## Current Position

Phase: 1 of 12 (Core gates)
Plan: 0 of TBD in current phase
Status: Ready to plan
Last activity: 2026-12-22: roadmap approved by the owner

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: -
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**
- Last 5 plans: none yet
- Trend: -

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md, D-01 to D-36. The ones that matter most for Phase 1:

- D-04: the repo is public from the start
- D-05: named license exceptions, on top of the allowed list
- D-13: `.planning/` and the PRD are committed. `design/` is not
- D-24: a package younger than 15 days is allowed only for a known security fix, case by case
- D-35: each phase works on its own branch and merges only through a pull request

### Pending Todos

None yet.

### Blockers/Concerns

**Before Phase 1 is planned:**
- The owner must answer research questions 10 to 17, and the Serilog part of 22.
- Host support must give the .NET 10 patch, idle timeout, email limits, and the proxy with its address range (HOST-01).

**During Phase 1:**
- No GitHub repo exists yet. The owner creates it or approves creating it.
- betterleaks is not installed on the owner's machine (SAFE-01).
- The starter template is not committed. Phase 1 replaces or converts it.

**Ask now, because answers take time:**
- Phase 3, host support: SQL Server edition, a private folder outside the site, how the 256 MB is measured, a move to the Asia data center
- Phase 3, owner: which data center the account is in
- Phase 4, owner: mailboxes with other providers, and existing SPF, DKIM and DMARC records (kept out of git)
- Phase 7, owner and parish: a Cloudinary account with PDF delivery on, and who answers for privacy
- Phase 8, parish office: holy days, fiesta date, chapels and Mass types
- Phase 12, parish: real details and photos to replace the placeholders

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| *(none)* | | | | |

## Session Continuity

Last session: 2026-12-22
Stopped at: Roadmap and state files written. Approved by the owner
Resume file: None
