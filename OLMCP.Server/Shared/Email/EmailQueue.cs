using OLMCP.Server.Data;

namespace OLMCP.Server.Shared.Email;

internal sealed class EmailQueue(AppDbContext db, TimeProvider clock)
{
    public void Add(string kind, Guid? accountId, Guid? reference) => _ = (db, clock, kind, accountId, reference);

    public void AddToOldAddress(Guid accountId, Guid? reference, string address) =>
        _ = (db, clock, accountId, reference, address);
}
