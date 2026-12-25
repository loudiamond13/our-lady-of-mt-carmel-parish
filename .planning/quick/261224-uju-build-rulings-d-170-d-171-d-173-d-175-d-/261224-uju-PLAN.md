---
phase: quick-261224-uju
plan: "01"
type: execute
wave: 1
depends_on: []
files_modified:
  - tools/gates/workflow-rules.test.mjs
  - tools/gates/workflow-rules.mjs
  - tools/gates/workflow-content.test.mjs
  - .github/workflows/ci.yml
  - tools/with-app.test.mjs
  - tools/with-app.mjs
  - tools/gates/findings.test.mjs
  - tools/gates/findings.mjs
  - tools/merge/merge-rules.test.mjs
  - tools/merge/merge-rules.mjs
  - tools/gates/no-skips.test.mjs
  - tools/gates/no-skips.mjs
  - tools/gates/notices.test.mjs
  - tools/gates/notices.mjs
  - tools/gates/license-texts/es-module-shims.txt
autonomous: true
requirements: [CI-02, CI-03, CI-10, GATE-03]
created: "2026-12-24T22:34:00-06:00"
updated: "2026-12-24T22:34:00-06:00"
estimate:
  tokens: 60000
  raw_tokens: 60000
  tasks: 7
  confidence: low
must_haves:
  truths:
    - "D-170: the notices file names Rolldown with its installed version, and es-module-shims with its own published license text."
    - "D-170: a test fails when the locked Rolldown is another version than the one whose helper was read."
    - "D-171: the package is uploaded only by a push to main, and a test refuses each weaker condition."
    - "D-173: with-app ends with 70 when the app ended before the command did, whatever the code of the command was."
    - "D-175: an entrypoint or a command on a job container or a service is a finding."
    - "D-176: every line break in the options of a container is a finding, and a | block always is one."
    - "D-179: a ZAP report with a site without a name ends with 2."
    - "D-180: an open checklist box behind a lone carriage return stops the merge."
    - "D-181: a script test file that did not come to its end fails the run and is named, and no good file of the repo is named."
  artifacts:
    - path: tools/gates/workflow-rules.mjs
      provides: "The container rules for entrypoint, command and line breaks"
    - path: .github/workflows/ci.yml
      provides: "The upload condition with the branch"
    - path: tools/with-app.mjs
      provides: "Exit code 70 when the app ended first"
    - path: tools/gates/findings.mjs
      provides: "The refusal of a site without a name"
    - path: tools/merge/merge-rules.mjs
      provides: "The search for open boxes behind a lone carriage return"
    - path: tools/gates/no-skips.mjs
      provides: "The names of test files that did not come to their end"
    - path: tools/gates/notices.mjs
      provides: "Rolldown in the fixed list, and the kept notice of es-module-shims"
    - path: tools/gates/license-texts/es-module-shims.txt
      provides: "The LICENSE of the published package es-module-shims 0.12.2"
  key_links:
    - from: tools/gates/workflow-content.test.mjs
      to: .github/workflows/ci.yml
      via: "the list of expected steps, with the exact condition"
    - from: .github/workflows/zap.yml
      to: tools/with-app.mjs
      via: "the exit code that findings.mjs gets: it refuses every code of 3 or more"
    - from: tools/gates/notices.mjs
      to: tools/gates/license-texts/es-module-shims.txt
      via: "a path below the project root"
    - from: tools/gates/notices.test.mjs
      to: olmcp.client/package-lock.json
      via: "the locked version of rolldown"
    - from: .github/workflows/ci.yml
      to: tools/gates/no-skips.mjs
      via: "the second reporter of the script tests"
---

<objective>
Build the rulings D-170, D-171, D-173, D-175, D-176, D-179, D-180 and D-181.

Purpose: the checks miss less, the package names all the work of others that the owner ruled on, and only `main` can hand out a package.
Output: seven small changes, each with its tests, and one kept license text. No package, no migration, no app code, nothing pushed.
</objective>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@tools/gates/workflow-rules.mjs
@tools/with-app.mjs
@tools/gates/findings.mjs
@tools/merge/merge-rules.mjs
@tools/gates/no-skips.mjs
@tools/gates/notices.mjs
@.github/workflows/ci.yml

D-174 and D-178 keep things as they are, so they need no work. D-177 belongs to plan 02-25.

**How `with-app.mjs` ends (D-173).** The ruling asks for 70 when the app ends first. The rest follows from the code of today:

| What happened | Code |
|---|---|
| The app is still up when the command ends | The code of the command, 0 or not, as today |
| The app ended while the command ran, and the command ended with 0 | 70, was 0 |
| The app ended while the command ran, and the command failed | 70, was the code of the command. The message shows that code |
| The command failed first, while the app was up | The code of the command, as today |
| The app or the command could not start | 70, as today |

The command is not cut short. It runs to its own end, and then the script ends with 70.

Checked while planning, on 2026-12-24, all of it in a scratch copy of commit `221cd5d`. The 15 files of this plan did not change between that commit and `10e5d37`.

- **All drafts together:** the seven test files and the other merge tests gave 458 of 458 passed.
- **D-175 and D-176.** `workflow-rules.mjs` still ends with 0 on the four workflows of the repo. The old and the new gate were compared on 30,000 random `options` settings, on a base that both accept. None was looser, 9,362 were refused only by the new one, and 6,290 passed both. On 30,000 random `run` blocks the new reader never found less. In 3 it found one more: a break that YAML keeps and the old reader missed. `docker run --entrypoint` and a `docker://` step are refused already.
- **D-171.** `ci.yml` starts on a push to `main` only, so this is a second wall. `weekly.yml` calls it on a schedule, and nothing is uploaded there today either.
- **D-173.** With real processes the app ended 300, 50 and 10 ms before the command, 8 times each: always 70. When both ended in the same moment, 6 of 8 gave 70. In the other 2 the app was still up when the command ended.
- **D-179.** The report template of ZAP writes `@name` for every site, so a real report is not refused.
- **D-180.** On 400,000 random texts the new check was never looser, and stricter 5,140 times. Each of those had a carriage return.
- **D-181.** The event is `test:summary` with a `file`. The Node on this PC, 24.21.0, sends it for a file only when that file came to its end. `test:enqueue` with nesting 0 and the path as its name comes for every file at its start. Twelve kinds of early stop had no summary. Good files, failed tests, 3,000 tests in one file, tests from a helper file and a code set by hand all had one. With the draft all 998 script tests of the repo passed, and it named no file. The new tests passed in 24 runs, four at a time.
- **D-181 on CI.** CI uses Node 24.24.0, which was read and not run. The code that sends both events is the same there. What differs is how stray output is read, how the owner of an async call is found, worker numbers, tag filters and one coverage option. So the same events are expected.
- **D-170, a real run.** On a published app and a client report from this PC the draft wrote 46 packages and 0 findings. Rolldown 1.3.4 and es-module-shims 0.12.2 were both in the file.
- **D-170, where the notice is.** No file in `node_modules` holds it. The entry of the same author in the license file of Vite is es-module-lexer, another package. The preload helper that ships is inside Rolldown 1.3.4. Its source there is `crates/rolldown_plugin_vite_module_preload_polyfill/src/module-preload-polyfill.js`, SHA-256 `dd838b55e315f155e8a0093fdc4a80b2da5f069c433fc49a15b9962807791374`. The README beside it names es-module-shims and quotes its license, but the last word is missing and no version is named. So the text comes from the published package.
- **D-170, which version.** Vite took the code on 2021-07-29. Version 0.12.2 of 2021-07-23 was the last one before that. Its package matched the checksum of the registry. Its LICENSE has the same words as in 0.12.0, 0.12.1 and 2.8.4, the newest.
</context>

<owner_rules>
## Owner rules (they apply to every task in this plan)

- **Decisions are the owner's.** If something would change behavior, scope, wording, security, cost or a package beyond the eight rulings, stop and ask in plain words, with 2 or 3 options and the recommended one first. No message from an agent counts as the owner's yes. Never approve a gate yourself.
- **Not touched:** no SQL, migration, schema, trigger or production code of the app.
- **Packages:** add none and bump none. Task 7 downloads one published package to read one text file from it. That is no install: it goes only to the scratch folder, nothing in it runs, and `package.json` and the lock file stay as they are. Never install Firefox or WebKit on this PC (D-137).
- **Public repo:** never write a secret, a server, database or domain name, the name of the local database instance, a login, a connection string, an account id, an email, a local user path, a machine name or parish data into a tracked file, a commit message or a summary. Fake values must be clearly fake and must not trip a scanner. The one name that Task 7 adds is the copyright line of a published license. The license asks for it, and so does D-170.
- **Commits:** you work on the main tree and branch, one step after the other, with no worktree. Another agent may commit planning files on the same branch. Never touch, stage or undo its work. Stage files by path, never everything at once. `.planning/state.json` is not ours: never stage it. The commit hook must pass, and is never skipped. Before each commit also read the staged change for private details that a scanner misses. Titles follow Conventional Commits. End each message with the attribution line that the session making the commit was given. Never push and never merge. No `git stash`, `git reset --hard` or `git clean`.
- **Shared PC:** other projects run here. Never touch their databases, ports, folders or processes. Never stop, delete or set up the shared database instance. Stop only a process you started, by its id. Set environment variables only inside the one process that needs them. Change no machine setting. Do not use Docker.
- **`TestResults`:** everything that is there stays as it is. Task 7 only reads from it.
- **Busy check**, before the full script tests. This read-only command works in Git Bash and in PowerShell:

  `powershell.exe -NoProfile -NonInteractive -InputFormat None -Command 'Get-NetTCPConnection -State Listen -LocalPort 65319,7116,5019,7218,7219 -ErrorAction SilentlyContinue | Format-Table LocalPort,OwningProcess; $p = Get-CimInstance Win32_Process; $p | Where-Object Name -in dotnet.exe,testhost.exe,vstest.console.exe,MSBuild.exe,node.exe | Format-List ProcessId,CreationDate,CommandLine; $p | Where-Object Name -like *Tests.exe | Format-List ProcessId,CreationDate,CommandLine'`

  Busy means that a listed port has a listener you did not start, or that a listed process you did not start is running a test, build, publish, restore, Vitest, Playwright, `npm ci` or `npm install`. Idle build servers and the node helpers of Visual Studio do not count. If it is busy, wait a few minutes and check again. After about 30 minutes, park the step and tell the owner. The command lines hold local paths: never copy them into a file or a commit.
- **Commands:** never run one that waits for typed input. Leave nothing running in the background. Scratch files go to the scratch folder of the session, never into the repo.
- **Quality:** a failing test first, in its own commit, then the code. Zero warnings. Run the checks and quote the result before saying done. Run a failing test again alone before calling it flaky, and record the flake. No gate is loosened.
- **Code:** comments are short and carry no history. No long dashes in code, comments or messages. The gates import nothing from `node_modules`, because CI runs their tests before `npm ci`.
- **Markdown:** every markdown file carries created and updated times with offset (ISO 8601), taken from the clock. On an edit, change only the updated one.
</owner_rules>

<tasks>

Before Task 1: check that the branch is `gsd/phase-02-extra-gates`, and note the commit it is on. That is the start commit of this plan. Each task ends with two commits: first the tests, which must fail for the reason named, then the code. Run the red tests before each test commit and quote the count.

<task type="auto" tdd="true">
  <name>Task 1: The workflow gate refuses other programs and line breaks on containers (D-175, D-176)</name>
  <files>tools/gates/workflow-rules.test.mjs, tools/gates/workflow-rules.mjs</files>
  <read_first>
    - tools/gates/workflow-rules.mjs: `fold`, `blockText` inside `parse`, the part from `optionValue` to `containersOf`, and the loop over `containersOf` in `checkWorkflow`
    - tools/gates/workflow-rules.test.mjs: from `onContainers` to the end of the D-162 tests
  </read_first>
  <behavior>
    - The five health checks pass in one line and in a `>-` block, also with a comment behind `>-` and with a blank line behind the block.
    - `options` as `|`, `|-`, `|+`, `>` or `>+` block is a D-176 finding, also with only one line of text.
    - In a `>-` block these are D-176 findings: a blank line in the middle, a blank first line, a deeper line, a deeper blank last line and a break inside quotes. An option that is not allowed beside such a break gives the same one finding.
    - `entrypoint` or `command` on a job container or a service is a D-175 finding, in any letter case and with any value: a text, an empty text, nothing, a list in one line, a list below, a block or a variable.
    - A variable in `env` with the name `ENTRYPOINT` or `command` passes.
    - Every broken setting gives exactly one finding, with the job, the line and its ruling in brackets at the end.
    - An option with a no-break space between two words stays a D-162 finding.
  </behavior>
  <action>
    Red, in the test file. Give the helper `refusedSetting` a second parameter for the ruling, `D-162` when it is left out. It now expects exactly one finding for each place, which starts its rule with the job "server" and ends with that ruling in brackets. Rename the test about "every form" to say one line and a `>-` block, and take its `|` case out. Add one test for D-176 and one for D-175 with the cases above. Replace the test about a line break that does not split words by one for the no-break space. Its other cases are line breaks, which D-176 now covers. Add both keys to the tests about the letter case, about variables, and about the job and the line. Expected with the old code: 4 of 60 fail, namely the D-176 test, the D-175 test, the letter case and the line. Commit as `test(261224-uju): expect no other program and no line break on containers`.

    Green, in the gate:
    1. Per D-176, remove `healthChecksOnly` with its second reading, and take the line break out of the character groups of `optionValue`, `healthOption` and `healthOptions`. Spaces and tabs may stand at the end.
    2. Give the node of a block its `style`, the first two characters behind the key. Add a small function `oneLine`: a block must be `>-`, and the text may hold no line break. A `|` block and a block without `-` always end with a break or are refused by the ruling, so the style alone decides there.
    3. Two breaks were not seen by the reader. In `fold`, keep the breaks of empty lines before the first text. In `blockText`, keep the spaces of a blank line that go past the start of the text, because YAML then keeps the break before them.
    4. Make `containerSettings` a list of key, test and rule text. The rule text ends with its ruling. `options` stands twice: first `oneLine` with D-176, then the health checks with D-162. `ports` and `volumes` stay D-162. `entrypoint` and `command` are never allowed, D-175. `checkWorkflow` reports the first rule of the list that a key breaks, so there is one finding for each key.
    5. Name the new rule in the header comment. Keep every comment short.

    Commit as `feat(261224-uju): refuse other programs and line breaks on containers`.
  </action>
  <verify>
    <automated>node --test tools/gates/workflow-rules.test.mjs tools/gates/workflow-content.test.mjs && node tools/gates/workflow-rules.mjs</automated>
    <fails_when>The exit code is not 0, `workflow-rules.test.mjs` does not show 60 passed (58 today), or the gate names anything in the workflows of the repo.</fails_when>
  </verify>
  <done>Both new keys and every line break are findings in each place where a container can stand. The second reading of `healthChecksOnly` is gone. The workflows of the repo pass unchanged.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The package is uploaded only from main (D-171)</name>
  <files>tools/gates/workflow-content.test.mjs, .github/workflows/ci.yml</files>
  <read_first>
    - .github/workflows/ci.yml: the job `package`, its last three steps
    - tools/gates/workflow-content.test.mjs: the expected steps of `package`, and the table with the rows about a package
  </read_first>
  <behavior>
    - The upload step runs only when the event is a push and the ref is `refs/heads/main`. So does the step that prints the digest, because there is no digest without an upload.
    - A workflow without the condition, without the branch, without the event, or with "or" in place of "and" is refused by the content test.
  </behavior>
  <action>
    Red, in the content test: change the expected condition of both steps to `github.event_name == 'push' && github.ref == 'refs/heads/main'`. Let the row "a package upload without its condition" take out the whole condition line above the upload action, whatever it says. Add three rows: an upload from any branch, on any event, and from `main` or by a push. Expected: 4 of 81 fail, the test of the expected steps and the three new rows. Commit as `test(261224-uju): expect a package upload only from main`.

    Green, in `ci.yml`: change the condition of both steps. Change nothing else there. Commit as `ci(261224-uju): upload the package only from main`.
  </action>
  <verify>
    <automated>node --test tools/gates/workflow-content.test.mjs && node tools/gates/workflow-rules.mjs</automated>
    <fails_when>The exit code is not 0, the test does not show 81 passed (78 today), or `git show <hash of the second commit> -- .github/workflows/ci.yml` shows more than the two changed lines.</fails_when>
  </verify>
  <done>Both steps have the new condition, the content test holds it word for word, and three weaker forms are refused.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: A scan of a stopped app ends with 70 (D-173)</name>
  <files>tools/with-app.test.mjs, tools/with-app.mjs</files>
  <read_first>
    - tools/with-app.mjs: the header, `startApp`, `stop` and `run`
    - tools/with-app.test.mjs: `fakes`, `runBeside` and the tests that use them
  </read_first>
  <behavior>
    - The app ends while the command runs: 70 when the command ended with 0, with 1 and with 3. The one message says that the app ended before the command did, and names the code of the command.
    - The end of the app that Node reports in the next turn, just after the end of the command, counts too: 70.
    - A real app process that ends while a real command runs: 70.
    - A command that fails while the app is up keeps its own code. A command that cannot start stays 70. All 24 older tests stay as they are.
  </behavior>
  <action>
    Red, in the test file. Give `fakes` an option `endsDuring`, a function that gets the end of the app and is called while the command runs. Add one test for each of the codes 0, 1 and 3, and one in which the app ends with `setImmediate`. Give `runBeside` a second parameter for the source of `startApp`, with the stand-in of today when it is left out. Add one test with a real app: a small Node process that ends at once, and a command that waits until that process id is gone and then ends with 0. Expected: 5 of 29 fail. Commit as `test(261224-uju): expect 70 when the app ends before the command`.

    Green, in `run`: keep the code of the command. Then ask whether `app.done` is settled, and give Node one more turn with `setImmediate` from `node:timers/promises`, so that an exit that is already waiting is seen. If the app has ended, refuse with 70 and the message above. If not, return the code of the command. Name both cases of 70 in the header comment. Do not stop the command early: see the open questions. Commit as `feat(261224-uju): end with 70 when the app ends before the command`.
  </action>
  <verify>
    <automated>node --test tools/with-app.test.mjs</automated>
    <fails_when>The exit code is not 0, or the test does not show 29 passed (24 today).</fails_when>
  </verify>
  <done>An app that is gone at the end of the command gives 70, whatever the command said. The ZAP job then fails, because `findings.mjs` refuses every code of 3 or more. The Lighthouse job fails with the code itself.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 4: A ZAP report with a site without a name ends with 2 (D-179)</name>
  <files>tools/gates/findings.test.mjs, tools/gates/findings.mjs</files>
  <read_first>
    - tools/gates/findings.mjs: `filled` and `zapFindings`
    - tools/gates/findings.test.mjs: `site`, `zapReport`, `judgeZap`, `judgeSarif`, `assertUndecided`, and the tests about a site
  </read_first>
  <behavior>
    - A site whose `@name` is missing, null, empty, only blanks, a number, an object or a list ends with 2. This holds with and without alerts, behind a good site, and for each of the ZAP codes 0, 1 and 2.
    - The message is `the ZAP report has a site without a name`, and it quotes nothing from the report.
    - No SARIF file is written.
    - A site with a name and no list of alerts still ends with 2.
  </behavior>
  <action>
    Red, in the test file: add one test with the cases above. Give the sites of the test about one rule on one path a `@name`. In the list of unknown shapes, give the site with a wrong `alerts` a `@name`, and add one with a name and no `alerts`, so that both still test the alerts. Expected: 1 of 41 fails. Commit as `test(261224-uju): expect a name for each site of a ZAP report`.

    Green, in `zapFindings`: check the name first, with `filled`, before the alerts of the site. Commit as `feat(261224-uju): refuse a ZAP report with a site without a name`.
  </action>
  <verify>
    <automated>node --test tools/gates/findings.test.mjs</automated>
    <fails_when>The exit code is not 0, or the test does not show 41 passed (40 today).</fails_when>
  </verify>
  <done>No ZAP report with a nameless site can be judged as clean or as accepted.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 5: The merge check finds an open box behind a lone carriage return (D-180)</name>
  <files>tools/merge/merge-rules.test.mjs, tools/merge/merge-rules.mjs</files>
  <read_first>
    - tools/merge/merge-rules.mjs: `openBox`, `withoutComments` and `readLines`
    - tools/merge/merge-rules.test.mjs: the helpers `read`, `below`, `openBox`, `extra`, `person` and `ticked`, and the test about an open box in code, in HTML or behind comment marks
  </read_first>
  <behavior>
    - Below the ticks, an open box behind a lone carriage return is refused: behind text, at the start, with text behind it, two of them, nested and quoted, behind two carriage returns, before a normal line end, behind a comment, behind a comment end and between comment marks.
    - A mark and its box with a carriage return between them stay refused, as today.
    - A lone carriage return passes in text, before a ticked box and at the end.
    - The short list for Dependabot does not change.
  </behavior>
  <action>
    Red: add one test with twelve refused cases and one with three that pass. The second passes already today and guards against a check that is too strict. Expected: 1 of 46 fails. Commit as `test(261224-uju): expect open boxes behind a lone carriage return`.

    Green, in `readLines`: move the two lines of the last loop, which read the text behind a comment end, into a small function. Split each line there at the carriage return and read every part with it. When no part holds an open box, read the whole line as today, so nothing that is found today is lost. Commit as `feat(261224-uju): find open boxes behind a lone carriage return`.
  </action>
  <verify>
    <automated>node --test "tools/merge/*.test.mjs"</automated>
    <fails_when>The exit code is not 0, or `merge-rules.test.mjs` run alone does not show 46 passed (44 today).</fails_when>
  </verify>
  <done>GitHub shows such a box as open, and the merge check now does too. Nothing that was refused before passes.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 6: A script test file that stops early is named (D-181)</name>
  <files>tools/gates/no-skips.test.mjs, tools/gates/no-skips.mjs</files>
  <read_first>
    - tools/gates/no-skips.mjs: all of it
    - tools/gates/no-skips.test.mjs: all of it
  </read_first>
  <behavior>
    - After one good test, a file that stops with code 0 ends the run with 1 and `did not come to its end: "<file>"`. This holds for a stop in a later test, in the last test, in a group and in a hook behind the last test, and for a stop with another code. Each case runs alone and beside a good file.
    - Each such file is named, sorted, from the current folder and with `/`.
    - A file that cannot be loaded, beside a good one, is named the same way.
    - A file that ends with a code set by hand came to its end, and is not named.
    - A file in which no test ran keeps its line of today and gets no second one. All 23 older tests stay as they are.
  </behavior>
  <action>
    Red, in the test file: add the cases above. A sample stops with `process.exit` about 200 ms into its test, so that the result of the test before has left the file. When a file stops at once its results are lost, and then the line `no test ran in` is the right one. Import `after` in the samples. Expected: 7 of 31 fail. The one about the code set by hand passes already. Commit as `test(261224-uju): expect test files that stop early to be named`.

    Green, in the reporter: keep the file of each `test:enqueue` event that stands for a whole file, by the check `isWholeFile` that is there. Keep the file of each `test:summary` that names one. At the end, set the exit code to 1 and name each file that started, has no summary and was not named already as a file with no test. Say this in the header comment. Commit as `feat(261224-uju): name test files that did not come to their end`.

    Then do the busy check and run the full script tests, the first command under verification below. This proves that no good file is named.
  </action>
  <verify>
    <automated>node --test tools/gates/no-skips.test.mjs</automated>
    <fails_when>The exit code is not 0, the test does not show 31 passed (23 today), or the full script tests write anything to stderr.</fails_when>
  </verify>
  <done>A test file that stops early can no longer look like a pass, and every script test file of the repo is still taken as complete.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 7: The notices name Rolldown and es-module-shims (D-170)</name>
  <files>tools/gates/notices.test.mjs, tools/gates/notices.mjs, tools/gates/license-texts/es-module-shims.txt</files>
  <precondition>`olmcp.client/package-lock.json` still locks `node_modules/rolldown` at 1.3.4. If it is another version, stop: the helper must be read again first.</precondition>
  <read_first>
    - tools/gates/notices.mjs: `shippedTools`, `textFrom`, `mitWording`, `toolNotice` and `run`
    - tools/gates/notices.test.mjs: `installed`, `sample`, the test about the standard texts, the table that ends with 2, and the tests about the fixed list
  </read_first>
  <behavior>
    - The fixed list is Tailwind CSS, Vite and Rolldown. Rolldown shows with its installed version and text.
    - The notices file has its own part for es-module-shims 0.12.2 with the kept text.
    - A missing kept text ends with 2, and no notices file is left.
    - The kept text, read without carriage returns, has the SHA-256 `13dc18f97f767475f7ad48fdd12a2e45be30fb309c604730f406f625cf7d8f7f`.
    - Every `rolldown` in `olmcp.client/package-lock.json` has the version that the script notes for the helper. Any other version fails the test, and the message says what to do. The lock file is there before `npm ci`, so this runs in every script test run.
  </behavior>
  <action>
    First get the text, read-only. In a new empty folder in the scratch folder of the session, download `https://registry.npmjs.org/es-module-shims/-/es-module-shims-0.12.2.tgz` with `curl`. Its SHA-512 in base64 must be `7t2gA8uj6ER+11GNKxKIkujmhtAZ2tN3ufqMjYYRkfRh7Gw7ZXc9k0JwEhmJNMV0EEe4Ul/7dUT8Rz1pLDuTDA==`, the value that the registry gives. Read only the member `package/LICENSE` from it, with `tar -xzOf`, and take out the carriage returns. The result must have the SHA-256 above. If either one differs, stop and report it. Do not install it, unpack nothing else and run nothing from it.

    Red, in the test file. Add a `rolldown` to the installed packages of the sample, with its own fake version and words. Let `sample` also write a short fake text to `tools/gates/license-texts/es-module-shims.txt` below its own root. The real text would hold the MIT words, and older tests look for those. Change the test of the fixed list to three names. The two older counts of packages go from 5 to 7 and from 6 to 8. Extend the test about the installed version and text with Rolldown. Add the row for a missing kept text to the table that ends with 2, and one test each for the part in the file, the SHA-256 and the locked version. Expected: 8 of 67 fail. Commit as `test(261224-uju): expect the notices of Rolldown and es-module-shims`.

    Green. Add the text file. In `notices.mjs` add `rolldown` to `shippedTools`. Add an exported `shims` with the name, the version 0.12.2 and the Rolldown version 1.3.4 whose helper was read. A short comment names the helper file and says to read it again before that version is changed. Add the notice to the list in `run`, with the text read from below the project root by `textFrom`. Name the kept notice in the header comment. Commit as `feat(261224-uju): name Rolldown and es-module-shims in the notices`.

    Then a real run, when `TestResults/package/app` and `TestResults/client-report/licenses.json` are there. Give the script those two and an output file in the scratch folder. Expected: exit code 0 and `46 packages, 0 findings`, with one part for each of the two names. If the folders are not there, say so in the summary and build nothing for it.

    Note in the summary: the address, the version, both checksums, and what to do when Vite brings another Rolldown. That is: read the helper file and the README beside it in Rolldown's source at the new version, and compare the SHA-256 of the helper with the one in the context above. When it is the same, change only the version. When it is not, check first whether the notice still fits.
  </action>
  <verify>
    <automated>node --test tools/gates/notices.test.mjs && node tools/gates/licenses.mjs</automated>
    <fails_when>The exit code is not 0, the test does not show 67 passed (63 today), or `git status --short` shows a change in `olmcp.client`.</fails_when>
  </verify>
  <done>Both names are in the notices file with their whole license text, the kept text is the published one, and a new Rolldown version stops the script tests until someone has looked at the helper.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Pull request to workflow | Anyone who can change a workflow file can try to start another program on a CI machine |
| CI to the package | What is uploaded can be deployed later |
| Text of a pull request to the merge check | A person or a bot writes it |
| Reports of other programs to the gates | ZAP and Node write what the gates judge |
| npm registry to the repo | One text comes from the network |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-uju-01 | Elevation of privilege | Another program in an approved image | high | mitigate | `entrypoint` and `command` are refused in every form and letter case (Task 1) |
| T-uju-02 | Tampering | Options that GitHub's runner splits in another way than the gate | high | mitigate | No line break may stand there, and the reader keeps two breaks it missed (Task 1) |
| T-uju-03 | Tampering | A package from another branch | high | mitigate | The condition checks the event and the branch, and the content test holds it (Task 2) |
| T-uju-04 | Repudiation | A clean scan of an app that was gone | medium | mitigate | Exit code 70, which the findings check refuses (Task 3) |
| T-uju-05 | Repudiation | A ZAP report that does not say what was scanned | medium | mitigate | A site without a name ends with 2 (Task 4) |
| T-uju-06 | Spoofing | An open box that the merge check does not see | medium | mitigate | Each part behind a carriage return is read (Task 5) |
| T-uju-07 | Repudiation | Lost tests that look like a pass | high | mitigate | A file without its own summary fails and is named (Task 6) |
| T-uju-08 | Denial of service | A good test file that is named by mistake | medium | mitigate | A full run of all script tests names none (Task 6) |
| T-uju-09 | Tampering | A changed text from the network | low | mitigate | Two checksums, one held by a test, and nothing of the download runs (Task 7) |
| T-uju-10 | Repudiation | Work of others that ships without its notice | medium | mitigate | Two more notices, and a test on the Rolldown version (Task 7). esbuild is an open question |
| T-uju-SC | Tampering | Package installs | high | accept | This plan installs nothing and changes no version |
</threat_model>

## Open questions for the owner (not decided here, and none stops this plan)

**1. Name esbuild in the notices too?** Can wait until the first package upload, before plan 02-27. The script that ships starts with one short line that Rolldown adds. esbuild (MIT) has a helper with the same name and almost the same words, so the line very likely comes from there. D-170 names only Rolldown and es-module-shims.
- **A (recommended):** name esbuild too. Its notice is already in the `THIRD-PARTY-LICENSE` file of the installed Rolldown, so no download is needed. Then everything we know of is named.
- **B:** leave it out. It is one line, and Rolldown's own notice stands in the file.

**2. Which version shows for es-module-shims?** Can wait until the same upload. Neither Vite nor Rolldown says which version the code came from.
- **A (recommended, built here):** 0.12.2, the last version before Vite took the code. The kept text comes from that package.
- **B:** no version, but the words "part of rolldown 1.3.4". This claims nothing that nobody wrote down. It needs a small change in how the file prints a name.

**3. What happens when Vite brings another Rolldown?** Can wait until the first update of Vite. A Dependabot pull request for Vite then fails until someone has looked.
- **A (recommended, built here):** the test stops every new Rolldown version until the helper was read again. The price is a few minutes for each update of Vite, and one more commit on that pull request.
- **B:** compare only the helper itself. Then only a changed helper stops the update. It needs a check that searches the large program file of Rolldown after `npm ci`.
- **C:** no check. Then the notice can become wrong unseen.

**4. Should the scan stop at once when the app ends?** Can wait.
- **A (recommended, built here):** no. The scan runs to its own end, and then the job fails with 70. The price is a few minutes of CI in a rare case.
- **B:** yes, stop the command right away. This saves the minutes, but stopping a Docker scan safely needs more code.

## Limits to name in the summary

- **Workflow gate:** a `|` block is refused also when it has one line without a break behind it. That is the stricter side, as D-176 says it. The gate reads the subset of YAML that it knows, as before.
- **Upload:** proven only by the text of the workflow. The first real upload and the condition on GitHub are seen in plan 02-27. `actionlint` and `zizmor` are not on this PC.
- **with-app:** an app that hangs but does not end is not seen. An app that ends in the same moment as the command can count as up until the end. Proven on Windows. Linux is first seen in plan 02-24.
- **ZAP:** a name must be there, but it is not compared with the address that was scanned.
- **Script tests:** a file that stops so early that all its results are lost gets the line `no test ran in`, not the new one. Both fail and name the file. A file that never ends is not covered: the run then hangs until the time limit of the job. Proven with Node 24.21.0. Node 24.24.0 on CI is first seen in plan 02-24.
- **Notices:** the real run uses a build that was on this PC. The file in the package is first built on GitHub. The version test looks at the version of Rolldown, not at the helper itself.

<verification>
Run from the repo root, after a busy check, and quote the results:

- All script tests, with the same skip check as CI: `node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr "tools/**/*.test.mjs"` ends with 0, and nothing is on stderr. There were 998 tests at `10e5d37`. This plan adds 25, so expect 1,023 when no other plan added any.
- `node tools/gates/workflow-rules.mjs` ends with 0.
- `node tools/gates/licenses.mjs` ends with 0.
- `git diff --name-only` from the start commit to HEAD names the 15 files of this plan. Files that another agent committed in the meantime may be there too: name them, and check that none is one of the 15.
- A search of the added lines of that diff finds no long dash and no local path.
- `git status --short` shows only `.planning/state.json`, the folder of this quick task and files of the other agent.
</verification>

<success_criteria>
- The eight rulings are built in 14 commits, none pushed. A test commit comes before each code commit, and its red count is quoted.
- No gate is looser than before. Older tests changed only where a task above names it.
- Nothing is installed, and no lock file changed.
- The four open questions and the limits are in the summary, in the same words.
</success_criteria>

<output>
Create `.planning/quick/261224-uju-build-rulings-d-170-d-171-d-173-d-175-d-/261224-uju-SUMMARY.md` when done, with created and updated times. Do not commit it, and do not change STATE.md, ROADMAP.md or REQUIREMENTS.md: the session that started this task does that. This wins over the general executor brief.
</output>
