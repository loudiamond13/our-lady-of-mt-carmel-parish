---
phase: "2"
slug: "extra-gates"
status: verified
# threats_open counts the open threats rated high or above. They block the security step.
threats_open: 0
asvs_level: 1
created: "2026-12-26T00:14:47-06:00"
updated: "2026-12-26T18:06:12-06:00"
---

# Phase 2: Security

> The threats that the 36 plans named, and whether the code handles them. Level 1: each measure is present, not traced through every path. The first audit read commit `2b8f30a`. The second read `9e1c5ac`, after the fixes. The third read `a29a488`, after the merge.

## Result

| Threats | Closed | Open | Open and blocking |
|---|---|---|---|
| 105 | 105 | 0 | 0 |

The last one, T-02-73, is a session that merges or ticks boxes. The owner accepted that risk (D-229, D-238, R-08).

## Trust Boundaries

| Boundary | What crosses it |
|---|---|
| Pull request to GitHub's runs | Code, titles and texts, which are not trusted |
| GitHub's runs to the public | Logs and the deploy package, which anyone can read or download |
| Scan reports to the Security tab | Details of findings, which only the owner may see |
| Dependabot to the repo | New versions, which nobody has checked yet |
| GitHub's answers to the merge script | Checks, commits and texts that decide about a merge |
| PC to the public repo | Commits, which cannot be recalled |

## Threat Register

Line numbers are from `9e1c5ac` for the parts that the fixes changed, and from `2b8f30a` for the rest. Short forms: `gates/` is `tools/gates/`, `merge/` is `tools/merge/`, `wf/` is `.github/workflows/`, `rules.test` and `script.test` are the two test files in `tools/merge/`, `content.test` and "content test" are `gates/workflow-content.test.mjs`. "Proof" is `02-GITHUB-PROOF.md`.

| Threat | Category | Part | Severity | Plan was to | Status | Proof |
|---|---|---|---|---|---|---|
| T-02-01 | Tampering | `.github/dependabot.yml` | high | mitigate | closed | `dependabot.yml:9,15,24,30,39,45`. Whole file compared: `gates/project-settings.test.mjs:87` |
| T-02-02 | Elevation of privilege | Pull requests from strangers | medium | mitigate | closed | `tools/repo-settings/settings.json:69-72`, read back by `repo-settings.mjs:231-253`. Proof: `--check` ended with 0 |
| T-02-03 | Information disclosure | `LICENSE`, `README.md` | medium | mitigate | closed | `LICENSE:3` holds a username only. `tools/hooks/pre-commit:37` runs `private-details.mjs --staged`. Owner approved both texts (D-154) |
| T-02-04 | Denial of service | A test that fails by chance | medium | mitigate | closed | `ParishClockTests.cs:91-95` reads the log entry. The 20 runs under load are recorded only in `02-02-SUMMARY.md` |
| T-02-05 | Tampering | Dates in the server's zone | low | mitigate | closed | `BannedSymbols.txt:1-6,28-29`, `Directory.Build.props:15,19` |
| T-02-06 | Information disclosure | Text about the finding | high | mitigate | closed | Titles of `4af45d8`, `595daf1`, `bdd2776`, `52f504b` are generic and the bodies hold only the attribution. `02-03-PLAN.md` and `02-03-SUMMARY.md` say nothing about what was wrong |
| T-02-07 | Information disclosure | Console messages in the browser | low | mitigate | closed | `olmcp.client/test/setup.ts:8-14`, `test/console-rule.ts`, loaded by `vite.config.ts:56`. Two silent functions are left out (D-160) |
| T-02-08 | Tampering | A style file that no gate reads | low | mitigate | closed | `gates/client-layout.mjs:31,48,82-89`, `wf/ci.yml:142`. `client-layout.test.mjs:100,120,260,267` |
| T-02-09 | Elevation of privilege | `ci-mode.mjs` | high | mitigate | closed | `gates/ci-mode.mjs:10,26-31`. Tests `ci-mode.test.mjs:48,164,174` |
| T-02-10 | Spoofing | `gate-result.mjs` | high | mitigate | closed | `gates/gate-result.mjs:10-20` |
| T-02-11 | Tampering | File names in the log | medium | mitigate | closed | `gates/ci-mode.mjs:51` (count only), `git-changes.mjs:7` (argument list), `gate-result.mjs:7` (quoted) |
| T-02-12 | Tampering | Runtime packs that no gate reads | high | mitigate | closed | `gates/runtime-packs.mjs:40,164-193`. `runtime-packs.test.mjs:253,294,319,368` |
| T-02-13 | Spoofing | A range that is read wrongly | high | mitigate | closed | `gates/runtime-packs.mjs:63-88`. Both ends and unknown forms: `runtime-packs.test.mjs:70-134` |
| T-02-14 | Information disclosure | The local package path | low | mitigate | closed | `gates/runtime-packs.mjs:96-102`. `runtime-packs.test.mjs:391` |
| T-02-15 | Spoofing | A report of another page | medium | mitigate | closed | `gates/lighthouse-scores.mjs:22,34` |
| T-02-16 | Tampering | File paths in the manifest | low | mitigate | closed | `gates/size-budgets.mjs:124-129`. Test `size-budgets.test.mjs:236` |
| T-02-17 | Tampering | Migration names | high | mitigate | closed | `gates/migration-script.mjs:18,21-28,69` |
| T-02-18 | Repudiation | A database change that nobody saw | high | mitigate | closed | `gates/migration-script.mjs:121-154` (`:134-137` old migrations, `:147-151` too large fails, never cut), `wf/ci.yml:390-392` |
| T-02-19 | Information disclosure | The password of the test database | medium | mitigate | closed | `gates/apply-migrations.mjs:13,59`, test `apply-migrations.test.mjs:98-104`. The throwaway password still shows in the public log through step settings (proof, "The public log") |
| T-02-20 | Information disclosure | The deploy package | high | mitigate | closed | `gates/package-content.mjs:12-24,27-38,99-105,144-150`. `package-content.test.mjs:80,330-355` |
| T-02-21 | Information disclosure | The log of a finding | medium | mitigate | closed | `gates/package-content.mjs:145-148`. `package-content.test.mjs:396` |
| T-02-22 | Repudiation | Missing license texts | low | mitigate | closed | `gates/notices.mjs:182-192,341-346`. `notices.test.mjs:292-304` |
| T-02-23 | Tampering | An image or action that moved | high | mitigate | closed | `gates/workflow-rules.mjs:16-33,233-246,495-499`. Tests `workflow-rules.test.mjs:129,190,306` |
| T-02-24 | Elevation of privilege | Calls between workflows | high | mitigate | closed | `gates/workflow-rules.mjs:250-254,441-444,481-485`. Test `workflow-rules.test.mjs:247` |
| T-02-25 | Elevation of privilege | Webswing in the ZAP image | medium | mitigate | closed | `gates/workflow-rules.mjs:326,336-351`. `workflow-rules.test.mjs:410-470`, `content.test:949` |
| T-02-26 | Spoofing | A check with the right name from another app | high | mitigate | closed | `merge/merge-rules.mjs:13,61-70`. `rules.test:138` |
| T-02-27 | Spoofing | Someone posing as Dependabot | high | mitigate | closed | `merge/merge-rules.mjs:141,148-163`. `rules.test:618,660` |
| T-02-28 | Tampering | Ticked boxes in release notes | high | mitigate | closed | `merge/merge-rules.mjs:139,173-184`. `rules.test:595,610` |
| T-02-29 | Repudiation | An old green run | medium | mitigate | closed | `merge/merge-rules.mjs:14,72-79,117-119`. `rules.test:227,257` |
| T-02-30 | Information disclosure | The first push of this phase | high | mitigate | closed | Proof, "Push and scans": four scans over all refs ended with 0 before the one push |
| T-02-31 | Elevation of privilege | `--apply` | high | mitigate | closed | Owner's yes D-155. Proof, "Settings": `--apply` then `--check`, both 0 |
| T-02-32 | Tampering | More than the early items in the pull request | medium | mitigate | closed | The merge commit `4376176` changes exactly the six listed files (read with git) |
| T-02-33 | Elevation of privilege | Skipped jobs that count as passed | high | mitigate | closed | `wf/ci.yml:410-425` (always runs, needs every job), `gates/gate-result.mjs:10-20` |
| T-02-34 | Tampering | Event text in shell steps | high | mitigate | closed | No `${{` inside any of the 108 `run` steps. `wf/hygiene.yml:55,63-64` |
| T-02-35 | Tampering | A docs change to the pull request template | medium | mitigate | closed | `wf/hygiene.yml:61`, which has no modes |
| T-02-36 | Information disclosure | `findings.mjs` output | high | mitigate | closed | `gates/findings.mjs:19-26,253-275`. `findings.test.mjs:547-600` |
| T-02-37 | Information disclosure | ZAP results as public notes | high | mitigate | closed | `gates/findings.mjs:167,172-201`. `findings.test.mjs:650-686`. The branch does not change `LICENSE` |
| T-02-38 | Repudiation | The accepted list | medium | mitigate | closed | `gates/findings.mjs:50-81,151-163`. `findings.test.mjs:116,163,205` |
| T-02-39 | Tampering | A push between check and merge | high | mitigate | closed | `merge/merge-pull-request.mjs:283,344-350`. `script.test:517,536,638` |
| T-02-40 | Elevation of privilege | A session that merges on its own | high | mitigate | closed | `merge/merge-pull-request.mjs:229-235,330-343`. `script.test:479,587` |
| T-02-41 | Spoofing | A title that fakes output | medium | mitigate | closed | `merge/merge-pull-request.mjs:237-244,318-319`. `script.test:788-870` |
| T-02-42 | Spoofing | An answer that is only half read | high | mitigate | closed | `merge/merge-pull-request.mjs:57-180`. `script.test:297,308,425,452` |
| T-02-43 | Elevation of privilege | `--update-rule` | high | mitigate | closed | `tools/repo-settings/repo-settings.mjs:339-356,374-394,404-413`. `repo-settings.test.mjs:894,1065,1109` |
| T-02-44 | Denial of service | A required check that never reports | high | mitigate | closed | `repo-settings.mjs:363-369`. `repo-settings.test.mjs:988` |
| T-02-45 | Tampering | The rule changed by someone in between | medium | mitigate | closed | `repo-settings.mjs:415-420`. `repo-settings.test.mjs:1121` |
| T-02-46 | Repudiation | A security test that is skipped without notice | medium | mitigate | closed | Server `wf/ci.yml:96,277`, script `:138` with `gates/no-skips.mjs`, client `:158`, browser `:241`. One report step may skip by D-69 |
| T-02-47 | Spoofing | Test titles on the run page | low | mitigate | closed | `gates/client-reports.mjs:29-37` |
| T-02-48 | Information disclosure | Manifest in the shipped folder | low | mitigate | closed | `olmcp.client/vite.config.ts:52`, `gates/package-content.mjs:33` |
| T-02-49 | Tampering | A .NET runtime with a known hole | high | mitigate | closed | `wf/ci.yml:85` (job runs on full and draft), also `:380` |
| T-02-50 | Information disclosure | Connection details in a tracked file or log | medium | mitigate | closed | `olmcp.client/playwright.config.ts:24-30,55`, `OLMCP.Server.Tests/Support/TestSqlSettings.cs` (messages hold no value) |
| T-02-51 | Tampering | Browser tests that reach a real database from the PC | medium | mitigate | closed | `playwright.config.ts:35-38` |
| T-02-52 | Information disclosure | Secrets or settings in the package | high | mitigate | closed | `wf/ci.yml:394` is the step right before the upload at `:395-403`. Content test `:933` |
| T-02-53 | Tampering | A package from code that did not pass | high | mitigate | closed | `wf/ci.yml:328,396`. Content test `:929,930,935` (D-171) |
| T-02-54 | Tampering | Another package under the same name | medium | mitigate | closed | `wf/ci.yml:399,404-408` |
| T-02-55 | Denial of service | A database script that fails halfway | medium | mitigate | closed | `gates/apply-migrations.mjs:69-72`, `wf/ci.yml:226,387` |
| T-02-56 | Tampering | ZAP that changes itself at start | high | mitigate | closed | `wf/zap.yml:46-47`. `content.test:943,950` |
| T-02-57 | Information disclosure | `zap.log` and `report.json` | high | mitigate | closed | `wf/zap.yml:42-54`, `tools/with-app.mjs:167,188`. `content.test:952,955` |
| T-02-58 | Spoofing | A scan of an error page that passes | medium | mitigate | closed | `tools/with-app.mjs:99-121,185-186`. `with-app.test.mjs:133-155` |
| T-02-59 | Elevation of privilege | The container on the host network | medium | accept | closed | Accepted by the owner (D-213) |
| T-02-60 | Elevation of privilege | Wider permissions through the call | medium | mitigate | closed | `wf/ci.yml:285-288`, `wf/weekly.yml:15-18`. Content test `:939` |
| T-02-61 | Denial of service | The weekly run turned off by GitHub | low | accept | closed | Accepted by the owner (D-142) |
| T-02-SC | Tampering | npm install of lighthouse | high | mitigate | closed | Owner's yes D-133 and D-172, exact version with a hash. The fix plans changed no package and no lock file |
| T-02-62 | Tampering | A browser without its sandbox | low | accept | closed | Accepted by the owner (D-213). Limit: `tools/run-lighthouse.mjs:76`, `run-lighthouse.test.mjs:97` |
| T-02-63 | Information disclosure | Error reports sent to Google | low | mitigate | closed | `tools/run-lighthouse.mjs:83`. `run-lighthouse.test.mjs:66` |
| T-02-64 | Information disclosure | Many pushes in one plan | high | mitigate | closed | Proof, "Pushes and scans": scans and last commit ids are recorded. Four pushes went out while the private details scan ended with 1, against `02-24-PLAN.md:127`. Cause: GitHub's public support address, accepted later (D-192) |
| T-02-65 | Information disclosure | ZAP details in the first real log | high | mitigate | closed | Proof, "ZAP": logs read after the first run, only a number |
| T-02-66 | Tampering | A trial that gets merged | medium | mitigate | closed | Proof, "The six trials". The trial commits are not in this branch (read with git) |
| T-02-67 | Tampering | A changed or unpinned CodeQL action | high | mitigate | closed | `wf/codeql.yml:73,78`, `wf/zap.yml:49`, `gates/workflow-rules.mjs:23-25`, content test `:866`. The check on the day is recorded only in `02-25-SUMMARY.md` |
| T-02-68 | Elevation of privilege | `security-events: write` in the ZAP job | medium | accept | closed | Accepted by the owner (D-149). Limits: `wf/zap.yml:11-17` |
| T-02-77 | Elevation of privilege | `security-events: write` in the CodeQL job | medium | accept | closed | Accepted by the owner (D-153). Limits: `wf/codeql.yml:46-48,62,76` |
| T-02-69 | Spoofing | A skipped scan that counts as passed | high | mitigate | closed | `wf/codeql.yml:85-100` |
| T-02-70 | Information disclosure | ZAP details in the upload | high | mitigate | closed | `gates/findings.mjs:167,172-201,266`. `findings.test.mjs:686`, `content.test:969-971` |
| T-02-72 | Information disclosure | Details in reasons, commit messages or dismissal comments | high | mitigate | closed | Read on 2026-12-26: accepted list, commit messages, pull request texts and comments. No detail found. The one dismissal, on a trial, names only its ruling |
| T-02-73 | Elevation of privilege | A session that merges or ticks boxes | high | accept | closed | On Windows the merge script merges only after a left click on Merge in its window (`merge/merge-pull-request.mjs:306-322,350`, `ask-window/ask-window.ps1:79-89,147-151`), and a session may start it (D-224). Elsewhere it needs a terminal and the typed number. GitHub asks for three green checks. None of this stops a session that clicks the window with screen control, merges with `gh` or GitHub's API, or changes what the script runs. Sessions merged pull requests 8, 21, 22, 10 and 23, each on a recorded yes (D-182, D-223, D-227, D-228, D-233). The owner accepted the rest of the risk (R-08) |
| T-02-81 | Repudiation | A dismissal without a ruling | medium | mitigate | closed | `main` has no dismissed alert. The one on a trial names D-201. Each of the four entries names D-204 and matches it. This stays a check by hand |
| T-02-74 | Tampering | A bad package version through Dependabot | high | mitigate | closed | The only package change since `cde82d8` has the ruling D-226. Its age, advisories, license and files were checked twice |
| T-02-75 | Denial of service | A required check that `main` never reports | high | mitigate | closed | Built before Plan 27: `repo-settings.mjs:347-353`. `codeql result` is in `ruleset.json` |
| T-02-76 | Spoofing | Another package with the same name | medium | mitigate | closed | The package of `cde82d8` was downloaded twice, and its digest is the one GitHub shows. Phase 3 compares the digest of the package it deploys |
| T-02-71 | Information disclosure | Real ZAP findings shown to the public | high | mitigate | closed | Proof, "Signed-out view" and "An accepted CodeQL finding": the trial upload was made up, the ZAP image did not start, and the owner looked signed out. The phase branch was pushed after that (D-202) |
| T-02-78 | Elevation of privilege | A finding that gets through without the owner | high | accept | closed | Accepted by the owner (D-212): one step is enough for findings that GitHub's own check does not block. The rest needs both steps |
| T-02-79 | Information disclosure | The comment of a dismissal | medium | mitigate | closed | D-201. Proof: the comment was not visible signed out |
| T-02-80 | Tampering | Made-up entries that reach the phase branch | medium | mitigate | closed | The list held no entry at `9e1c5ac`. Since then a test holds exactly the entries of D-204 |
| T-02-83 | Tampering | An open box that GitHub shows but the merge rules miss | high | mitigate | closed | `merge/merge-rules.mjs:208-215,249-254`. `rules.test:843-854,866-883` |
| T-02-84 | Tampering | A license hidden or shown through odd comments | medium | mitigate | closed | `gates/comments.mjs:3-15`, used at `licenses.mjs:104`, `notices.mjs:132`, `runtime-packs.mjs:112`. `comments.test.mjs:12-13,22` |
| T-02-85 | Elevation of privilege | Old results that ride along in a fresh run | high | mitigate | closed | `merge/merge-rules.mjs:58-59,117-119`. `rules.test:257-296` |
| T-02-86 | Tampering | Another title or text on `main` than the owner saw | medium | mitigate | closed | `merge/merge-pull-request.mjs:255,263,285,351-357`. `script.test:536-583,875-884` |
| T-02-87 | Tampering | A page of checks that gets lost | high | mitigate | closed | `merge/merge-pull-request.mjs:137-145`. `script.test:383-398` |
| T-02-88 | Spoofing | Work of someone else that looks like Dependabot's | high | mitigate | closed | `merge/merge-rules.mjs:148-163,271-280`. `rules.test:660-693` |
| T-02-89 | Tampering | Merge rules changed on the branch that is checked out | high | mitigate | closed | `merge/merge-pull-request.mjs:47-52,199-215,224`, `merge-rules.mjs:283-293`. `script.test:889-988` |
| T-02-90 | Elevation of privilege | The exception for Phase 2 used later | high | mitigate | closed | `merge/merge-pull-request.mjs:210-214`. `script.test:934-957` |
| T-02-91 | Tampering | A setting that gets lost with `--update-rule` | medium | mitigate | closed | `tools/repo-settings/repo-settings.mjs:297-310,337`. `repo-settings.test.mjs:921-985` |
| T-02-92 | Elevation of privilege | An entry that covers more than the owner approved | high | mitigate | closed | `gates/findings.mjs:61-74,151-163`. `findings.test.mjs:205-217,294-357` |
| T-02-93 | Tampering | A clean report about another site, or of a run that broke off | high | mitigate | closed | `gates/findings.mjs:94,116-118,219-220`. `findings.test.mjs:395-409,432-460,827` |
| T-02-94 | Information disclosure | New messages in the public log | medium | mitigate | closed | `gates/findings.mjs:94-97,220,269`. `findings.test.mjs:547-600,872,898` |
| T-02-95 | Repudiation | A finding that ZAP leaves out because of a limit | high | mitigate | closed | `tools/zap-plan.yaml:14`, `wf/zap.yml:47`. `zap-plan.test.mjs:67-69`, `content.test:948` |
| T-02-96 | Tampering | A changed plan file that scans less | high | mitigate | closed | `wf/zap.yml:37`. `zap-plan.test.mjs:55-57`, `content.test:768,946-947` |
| T-02-97 | Elevation of privilege | Another program in the approved image | high | mitigate | closed | `gates/workflow-rules.mjs:325-326,347-351`. `workflow-rules.test.mjs:450-470` |
| T-02-98 | Information disclosure | Findings in the public log | medium | mitigate | closed | `wf/zap.yml:42-48`, `tools/zap-plan.yaml:10`. `content.test:952,955`, `with-app.test.mjs:378` |
| T-02-99 | Information disclosure | A private key file in the public repo | high | mitigate | closed | `.gitignore:22-33`, `gates/key-files.mjs:5-8`, `hidden-files.mjs:56-59`, `tools/hooks/pre-commit:27`, `wf/hygiene.yml:38`. `key-files.test.mjs:15,43`, `hidden-files.test.mjs:150,174`. The ignore list has small letters only. The hook and CI take any letter case |
| T-02-100 | Information disclosure | A key, a backup or a source map in the deploy package | high | mitigate | closed | `gates/package-content.mjs:27-41,57-58,66-72`, run at `wf/ci.yml:394`. `package-content.test.mjs:221-235,248,261` |
| T-02-101 | Tampering | A runtime pack that no check looks at | medium | mitigate | closed | `gates/runtime-packs.mjs:51-53`. `runtime-packs.test.mjs:74,78` |
| T-02-102 | Denial of service | An app that is left running on port 7218 | medium | mitigate | closed | `tools/with-app.mjs:17,145-149,193-208`, `tools/run-lighthouse.mjs:13,29-40`. `with-app.test.mjs:216-335,401`, `run-lighthouse.test.mjs:239-300` |
| T-02-103 | Spoofing | Another program that takes the port during a slow step | medium | mitigate | closed | `tools/with-app.mjs:179-181`. `with-app.test.mjs:98-116` |
| T-02-104 | Information disclosure | Error text of the database in the log | medium | mitigate | closed | `OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs:38,66-67`. `OLMCP.Server.Tests/Health/HealthTests.cs:123-161` |
| T-02-105 | Repudiation | A client fault that no test shows | medium | mitigate | closed | `olmcp.client/test/setup.ts:6-17`, `console-rule.ts`. `setup.test.ts:5-23`, `console-rule.test.ts:71-100`. The last part, after all tests of a file, was tried by hand once and has no test |

## Accepted Risks Log

| Risk | Threat | Why | Accepted by | Date |
|---|---|---|---|---|
| R-01 | T-02-59 | ZAP uses the network of GitHub's throwaway machine | Owner (D-213) | 2026-12-25 |
| R-02 | T-02-61 | GitHub can turn off a weekly run in a quiet repo. The checklist asks to look at it | Owner (D-142) | 2026-12-24 |
| R-03 | T-02-62 | The Lighthouse browser runs without its sandbox on that machine | Owner (D-213) | 2026-12-25 |
| R-04 | T-02-68 | The ZAP job may write security findings | Owner (D-149) | 2026-12-24 |
| R-05 | T-02-77 | The CodeQL job may write security findings | Owner (D-153) | 2026-12-24 |
| R-06 | T-02-78 | One step is enough for accepted findings that GitHub's own check does not block | Owner (D-212) | 2026-12-25 |
| R-07 | none | New package code in a Dependabot run could change or hide security findings | Owner (D-213) | 2026-12-25 |
| R-08 | T-02-73 | A session can merge without the owner's click: with GitHub's own command (the owner's Claude settings ask first), through GitHub's raw API, by clicking the merge window with screen control, or by changing what the merge script runs. GitHub shows each such merge as the owner's. The window stops accidents and unattended runs, not a program that means to merge. The rule script has the same limit: its compare with `main` finds an old checkout and changed files, but not a branch that changes the compare itself | Owner (D-229, D-238) | 2026-12-26 |

## Security Audit Trail

| Date | Commit | Threats | Closed | Open | Run by |
|---|---|---|---|---|---|
| 2026-12-25 | `2b8f30a` | 82 | 74 | 8 | gsd-security-auditor |
| 2026-12-25 | `9e1c5ac` | 23 new, 28 checked again | 51 | 0 | gsd-security-auditor |
| 2026-12-26 | `a29a488` | 5 checked again | 4 | 1 | gsd-security-auditor |
| 2026-12-26 | `6bf733b` | 1 decided | 1 | 0 | Owner (D-229), no new audit |
| 2026-12-26 | `f6338d5` | 1 checked again | 1 | 0 | Two reviews of the merge window, then the owner (D-238) |

## Sign-Off

- [x] All threats have a disposition
- [x] Accepted risks are in the log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in the frontmatter

**Approval:** 2026-12-26, after the owner accepted the last risk (D-229, D-238)
