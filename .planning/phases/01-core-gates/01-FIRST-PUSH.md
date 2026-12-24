# Phase 1: first push report (D-47)

*Created: 2026-12-23T19:46:00-06:00 · Updated: 2026-12-23T23:38:30-06:00*

Nothing has been pushed. No GitHub setting has changed. There is no remote.

## What was scanned

The full history of both local branches, including the commit that adds this report. The scans were run again after that commit.

| Scan | Command | Version | Commits read | Exit | Result |
|---|---|---|---|---|---|
| gitleaks | `gitleaks git --redact --no-banner --no-color --ignore-gitleaks-allow --log-opts="--diff-merges=first-parent --full-history --all" .` | 8.30.1 | 148 | 0 | No leaks |
| betterleaks | `tools/bin/betterleaks git`, with the same options | 1.10.1 | 148 | 0 | No leaks |
| Private details | `node tools/gates/private-details.mjs --history` | This repo | 148 | 0 | Nothing found |

- `git rev-list --all --count` gives 148. There are no merge commits.
- betterleaks prints no commit count. To show that it read them all, it was run once more with a throwaway rule that matches any line of 4 characters or more. Its report named 148 different commits.
- The private details check covers added lines, file names, commit messages and author addresses, with the owner's word list from outside git. Every address is a GitHub no-reply address.
- As an extra check, every version of the lock files and the icon, and every commit message, were also scanned as plain files with both scanners. No leaks.
- No scanner settings or ignore file exists.
- One sample line in the old research notes was reworded in the local history before this first push (D-81). It held no secret.
- The scans have limits. The open finding of this report was fixed on 2026-12-23 (D-87).

## Files

150 tracked files. The list was read. No design file, backup, database file, key, certificate, settings file with a secret, log, downloaded tool or build output is tracked. No file was ever in the history that is not tracked today.

## Branches to push

| Branch | Commits | What it holds | When |
|---|---|---|---|
| `main` | 5 | Planning notes, the PRD and the project guide. No code, no workflows, no `CODEOWNERS` | Row 2 |
| `gsd/phase-01-core-gates` | 148, which includes those 5 | Everything | Row 5 |

## What becomes public on purpose

- All code, tests, check scripts and workflows.
- The planning folder: rulings, research, plans and summaries. Also the PRD and the project guide for Claude.
- The parish's name and that it is in the Philippines. The host company and plan.
- That another project uses the same development database server. No server or instance name.
- The sign-in, lockout and session numbers that are planned (P-01 to P-15).
- Tool versions on the owner's PC, including that its Node.js is older than the latest security release (D-54).
- Links in the research notes to other parishes' websites and to news sites.
- The owner's GitHub login: in `CODEOWNERS`, as the author name of every commit, and inside the no-reply address of every commit.
- A database password pattern in `ci.yml`, made from the run number, for a database that lives for minutes on GitHub's machine.
- There is no license file, so others may read the code but get no right to reuse it.

Not public: `design/`, `.gsd/`, the private word list, downloaded tools and local settings.

## Package for the too-new trial (Plan 14)

**None fits the plan's rule.** It asks for a version published at most 5 days ago that needs no new package. Three direct packages have one, and each would pull in a package that the lock file does not hold:

| Version | Why it does not fit |
|---|---|
| `vite` 8.4.5 | Needs `rolldown` 1.5. The lock file holds 1.3.4 |
| `@vitejs/plugin-react` 6.4.0 | Needs `@rolldown/pluginutils` 1.1.2 or newer. The lock file holds 1.1.1 |
| `oxlint` 1.99.0 | Needs 19 new platform packages of its own version |

**Closest choice, if the owner allows an older one:** `@types/react` 19.3.4.

- Published 2026-12-14 at 16:42 UTC. The last full day on which it is under 15 days old is **2026-12-28**.
- Checked: MIT, no install script, not deprecated, no OSV advisory, no advisory on its GitHub repo. It needs only `csstype`, which the lock file holds. It holds types only, no program code.
- It was not installed or added to any file.

**For the other license trial:** `graceful-fs` 4.2.12, published 2026-11-12, license BlueOak-1.0.0, no dependency, no install script, not deprecated, no OSV advisory.

**Also to settle for row 7:** Plan 14 turns npm's 15 day setting off for the one command of the too-new trial. npm may also refuse to rewrite the lock file unless `allow-remote` is off for that command, as it did in Plan 09 (D-64 covers that only after the checks pass).

## The planned GitHub settings (for row 3 and row 4)

Read from `tools/repo-settings/settings.json` and `ruleset.json`. The `--plan` option needs an `origin` address, which does not exist yet.

- Squash merges only. A merged branch is deleted.
- Secret scanning with push protection, private vulnerability reports, Dependabot alerts and security fixes.
- Only GitHub's own actions, pinned to full commits. The default token can only read and cannot approve a pull request.
- Approval is needed for every outside contributor's run.
- `main`: no deletion, no force push, pull request only, squash only, review threads resolved, no approval count. Both `gate result` and `hygiene` must pass on an up to date branch. Nobody can bypass it.

## The owner's answers

Given on 2026-12-23 (D-87 to D-91). The scans run again right before each push.

| # | Step | Answer |
|---|---|---|
| 1 | Create an empty public repo | Done. The first one had the wrong id format, so it was deleted and an empty one was made (D-93). No forced push |
| 2 | Push `main` once | Yes |
| 3 | Turn on the planned settings | Yes |
| 4 | Turn on the rule for `main` | Yes |
| 5 | Push the phase branch, open its pull request, and push to it until Phase 1 closes | Yes |
| 6 | Six trial pull requests, closed without merging | Yes |
| 7 | Name `@types/react` 19.3.4 and `graceful-fs` 4.2.12 in two trials | Yes, with npm's age and remote settings off for those two commands only |
