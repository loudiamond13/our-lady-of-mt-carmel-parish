---
gsd_state_version: "1.0"
current_phase: 1
current_phase_name: Core gates
status: executing
stopped_at: Phase 1 planned, ready to execute
last_updated: "2026-12-23T06:47:09.077Z"
last_activity: "2026-12-23: Phase 1 planned, 15 plans, checked twice"
state_head: fdd7646df6fc43b80628f22951004800a4966a69
progress:
  total_phases: 12
  completed_phases: 0
  total_plans: 15
  completed_plans: 0
  percent: 0
created: "2026-12-22T22:01:40-06:00"
updated: "2026-12-23T00:47:37-06:00"
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-22)

**Core value:** A parishioner can find the next Mass and current parish news within seconds on a phone, and parish staff can keep that information correct without a developer.
**Current focus:** Phase 1: Core gates

## Current Position

Phase: 1 of 12 (Core gates): ready to execute
Plan: 0 of 15 in current phase
Status: Ready to execute
Last activity: 2026-12-23: Phase 1 planned, 15 plans, checked twice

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

Decisions are logged in PROJECT.md, D-01 to D-61. The ones that matter most for Phase 1:

- D-04: the repo is public from the start
- D-05: named license exceptions, on top of the allowed list
- D-13: `.planning/` and the PRD are committed. `design/` is not
- D-24: a package younger than 15 days is allowed only for a known security fix, case by case
- D-35: each phase works on its own branch and merges only through a pull request
- D-37 to D-61: the Phase 1 answers, with exact package versions in `phases/01-core-gates/01-CONTEXT.md`

### Pending Todos

None yet.

### Blockers/Concerns

**Before Phase 1 is done:**
- Host support must give the idle timeout, email limits, and the proxy with its address range (HOST-01, D-49). The message to send is `phases/01-core-gates/01-HOST-QUESTIONS.md`.

**During Phase 1:**
- No GitHub repo exists yet. The owner creates it (D-47).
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

Last session: 2026-12-23T05:03:18.342Z
Stopped at: Phase 1 planned, ready to execute
Resume file: .planning/phases/01-core-gates/01-01-PLAN.md
