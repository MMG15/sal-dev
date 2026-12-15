namespace Ssal.Application.Comun;

// Mismo formato de código en Consultas (CF-), Presupuestos (RPO-) y SSE (SSE-): prefijo +
// fecha + correlativo reiniciado por día. Antes esta lógica estaba copiada y pegada en varios
// controllers; a medida que se migra cada módulo, pasa a usar esto. (El número de rótulo interno
// usa su propia numeración secuencial global, ver AsignarRotulo.GenerarNumeroBaseAsync.)
public static class GeneradorCodigoCorrelativo
{
    // digitos: 3 para todos los códigos del sistema que usan este generador (CF-, RPO-, SSE-).
    public static string Siguiente(string prefijo, string? ultimoCodigoConElMismoPrefijo, int digitos = 3)
    {
        var siguiente = 1;
        if (ultimoCodigoConElMismoPrefijo is not null)
        {
            var partes = ultimoCodigoConElMismoPrefijo.Split('-');
            if (partes.Length == 3 && int.TryParse(partes[2], out var n))
                siguiente = n + 1;
        }
        return $"{prefijo}{siguiente.ToString($"D{digitos}")}";
    }
}
