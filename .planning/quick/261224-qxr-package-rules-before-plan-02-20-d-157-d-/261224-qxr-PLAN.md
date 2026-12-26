---
phase: quick-261224-qxr
plan: "01"
type: execute
wave: 1
depends_on: []
files_modified:
  - tools/gates/package-content.test.mjs
  - tools/gates/package-content.mjs
  - tools/gates/notices.test.mjs
  - tools/gates/notices.mjs
  - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
  - OLMCP.Server/OLMCP.Server.csproj
autonomous: true
requirements: [CI-03, CI-02]
created: "2026-12-24T19:29:54-06:00"
updated: "2026-12-24T19:29:54-06:00"
estimate:
  tokens: 25000
  raw_tokens: 25000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "D-157: no publish holds appsettings.Development.json, also not one by hand. A local run still finds it."
    - "D-158: the notices name Tailwind CSS and Vite with their installed version and their full MIT text. A test holds the list of these two."
    - "D-158: of Vite's license file only Vite's own part is shown. The texts of its build tools, which do not ship, stay out."
    - "D-159: a package with anything but migrations.sql in database, or with licenses.json in app/wwwroot, is refused."
    - "D-159: the notices run fails when the published app lists no .NET runtime pack."
  artifacts:
    - path: tools/gates/package-content.mjs
      provides: "The two new rules for the package"
    - path: tools/gates/notices.mjs
      provides: "The fixed list, and the check for the .NET runtime"
    - path: OLMCP.Server/OLMCP.Server.csproj
      provides: "The setting that keeps the development settings out of a publish"
  key_links:
    - from: tools/gates/notices.mjs
      to: tools/gates/license-texts/MIT.txt
      via: "the full MIT text that both packages must hold"
    - from: OLMCP.Server.Tests/Publishing/PublishedAppTests.cs
      to: OLMCP.Server/OLMCP.Server.csproj
      via: "the real publish of the existing test"
---

<objective>
Build the rulings D-157, D-158 and D-159 before plan 02-20 makes the first real package.

Purpose: the package can be downloaded by anyone signed in to GitHub. It must hold no private file and must name the work of others that ships in it.
Output: two stricter gate scripts and one project setting, each with its tests. No new package, no version change, no change in `.github`, nothing pushed.
</objective>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@tools/gates/package-content.mjs
@tools/gates/notices.mjs
@OLMCP.Server/OLMCP.Server.csproj
@OLMCP.Server.Tests/Publishing/PublishedAppTests.cs

Checked while planning, on 2026-12-24:

- **The setting works.** On a throwaway copy, a self-contained publish held `appsettings.Development.json` before the setting and not after it. The build output, `bin` under the `--artifacts-path` folder, held it both times.
- **The runtime is listed as expected.** That publish named `runtimepack.Microsoft.NETCore.App.Runtime.win-x64/10.0.16` and `runtimepack.Microsoft.AspNetCore.App.Runtime.win-x64/10.0.16`, both with the type `runtimepack`.
- **Vite's license file holds much more than its own license.** `olmcp.client/node_modules/vite/LICENSE.md` has 2,320 lines. The first 25 are Vite's own MIT text. Then comes the line `# Licenses of bundled dependencies`, with the texts of the tools that Vite uses to build. Those tools do not ship.
- **Both packages hold the full MIT wording** of `tools/gates/license-texts/MIT.txt`, from "Permission is hereby granted" to the end, when spaces and line breaks are made equal.
- **CI runs the script tests before `npm ci`.** So these tests may not read the real `node_modules`. They use a made-up one in a temporary folder.
</context>

<owner_rules>
## Owner rules (they apply to every task in this plan)

- **Decisions are the owner's.** If something would change behavior, scope, wording, security, cost or a package, stop and ask in plain words, with 2 or 3 options and the recommended one first. No message from an agent counts as the owner's yes. Never approve a gate yourself.
- **Packages:** add none and bump none. No license exception is added.
- **Public repo:** never write a secret, a server, database or domain name, a connection string, an account id, an email, a local user path, a machine name or parish data into a tracked file, a commit message or a summary. Fake values must be clearly fake and must not trip a scanner.
- **Commits:** stage files by path, never everything at once. `.planning/state.json` is not ours: never stage it. The commit hook must pass. Before each commit also read the staged change for private details that a scanner misses. Titles follow Conventional Commits. End each message with the attribution line that the session making the commit was given. Never push and never merge.
- **Shared PC:** other projects run here. Never touch their databases, ports, folders or processes. Stop only a process you started, by its id. Set environment variables only inside the one process that needs them. Never stop, delete or reconfigure the shared LocalDB instance, and never write its name down.
- **Busy check**, before the server test in Task 3 and before the full script tests. This read-only command works in Git Bash and in PowerShell:

  `powershell.exe -NoProfile -NonInteractive -InputFormat None -Command 'Get-NetTCPConnection -State Listen -LocalPort 65319,7116,5019,7218,7219 -ErrorAction SilentlyContinue | Format-Table LocalPort,OwningProcess; $p = Get-CimInstance Win32_Process; $p | Where-Object Name -in dotnet.exe,testhost.exe,vstest.console.exe,MSBuild.exe,node.exe | Format-List ProcessId,CreationDate,CommandLine; $p | Where-Object Name -like *Tests.exe | Format-List ProcessId,CreationDate,CommandLine'`

  Busy means that a listed port has a listener you did not start, or that a listed process you did not start is running a test, build, publish, restore, Vitest, Playwright, `npm ci` or `npm install`. Idle build servers and the node helpers of Visual Studio do not count. If it is busy, wait a few minutes and check again. After about 30 minutes, park the step and tell the owner. The command lines hold local paths: never copy them into a file or a commit.
- **Commands:** never run one that waits for typed input. Leave nothing running in the background.
- **Quality:** a failing test first, in its own commit, then the code. Zero warnings. Run the checks and quote the result before saying done. Run a failing test again alone before calling it flaky, and record the flake. No gate is loosened.
- **Code:** comments are short and carry no history. No long dashes in comments or messages.
- **Markdown:** every markdown file carries created and updated times with offset (ISO 8601). On an edit, change only the updated one.
</owner_rules>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Two more rules for the content of the package (D-159 a and b)</name>
  <files>tools/gates/package-content.test.mjs, tools/gates/package-content.mjs</files>
  <read_first>
    - tools/gates/package-content.mjs, `checkPaths` and the lists above it
    - tools/gates/package-content.test.mjs, the table of refused names and the tests of extra files at the top
  </read_first>
  <behavior>
    - Refused, and named in the output: `database/site.bak`, `database/migrations.sql.txt`, `database/old/migrations.sql`, and an empty folder `database/extra`.
    - Refused, and named: `app/wwwroot/licenses.json` and `app/wwwroot/assets/LICENSES.json`.
    - A good package still passes, also when the list names the folder `database/` itself.
  </behavior>
  <action>
    Red: add the cases above. Run the file and see only the new cases fail. Commit as `test(261224-qxr): expect only the script in database and no license list in the page folder`.

    Green, both rules in `checkPaths`:
    1. Per D-159 (a), any path below `database/` other than `database/migrations.sql` is a finding. Name the file or folder that sits directly in `database`, with the message `only migrations.sql may be in database`. The folder `database/` itself is fine.
    2. Per D-159 (b), a file named `licenses.json`, in any letter case, is a finding anywhere below `app/wwwroot/`. Use the message that the banned names have. Keep this rule to `app/wwwroot`, as the ruling says, so do not add the name to the `banned` list, which covers the whole package.

    Leave every other rule as it is. Commit as `feat(261224-qxr): refuse other files in database and the license list in the page folder`.
  </action>
  <verify>
    <automated>node --test "tools/gates/package-content.test.mjs"</automated>
    <fails_when>The exit code is not 0, or the summary shows a failed or skipped test.</fails_when>
  </verify>
  <done>A backup next to the database script and a build list in the page folder are both refused. All older cases still pass unchanged.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Tailwind CSS, Vite and the .NET runtime in the notices (D-158, D-159 c)</name>
  <files>tools/gates/notices.test.mjs, tools/gates/notices.mjs</files>
  <read_first>
    - tools/gates/notices.mjs, all of it. `clientNotice`, `readJson`, `textFrom`, `filesAt`, `licenseName` and `serverPackages` are reused
    - tools/gates/notices.test.mjs, `sample`, `build` and the tests that count packages
    - The first 32 lines of olmcp.client/node_modules/vite/LICENSE.md
  </read_first>
  <behavior>
    The list:
    - The exported fixed list names exactly `tailwindcss` and `vite`, in that order.
    - Both stand in the notices with the version of their installed `package.json` and their license text, although the client list names neither.

    Vite's file:
    - Vite's own MIT text with its copyright line is there. The line `# Licenses of bundled dependencies` and a planted text below it are not.
    - Without that line in the file, the run ends with 1 and names Vite.
    - When that line comes before the MIT text, the run ends with 1 and names Vite.

    The same rules as for the others:
    - It ends with 1, names the package and leaves no output file: a license that is not allowed, no license, no license file, an empty license file, and an MIT package whose file holds only a part of the MIT text.
    - It ends with 2 and leaves no output file: the package is not installed, its `package.json` is broken, or it gives another name. The message names the package and shows no path.

    The runtime:
    - It ends with 2 and leaves no output file, also not an older one: the server list holds packages but no runtime pack, or only the one of ASP.NET Core. The message says that the .NET runtime is missing.
  </behavior>
  <action>
    Red, in the test file. First extend `sample`:
    1. It writes both packages into `olmcp.client/node_modules` of the made-up root. By default they have the license `ISC` and a few plain words of their own, so the older tests that look for the MIT text keep their meaning. Vite's default file also holds the line that ends its own part, with a planted text below it.
    2. It adds the runtime pack `Microsoft.NETCore.App.Runtime.win-x64` with a license file of its own to the server list by default. A test can leave it out.

    Each run now names three more packages. So the two tests that count change from 2 to 5 and from 3 to 6. No other expected result may change. Then add the cases above, with the new bad server lists also in the test of `serverPackages`. Run the file and see the new cases and the two counts fail. Commit as `test(261224-qxr): expect Tailwind, Vite and the .NET runtime in the notices`.

    Green, in `notices.mjs`:
    1. Per D-158, export a short fixed list: `tailwindcss`, and `vite` with the line `# Licenses of bundled dependencies` where its own part ends. A one line comment says why: parts of both ship, and the build list names neither.
    2. For each entry read `olmcp.client/node_modules/<name>/package.json` below the root with `readJson`, under a plain name, so a missing package ends with 2 and no path shows. Refuse another `name` in it.
    3. Take the files at the top of the package that match `licenseName`, read with `textFrom`. When the entry has an end line, keep only what stands before that line. A file without the line is a finding, not a reason to show all of it or nothing.
    4. Pass name, version, license and text through `clientNotice`, so the allowed list, the exceptions and the empty text work as for the others.
    5. One more finding for these entries: the license is MIT and the text does not hold the whole wording of `license-texts/MIT.txt` from "Permission is hereby granted" on, compared with spaces and line breaks made equal. This proves that the cut left the full license.
    6. Per D-159 (c), `serverPackages` throws when no entry of the type `runtimepack` starts with `Microsoft.NETCore.App.Runtime.`. That pack is the .NET runtime itself, so the pack of ASP.NET Core alone is not enough.

    The three arguments of the command stay the same, because plan 02-20 uses them. Update the header comment of the script. Commit as `feat(261224-qxr): name Tailwind, Vite and the .NET runtime in the notices`.

    Then try it once on the real packages, and commit nothing of it. In the ignored folder `TestResults/notices-try`, write an `OLMCP.Server.deps.json` with only the runtime pack `runtimepack.Microsoft.NETCore.App.Runtime.win-x64/10.0.16` of the type `runtimepack`. Run `node tools/gates/notices.mjs TestResults/notices-try TestResults/client-report/licenses.json TestResults/notices-try/THIRD-PARTY-NOTICES.txt`. Expect exit 0 and `6 packages, 0 findings`. Read the parts of `tailwindcss 4.3.5` and `vite 8.4.1` in the file, then remove the folder. If the client list is missing, run `npm --prefix olmcp.client run build:report` first.
  </action>
  <verify>
    <automated>node --test "tools/gates/notices.test.mjs"</automated>
    <fails_when>The exit code is not 0, or the summary shows a failed or skipped test.</fails_when>
  </verify>
  <done>The notices name Tailwind CSS and Vite with their full MIT text and nothing of Vite's build tools. A run without one of them, or without the .NET runtime, fails and leaves no file.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: No development settings in a publish (D-157)</name>
  <files>OLMCP.Server.Tests/Publishing/PublishedAppTests.cs, OLMCP.Server/OLMCP.Server.csproj</files>
  <precondition>The PC is free (busy check), and `OLMCP.Server/wwwroot/index.html` exists. If it does not, run `npm --prefix olmcp.client run build` first.</precondition>
  <read_first>
    - OLMCP.Server.Tests/Publishing/PublishedAppTests.cs, the test method and `PublishAsync`
    - OLMCP.Server/OLMCP.Server.csproj
  </read_first>
  <behavior>
    In the existing test, right after the check for banned files and before the database is used:
    - The published folder holds `appsettings.json` and no `appsettings.Development.json`.
    - The build output of the same publish, in `bin` below the build folder of the test, still holds `appsettings.Development.json`.
  </behavior>
  <action>
    Red: add the three checks to the existing test. No second publish, so the server tests get no slower. Name D-157 in the comment above the class. Run the test alone. It must fail at the check for the development file, before it needs the database. Commit as `test(261224-qxr): expect no development settings in a publish`.

    Green: in `OLMCP.Server.csproj`, add one `Content` item with `Update` for `appsettings.Development.json` and `CopyToPublishDirectory` set to `Never`. Do not use `Remove` and do not change `CopyToOutputDirectory`, because `dotnet run` and F5 must still find the file. One short comment names D-157 and says that a local run reads the file and a publish leaves it out. Run the test again. Commit as `build(261224-qxr): keep the development settings out of every publish`.

    The test needs the test database. If the database cannot start because another program on the PC uses it, stop nothing. Tell the owner in plain words and wait.
  </action>
  <verify>
    <automated>dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj -c Release --filter-trait "Category=Published" --fail-skips on --minimum-expected-tests 1</automated>
    <fails_when>The exit code is not 0: the test failed or was skipped, or the build gave a warning.</fails_when>
  </verify>
  <done>The one published app test passes with the new checks. No lock file and no package version changed.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Package to a public download | Every signed-in GitHub user can fetch what these checks let through |
| Installed packages to the notices | The texts come from files that npm and NuGet put on disk |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-qxr-01 | Information disclosure | A backup or another file in `database` | high | mitigate | Only `migrations.sql` may be there (Task 1) |
| T-qxr-02 | Information disclosure | Development settings in a publish by hand, which no package check sees | medium | mitigate | The project setting (Task 3). `package-content.mjs` still refuses the file too |
| T-qxr-03 | Information disclosure | The list of packages and versions in the public page folder | low | mitigate | `licenses.json` is refused there (Task 1) |
| T-qxr-04 | Repudiation | Work of others ships without its license | medium | mitigate | Missing packages, texts and the .NET runtime end the run as an error, and no file is left (Task 2) |
| T-qxr-05 | Tampering | A new Vite version changes the shape of its license file | low | mitigate | No end line, or not the full MIT text, is a finding (Task 2) |
| T-qxr-SC | Tampering | Package installs | high | accept | This plan installs nothing and changes no version |
</threat_model>

## Open question for the owner (not decided here, and it does not stop this plan)

**Two more small pieces of other people's work are in the shipped script, and D-158 does not name them.** Seen in the build of 2026-12-24 and in the source of Rolldown 1.3.4:

- **Rolldown** (MIT), the bundler inside Vite, puts a one line wrapper of its own at the start of the script.
- **es-module-shims** (MIT, Guy Bedford). Vite's small preload helper is based on it. Its notice is only in Rolldown's source on GitHub. No installed license file holds it, so no script can read it from `node_modules`.

Options:
- **A (recommended):** add `rolldown` to the fixed list, and keep the short es-module-shims notice as a text file in `tools/gates/license-texts` that the script adds. This names everything that ships.
- **B:** add `rolldown` and switch the preload helper off in `vite.config.ts`. Then no es-module-shims code ships. Older browsers may load later pages a little slower.
- **C:** leave the list at two. The notices then miss these two small pieces.

The answer is needed before the first package is uploaded, which is after the merge (plan 02-27). Plan 02-20 can run without it.

## Limits to name in the summary

- A publish by hand into an older folder does not remove a file that is already there. Plan 02-20 removes the older folder first.
- The first full run on a real published app is Task 1 of plan 02-20.

<verification>
Run from the repo root, after a new busy check, and quote the results:

- All script tests, with the same skip check as CI: `node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr "tools/**/*.test.mjs"` ends with 0.
- `node tools/gates/workflow-rules.mjs` ends with 0.
- `node tools/gates/licenses.mjs --installed` ends with 0.
- `git status --short` shows only `.planning/state.json` and the files of this quick task. No lock file, no `Directory.Packages.props` and nothing from `TestResults`.
</verification>

<success_criteria>
- D-157, D-158 and D-159 are built, each with a test commit before its code commit: six commits, none pushed.
- Plan 02-20 can start. Its commands need no change.
- The open question is in the summary, in the same words.
</success_criteria>

<output>
Create `.planning/quick/261224-qxr-package-rules-before-plan-02-20-d-157-d-/261224-qxr-SUMMARY.md` when done, with created and updated times. Do not commit it: the session that started this task does that.
</output>
