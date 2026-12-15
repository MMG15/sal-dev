namespace Ssal.Application.Sse;

// Corrige número/descripción/estado del rótulo. Operación crítica (RF-13/RF-14):
// exige motivo y audita cada campo modificado por separado.
public class ActualizarRotulo(ISseRepository repo)
{
    public async Task<Resultado> EjecutarAsync(int idSse, int idRotulo, ActualizarRotuloCommand cmd, int idUsuario)
    {
        var rotulo = await repo.ObtenerRotuloPorIdAsync(idRotulo);
        if (rotulo is null || rotulo.IdSse != idSse) return Resultado.Fallido("No encontrado");

        var cambiaNumero = cmd.NumeroUnico is not null && cmd.NumeroUnico != rotulo.NumeroUnico;
        var cambiaDescripcion = cmd.Descripcion is not null && cmd.Descripcion != rotulo.Descripcion;
        var cambiaEstado = cmd.Estado is not null && cmd.Estado != rotulo.Estado;

        if (!cambiaNumero && !cambiaDescripcion && !cambiaEstado) return Resultado.Exitoso();

        if (cambiaNumero && await repo.ExisteOtroRotuloConNumeroAsync(rotulo.IdRotulo, cmd.NumeroUnico!))
            return Resultado.Fallido($"El número de rótulo '{cmd.NumeroUnico}' ya existe.");

        if (string.IsNullOrWhiteSpace(cmd.Motivo))
            return Resultado.Fallido("Indicá el motivo de la corrección.");

        var cambios = new List<Ssal.Domain.AuditoriaRotulo>();

        if (cambiaNumero)
        {
            cambios.Add(new Ssal.Domain.AuditoriaRotulo { Campo = "numero_unico", ValorAnterior = rotulo.NumeroUnico, ValorNuevo = cmd.NumeroUnico! });
            rotulo.NumeroUnico = cmd.NumeroUnico!;
        }

        if (cambiaDescripcion)
        {
            cambios.Add(new Ssal.Domain.AuditoriaRotulo { Campo = "descripcion", ValorAnterior = rotulo.Descripcion, ValorNuevo = cmd.Descripcion });
            rotulo.Descripcion = cmd.Descripcion;
        }

        if (cambiaEstado)
        {
            cambios.Add(new Ssal.Domain.AuditoriaRotulo { Campo = "estado", ValorAnterior = rotulo.Estado, ValorNuevo = cmd.Estado! });
            rotulo.Estado = cmd.Estado!;
        }

        foreach (var cambio in cambios)
        {
            cambio.IdRotulo = rotulo.IdRotulo;
            cambio.IdUsuario = idUsuario;
            cambio.Motivo = cmd.Motivo;
            cambio.FechaCambio = DateTime.UtcNow;
        }
        repo.AgregarAuditoriasRotulo(cambios);

        await repo.GuardarCambiosAsync();
        return Resultado.Exitoso();
    }
}
