namespace OLMCP.Server.Shared.Security;

internal sealed class RolePermissions
{
    private readonly IReadOnlyList<string> none = [];

    public Task<IReadOnlyList<string>> ForAsync(Guid roleId, CancellationToken cancel) => Task.FromResult(none);
}
