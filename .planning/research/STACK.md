# Stack Research

*Created: 2026-12-22T21:45:00-06:00 · Updated: 2026-12-22T21:45:00-06:00*

**Domain:** Catholic parish website plus staff admin portal, on low-memory shared Windows hosting
**Researched:** 2026-12-22
**Confidence:** HIGH for versions, dates and licenses. MEDIUM for how some parts will behave together, because nothing was installed or run.

> **Everything here is a PROPOSAL.** The owner fixed the main stack. No version and no added package below is approved yet. Section 8 lists what needs a yes.

**How it was checked.** Versions, dates, licenses and deprecation come from the npm and NuGet registries on 2026-12-22. Advisories come from OSV, which includes GitHub advisories, and from `npm audit`. The full npm set was resolved as metadata only, with npm's own 15-day filter on. Nothing was installed in the project.

**Age rule.** "Passes" means released on or before 2026-12-07. Items marked **Dec 23** were released on 2026-12-08 and pass one day after this research.

## 1. The findings that matter most

| # | Finding | What to do |
|---|---|---|
| 1 | **The newest .NET packages that pass today have a known hole.** `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.15 has GHSA-47j5-f64q-w7xc (moderate, passkeys). SUP-06 turns that into a failed build. 10.0.16 fixes it, and the matching runtime release lists 23 CVEs | Use 10.0.16 for the whole Microsoft family. It passes the 15-day rule on **Dec 23** |
| 2 | **The approved license exceptions (D-05) are not enough.** The SQL Server client brings in two native Microsoft files under Microsoft's own terms, not MIT | Two named exceptions, see section 5 |
| 3 | **The starter template breaks the 15-day rule.** `vite` 8.4.5, `@vitejs/plugin-react` 6.4.0, `eslint` 10.17.0, `@types/react` 19.3.4 and all three `@vitejs/devtools` packages are too new | Replace `package.json` and its lock file in phase 1 |
| 4 | **ESLint and Tailwind now pull in licenses outside the list**, such as BlueOak-1.0.0 | Use Oxlint instead of ESLint, and hold `graceful-fs` at 4.2.11 |
| 5 | **Lighthouse CI (`@lhci/cli`) is not allowed.** It brings in `sentry` 0.50.0 under FSL-1.1, which is not on the list | Use `lighthouse` directly with a small script |
| 6 | **SQL client 7 and 8 use far more memory** when reading long text (open issue SqlClient 5165) | Stay on the 6.1.8 that EF Core 10 asks for. Do not raise it |
| 7 | **The newest betterleaks (2.0.3) is 6 days old.** Version 1.10.1 passes | Use 1.10.1 |
| 8 | **PDFsharp changed to AGPL in 6.5.0** | Do not use it. No PDF library is needed |

## 2. Recommended Stack

### 2.1 Core: server

All are MIT, not deprecated and clean in OSV at the version shown, unless noted.

| Technology | Version | Released | Purpose | Why |
|---|---|---|---|---|
| .NET SDK and runtime | SDK 10.0.405, runtime 10.0.16 | 2026-12-08, **Dec 23** | Platform | Long-term support until 2028-11-14. Pin in `global.json` |
| `Microsoft.EntityFrameworkCore.SqlServer` | 10.0.16 | 2026-12-08, **Dec 23** | Database access | Required by the owner |
| `Microsoft.EntityFrameworkCore.Design` and the `dotnet-ef` tool | 10.0.16 | 2026-12-08, **Dec 23** | Builds the migration script | Development only |
| `Microsoft.AspNetCore.Identity.EntityFrameworkCore` | 10.0.16 | 2026-12-08, **Dec 23** | Accounts | Required by AUTH-01. **Do not use 10.0.15** |
| `Microsoft.AspNetCore.OpenApi` | 10.0.16 | 2026-12-08, **Dec 23** | API description | Already in the template. Feeds S-11 |
| `Microsoft.AspNetCore.DataProtection.EntityFrameworkCore` | 10.0.16 | 2026-12-08, **Dec 23** | Keeps sign-in keys in the database | Meets AUTH-14. Deploys cannot delete them |
| `Microsoft.Data.SqlClient` | 6.1.8, comes with EF Core | 2026-10-28 | SQL Server driver | See finding 6 |

Keep the Microsoft family on one version. Mixed versions cause restore conflicts.

### 2.2 Core: client

| Technology | Version | Released | License | Notes |
|---|---|---|---|---|
| `react`, `react-dom` | 19.3.1 | 2026-10-14 | MIT | Same as the template |
| `typescript` | 7.0.2 | 2026-07-08 | Apache-2.0 | Fits Oxlint. If ESLint is kept, use **6.0.3** (2026-04-16), because `typescript-eslint` 8.75.0 needs a version below 6.1 |
| `vite` | 8.4.1 | 2026-12-02 | MIT | Newest that passes. Not affected by GHSA-p4f5-76q4-ffq7. Later 8.4.x releases are bug fixes |
| `@vitejs/plugin-react` | 6.3.1 | 2026-12-02 | MIT | 6.4.0 was released today |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | 2026-11-06 | MIT | Needs `lightningcss` (approved in D-05) and `graceful-fs` (section 5) |
| `lucide-react` | 1.88.0 | 2026-12-05 | ISC | Import icons one by one |
| `zod` | 4.6.7 | 2026-10-12 | MIT | Admin and sign-in only. The full library is about 89 KB compressed, so keep it out of the public bundle |
| `@types/react` / `@types/react-dom` | 19.3.3 / 19.3.0 | 2026-11-25 / 2026-09-09 | MIT | |
| `@types/node` | 24.19.4 | 2026-11-25 | MIT | Match Node 24, not 26 |
| `@fontsource-variable/red-hat-display`, `-text` | 5.3.1 | 2026-12-06 | OFL-1.1 | Fonts approved in D-05. Serves fonts from the app (WEB-08) |
| Node.js / npm | 24.24.0 / 11.21.3 | 2026-12-07 | Build tools only | Node 24 is the long-term version, and 24.24.0 is a security release. The build machine has 24.21.0 and should be updated |

### 2.3 Supporting libraries: client

| Library | Version | Released | License | Purpose | Why this one | Confidence |
|---|---|---|---|---|---|---|
| `react-router` | 8.5.3 | 2026-11-24 | MIT | Routes, lazy pages, "unsaved changes" blocking | Well known and stable. The December 1 advisories are fixed in it. Use "data" mode without its loaders, and import from `react-router`, because `react-router-dom` is gone in v8 | HIGH |
| `@tanstack/react-query` | 5.108.6 | 2026-12-06 | MIT | Server data: cache, cancel, refresh after save, prefetch | About 13.5 KB compressed. LOAD-03, NET-03 and the skeleton rules need a cache. Writing one by hand is where bugs hide. It sits on top of our own `fetch` client | HIGH |
| `react-hook-form` | 7.93.0 | 2026-12-05 | MIT | Admin forms | About 17 KB compressed, admin only. Gives unsaved-change tracking, repeating rows for staff entries, live preview values, and focus on the first error | HIGH |
| Tiptap: `core`, `pm`, `react`, `extension-document`, `-paragraph`, `-text`, `-bold`, `-italic`, `-list`, `-link`, and `extensions` (undo) | all 3.35.2 | 2026-12-07 | MIT | News story editor | Free core. Picking parts allows only what NEWS-03 lists. Load it only on the edit page | MEDIUM |
| `uqr` | 0.1.3 | 2026-04-03 | MIT | QR code for the authenticator app | No dependencies, about 4 KB. Draws as an SVG path, so the strict CSP holds and the secret goes to no outside service | HIGH |

**Editor settings that matter:**
- Set `injectCSS: false` and put the few editor styles in Tailwind's entry file. By default Tiptap adds a `<style>` tag, which the CSP in SEC-03 would block.
- Tiptap has no toolbar. Build one with `role="toolbar"`, arrow-key movement and `aria-pressed`. Give the editor `role="textbox"`, `aria-multiline` and a label. Test it with a real screen reader.

**Own code instead of a package:**

| Need | Own code | Package avoided |
|---|---|---|
| zod with react-hook-form | One resolver function, about 20 lines | `@hookform/resolvers`, which had 16 releases since December 4 |
| Prefetch on hover, focus and touch | One link component that calls the page import and `prefetchQuery`, and checks data-saver | none needed |
| API client | Already required by NET-01 | axios |

### 2.4 Supporting libraries: server

| Library | Version | Released | License | Purpose | Why this one | Confidence |
|---|---|---|---|---|---|---|
| `MailKit` | 5.0.0 | 2026-11-10 | MIT | SMTP with TLS | Microsoft's docs advise against the built-in `SmtpClient` and name MailKit. 5.2.0 (2026-12-21) has security fixes in message parsing, which we do not use for sending. It passes the age rule on 2027-01-06 | HIGH |
| `HtmlSanitizer` | 11.0.75 | 2026-12-03 | MIT | Cleans news stories (NEWS-04) | Never write your own HTML cleaner. Allow only `p br strong em ul ol li a`, only `href`, and only `https`, `http`, `mailto` and `tel`. Start from `HtmlSanitizerOptions.Empty()`, because the defaults allow styles | HIGH |
| `Serilog.AspNetCore` | 10.0.0 | 2025-11-28 | Apache-2.0 | Log files that roll over daily | .NET has no built-in file logger, and API-05 sends details to logs. This version matches .NET 10. 11.0.1 passes but is a new major version | MEDIUM |

**Use the platform or own code instead of a package:**

| Need | Do this | Why |
|---|---|---|
| Validation | Built-in validation attributes, plus `IValidatableObject` for rules across fields | The attributes appear in the API description, which makes S-11 work. FluentValidation rules do not appear there without extra work |
| Authenticator codes | ASP.NET Core Identity's own support | No extra package. See the warnings below |
| Emailed 6-digit code | Own table and handler | Identity's emailed code works by time steps, is not single-use and does not last exactly 15 minutes, so it cannot meet AUTH-04 |
| Rate limits, health check, background email queue, CSP headers, anti-forgery | Built into ASP.NET Core | Use a `BackgroundService` with a table of waiting emails. No Hangfire or Quartz |
| Cloudinary | A small typed `HttpClient` with a signed, streamed upload | `CloudinaryDotNet` 1.29.3 (MIT, clean, passes) is the fallback. It adds Newtonsoft.Json and we need only upload and delete |
| Image check | Compare the first bytes for JPEG, PNG and WebP, and send Cloudinary `allowed_formats` | Fully opening a 10 MB photo can take over 50 MB of memory, which is unsafe at 256 MB |
| Location data removal | Ask Cloudinary to resize on upload with `fl_force_strip` | Its docs say the flag clears all embedded metadata, and that this kind of change runs before the file is saved. **Prove it** with a test photo that holds GPS data and a rotated photo |
| PDF check | Look for `%PDF-` at the start and `%%EOF` near the end, and enforce the size | Meets BULL-04. It does not prove a PDF is harmless |
| PDF page count | Read `pages` from Cloudinary's upload reply | No library. Its blog describes this for PDFs, but the current API page shows only a photo example. **Test it.** BULL-02 allows a missing count |

**Warnings about Identity, read from its 10.0.16 source:**
- It stores recovery codes as plain text, joined with semicolons. The authenticator key is also plain text. The PRD wants hashes only for codes. Override the store to hash recovery codes and encrypt the key.
- An authenticator code stays valid for about two and a half minutes and can be reused. Save the last accepted time step to stop reuse.
- Its password defaults are length 6 with forced character types. Set length 8 and turn the character rules off (P-04). Refusing common passwords needs own code and a word list with an allowed license.

### 2.5 Development and test tools

| Tool | Version | Released | License | Purpose |
|---|---|---|---|---|
| `oxlint` | 1.97.0 | 2026-12-07 | MIT | Lint. Has React, accessibility and TypeScript rules built in, with no dependencies |
| `oxlint-tsgolint` | 7.0.2009 | 2026-11-26 | MIT | Type-aware lint rules. Covers 60 of 62 `typescript-eslint` type-aware rules |
| `prettier` | 3.10.2 | 2026-12-03 | MIT | Format check |
| `vitest`, `@vitest/coverage-v8`, `@vitest/browser-playwright` | 5.1.2 | 2026-11-25 | MIT | Component tests in a real browser, with coverage limits |
| `vitest-browser-react` | 2.3.0 | 2026-09-04 | MIT | Renders React in those tests |
| `@playwright/test`, `playwright` | 1.65.2 | 2026-12-01 | Apache-2.0 | End-to-end tests. Keep both the same |
| `axe-core` / `@axe-core/playwright` | 4.14.1 | 2026-11-16 / 2026-11-24 | MPL-2.0 (D-05) | Accessibility checks |
| `lighthouse` | 13.7.0 | 2026-12-02 | Apache-2.0 | Performance budgets, run by a small script |
| `xunit.v3.mtp-v2` | 4.0.4 | 2026-12-04 | Apache-2.0 | Server tests. The old `xunit` 2.9.3 is marked as legacy |
| `coverlet.MTP` | 10.1.1 | 2026-11-15 | MIT | Server coverage |
| `Microsoft.AspNetCore.Mvc.Testing` | 10.0.16 | 2026-12-08, **Dec 23** | MIT | Runs the API inside tests |
| `Microsoft.Extensions.TimeProvider.Testing` | 10.11.1 | 2026-11-20 | MIT | Controls the clock (TEST-08) |
| `Testcontainers.MsSql` | 4.17.0 | 2026-11-16 | MIT | Starts SQL Server for tests |
| `TngTech.ArchUnitNET` | 0.13.5 | 2026-10-26 | Apache-2.0 | Fails the build when one slice uses another (API-04). Has a ready "slices" rule |
| `nuget-license` tool | 4.0.19 | 2026-11-16 | Apache-2.0 | License gate for NuGet |
| SQL Server 2025 image, `mcr.microsoft.com/mssql/server:2025-CU11-GDR1-ubuntu-24.04` | digest `sha256:8b39805405ae65bd6342cc9e848ee8fe33f7af819b85899654610c368ebfb901` | 2026-12-05 | Microsoft terms, free for development and testing | Pin by digest, not `2025-latest` |
| Mailpit container | 1.34.1 | 2026-11-30 | MIT | Fake mail server (MAIL-04). Playwright can read codes from it |
| betterleaks | 1.10.1 | 2026-11-12 | MIT | Secret scan, locally and in CI (S-09) |
| gitleaks | 8.30.1 | 2026-03-21 | MIT | Fallback. Its author says it now gets security fixes only |
| actionlint / zizmor | 1.7.12 / 1.33.1 | 2026-03-30 / 2026-11-22 | MIT | Workflow checks |
| OWASP ZAP | 2.17.1 | 2026-11-29 | Apache-2.0 | Security scan |

**Why test in a real browser.** Contrast checks, focus and the story editor do not work properly in a simulated page (`jsdom`). This also avoids five packages. The cost is slower tests and a browser download in CI.

**One server test project** with `Unit`, `Integration` and `Architecture` folders is simplest. It gives one coverage report, so nothing has to be merged.

**Small scripts to write instead of adding packages:**

| Script | Job | Package avoided |
|---|---|---|
| Bundle budget | Read Vite's `manifest.json`, compress the first-load files for each face, compare with P-10, and fail if admin code is in the public set (NET-04) | `size-limit` |
| npm license gate | Read `license` from `package-lock.json` and compare with the allowed list and named exceptions. A missing license must fail | `license-checker` and similar |
| npm age gate | Ask the registry for the release date of each package in the lock file | none exists |
| Lighthouse runner | Run three times, take the middle result, compare with P-11 | `@lhci/cli` |
| Coverage gate | Read the report and check 90% of lines and 85% of branches. `coverlet.MTP` documents only a single threshold number | ReportGenerator |

Vite's built-in `build.license` option writes the notices for shipped npm packages.

## 3. Direct answers

**S-11, client limits from the API description: yes, with no new package.**
1. A server test fetches the API description from the running test app and compares it with a committed JSON file.
2. A small Node script turns that file into a TypeScript file of limits. The zod rules use those limits.
3. A Vitest test turns each zod rule back into JSON Schema with `z.toJSONSchema()` and compares it with the server's. That proves UI-05.

Avoid `z.fromJSONSchema()`, which zod calls experimental. Avoid `Microsoft.Extensions.ApiDescription.Server`: 10.0.15 fails the build for some users (open issue aspnetcore 70439), and it was not verified that 10.0.16 fixes it. Rules across fields, such as BOARD-04, do not appear in the description, so test those by hand. `[AllowedValues]` does not appear either, so use enums.

**S-10, npm's minimum age: yes.** The setting is `min-release-age`, in days, and it needs npm 11.10.0 or later. The build machine has 11.19.0. Put this in the client's `.npmrc`:

```ini
min-release-age=15
save-exact=true
engine-strict=true
```

- It works when packages are chosen, on `npm install`. An npm maintainer says it has **no effect on `npm ci`**, so CI needs the age gate script above.
- `min-release-age-exclude` allows a D-24 exception. It has open bugs, so test it before relying on it.
- NuGet has a similar setting only from the .NET 11 SDK, according to a third-party article. For .NET 10, check dates by hand or by script.

**Is `@vitejs/devtools` needed? No.** It is an optional debugging panel. The three packages add 49 of the template's 219 packages. One of those, `zigpty`, states no license. Remove all three.

**The template's packages:**

| Package | In the lock file | Action |
|---|---|---|
| `react`, `react-dom` | 19.3.1 | Keep |
| `vite`, `@vitejs/plugin-react`, `@types/react` | 8.4.5, 6.4.0, 19.3.4 | Too new. Use section 2.2 |
| `@types/react-dom` | 19.3.0 | Keep |
| `@vitejs/devtools` and two more | 0.9.2 | Remove |
| `eslint`, `@eslint/js`, two React plugins, `globals` | 10.17.0 and others | Replace with Oxlint, if approved |
| `Microsoft.AspNetCore.OpenApi` | 10.0.16 | Keep. Passes on Dec 23 |
| `Microsoft.AspNetCore.SpaProxy` | `10.*-*`, resolved to 10.0.16 | Pin to 10.0.16, or remove it and start Vite separately. Development only |
| `Microsoft.VisualStudio.JavaScript.Sdk`, used by `olmcp.client.esproj` | 1.0.6165494 (2026-07-22) | See below |

The `.esproj` file uses a Microsoft build package whose terms allow use "solely with" Visual Studio or VS Code. The server project also references it, so CI would use it. **Proposal:** remove that reference, and let CI build the client with npm. The file may stay for use inside Visual Studio.

**betterleaks.** Active, MIT, by the author of gitleaks. Use 1.10.1, not older: versions before 1.10.0 can run commands from an untrusted repo's settings (GHSA-93cv-92xc-php5, high). Download the release file and check its SHA-256 instead of using the npm package. Two early macOS npm builds were flagged as malware, and the author disputes it.

**Trap when moving to version 2:** `-v` means "verbose" in version 1. In version 2 it sends found secrets to outside services to test them. Never copy `-v` across.

## 4. SQL Server client licenses

| Part | License | In plain words |
|---|---|---|
| `Microsoft.Data.SqlClient` 6.1.8 | MIT | Fine |
| `Microsoft.Data.SqlClient.SNI.runtime` 6.0.3, native file | Microsoft's own terms | Free. You may ship it inside your app, but not on its own. Not on the allowed list, so it needs a named exception |
| `Microsoft.Identity.Client.NativeInterop` 0.20.6, native file, comes along since 6.1.6 | Microsoft's own terms | Free to use, but the terms say you may **not** "share, publish, distribute" it. It is for Microsoft account sign-in, which this app does not use |

**Why this matters here.** CI-03 stores the deploy package as a build artifact. On a public repo, any signed-in GitHub user can download it (MEDIUM: known GitHub behavior, not re-checked). That could count as publishing the second file.

**Proposal:** approve both as named exceptions, and keep the second file out of the published app with `ExcludeAssets="all"`. Publish for `win-x64` only. **Not verified:** a phase 1 test must show that the app still connects without that file. This is a plain reading of the terms, not legal advice.

## 5. License exceptions

D-05 already covers `axe-core`, `@axe-core/playwright`, `lightningcss` and the two fonts.

| Package | License | Comes from | Proposal |
|---|---|---|---|
| `Microsoft.Data.SqlClient.SNI.runtime` | Microsoft terms | EF Core for SQL Server | Approve by name. There is no way around it |
| `Microsoft.Identity.Client.NativeInterop` | Microsoft terms | Same | Approve by name, and do not ship it |
| `graceful-fs` 4.2.12 | BlueOak-1.0.0, changed on 2026-11-12 | Tailwind's Vite plugin, Lighthouse | **No exception needed.** Hold it at 4.2.11 (ISC) with npm `overrides` |
| `type-fest` 5.10.0 | MIT or CC0-1.0, your choice | Lighthouse | No exception needed. The gate must accept "MIT or" |

With Oxlint and that override, the whole npm set is **296 packages with zero known advisories and no license outside the list and D-05**.

If the owner prefers to keep ESLint, these need exceptions too: `minimatch` and `@isaacs/nonrecursive-glob-match` (BlueOak-1.0.0) and `caniuse-lite` (CC-BY-4.0). An accessibility plugin adds `language-subtag-registry` (CC0-1.0). All are free and used only while building.

## 6. Fitting in 256 MB

| Setting | Value | Why |
|---|---|---|
| `ServerGarbageCollector` | `false` | The server mode trades memory for speed |
| `ConcurrentGarbageCollection` | `false` | Saves a thread and some memory |
| `System.GC.ConserveMemory` | Try 5 to 7 | Less wasted space. Measure it |
| `AddDbContextPool` | Small pool, such as 32 | The default is 1024 |
| Uploads | Stream them. Never use `byte[]` or `MemoryStream` for whole files | A few 10 MB uploads at once would pass the limit |
| Lists | Do not load news stories in list queries | Long text is the biggest read |

Confidence is MEDIUM. HOST-02's load test decides.

## 7. What NOT to use

| Avoid | Why | Use instead |
|---|---|---|
| `Microsoft.Data.SqlClient` 7.x or 8.0.0 | Uses far more memory on long text | 6.1.8 |
| `Microsoft.Extensions.ApiDescription.Server` 10.0.15 | Reported build failure | A test that saves the API description |
| PDFsharp 6.5+, iText | AGPL | Cloudinary's page count |
| `SixLabors.ImageSharp` 4.x | Split license, with a commercial side | First-byte check plus Cloudinary |
| SkiaSharp, Magick.NET | Allowed licenses, but they open photos in memory | Same |
| `@lhci/cli` | Brings in an FSL-1.1 package | `lighthouse` |
| `@tanstack/react-router` | Good, and smaller, but its packages carried malware on 2026-05-11. No advisory was found for the Query package | `react-router` |
| Lexical | Not at version 1 yet, and larger | Tiptap |
| `eslint-plugin-jsx-a11y` 6.10.2 | From 2024, no ESLint 10 support | Oxlint's built-in rules |
| `vitest-axe` | No release since 2022 | Call `axe-core` directly, about 15 lines |
| `qrcode`, Otp.NET | More than needed | `uqr`, Identity |
| `openapi-typescript`, `@hey-api/openapi-ts`, orval | The first needs TypeScript 5. The others generate a client, which NET-01 already covers | The small script in section 3 |
| MediatR 13+, AutoMapper, MassTransit 9, FluentAssertions 8+ | Licenses, as the PRD says | Plain classes and xUnit's own asserts |
| NSubstitute, Respawn, msw | Allowed, but not needed at the start | Small hand-written fakes |

## 8. What needs the owner's approval

| # | Question | Recommendation |
|---|---|---|
| A | Use the Microsoft 10.0.16 packages? | **Yes.** They pass the age rule on Dec 23, so no exception is needed if phase 1 starts then |
| B | Approve the two Microsoft-licensed native files by name? | **Yes**, and keep the second out of the deployed app |
| C | Oxlint instead of ESLint? | **Oxlint.** Far fewer packages, no new license exceptions, and accessibility rules included. ESLint is better known, but needs three or four exceptions |
| D | TypeScript 7.0.2? | **Yes with Oxlint.** Use 6.0.3 with ESLint |
| E | Client packages in 2.3: React Router, TanStack Query, React Hook Form, Tiptap, `uqr` | **Yes** |
| F | Server packages in 2.4: MailKit, HtmlSanitizer, Serilog | **Yes** |
| G | Test tools in 2.5, including component tests in a real browser | **Yes** |
| H | Own Cloudinary client instead of the official package? | **Own**, about 100 lines with tests |
| I | Remove the devtools, and keep the Visual Studio client project out of CI? | **Yes** |
| J | Put server tests in a separate project whose folders mirror the features? | **Yes.** API-03 says tests live in each feature folder, but tests inside the web project would ship with the app |
| K | betterleaks 1.10.1 now, version 2 later? | **Yes** |

## 9. Setup to apply after approval

```jsonc
// olmcp.client/package.json (part)
"overrides": { "graceful-fs": "4.2.11" }
```

```jsonc
// global.json
{
  "sdk": { "version": "10.0.405", "rollForward": "disable" },
  "test": { "runner": "Microsoft.Testing.Platform" }
}
```

```xml
<!-- Directory.Packages.props, plus one PackageVersion line for each package above -->
<PropertyGroup>
  <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
  <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>
</PropertyGroup>
<!-- Directory.Build.props -->
<PropertyGroup>
  <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
  <NuGetAuditMode>all</NuGetAuditMode>
  <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
</PropertyGroup>
```

Request classes: use plain classes with properties. Validation attributes on positional records behave differently in controllers and in the API description, so avoid them (MEDIUM).

## 10. Version compatibility

| Package | Works with | Notes |
|---|---|---|
| `vite` 8.4.1 | `@vitejs/devtools` 0.7 or 0.8 only | One more reason to drop devtools 0.9 |
| `react-router` 8.5.3 | React 19.2.7+, Node 22.22+ | Fine |
| `vitest` 5.1.2 | Vite 6.4+, Node 22.12+ or 24 | All `@vitest/*` must match exactly |
| Tiptap 3.35.2 | Tiptap packages of the same version | Update them together |
| `coverlet.MTP` 10.1.1 | `xunit.v3.mtp-v2` 4.0.4 | Both use Microsoft.Testing.Platform 2.5. Not run yet |
| EF Core 10.0.16 | SqlClient 6.1.8 or later | Do not raise it |

## 11. Open regressions checked

| Package | Result |
|---|---|
| EF Core 10 | Two open regressions: slower queries after upgrading for some (38961), and `ExecuteUpdate` inside compiled queries (36741). Avoid mixing those two features |
| `vitest` 5.1.2 | `expect.element` is missing on the test context's own `expect` in browser mode (12388). Import `expect` instead |
| Tiptap 3.35 | A placeholder bug with undo (9095). We do not use that extension |
| `xunit.v3` 4.0.3+ | Results can go missing with old runners. The chosen runner is not affected |
| React Router, React Hook Form, MailKit, HtmlSanitizer, Tailwind, Playwright, Oxlint | A quick search of recent issues found nothing that affects this app. This was not a full review |

## 12. Not verified

- Nothing was built or run together. Phase 1 must prove the set works.
- Real bundle sizes against P-10. The sizes above are for whole packages.
- Cloudinary: metadata removal on the stored file, photo rotation, and `pages` for PDFs. Its free plan limit of 10 MB for each image or PDF came from a search summary, and it equals P-13 and P-14 exactly.
- Whether the host runs .NET 10.0.16. If it lags, DEP-06 (self-contained) applies, and then **we** must redeploy for each .NET security fix.
- Versions of GitHub Actions. They still need commit pins in phase 1.
- Licenses inside container images.
- The final NuGet license list. Some old Microsoft base packages in the dependency tree carry Microsoft license links. .NET 10 should leave them out because the platform already includes them. Phase 1 must confirm this from the real lock file.

## Sources

**HIGH: registries, source code and official docs**
- npm registry: https://registry.npmjs.org · NuGet: https://api.nuget.org/v3/index.json · OSV: https://osv.dev
- .NET 10 releases: https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json
- Identity advisory: https://github.com/advisories/GHSA-47j5-f64q-w7xc
- Identity source: https://github.com/dotnet/aspnetcore/tree/v10.0.16/src/Identity
- SQL client memory issue: https://github.com/dotnet/SqlClient/issues/5165
- API description build issue: https://github.com/dotnet/aspnetcore/issues/70439
- API description attributes: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/include-metadata?view=aspnetcore-10.0
- `SmtpClient` advice: https://learn.microsoft.com/en-us/dotnet/api/system.net.mail.smtpclient
- `dotnet test` runner setting: https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-with-dotnet-test
- npm age setting: https://docs.npmjs.com/cli/v11/using-npm/config#min-release-age · its limit in CI: https://github.com/npm/cli/issues/9281
- betterleaks: https://github.com/betterleaks/betterleaks · moving to v2: https://github.com/betterleaks/betterleaks/blob/main/docs/v2_migration.md
- gitleaks status: https://github.com/gitleaks/gitleaks
- Oxlint type-aware rules: https://oxc.rs/docs/guide/usage/linter/type-aware
- Vite build options: https://vite.dev/config/build-options · Vite advisory: https://github.com/advisories/GHSA-p4f5-76q4-ffq7
- React Router 8: https://reactrouter.com/upgrading/v7 · zod JSON Schema: https://zod.dev/json-schema
- Tiptap: https://tiptap.dev/docs/editor/api/editor and https://tiptap.dev/docs/guides/accessibility
- Vitest browser mode: https://vitest.dev/guide/browser/
- coverlet.MTP: https://github.com/coverlet-coverage/coverlet/blob/master/Documentation/Coverlet.MTP.Integration.md
- ArchUnitNET slices: https://github.com/TNG/ArchUnitNET/blob/main/documentation/docs/guide.md
- Cloudinary flags: https://cloudinary.com/documentation/transformation_reference · upload: https://cloudinary.com/documentation/image_upload_api_reference
- TanStack malware advisory: https://github.com/advisories/GHSA-g7cv-rxg3-hmpx

**MEDIUM or LOW: third party or summaries**
- Package sizes: https://bundlephobia.com
- Cloudinary PDF pages: https://cloudinary.com/blog/uploading_managing_and_delivering_pdfs
- NuGet age setting in .NET 11: https://www.c-sharpcorner.com/article/set-nuget-package-age-rules-from-the-net-cli-in-net-11-rc-2

---
*Stack research for: parish website and admin portal. Researched 2026-12-22. Check versions again before phase 1.*
