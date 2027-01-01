using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data;
using OLMCP.Server.Data.Email;

namespace OLMCP.Server.Shared.Email;

// The one way to ask for an email. It only adds a row to the context, so the caller's save
// stores the email together with its change. No mail server is involved here. After that save
// the worker is woken.
internal sealed class EmailQueue(AppDbContext db, TimeProvider clock, EmailWakeUp? wakeUp = null)
{
    public void Add(string kind, Guid? accountId, Guid? reference)
    {
        if (!EmailKind.All.Contains(kind))
        {
            throw new ArgumentException("This is not a kind of email.", nameof(kind));
        }

        if (kind == EmailKind.AddressChanged)
        {
            throw new ArgumentException($"This kind needs {nameof(AddToOldAddress)}.", nameof(kind));
        }

        db.Add(Waiting(kind, accountId, reference));
        WakeAfterTheSave();
    }

    // The only way an address gets into a row (D-429).
    public void AddToOldAddress(Guid accountId, Guid? reference, string address)
    {
        // Checked here, because a database error would quote the address.
        ArgumentException.ThrowIfNullOrWhiteSpace(address);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(address.Length, WaitingEmail.AddressLength, nameof(address));
        if (!MailSettings.IsPlainAddress(address))
        {
            throw new ArgumentException("This is not one plain email address.", nameof(address));
        }

        var row = db.Add(Waiting(EmailKind.AddressChanged, accountId, reference));
        row.Property(email => email.OldAddress).CurrentValue = address;
        WakeAfterTheSave();
    }

    // EF Core raises this only for a save that worked. Removed first, so it is there once.
    private void WakeAfterTheSave()
    {
        db.SavedChanges -= Wake;
        db.SavedChanges += Wake;
    }

    private void Wake(object? sender, SavedChangesEventArgs saved)
    {
        db.SavedChanges -= Wake;
        wakeUp?.Call();
    }

    // Due at once.
    private WaitingEmail Waiting(string kind, Guid? accountId, Guid? reference)
    {
        var now = clock.GetUtcNow();
        return new() { Kind = kind, AccountId = accountId, Reference = reference, CreatedAt = now, NextTryAt = now };
    }
}
