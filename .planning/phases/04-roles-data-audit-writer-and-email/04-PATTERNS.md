# Phase 4: Roles data, audit writer and email - Pattern Map

*Created: 2026-12-30T23:53:36-06:00 · Updated: 2026-12-30T23:53:36-06:00*

**Mapped:** 2026-12-30
**Files analyzed:** 60 (rows in the table below; a migration with its Designer, and the package files, count as one row each)
**Analogs found:** 55 / 60 (16 exact, 23 role-match, 16 partial, 5 none)

New file names are proposals from the context and the research. They do not exist yet. Every analog path is tracked by git.

Items B-139 to B-146 are open questions for the owner. Nothing here decides them. No MailKit or MimeKit version may be added until B-139 is answered.

## Read this first: where the repo differs from the research

These were found by reading. No build, test or app was run.

1. **Mailpit in CI needs a gate change.** The research says no workflow exception is needed. A line `bash tools/get-tools.sh mailpit` in the server job fails two checks in `tools/gates/workflow-content.test.mjs`: the exact step list (lines 142-172) and `scannerProblems` (lines 1008-1025).
2. **Banning `AuthorizeAttribute.Roles` breaks the test build.** `OLMCP.Server.Tests/Support/PlantedEndpoints.cs:23` uses `Authorize(Roles = "Planted")`. `Directory.Build.props:17-20` gives the ban list to every project, tests too. That line needs a named pragma. `EndpointPolicyTests` depends on the action.
3. **The worker switch belongs in `TestApp`, not only in `AppFactory`.** `HostReportTests` uses a plain `TestApp`, and `OLMCP.Server.Tests/Health/HealthTests.cs:379` has its own `App : TestApp`.
4. **The long-token log rule can break an existing test.** The rule is 32 or more letters, digits, `-` or `_`. `ALongAddressIsCutToTwoHundredCharacters` (`LogSafetyTests.cs:200-216`) expects the first 200 characters of a long path to stay. The rule must leave request paths alone, or the test needs an agreed change.
5. **Extra log lines at start can break exact lists.** `LogSafetyTests.cs:424-452` counts the entries after "Database version:". `HostReportTests.cs:101-107` lists the "Host setting" lines exactly, and such a line may hold no digit.
6. **"One test collection" has no precedent.** No `[Collection]` or `CollectionDefinition` exists. The repo uses one assembly fixture plus `IClassFixture`.
7. **`CreateTablesAsync` seeds nothing.** It makes tables from the model, without migrations. Role seed tests need `MigrateAsync`, as in `DatabaseFixture.cs:47-49`.
8. **Migration `Down` code is never run by a test.** Migrations are not left out of coverage by name, so a real `Down` can lower the 90% line figure (`tools/gates/coverage.mjs:8`). Not measured.

## File Classification

Match quality: **exact** (same role and flow, or the file itself is changed along its own pattern), **role-match**, **partial** (only some parts can be copied), **none**.

| # | New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|---|
| 1 | `OLMCP.Server/Data/AppDbContext.cs` (change) | model | CRUD | `OLMCP.Server.Tests/Support/SampleNotes.cs` | partial |
| 2 | `OLMCP.Server/Data/Roles/Role.cs` | model | CRUD | `OLMCP.Server.Tests/Support/SampleNotes.cs` | role-match |
| 3 | `OLMCP.Server/Data/Roles/RolePermission.cs` | model | CRUD | `OLMCP.Server.Tests/Support/SampleNotes.cs` | role-match |
| 4 | `OLMCP.Server/Data/Roles/Permissions.cs` | utility (constants) | transform | `OLMCP.Server/Shared/Pages/PageList.cs` | partial |
| 5 | `OLMCP.Server/Data/Audit/AuditEntry.cs` | model | CRUD | `OLMCP.Server.Tests/Support/SampleNotes.cs` | role-match |
| 6 | `OLMCP.Server/Data/Audit/AuditRules.cs` | config | transform | `OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs` | partial |
| 7 | `OLMCP.Server/Data/Audit/AuditCheck.cs` | service | event-driven | none | none |
| 8 | `OLMCP.Server/Data/Audit/BulkCallGuard.cs` | middleware (interceptor) | event-driven | `OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs` | partial |
| 9 | `OLMCP.Server/Data/Email/WaitingEmail.cs` | model | CRUD | `OLMCP.Server.Tests/Support/SampleNotes.cs` | role-match |
| 10 | `OLMCP.Server/Data/Email/EmailKind.cs` | model (enum) | transform | `OLMCP.Server/Shared/Preview/TryCounter.cs` | partial |
| 11 | `OLMCP.Server/Data/Email/EmailStatus.cs` | model (enum) | transform | `OLMCP.Server/Shared/Preview/TryCounter.cs` | partial |
| 12 | `OLMCP.Server/Data/Migrations/<stamp>_<Name>.cs` and Designer | migration | batch | `OLMCP.Server/Data/Migrations/20261223152925_InitialCreate.cs` | role-match |
| 13 | `OLMCP.Server/Data/Migrations/AppDbContextModelSnapshot.cs` (generated) | migration | batch | itself | exact |
| 14 | `OLMCP.Server/Shared/Security/RolePermissions.cs` | service | CRUD (read) | `OLMCP.Server/Shared/Hosting/HostReport.cs` | partial |
| 15 | `OLMCP.Server/Shared/Email/EmailQueue.cs` | service | CRUD | `OLMCP.Server/Shared/Preview/TryCounter.cs` | partial |
| 16 | `OLMCP.Server/Shared/Email/EmailWorker.cs` | service (hosted) | batch | `OLMCP.Server/Shared/Hosting/HostReport.cs` | partial |
| 17 | `OLMCP.Server/Shared/Email/IEmailSender.cs` | service (interface) | request-response | none | none |
| 18 | `OLMCP.Server/Shared/Email/` handler interface for endings | service (interface) | event-driven | none | none |
| 19 | `OLMCP.Server/Shared/Email/MailSettings.cs` | config | transform | `OLMCP.Server/Shared/Preview/PreviewSettings.cs` | exact |
| 20 | `OLMCP.Server/Shared/Email/` layouts (text and HTML) | utility | transform | `OLMCP.Server/Shared/Pages/PageHead.cs` | role-match |
| 21 | `OLMCP.Server/Shared/Email/` MailKit sender (waits for B-139) | service | request-response | none | none |
| 22 | `OLMCP.Server/Shared/Logging/SafeSink.cs` (change) | utility | transform | itself | exact |
| 23 | `OLMCP.Server/Program.cs` (change) | config | request-response | itself | exact |
| 24 | `BannedSymbols.txt` (change) | config | transform | itself | exact |
| 25 | `OLMCP.Server/Shared/Hosting/HostReport.cs` (only if chosen) | service (hosted) | event-driven | itself | exact |
| 26 | `Directory.Packages.props`, csproj, lock files (waits for B-139) | config | batch | `Directory.Packages.props` | exact |
| 27 | `RoleSeedTests` | test | CRUD | `OLMCP.Server.Tests/Data/MigrationTests.cs` | role-match |
| 28 | `RolePermissionsTests` | test | CRUD | `OLMCP.Server.Tests/Data/MigrationTests.cs` | role-match |
| 29 | `ModelRuleTests` | test | transform | `OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs` | role-match |
| 30 | `AuditEntryTests` | test | CRUD | `OLMCP.Server.Tests/Data/TestDatabaseTests.cs` | role-match |
| 31 | `AuditTogetherTests` | test | CRUD | `OLMCP.Server.Tests/Shared/Errors/SaveConflictTests.cs` | role-match |
| 32 | `AuditCheckTests` | test | event-driven | `OLMCP.Server.Tests/Architecture/SliceRuleTests.cs` | partial |
| 33 | `BulkCallGuardTests` | test | event-driven | `OLMCP.Server.Tests/Architecture/SliceRuleTests.cs` | partial |
| 34 | `EmailQueueTests` | test | CRUD | `OLMCP.Server.Tests/Shared/Errors/SaveConflictTests.cs` | role-match |
| 35 | `EmailClaimTests` | test | batch | `OLMCP.Server.Tests/Shared/Errors/SaveConflictTests.cs` | role-match |
| 36 | `EmailRetryTests` | test | batch | `OLMCP.Server.Tests/Hosting/HostReportTests.cs` | role-match |
| 37 | `EmailWorkerTests` | test | batch | `OLMCP.Server.Tests/Hosting/HostReportTests.cs` | role-match |
| 38 | `EmailLimitTests` | test | batch | `OLMCP.Server.Tests/Unit/Shared/Preview/TryCounterTests.cs` | role-match |
| 39 | `EmailEndingTests` | test | event-driven | `OLMCP.Server.Tests/Hosting/HostReportTests.cs` | partial |
| 40 | `MailSettingsTests` | test | transform | `OLMCP.Server.Tests/Unit/Shared/Preview/PreviewSettingsTests.cs` | exact |
| 41 | `MailpitTests` (sender part waits for B-139) | test | request-response | `OLMCP.Server.Tests/Publishing/PublishedAppTests.cs` | partial |
| 42 | `EmailLayoutTests` and its sample files | test | transform | `OLMCP.Server.Tests/Preview/ComingSoonTests.cs` | partial |
| 43 | `OLMCP.Server.Tests/Shared/Logging/LogSafetyTests.cs` (change) | test | file-I/O | itself | exact |
| 44 | `OLMCP.Server.Tests/Data/MigrationTests.cs` (change) | test | batch | itself | exact |
| 45 | `OLMCP.Server.Tests/Support/TestApp.cs` (change) | test support | request-response | itself, `PreviewLock` | exact |
| 46 | `OLMCP.Server.Tests/Support/AppFactory.cs` (change) | test support | request-response | itself | exact |
| 47 | `OLMCP.Server.Tests/Support/` double of `IEmailSender` | test support | request-response | `OLMCP.Server.Tests/Support/CapturedLogs.cs` | partial |
| 48 | `OLMCP.Server.Tests/Support/` own-database fixture | test support | CRUD | `OLMCP.Server.Tests/Support/SampleNotes.cs` | role-match |
| 49 | `OLMCP.Server.Tests/Support/` Mailpit helper | test support | request-response | `OLMCP.Server.Tests/Publishing/PublishedAppTests.cs` | role-match |
| 50 | `OLMCP.Server.Tests/Support/PlantedEndpoints.cs` (change) | test support | request-response | itself | exact |
| 51 | `tools/get-tools.sh` (change) | utility | file-I/O | itself | exact |
| 52 | `tools/get-tools.test.mjs` (change) | test | file-I/O | itself | exact |
| 53 | `tools/` Mailpit start/stop module | utility | event-driven | `tools/with-app.mjs` | role-match |
| 54 | its test | test | event-driven | `tools/with-app.test.mjs` | role-match |
| 55 | `tools/dev.mjs` (waits for B-141) | utility | event-driven | `tools/with-app.mjs` | role-match |
| 56 | its test (waits for B-141) | test | event-driven | `tools/with-app.test.mjs` | role-match |
| 57 | `.github/workflows/ci.yml` (change) | config | batch | itself, web job | role-match |
| 58 | `tools/gates/workflow-content.test.mjs` (change) | test | transform | itself, `installTrial` | exact |
| 59 | `.planning/THREAT-MODEL.md` | doc | none | none | none |
| 60 | `.planning/REQUIREMENTS.md` (link) | doc | none | itself | partial |

## Pattern Assignments

### Entities: Role, RolePermission, AuditEntry, WaitingEmail (model, CRUD)

**Analog:** `OLMCP.Server.Tests/Support/SampleNotes.cs`. It is test code. The server has no entity, no configuration class and no `DbSet` yet, so Phase 4 sets the first pattern.

**Entity, DbSet and row version** (lines 11-27):

```csharp
public sealed class SampleNote
{
    public int Id { get; set; }
    public required string Text { get; set; }
    // The database gives it a new value on every save.
    public byte[] Version { get; set; } = [];
}

public sealed class SampleNoteContext(DbContextOptions<SampleNoteContext> options) : DbContext(options)
{
    public DbSet<SampleNote> Notes => Set<SampleNote>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.Entity<SampleNote>().Property(note => note.Version).IsRowVersion();
}
```

Lines 85-91 show how a save checks the version: set `OriginalValue` of `Version` and `IsModified = true` first.

**Enums (rows 10, 11):** the only enum is `internal enum TryOutcome` in `OLMCP.Server/Shared/Preview/TryCounter.cs:3`. There is no pattern for storing an enum in a column.

**Permission codes (row 4):** the nearest constant is `PageList.Parish` in `OLMCP.Server/Shared/Pages/PageList.cs:9`.

### `OLMCP.Server/Data/AppDbContext.cs` (model, CRUD)

**Today** (line 5):

```csharp
public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options);
```

- Copy `DbSet` and `OnModelCreating` from `SampleNoteContext` above.
- `HostReport.cs:136-148` and `DatabaseHealthCheck.cs:37-40` build an `AppDbContext` directly from options. A new constructor argument breaks both. Anything added in `OnConfiguring` also runs for them.
- No `SaveChanges` override exists anywhere in the repo.

### Migration files (migration, batch)

**Analog:** `OLMCP.Server/Data/Migrations/20261223152925_InitialCreate.cs`. Its `Up` and `Down` are empty, so there is no `InsertData` example. Generate the file with the pinned `dotnet-ef` tool (`.config/dotnet-tools.json`).

- `.editorconfig:6-8` marks the folder as generated code.
- `tools/gates/migration-script.mjs:18` sets the name rule `/^\d{14}_[A-Za-z0-9_]+$/`. Lines 20-28 fail for any other `.cs` file in the folder, so seed helpers must live elsewhere.
- The published script is made idempotent (line 83).

### `AuditCheck` and `BulkCallGuard` (interceptor, event-driven)

`AuditCheck` has no analog. For the guard, only the way an interceptor is nested and added can be copied, from `OLMCP.Server/Shared/Health/DatabaseHealthCheck.cs`: lines 37-40 add it to copied options, lines 69-79 define it.

```csharp
private sealed class StopAfterFailure(CancellationTokenSource stop) : DbCommandInterceptor
{
    public Exception? Error { get; private set; }

    public override Task CommandFailedAsync(
        DbCommand command, CommandErrorEventData eventData, CancellationToken cancellationToken = default)
    {
        Error = eventData.Exception;
        return stop.CancelAsync();
    }
}
```

No `IQueryExpressionInterceptor` exists. Use the research for its body.

**Hand-written lists (row 6):** `OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs:16-24` keeps `PublicRoutes` and `AccessRules` by hand and fails for anything not listed. Use the same idea for audited and not-audited types.

### `RolePermissions` and `EmailQueue` (service, CRUD)

No server class reads or writes tables through a scoped service yet. Copy these parts:

- **Own scope and context:** `HostReport.cs:136-148`.
- **Registration by extension method:** `OLMCP.Server/Shared/Errors/ErrorResponses.cs:20-30`, for example `AddEmail(this IServiceCollection services)`.
- **Limit and time window:** `OLMCP.Server/Shared/Preview/TryCounter.cs:11-50`. This counter lives in memory. The email limit is counted from rows, so only the shape helps.

```csharp
internal sealed class TryCounter(TimeProvider clock)
{
    private const int Limit = 20;
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(15);
```

### `OLMCP.Server/Shared/Email/EmailWorker.cs` (hosted service, batch)

**Analog:** `OLMCP.Server/Shared/Hosting/HostReport.cs`. It is the only hosted service. No `BackgroundService` exists, so the loop itself has no analog.

- Lines 10-15: primary constructor with `ILogger`, `IServiceScopeFactory` and `TimeProvider clock`.
- Line 48: `clock.CreateTimer(...)`, so tests can move time.
- Lines 49-50: work is moved off the start.
- Lines 54-68: stops once, then cancels.
- Lines 150-182: `LoggerMessage` lines.

**Catch-all** (lines 86-101, body shortened):

```csharp
private void ReportMemory()
{
    // An error inside a timer would end the app.
    try
    {
        // ... the work ...
        LogMemory(logger, privateMb, workingSetMb, managedMb);
    }
    catch (Exception)
    {
        LogNoMemory(logger);
    }
}
```

Register it as in `Program.cs:39`: `AddHostedService<HostReport>()`.

### `OLMCP.Server/Shared/Email/MailSettings.cs` (config, transform)

**Analog:** `OLMCP.Server/Shared/Preview/PreviewSettings.cs:4-19` (shortened)

```csharp
internal sealed class PreviewSettings
{
    private PreviewSettings(bool locked, PreviewPass? pass) => (Locked, Pass) = (locked, pass);

    public bool Locked { get; }

    public static PreviewSettings Read(IConfiguration configuration, IHostEnvironment environment, TimeProvider clock)
    {
        var value = configuration["Preview:Lock"];
        // Only the exact word opens. With nothing set, only Development is open.
        var open = value == "off" || (string.IsNullOrEmpty(value) && environment.IsDevelopment());
        return new(!open, PreviewPass.For(configuration["Preview:Code"], clock));
    }
```

- The repo's own settings are never bound with `IOptions`.
- A wrong value is logged without the value: `OLMCP.Server/Shared/Pages/SiteAddress.cs:4-28`, `LogMissing`.
- How the live site is recognized is open (B-140).

### Layouts (utility, transform)

**Analog:** `OLMCP.Server/Shared/Pages/PageHead.cs:15-50`: raw interpolated strings, and every value goes through one encoder:

```csharp
private static string Encode(string value) => HtmlEncoder.Default.Encode(value);
```

- **Second choice:** an embedded HTML file with placeholder comments, `OLMCP.Server/Shared/Preview/PreviewFiles.cs:29-37, 52-62`, with `EmbeddedResource` in the server csproj, lines 37-40.
- **Name:** use `PageList.Parish`. Do not type it again.
- **Colors:** `olmcp.client/src/index.css:19-56` holds the tokens. `ComingSoonTests.cs:301-304` reads them in a test, so a layout test can check that its colors match.
- **Contact details:** their source is open (B-142). Take them as input.

### `OLMCP.Server/Shared/Logging/SafeSink.cs` (utility, transform)

**Change along its own pattern** (lines 40-58, key part):

```csharp
texts.Count > 0 ? new CleanedError(Describe(entry.Exception!)) : entry.Exception,
Holds(entry.MessageTemplate.Text, texts) ? new MessageTemplate([new TextToken(Removed)]) : entry.MessageTemplate,
entry.Properties.Select(field => new LogEventProperty(
    field.Key,
    // EF Core names the connection in two values of its own.
    (framework && field.Key is "server" or "database") || Holds(field.Value, texts)
        ? new ScalarValue(Removed)
        : Shortened(field.Key, field.Value))),
```

- An exception is cleaned only when it holds database texts. A mail exception passes through whole today, with any address in its message. The new rule must cover that case.
- Lines 80-92 walk scalar, list, structure and dictionary values. Put new checks there, so nested values are covered.
- Lines 94-110 describe an error without its message. Reuse `Describe`.
- `[GeneratedRegex]` is used only in tests so far, for example `OLMCP.Server.Tests/Support/TestDatabase.cs:225-226`. Copy that form.
- See point 4 at the top about long paths.

### `OLMCP.Server/Program.cs` (config)

**Failed start** (lines 67-76):

```csharp
// Created now, so a missing time zone stops the start and not a later request.
try
{
    app.Services.GetRequiredService<ParishClock>();
}
catch (Exception error)
{
    app.LogFailedStart(error);
    throw;
}
```

Check the mail settings in the same way. `LogFailedStart` is in `LogSetup.cs:72-78`. The context is registered at `Program.cs:51-52`.

### `BannedSymbols.txt` (config)

One line per symbol: `M:`, `P:` or `T:` plus the full name, then `;Reason.` Only a planned exception gets a pragma with its reason, as in `OLMCP.Server.Tests/Support/TestDatabase.cs:101-103`:

```csharp
#pragma warning disable RS0030 // <reason>
```

`ExecuteUpdate` and `ExecuteDelete` are not banned today. Calls that take SQL text are.

### Package files (config, waits for B-139)

`Directory.Packages.props:8` says "Only versions the owner approved." `tools/gates/project-settings.test.mjs` checks exact version lines, so it changes in the same commit. CI restores in locked mode, so the lock files do too.

### Database tests: roles, audit, queue, claim (test, CRUD)

**Own database:** `SampleNotes.cs:98-125`, `SampleNotesDatabase(DatabaseFixture database) : IAsyncLifetime`. It uses `Main.Guard.CreateAsync` and drops with `Main.Guard.DropAsync(name, CancellationToken.None)`, all inside `DatabaseFixture.WithoutServerWords(...)`. For seeded rows, replace `CreateTablesAsync` with `MigrateAsync` (`DatabaseFixture.cs:47-49`).

**Used by a class:** `SaveConflictTests.cs:11`, `IClassFixture<SampleNotesDatabase>`.

**Context on the shared test database:** `MigrationTests.cs:46-48`. Lines 15-33 check that known and applied migrations are equal and that `HasPendingModelChanges()` is false.

**Two workers, one row:** hold both until each has read. `SampleNotes.cs:36-52`:

```csharp
public Task WaitForTheOtherAsync(int id, CancellationToken cancel)
{
    var mine = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
    var first = waiting.GetOrAdd(id, mine);
    if (first != mine)
    {
        first.SetResult();
    }

    return first.Task.WaitAsync(TimeSpan.FromSeconds(30), cancel);
}
```

`SaveConflictTests.cs:57-77` repeats such a race 10 times.

### Rule tests: ModelRuleTests, AuditCheckTests, BulkCallGuardTests (test)

**Analog:** `OLMCP.Server.Tests/Architecture/SliceRuleTests.cs:22-31`. Each rule has two tests: a planted wrong case is caught, and the real code passes. Planted types live in `PlantedSlices.cs`. Lines 44-46 also forbid `Data` and `Shared` to use `Features`, which binds all new server code.

### Worker tests: retry, worker, limit, ending (test, batch)

**Analog:** `OLMCP.Server.Tests/Hosting/HostReportTests.cs`

- Lines 36-66: `FakeTimeProvider` with `clock.Advance`.
- Lines 390-422: the app gets `services.AddSingleton(clock)` and a captured log sink.
- `LineAsync` polls every 50 ms, for up to 30 s, instead of a fixed sleep.
- For limits without an app, see `OLMCP.Server.Tests/Unit/Shared/Preview/TryCounterTests.cs`.

### `MailSettingsTests` (test, transform)

**Analog:** `PreviewSettingsTests.cs:87-105` (in-memory configuration and `HostingEnvironment`). Lines 77-85 check that `ToString` shows no secret. The failed-start test is `LogSafetyTests.cs:454-466`: `Assert.ThrowsAny<Exception>(() => broken.CreateClient())`, then one "Fatal" entry.

### `EmailLayoutTests` (test, transform)

No saved-output test exists. The nearest is `ComingSoonTests.cs:227-246`, which compares output with a tracked file through `RepositoryFiles.Read(...).ReplaceLineEndings("\n")`. `.gitattributes` keeps text files at LF. Sample files may hold only made-up addresses at `example.*` or `*.test`, or `tools/gates/private-details.mjs:10-22` fails.

### `MailpitTests` and the C# Mailpit helper (test support)

**Analog:** `OLMCP.Server.Tests/Publishing/PublishedAppTests.cs`

**Free port** (lines 283-288) and **stop only the own process** (lines 290-299):

```csharp
private static int FreePort()
{
    using var listener = new TcpListener(IPAddress.Loopback, 0);
    listener.Start();
    return ((IPEndPoint)listener.LocalEndpoint).Port;
}

// Only the process that this test started, and what it started itself.
private static async Task StopAsync(Process process)
{
    if (!process.HasExited)
    {
        process.Kill(entireProcessTree: true);
    }

    await process.WaitForExitAsync(CancellationToken.None);
}
```

Lines 223-249 wait until the program answers and stop early if it has ended. CI runs the tests with `--fail-skips on`, so a missing Mailpit must not be a skip there.

### `LogSafetyTests` (test, file-I/O)

It reads the written log files back. Reuse:

- `Planted()` and `App(...)`, lines 511-514.
- `Written`, lines 532-534, and `Entries` and `Text`, lines 583-592.
- Planted `LoggerMessage` methods, lines 549-575.
- List, map and object values, lines 482-495.
- `PlantedDatabaseError`, lines 613-614, as the model for a planted mail error.

### `TestApp`, `AppFactory` and the sender double (test support)

**Worker switch:** copy `PreviewLock` in `OLMCP.Server.Tests/Support/TestApp.cs:46-70`:

```csharp
// The "Coming soon" lock (D-263), off unless a test says otherwise. Null leaves the setting out.
public string? PreviewLock { get; init; } = "off";

protected override void ConfigureWebHost(IWebHostBuilder builder)
{
    builder.UseSetting("Logs:Folder", LogFiles.Path);
    if (PreviewLock is not null)
    {
        builder.UseSetting("Preview:Lock", PreviewLock);
    }
```

`Support/AppFactoryTests.cs:8-38` proves the default in every environment. Add the same proof for the worker. `AppFactory.cs:30-42` shows the other `init` switches. For a double that records what it gets, see `Support/CapturedLogs.cs:16-28`.

### `tools/get-tools.sh` and its test (utility, file-I/O)

One table row per platform, lines 9-16: `name platform version sha256 release-file`. Download, checksum and unpack then work unchanged (lines 34-59). Mailpit needs `windows-x64` and `linux-x64` rows. A wrong checksum installs nothing:

```bash
actual="$(sha256sum "$dir/archive" | cut -d' ' -f1)"
[ "$actual" = "$sha" ] || fail "wrong SHA-256 for $name $version, nothing installed"
```

The test (`tools/get-tools.test.mjs:12`) fixes the program name to betterleaks. A Mailpit test needs that name as an input to `setUp` (lines 24-53).

### Mailpit start/stop module and `tools/dev.mjs` (utility, event-driven)

**Analog:** `tools/with-app.mjs`

```js
// By its own handle, so no other process is touched.
async function stop(app) {
  app.kill();
  const harder = setTimeout(() => app.kill('SIGKILL'), 10_000);
  await app.done;
  clearTimeout(harder);
}
```

- Lines 37-44: start. Lines 52-64: check that the port is free. Lines 90-100: injected `machine` parts.
- Lines 149-154 and 207-215: stop once on a signal, and remove the listeners.
- Lines 218-219: run only as the main program.
- Test: `tools/with-app.test.mjs:19-70` uses `fakes(...)`, with no real process and no port.
- `tools/dev.mjs` waits for B-141. The module for tests does not.

### `.github/workflows/ci.yml` and its gate (config)

Install step analog, web job, lines 133-134: `bash tools/get-tools.sh betterleaks gitleaks`. The Windows form with `shell: bash` is at lines 264-268.

The gate's rule for one-tool lines (`workflow-content.test.mjs:1012-1013`):

```js
const oneOnly = (line) =>
  (line.includes('get-tools.sh') && !(line.includes('betterleaks') && line.includes('gitleaks'))) ||
```

Follow the named exception `installTrial` (line 1008) for Mailpit, add the step to the exact list (lines 142-172), and add planted samples beside lines 1087-1094. Keep the exception exact, so a scanner line can never pass through it.

## Shared Patterns

### Layout and names
- File-scoped namespace equal to the folder in the server: `OLMCP.Server.Shared.X`. Migrations are the exception.
- Server types are `internal sealed`. They are `partial` where `LoggerMessage` is used. `AppDbContext` is public.
- Primary constructors and collection expressions.
- Test namespaces drop the word "Shared" (`OLMCP.Server.Tests.Logging`), because CA1716 fails the build.
- Tests that need no app sit under `OLMCP.Server.Tests/Unit/`.

### Comments
Short, and they say why. Some name a ruling, such as `(D-263)`. No em dash or en dash.

### Time
**Source:** `Program.cs:45-48`, `OLMCP.Server/Shared/Time/ParishClock.cs:7-21`. **Apply to:** queue, worker, limits, audit entries. Inject `TimeProvider` as `clock`. `DateTime.Now` and similar are banned. Tests use:

```csharp
new FakeTimeProvider(new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero))
```

### Logging
**Source:** `HostReport.cs:150-182`. **Apply to:** all email and audit code. `LoggerMessage` partial methods at the bottom of the class. The text never holds an address, code, link or setting value.

### SQL
No SQL text in application code. Use LINQ, `ExecuteUpdate` and `ExecuteDelete`, and row versions. Migrations are the exception.

### Tests
- `public sealed class XTests`. Method names are full sentences.
- `private static CancellationToken Cancel => TestContext.Current.CancellationToken;`
- Made-up values are marked as such (`PreviewLockTests.cs:12-14`).
- The shared database comes from `[assembly: AssemblyFixture(typeof(DatabaseFixture))]` (`DatabaseFixture.cs:8`).
- Database errors are cleaned by `WithoutServerWords` (`DatabaseFixture.cs:55-68`).

### Node tools
ES modules. A header comment gives usage and exit codes. Outside parts are injected. Errors are named by code only.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `OLMCP.Server/Data/Audit/AuditCheck.cs` | service | event-driven | No `SaveChanges` override or change-tracker check exists |
| `OLMCP.Server/Shared/Email/IEmailSender.cs` | service | request-response | The server has no interface of its own |
| Handler interface for email endings | service | event-driven | Same reason, and no event-style code exists |
| MailKit sender | service | request-response | No SMTP or outside call exists. Waits for B-139 |
| `.planning/THREAT-MODEL.md` | doc | none | No threat model exists. Its approval is open (B-146) |

Parts with no analog inside files that do have one: the `BackgroundService` loop, the query-expression interceptor body, claim and retry columns, `InsertData` seeding, an enum stored in a column, and saved sample files. Use the research for these.

## Metadata

**Analog search scope:** `OLMCP.Server`, `OLMCP.Server.Tests`, `tools`, `tools/gates`, `.github/workflows`, root settings files, `olmcp.client/src/index.css`
**Method:** reading and searching only
**Pattern extraction date:** 2026-12-30
