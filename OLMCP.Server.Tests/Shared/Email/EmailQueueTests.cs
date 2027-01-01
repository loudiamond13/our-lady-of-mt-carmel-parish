using System.Reflection;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Data.Roles;
using OLMCP.Server.Shared.Email;
using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Email;

// The waiting emails. The tests share one database, so each one uses its own reference.
public sealed class EmailQueueTests(OwnDatabase database) : IClassFixture<OwnDatabase>
{
    private static readonly DateTimeOffset Noon = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    // Written by hand, so a new column fails here. No column may hold a code, a token or a link (D-409).
    [Fact]
    public async Task TheTableHoldsExactlyTheseColumns()
    {
        await using var connection = new SqlConnection(database.ConnectionString);
        await connection.OpenAsync(Cancel);

        var columns = await connection.GetSchemaAsync("Columns", [null, null, "WaitingEmails"], Cancel);

        Assert.Equal(
            [
                "AccountId uniqueidentifier null",
                "ClaimId uniqueidentifier null",
                "ClaimedUntil datetimeoffset null",
                "CreatedAt datetimeoffset",
                "FinishedAt datetimeoffset null",
                "Id uniqueidentifier",
                "Kind nvarchar(40)",
                "LastTryAt datetimeoffset null",
                "NextTryAt datetimeoffset",
                "OldAddress nvarchar(254) null",
                "Reference uniqueidentifier null",
                "Status nvarchar(16)",
                "Tries int",
                "Version timestamp",
            ],
            columns.Rows.Cast<System.Data.DataRow>().Select(Described).Order(StringComparer.Ordinal));
    }

    [Fact]
    public async Task TheTableHasOneIndexOnStatusAndNextTryAtAndNoLinkToAnotherTable()
    {
        await using var context = database.Open();

        var table = context.Model.FindEntityType(typeof(WaitingEmail));

        Assert.NotNull(table);
        var index = Assert.Single(table.GetIndexes());
        Assert.Equal(["Status", "NextTryAt"], index.Properties.Select(property => property.Name));
        Assert.False(index.IsUnique);
        Assert.Null(index.GetFilter());
        Assert.Empty(table.GetForeignKeys());
        Assert.Empty(table.GetReferencingForeignKeys());
    }

    [Fact]
    public async Task ARowWithAKindOfANewerReleaseIsKeptAndRead()
    {
        var row = new WaitingEmail { Kind = "kind-of-a-newer-release", Reference = Guid.NewGuid() };
        await SaveAsync(row);

        var read = Assert.Single(await RowsOfAsync(row.Reference!.Value));

        Assert.Equal("kind-of-a-newer-release", read.Kind);
    }

    [Fact]
    public async Task ARowOfEachStatusIsReadBackTheSame()
    {
        var reference = Guid.NewGuid();
        var rows = Enum.GetValues<EmailStatus>()
            .Select((status, number) => new WaitingEmail
            {
                Kind = "invitation",
                AccountId = Guid.NewGuid(),
                Reference = reference,
                Status = status,
                CreatedAt = Noon.AddMinutes(number),
                NextTryAt = Noon.AddMinutes(number + 1),
                Tries = number,
                LastTryAt = Noon.AddMinutes(number + 2),
                FinishedAt = Noon.AddMinutes(number + 3),
                ClaimId = Guid.NewGuid(),
                ClaimedUntil = Noon.AddMinutes(number + 4),
            })
            .ToList();
        await SaveAsync([.. rows]);

        var read = await RowsOfAsync(reference);

        Assert.Equal(["Waiting", "Sent", "Failed", "NotNeeded"], rows.Select(row => row.Status.ToString()));
        Assert.Equal(rows.Select(Held), read.Select(Held));
    }

    // Later phases use these names, so they are written by hand.
    [Fact]
    public void TheSixKindsAreDifferentAndNoneIsEmpty()
    {
        Assert.Equal(
            [
                "sign-in-code",
                "new-password",
                "invitation",
                "confirm-address",
                "address-changed",
                "payment-details-changed",
            ],
            EmailKind.All);
        Assert.Equal(6, EmailKind.All.Distinct(StringComparer.Ordinal).Count());
        Assert.All(EmailKind.All, kind => Assert.False(string.IsNullOrWhiteSpace(kind)));
    }

    [Fact]
    public async Task AnEmailWaitsOnlyAfterTheCallerHasSaved()
    {
        var (account, reference) = (Guid.NewGuid(), Guid.NewGuid());
        var clock = new FakeTimeProvider(Noon);
        await using (var context = database.Open())
        {
            new EmailQueue(context, clock).Add(EmailKind.SignInCode, account, reference);
            clock.Advance(TimeSpan.FromMinutes(1));

            Assert.Empty(await RowsOfAsync(reference));
            await context.SaveChangesAsync(Cancel);
        }

        var row = Assert.Single(await RowsOfAsync(reference));
        Assert.Equal(
            (EmailKind.SignInCode, (Guid?)account, EmailStatus.Waiting, 0),
            (row.Kind, row.AccountId, row.Status, row.Tries));
        // Due at once.
        Assert.Equal((Noon, Noon), (row.CreatedAt, row.NextTryAt));
        Assert.Equal((null, null, null), (row.OldAddress, row.LastTryAt, row.FinishedAt));
        Assert.Equal((null, null), (row.ClaimId, row.ClaimedUntil));
    }

    [Fact]
    public async Task AnEmailCanWaitWithoutAnAccountOrAReference()
    {
        await using var context = database.Open();
        var queue = new EmailQueue(context, new FakeTimeProvider(Noon));
        var kinds = EmailKind.All.Where(kind => kind != EmailKind.AddressChanged).ToList();

        foreach (var kind in kinds)
        {
            queue.Add(kind, null, null);
        }

        var rows = context.ChangeTracker.Entries<WaitingEmail>().Select(entry => entry.Entity).ToList();
        Assert.Equal(kinds.Order(StringComparer.Ordinal), rows.Select(row => row.Kind).Order(StringComparer.Ordinal));
        await context.SaveChangesAsync(Cancel);
    }

    [Fact]
    public async Task WhenSomeoneElseSavedFirstNoEmailWaits()
    {
        var id = await AddRoleAsync("Readers");
        await using var context = database.Open();
        var role = await context.Roles.SingleAsync(entry => entry.Id == id, Cancel);
        await using (var other = database.Open())
        {
            var first = await other.Roles.SingleAsync(entry => entry.Id == id, Cancel);
            first.Name = "Lectors";
            Writer(other).Record(first, "role renamed", AuditActor.System);
            await other.SaveChangesAsync(Cancel);
        }

        role.Name = "Ministers of the Word";
        Writer(context).Record(role, "role renamed", AuditActor.System);
        new EmailQueue(context, new FakeTimeProvider(Noon)).Add(EmailKind.Invitation, null, id);
        Assert.Single(context.ChangeTracker.Entries<WaitingEmail>());

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => context.SaveChangesAsync(Cancel));

        Assert.Empty(await RowsOfAsync(id));
    }

    [Fact]
    public async Task TheNoticeToAnOldAddressKeepsThatAddress()
    {
        var (account, reference) = (Guid.NewGuid(), Guid.NewGuid());
        await using (var context = database.Open())
        {
            new EmailQueue(context, new FakeTimeProvider(Noon))
                .AddToOldAddress(account, reference, "maria.santos@example.test");
            await context.SaveChangesAsync(Cancel);
        }

        var row = Assert.Single(await RowsOfAsync(reference));
        Assert.Equal(
            (EmailKind.AddressChanged, (Guid?)account, "maria.santos@example.test", EmailStatus.Waiting),
            (row.Kind, row.AccountId, row.OldAddress, row.Status));
        Assert.Equal((Noon, Noon, 0), (row.CreatedAt, row.NextTryAt, row.Tries));
    }

    [Fact]
    public void AnAddressThatIsEmptyOrTooLongIsRefused()
    {
        using var context = database.Open();
        var queue = new EmailQueue(context, new FakeTimeProvider(Noon));
        var tooLong = new string('a', 255);

        Assert.All(["", "   ", tooLong], address =>
        {
            var error = Assert.ThrowsAny<ArgumentException>(
                () => queue.AddToOldAddress(Guid.NewGuid(), null, address));
            Assert.DoesNotContain(tooLong, error.Message, StringComparison.Ordinal);
        });
        Assert.Empty(context.ChangeTracker.Entries<WaitingEmail>());

        const string Host = "@example.test";
        queue.AddToOldAddress(Guid.NewGuid(), null, new string('a', 254 - Host.Length) + Host);
        Assert.Single(context.ChangeTracker.Entries<WaitingEmail>());
    }

    [Theory]
    [InlineData("maria.santos")]
    [InlineData("maria.santos@")]
    [InlineData("maria.santos.@example.test")]
    [InlineData("maria.santos@example.test, juan.cruz@example.test")]
    [InlineData("maria.santos@example.test;juan.cruz@example.test")]
    [InlineData("Maria Santos <maria.santos@example.test>")]
    [InlineData("<maria.santos@example.test>")]
    [InlineData(" maria.santos@example.test")]
    [InlineData("maria.santos@example.test\n")]
    [InlineData("maria.santos@example.test\r\nBcc: juan.cruz@example.test")]
    public void AnOldAddressThatIsNotOnePlainAddressIsRefusedAndNotQuoted(string address)
    {
        using var context = database.Open();
        var queue = new EmailQueue(context, new FakeTimeProvider(Noon));

        var error = Assert.Throws<ArgumentException>(() => queue.AddToOldAddress(Guid.NewGuid(), null, address));

        Assert.Equal("address", error.ParamName);
        Assert.DoesNotContain("maria", error.Message, StringComparison.Ordinal);
        Assert.Empty(context.ChangeTracker.Entries<WaitingEmail>());
    }

    [Theory]
    [InlineData("")]
    [InlineData("sign-in")]
    [InlineData("Sign-In-Code")]
    [InlineData("invitation ")]
    public void AKindThatIsNotOneOfTheSixIsRefused(string kind)
    {
        using var context = database.Open();
        var queue = new EmailQueue(context, new FakeTimeProvider(Noon));

        Assert.Throws<ArgumentException>(() => queue.Add(kind, Guid.NewGuid(), null));

        Assert.Empty(context.ChangeTracker.Entries<WaitingEmail>());
    }

    // Without the old address there is nowhere to send this notice.
    [Fact]
    public void TheNoticeOfAChangedAddressCannotBeAskedForWithoutTheOldAddress()
    {
        using var context = database.Open();
        var queue = new EmailQueue(context, new FakeTimeProvider(Noon));

        Assert.Throws<ArgumentException>(() => queue.Add(EmailKind.AddressChanged, Guid.NewGuid(), null));

        Assert.Empty(context.ChangeTracker.Entries<WaitingEmail>());
    }

    // No way in for a code, a token or a link (D-409), and one for an address (D-429).
    [Fact]
    public void TheQueueTakesNoTextButTheKindAndTheOldAddress()
    {
        Assert.Equal(
            [
                "Add(String kind, Guid? accountId, Guid? reference)",
                "AddToOldAddress(Guid accountId, Guid? reference, String address)",
            ],
            typeof(EmailQueue)
                .GetMethods(BindingFlags.Instance | BindingFlags.Static | BindingFlags.Public
                    | BindingFlags.NonPublic | BindingFlags.DeclaredOnly)
                .Where(method => !method.IsPrivate)
                .Select(method => $"{method.Name}({string.Join(", ", method.GetParameters()
                    .Select(parameter => $"{TypeName(parameter.ParameterType)} {parameter.Name}"))})")
                .Order(StringComparer.Ordinal));
        Assert.True(typeof(WaitingEmail).GetProperty(nameof(WaitingEmail.OldAddress))!.SetMethod!.IsPrivate);
    }

    [Fact]
    public async Task TheQueueOfARequestAddsToTheContextOfThatRequest()
    {
        await using var app = AppFactory.WithoutDatabase();
        await using var request = app.Services.CreateAsyncScope();
        await using var another = app.Services.CreateAsyncScope();

        var queue = request.ServiceProvider.GetService<EmailQueue>();

        Assert.NotNull(queue);
        Assert.NotSame(queue, another.ServiceProvider.GetService<EmailQueue>());
        // No database is there, so this also shows that asking for an email opens nothing.
        queue.Add(EmailKind.SignInCode, Guid.NewGuid(), null);
        var context = request.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Single(context.ChangeTracker.Entries<WaitingEmail>());
    }

    private static string TypeName(Type type) =>
        Nullable.GetUnderlyingType(type) is { } inner ? $"{inner.Name}?" : type.Name;

    private static string Described(System.Data.DataRow column)
    {
        var length = column["CHARACTER_MAXIMUM_LENGTH"] is int number ? $"({number})" : "";
        var empty = (string)column["IS_NULLABLE"] == "YES" ? " null" : "";
        return $"{column["COLUMN_NAME"]} {column["DATA_TYPE"]}{length}{empty}";
    }

    // Everything a row holds, in one value that can be compared.
    private static object Held(WaitingEmail row) => (
        (row.Id, row.Kind, row.AccountId, row.Reference, row.OldAddress, row.Status, row.Tries),
        (row.CreatedAt, row.NextTryAt, row.LastTryAt, row.FinishedAt),
        (row.ClaimId, row.ClaimedUntil, Convert.ToHexString(row.Version)));

    private async Task<Guid> AddRoleAsync(string name)
    {
        await using var context = database.Open();
        var role = new Role { Name = name };
        context.Add(role);
        Writer(context).Record(role, "test role added", AuditActor.System);
        await context.SaveChangesAsync(Cancel);
        return role.Id;
    }

    private static AuditWriter Writer(AppDbContext context) =>
        new(context, TimeProvider.System, AuditRules.App, new HttpContextAccessor());

    private async Task SaveAsync(params WaitingEmail[] rows)
    {
        await using var context = database.Open();
        context.AddRange(rows);
        await context.SaveChangesAsync(Cancel);
    }

    private async Task<List<WaitingEmail>> RowsOfAsync(Guid reference)
    {
        await using var context = database.Open();
        return await context.Set<WaitingEmail>()
            .Where(row => row.Reference == reference)
            .OrderBy(row => row.CreatedAt)
            .ToListAsync(Cancel);
    }
}
