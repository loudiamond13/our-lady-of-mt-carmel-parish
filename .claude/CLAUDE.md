# OLMCP project guide

*Created: 2026-12-22T22:46:58-06:00 · Updated: 2026-12-29T16:39:07-06:00*

## Read first

- The owner's rulings (D-xx) are in `.planning/PROJECT.md`. The newest ruling wins over the PRD, the research and the design.
- Requirements are in `.planning/REQUIREMENTS.md`, phases and open questions in `.planning/ROADMAP.md`.
- An open question or a proposal is not a decision. Ask the owner. Do not guess.
- The `design/` folder is not in git and is skipped by normal searches. Read it by its path in the main working folder.

<!-- GSD:project-start source:PROJECT.md -->

## Project

**Our Lady of Mt. Carmel Parish (OLMCP)**

A web app for a Catholic parish in the Philippines, with two faces. The public site gives Mass times, news, the bulletin board, the weekly bulletin and contact details. The admin portal lets parish staff manage that content, users and roles without a developer.

**Core Value:** A parishioner can find the next Mass and current parish news within seconds on a phone, and parish staff can keep that information correct without a developer.

### Constraints

- **Tech stack**: .NET 10, ASP.NET Core controllers, EF Core, SQL Server 2025, React, strict TypeScript, Vite, Tailwind CSS, `lucide-react`, zod. No axios. Stated by the owner.
- **Design**: the design is a strict contract. Improvements are proposed first, never made silently.
- **Budget**: free only, beyond the hosting and the domain, which the owner buys before Phase 6 (D-339).
- **Licenses**: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC and 0BSD, plus the named exceptions in D-05. Never GPL, AGPL, SSPL or commercial.
- **Packages**: each exact version is checked and at least 15 days old, and the owner approves it before it is added. D-24 covers urgent fixes.
- **Memory**: under 200 MB under load, because Basic restarts apps at 256 MB.
- **Privacy**: the repo is public from day one. No secrets, real names, emails, server or database names, domain names or parish data in any tracked file.
- **SQL**: no inline SQL in application code. No new database triggers without the owner's approval.
- **Process**: test-driven, zero warnings, files staged by path, no push or merge to `main` without the owner's instruction.

<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->

## Technology Stack

The stack itself is fixed by the owner: see Constraints above. **Only the package versions named in rulings D-37 to D-46 are approved**, with the full lists in `.planning/phases/01-core-gates/01-CONTEXT.md`. Everything else in `.planning/research/STACK.md` is still a proposal. Ask the owner before adding or bumping any package (SUP-04), and record the answer as a ruling in `.planning/PROJECT.md`.

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-fast` for a trivial task inline, with no subagents and no PLAN.md
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
