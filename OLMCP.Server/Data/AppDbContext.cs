using Microsoft.EntityFrameworkCore;
using OLMCP.Server.Data.Roles;

namespace OLMCP.Server.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Role> Roles => Set<Role>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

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
            grant.HasOne<Role>().WithMany().HasForeignKey(entry => entry.RoleId);
        });
    }
}
