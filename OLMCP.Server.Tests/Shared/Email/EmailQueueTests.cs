using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data.Email;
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
