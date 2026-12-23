using System.Collections.Concurrent;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;

// A made-up thing that two people can edit, for SaveConflictTests. The real app never has it.
namespace OLMCP.Server.Tests.Support.Planted;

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

public sealed record SampleNoteText([Required] string? Text);

// The version travels as base64 text. A row version is 8 bytes.
public sealed record SampleNoteEdit([Required] string? Text, [Required, Length(8, 8)] byte[]? Version);

public sealed record SampleNoteAnswer(int Id, string Text, byte[] Version);

// Holds two saves until both have read the note, so only the database can tell them apart.
public sealed class SaveMeeting
{
    private readonly ConcurrentDictionary<int, TaskCompletionSource> waiting = new();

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
}

[ApiController, Route("api/v1/sample-notes"), Authorize(PlantedAccessController.Policy)]
public sealed class SampleNoteController(SampleNoteContext notes, SaveMeeting meeting) : ControllerBase
{
    [HttpPost]
    public async Task<SampleNoteAnswer> Add(SampleNoteText input, CancellationToken cancel)
    {
        var note = new SampleNote { Text = input.Text! };
        notes.Add(note);
        await notes.SaveChangesAsync(cancel);
        return Answer(note);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SampleNoteAnswer>> Load(int id, CancellationToken cancel) =>
        await notes.Notes.FindAsync([id], cancel) is { } note ? Answer(note) : NotFound();

    [HttpPut("{id:int}")]
    public async Task<ActionResult<SampleNoteAnswer>> Save(
        int id, SampleNoteEdit edit, [FromQuery] bool together, CancellationToken cancel)
    {
        var note = await notes.Notes.FindAsync([id], cancel);
        if (note is null)
        {
            return NotFound();
        }

        if (together)
        {
            await meeting.WaitForTheOtherAsync(id, cancel);
        }

        var saved = notes.Entry(note);
        // The database compares this with the row, so a change after the load is caught too.
        saved.Property(entry => entry.Version).OriginalValue = edit.Version!;
        note.Text = edit.Text!;
        // Without this, unchanged text sends no update, and an old version passes unchecked.
        saved.Property(entry => entry.Text).IsModified = true;
        await notes.SaveChangesAsync(cancel);
        return Answer(note);
    }

    private static SampleNoteAnswer Answer(SampleNote note) => new(note.Id, note.Text, note.Version);
}

// The sample's own temporary database. The guard makes it, adds the tables and drops it.
public sealed class SampleNotesDatabase(DatabaseFixture database) : IAsyncLifetime
{
    private string? name;

    public TemporaryDatabase Main { get; private set; } = null!;

    public string ConnectionString { get; private set; } = "";

    public async ValueTask InitializeAsync()
    {
        var cancel = TestContext.Current.CancellationToken;
        Main = await database.DatabaseAsync();
        await DatabaseFixture.WithoutServerWords(async () =>
        {
            name = await Main.Guard.CreateAsync(cancel);
            ConnectionString = await Main.Guard.CreateTablesAsync<SampleNoteContext>(name, options => new(options), cancel);
        });
    }

    public async ValueTask DisposeAsync()
    {
        if (name is not null)
        {
            await DatabaseFixture.WithoutServerWords(() => Main.Guard.DropAsync(name, CancellationToken.None));
        }
    }
}
