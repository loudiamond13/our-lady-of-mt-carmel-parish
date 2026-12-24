# Phase 1: package record (SUP-04)

*Created: 2026-12-23T19:44:00-06:00 · Updated: 2026-12-23T23:25:57-06:00*

Facts read again on 2026-12-23 from nuget.org, the npm registry, GitHub, nodejs.org, the .NET release list, the Microsoft container registry and the OSV advisory database. "Added" is the day the version entered this repo. "Age" is in calendar days, from publish day to added day. "None" under advisories means none that touches this exact version.

No advisory and no deprecation touches any version below.

## Direct packages and tools

| Name | Kind | Version | Published | Added | Age | License | Open advisories | Ruling |
|---|---|---|---|---|---|---|---|---|
| `coverlet.MTP` | NuGet | 10.1.1 | 2026-11-15 | 2026-12-23 | 38 | MIT | None | D-41 |
| `Microsoft.AspNetCore.Mvc.Testing` | NuGet | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | D-39, D-41 |
| `Microsoft.AspNetCore.OpenApi` | NuGet | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | D-39 |
| `Microsoft.AspNetCore.SpaProxy` | NuGet | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | D-39, D-44 |
| `Microsoft.CodeAnalysis.BannedApiAnalyzers` | NuGet | 5.6.0 | 2026-07-02 | 2026-12-23 | 174 | MIT | None | D-41 |
| `Microsoft.Data.SqlClient` | NuGet | 6.1.8 | 2026-10-28 | 2026-12-23 | 56 | MIT | None | D-39 |
| `Microsoft.Data.SqlClient.SNI.runtime` | NuGet | 6.0.3 | 2026-08-14 | 2026-12-23 | 131 | Microsoft terms (exception) | None | D-38 |
| `Microsoft.EntityFrameworkCore.Design` | NuGet | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | D-39 |
| `Microsoft.EntityFrameworkCore.SqlServer` | NuGet | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | D-39 |
| `Microsoft.Extensions.TimeProvider.Testing` | NuGet | 10.11.1 | 2026-11-20 | 2026-12-23 | 33 | MIT | None | D-41 |
| `Microsoft.Identity.Client.NativeInterop` | NuGet, named only to keep it out of the app | 0.20.6 | 2026-05-27 | 2026-12-23 | 210 | Microsoft terms (exception) | None | D-38 |
| `Serilog.AspNetCore` | NuGet | 10.0.0 | 2025-11-28 | 2026-12-23 | 390 | Apache-2.0 | None | D-46 |
| `TngTech.ArchUnitNET` | NuGet | 0.13.5 | 2026-10-26 | 2026-12-23 | 58 | Apache-2.0 | None | D-41 |
| `xunit.v3.mtp-v2` | NuGet | 4.0.4 | 2026-12-04 | 2026-12-23 | 19 | Apache-2.0 | None | D-41 |
| `react` | npm | 19.3.1 | 2026-10-14 | 2026-12-23 | 70 | MIT | None | D-42 |
| `react-dom` | npm | 19.3.1 | 2026-10-14 | 2026-12-23 | 70 | MIT | None | D-42 |
| `@axe-core/playwright` | npm | 4.14.1 | 2026-11-24 | 2026-12-23 | 29 | MPL-2.0 (exception) | None | D-41, D-05 |
| `@playwright/test` | npm | 1.65.2 | 2026-12-01 | 2026-12-23 | 22 | Apache-2.0 | None | D-41 |
| `@tailwindcss/vite` | npm | 4.3.5 | 2026-11-06 | 2026-12-23 | 47 | MIT | None | D-42 |
| `@types/node` | npm | 24.19.4 | 2026-11-25 | 2026-12-23 | 28 | MIT | None | D-42 |
| `@types/react` | npm | 19.3.3 | 2026-11-25 | 2026-12-23 | 28 | MIT | None | D-42 |
| `@types/react-dom` | npm | 19.3.0 | 2026-09-09 | 2026-12-23 | 105 | MIT | None | D-42 |
| `@vitejs/plugin-react` | npm | 6.3.1 | 2026-12-02 | 2026-12-23 | 21 | MIT | None | D-42 |
| `@vitest/browser-playwright` | npm | 5.1.2 | 2026-11-25 | 2026-12-23 | 28 | MIT | None | D-41 |
| `@vitest/coverage-v8` | npm | 5.1.2 | 2026-11-25 | 2026-12-23 | 28 | MIT | None | D-41 |
| `axe-core` | npm | 4.14.1 | 2026-11-16 | 2026-12-23 | 37 | MPL-2.0 (exception) | None | D-41, D-05 |
| `oxlint` | npm | 1.97.0 | 2026-12-07 | 2026-12-23 | 16 | MIT | None | D-37, D-41 |
| `oxlint-tsgolint` | npm | 7.0.2009 | 2026-11-26 | 2026-12-23 | 27 | MIT | None | D-37, D-41 |
| `playwright` | npm | 1.65.2 | 2026-12-01 | 2026-12-23 | 22 | Apache-2.0 | None | D-41 |
| `prettier` | npm | 3.10.2 | 2026-12-03 | 2026-12-23 | 20 | MIT | None | D-41 |
| `tailwindcss` | npm | 4.3.5 | 2026-11-06 | 2026-12-23 | 47 | MIT | None | D-42 |
| `typescript` | npm | 7.0.2 | 2026-07-08 | 2026-12-23 | 168 | Apache-2.0 | None | D-37, D-42 |
| `vite` | npm | 8.4.1 | 2026-12-02 | 2026-12-23 | 21 | MIT | None | D-42 |
| `vitest` | npm | 5.1.2 | 2026-11-25 | 2026-12-23 | 28 | MIT | None | D-41 |
| `vitest-browser-react` | npm | 2.3.0 | 2026-09-04 | 2026-12-23 | 110 | MIT | None | D-41 |
| `graceful-fs` | npm, held by an override | 4.2.11 | 2023-03-16 | 2026-12-23 | 1378 | ISC | None | D-42 |
| `dotnet-ef` | .NET tool | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | D-39 |
| `nuget-license` | .NET tool | 4.0.20 | 2026-12-11 | 2026-12-23 | 12 (exception) | Apache-2.0 | None | D-56 |
| `Microsoft.VisualStudio.JavaScript.Sdk` | Client project SDK | 1.0.6165494 | 2026-07-22 | 2026-12-23 | 154 | Microsoft terms (exception) | None | D-60 |
| `actions/checkout` | GitHub Action | v7.0.1, commit `3d3c42e` | 2026-07-20 | 2026-12-23 | 156 | MIT | None | D-53 |
| `actions/setup-dotnet` | GitHub Action | v6.1.0, commit `0f4a354` | 2026-11-03 | 2026-12-23 | 50 | MIT | None | D-53 |
| `actions/setup-node` | GitHub Action | v7.2.0, commit `8fccf15` | 2026-12-02 | 2026-12-23 | 21 | MIT | None | D-53 |
| `actions/dependency-review-action` | GitHub Action | v5.0.1, commit `bbc44d1` | 2026-11-17 | 2026-12-23 | 36 | MIT | None | D-53 |
| `mcr.microsoft.com/mssql/server` | Container image, CI only | 2025-CU11-GDR1-ubuntu-24.04, digest `sha256:8b398054...` | 2026-12-05 | 2026-12-23 | 18 | Microsoft terms, Developer edition (see note 2) | None found: no newer 2025 update is listed | D-41, D-52 |
| `gitleaks` | Command-line tool | 8.30.1 | 2026-03-21 | 2026-12-23 | 277 | MIT | None | D-41 |
| `betterleaks` | Command-line tool | 1.10.1 | 2026-11-12 | 2026-12-23 | 41 | MIT | None (one high advisory is for versions before 1.10.0) | D-43, D-59 |
| `actionlint` | Command-line tool, CI only | 1.7.12 | 2026-03-30 | 2026-12-23 | 268 | MIT | None | D-41 |
| `zizmor` | Command-line tool, CI only | 1.33.1 | 2026-11-22 | 2026-12-23 | 31 | MIT | None (one medium advisory is for 1.27.0 only) | D-41 |
| Node.js | Runtime in CI | 24.24.0 | 2026-12-07 | 2026-12-23 | 16 | MIT | None: it is the newest 24 security release | D-54 |
| .NET SDK | Build tool | 10.0.405 | 2026-12-08 | 2026-12-23 | 15 | MIT | None: it is the newest release | D-39 |
| Chromium for Playwright | Test browser download | 159.0.8154.6 (build 1255) | 2026-12-01, with Playwright 1.65.2 | 2026-12-23 | 22 | BSD-3-Clause and others (see note 3) | Not checked: the sources above list none for a browser build. It opens only our own test pages | D-59 |
| `Microsoft.NETCore.App.Runtime.win-x64` | .NET runtime pack (note 1) | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | No ruling names it. Version follows D-39, use follows D-48 |
| `Microsoft.AspNetCore.App.Runtime.win-x64` | .NET runtime pack (note 1) | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | No ruling names it. Version follows D-39, use follows D-48 |
| `Microsoft.NETCore.App.Host.win-x64` | .NET app starter (note 1) | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | No ruling names it. Version follows D-39, use follows D-48 |
| `Microsoft.WindowsDesktop.App.Runtime.win-x64` | .NET runtime pack, fetched but not used (note 1) | 10.0.16 | 2026-12-08 | 2026-12-23 | 15 | MIT | None | No ruling names it. Version follows D-39 |

## Exceptions

- **Age:** `nuget-license` 4.0.20, an urgent security fix (D-24, D-56). The age gate reports it until 2026-12-26.
- **License:** the client project SDK (D-60), used in Visual Studio only.
- **License:** the two database client files (D-38). `NativeInterop` stays out of the published app, and a test checks that.
- **License:** `axe-core`, `@axe-core/playwright`, and `lightningcss` with its 11 platform packages (D-05).
- **The 10.0.16 packages:** by the clock they were 14 days old, not 15, when they were added. D-39 allows them from 2026-12-23. All are over 15 days now.

The file `tools/gates/package-exceptions.json` holds each license and age exception that the gates use, with its ruling.

## Indirect packages

Today the gates checked 298 locked entries for age, 182 npm entries for license, and 60 and 96 NuGet packages for license, with no failure. The advisory database was asked about 296 different locked packages: no hit. `npm audit` found 0 vulnerabilities.

## Notes

1. **Runtime packs.** A self-contained publish copies the .NET runtime into the app. These packs are not in any lock file, so our license, age and advisory gates do not check them. Their version follows the SDK in `global.json`. NuGet restore does not list them as locked packages with a content hash. Phase 2 adds a check (D-90).
2. **SQL Server image.** Its license is Microsoft's, free for development and testing, and not open source. It is used on GitHub's machines only and is never handed out. D-89 names its license as an exception.
3. **Test browser.** The Playwright download also brings a video tool, FFmpeg, under LGPL-2.1, and a small Windows helper under MIT. They are used for tests only and are never handed out. D-89 names FFmpeg as an exception.
4. **The owner's PC** stays on Node.js 24.21.0 (D-54). Security releases came out after it.
