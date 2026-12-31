using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using OLMCP.Server.Data.Audit;
using OLMCP.Server.Data.Email;
using OLMCP.Server.Data.Roles;

namespace OLMCP.Server.Data;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) => ChangeTracker.Tracked += Read.OnTracked;

    public DbSet<Role> Roles => Set<Role>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    internal DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();

    internal DbSet<WaitingEmail> WaitingEmails => Set<WaitingEmail>();

    internal ReadItems Read { get; } = new(AuditRules.App);

    // Every way of saving ends in one of these two.
    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        var added = Checked();
        var rows = base.SaveChanges(acceptAllChangesOnSuccess);
        added.ForEach(Read.Add);
        return rows;
    }

    public override async Task<int> SaveChangesAsync(
        bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        var added = Checked();
        var rows = await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
        added.ForEach(Read.Add);
        return rows;
    }

    // Refuses the save, or gives what it adds: known once the save has worked.
    private List<object> Checked()
    {
        AuditCheck.RefuseUnrecorded(ChangeTracker, AuditRules.App);
        return [.. ChangeTracker.Entries().Where(entry => entry.State == EntityState.Added).Select(entry => entry.Entity)];
    }

    // Here, so that a context built from options alone has the guard too.
    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) =>
        optionsBuilder.AddInterceptors(BulkCallGuard.Instance);

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Role>(role =>
        {
            role.Property(entry => entry.Name).HasMaxLength(100);
            role.HasIndex(entry => entry.Name).IsUnique();
            role.Property(entry => entry.Version).IsRowVersion();
        });

        modelBuilder.Entity<RolePermission>(grant =>
        {
            grant.HasKey(entry => new { entry.RoleId, entry.Permission });
            grant.Property(entry => entry.Permission).HasMaxLength(64);
            grant.Property(entry => entry.Version).IsRowVersion();
            // The database removes no permission by itself, so a delete has to read them, and the entry holds them (D-439).
            grant.HasOne<Role>().WithMany().HasForeignKey(entry => entry.RoleId).OnDelete(DeleteBehavior.ClientCascade);
        });

        modelBuilder.Entity<AuditEntry>(audit =>
        {
            audit.Property(entry => entry.ActorKind).HasMaxLength(16).HasConversion(
                kind => kind.ToString().ToLowerInvariant(),
                text => Enum.Parse<AuditActorKind>(text, true));
            audit.Property(entry => entry.ActorName).HasMaxLength(AuditRules.TextLength);
            audit.Property(entry => entry.Action).HasMaxLength(AuditRules.TextLength);
            audit.Property(entry => entry.ItemKind).HasMaxLength(64);
            audit.Property(entry => entry.ItemName).HasMaxLength(AuditRules.TextLength);
            // One text column and no table of its own, so a save holds only whole entries.
            audit.Property(entry => entry.Changes).HasConversion(
                changes => JsonSerializer.Serialize(changes, (JsonSerializerOptions?)null),
                text => JsonSerializer.Deserialize<List<AuditChange>>(text, (JsonSerializerOptions?)null)!,
                new ValueComparer<IReadOnlyList<AuditChange>>(
                    (left, right) => left!.SequenceEqual(right!),
                    changes => changes.Aggregate(0, (hash, change) => HashCode.Combine(hash, change)),
                    changes => changes.ToList()));
            audit.Property(entry => entry.IpAddress).HasMaxLength(45);
            audit.Property(entry => entry.Version).IsRowVersion();
            audit.HasIndex(entry => entry.At);
            audit.HasIndex(entry => new { entry.ItemKind, entry.ItemId });
        });

        modelBuilder.Entity<WaitingEmail>(email =>
        {
            email.Property(entry => entry.Kind).HasMaxLength(40);
            email.Property(entry => entry.OldAddress).HasMaxLength(WaitingEmail.AddressLength);
            email.Property(entry => entry.Status).HasMaxLength(16).HasConversion(
                status => status.ToString().ToLowerInvariant(),
                text => Enum.Parse<EmailStatus>(text, true));
            email.Property(entry => entry.Version).IsRowVersion();
            email.HasIndex(entry => new { entry.Status, entry.NextTryAt });
        });
    }
}
