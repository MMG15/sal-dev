namespace Ssal.Application.Presupuestos;

public class CambiarEstadoPresupuesto(IPresupuestoRepository repo)
{
    // No todos los presupuestos se transforman en SSE: un presupuesto puede quedar legítimamente
    // en "rechazado" (o nunca salir de "borrador"/"enviado") sin que eso sea un error del sistema.
    private static readonly string[] EstadosValidos = ["borrador", "enviado", "aceptado", "rechazado"];

    public async Task<Resultado> EjecutarAsync(int id, CambiarEstadoPresupuestoCommand cmd)
    {
        var p = await repo.ObtenerAsync(id);
        if (p is null) return Resultado.Fallido("No encontrado");

        if (!EstadosValidos.Contains(cmd.Estado))
            return Resultado.Fallido($"Estado inválido. Valores permitidos: {string.Join(", ", EstadosValidos)}.");

        p.Estado = cmd.Estado;
        await repo.GuardarCambiosAsync();
        return Resultado.Exitoso();
    }
}
