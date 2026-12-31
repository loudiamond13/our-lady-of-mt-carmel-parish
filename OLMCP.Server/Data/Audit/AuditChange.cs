namespace OLMCP.Server.Data.Audit;

// One changed field. Old and new are empty unless a rule keeps the values of the field.
internal sealed record AuditChange(string Field, string? Old, string? New);
