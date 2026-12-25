using Microsoft.EntityFrameworkCore;

namespace OLMCP.Server.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<TrialPelican> TrialPelicans => Set<TrialPelican>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.Entity<TrialPelican>().Property(pelican => pelican.Nickname).HasMaxLength(100);
}
