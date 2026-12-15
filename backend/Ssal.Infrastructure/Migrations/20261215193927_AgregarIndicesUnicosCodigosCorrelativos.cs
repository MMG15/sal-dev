using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ssal.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AgregarIndicesUnicosCodigosCorrelativos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_sses_codigo",
                table: "sses",
                column: "codigo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_presupuestos_codigo_rpo",
                table: "presupuestos",
                column: "codigo_rpo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_paquetes_codigo",
                table: "paquetes",
                column: "codigo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_informes_codigo",
                table: "informes",
                column: "codigo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_consultas_codigo",
                table: "consultas",
                column: "codigo",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_sses_codigo",
                table: "sses");

            migrationBuilder.DropIndex(
                name: "IX_presupuestos_codigo_rpo",
                table: "presupuestos");

            migrationBuilder.DropIndex(
                name: "IX_paquetes_codigo",
                table: "paquetes");

            migrationBuilder.DropIndex(
                name: "IX_informes_codigo",
                table: "informes");

            migrationBuilder.DropIndex(
                name: "IX_consultas_codigo",
                table: "consultas");
        }
    }
}
