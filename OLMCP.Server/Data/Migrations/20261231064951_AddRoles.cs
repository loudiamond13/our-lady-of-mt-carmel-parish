using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OLMCP.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddRoles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Roles",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    HasEveryPermission = table.Column<bool>(type: "bit", nullable: false),
                    Version = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Roles", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "RolePermissions",
                columns: table => new
                {
                    RoleId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Permission = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Version = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RolePermissions", x => new { x.RoleId, x.Permission });
                    table.ForeignKey(
                        name: "FK_RolePermissions_Roles_RoleId",
                        column: x => x.RoleId,
                        principalTable: "Roles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Roles_Name",
                table: "Roles",
                column: "Name",
                unique: true);

            // Written once, as plain values: a migration must not change when the code does.
            migrationBuilder.InsertData(
                table: "Roles",
                columns: new[] { "Id", "Name", "HasEveryPermission" },
                values: new object[,]
                {
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "IT Admin", true },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "Parish Admin", false },
                });

            migrationBuilder.InsertData(
                table: "RolePermissions",
                columns: new[] { "RoleId", "Permission" },
                values: new object[,]
                {
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "parish-info.edit" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "schedule.manage" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "news.manage" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "bulletin-board.manage" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "weekly-bulletins.manage" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "pages.manage" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "users.view" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "users.manage" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "roles.manage" },
                    { new Guid("1b8f4468-d360-4798-b163-e24495826470"), "audit.view" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "parish-info.edit" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "schedule.manage" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "news.manage" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "bulletin-board.manage" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "weekly-bulletins.manage" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "pages.manage" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "users.view" },
                    { new Guid("f8119d2b-ff6b-45f1-9ce6-d6adf132b3f2"), "users.manage" },
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RolePermissions");

            migrationBuilder.DropTable(
                name: "Roles");
        }
    }
}
