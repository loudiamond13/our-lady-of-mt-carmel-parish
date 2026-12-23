using OLMCP.Server.Tests.Support;
using Xunit;

namespace OLMCP.Server.Tests.Data;

// Real databases on the test server. Each test removes its own through the guard.
public sealed class TestDatabaseTests(DatabaseFixture database)
{
    private static readonly string Records = DatabaseRecord.DefaultFolder();

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ACreatedDatabaseIsGoneWithItsRecordAfterTheDrop()
    {
        var guard = (await database.DatabaseAsync()).Guard;
        var name = await guard.CreateAsync(Cancel);
        try
        {
            Assert.True(await guard.ExistsAsync(name, Cancel));
            Assert.NotNull(DatabaseRecord.Find(Records, name)?.CreatedAt);

            await guard.DropAsync(name, Cancel);

            Assert.False(await guard.ExistsAsync(name, Cancel));
            Assert.Null(DatabaseRecord.Find(Records, name));
        }
        finally
        {
            await DropIfRecorded(guard, name);
        }
    }

    [Fact]
    public async Task ADatabaseLeftByAFinishedRunIsDroppedAtTheNextStart()
    {
        var guard = (await database.DatabaseAsync()).Guard;
        var name = await guard.CreateAsync(Cancel);
        try
        {
            // The same id with another start time is a process that has finished.
            var record = DatabaseRecord.Find(Records, name)!;
            (record with { ProcessStartedAt = record.ProcessStartedAt.AddHours(-1) }).Save(Records);

            var left = await guard.CleanUpFinishedRunsAsync(Cancel);

            Assert.DoesNotContain(left, line => line.Contains(name, StringComparison.Ordinal));
            Assert.False(await guard.ExistsAsync(name, Cancel));
            Assert.Null(DatabaseRecord.Find(Records, name));
        }
        finally
        {
            await DropIfRecorded(guard, name);
        }
    }

    [Fact]
    public async Task TwoCreatesAtTheSameTimeGiveTwoDatabases()
    {
        var guard = (await database.DatabaseAsync()).Guard;

        var names = await Task.WhenAll(guard.CreateAsync(Cancel), guard.CreateAsync(Cancel));
        try
        {
            Assert.NotEqual(names[0], names[1]);
            Assert.True(await guard.ExistsAsync(names[0], Cancel));
            Assert.True(await guard.ExistsAsync(names[1], Cancel));
        }
        finally
        {
            await DropIfRecorded(guard, names[0]);
            await DropIfRecorded(guard, names[1]);
        }
    }

    // A skip is the only way for a passing run to put a line on the screen.
    [Fact]
    public async Task WhatTheCleanUpLeftInPlaceIsNamedForTheOwner()
    {
        var left = (await database.DatabaseAsync()).LeftInPlace;

        Assert.SkipWhen(left.Count > 0, $"Left in place: {string.Join(' ', left)}");
    }

    private static async Task DropIfRecorded(TestDatabase guard, string name)
    {
        if (DatabaseRecord.Find(Records, name) is not null)
        {
            await guard.DropAsync(name, CancellationToken.None);
        }
    }
}
