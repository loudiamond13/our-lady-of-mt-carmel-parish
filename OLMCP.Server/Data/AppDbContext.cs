using Microsoft.EntityFrameworkCore;

namespace OLMCP.Server.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options);
