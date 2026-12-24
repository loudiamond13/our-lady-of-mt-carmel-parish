---
phase: "1"
slug: "core-gates"
status: draft
# threats_open counts the open threats rated high or above. They block the security step.
threats_open: 1
asvs_level: 1
created: "2026-12-24T00:45:42-06:00"
updated: "2026-12-24T00:45:42-06:00"
---

# Phase 1: Security

> The threats that the 15 plans named, and whether the code handles them. Checked at `0cab1af` by reading the code and running the gates. Level 1: each measure is present, not traced through every path.

## Result

| Threats | Closed | Open | Open and blocking |
|---|---|---|---|
| 64 | 63 | 1 | 1 |

The repo is public, so the open threat is not described or named here (D-45). The owner has it in private, as backlog item B-24. The full table is added when it is closed.

No secret is known to be exposed. All four history checks passed at `0cab1af`, over 164 commits.

## Trust Boundaries

| Boundary | What crosses it |
|---|---|
| Visitor to the server | Requests, which are not trusted |
| Server to the database | Queries and saved data |
| Server to its log files | Entries that must hold no private value |
| PC to the public repo | Commits, which cannot be recalled |
| Package registries to the build | Packages, checked for version, age and license |
| Pull request to GitHub's runs | Code and titles, which are not trusted |

## Accepted Risks Log

| Threat | Risk | Accepted by |
|---|---|---|
| T-01-04 | A commit can skip the hook. GitHub scans for secrets again, but not for private details | Plan 01. Waits for the owner (B-30) |
| T-01-11 | A registry that is down fails the age check. It tries three times | Plan 03. Waits for the owner (B-30) |
| T-01-49 | The owner's login is public in `CODEOWNERS` | Owner (D-91) |
| T-01-52 | The owner's account can change the rule on `main`. `repo-settings --check` shows it | Plan 14. Waits for the owner (B-30) |

## Security Audit Trail

| Date | Threats | Closed | Open | Run by |
|---|---|---|---|---|
| 2026-12-24 | 64 | 62 | 2 | gsd-security-auditor |
| 2026-12-24 | 64 | 63 | 1 | Main session: one missing test was added |

## Sign-Off

- [x] All threats have a disposition
- [ ] The owner confirmed the accepted risks (B-30)
- [ ] `threats_open: 0`
- [ ] `status: verified`

**Approval:** pending
