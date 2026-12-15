using Ssal.Application.Sse;
using Ssal.Domain;
using SseEntity = Ssal.Domain.Sse;

namespace Ssal.Application.Tests.Fakes;

// Solo implementa lo que necesitan los casos de uso cubiertos por tests (AsignarRotulo,
// ActualizarRotulo). El resto tira NotSupportedException a propósito: si un test nuevo
// necesita alguno de esos métodos, hay que implementarlo de verdad, no dejarlo devolver
// cualquier cosa silenciosamente.
public class FakeSseRepository : ISseRepository
{
    public List<SseEntity> Sses { get; } = [];
    public List<RotuloInterno> Rotulos { get; } = [];
    public List<AuditoriaRotulo> Auditorias { get; } = [];

    public Task<SseEntity?> ObtenerConRotulosAsync(int id) =>
        Task.FromResult(Sses.FirstOrDefault(s => s.IdSse == id));

    public Task<bool> ExisteNumeroRotuloAsync(string numeroUnico) =>
        Task.FromResult(Rotulos.Any(r => r.NumeroUnico == numeroUnico));

    public Task<int> ObtenerUltimoNumeroSecuencialRotuloAsync()
    {
        var numeros = Rotulos.Select(r => r.NumeroUnico)
            .Where(n => n.Length > 0 && n.All(char.IsDigit))
            .Select(int.Parse)
            .DefaultIfEmpty(69999);
        return Task.FromResult(numeros.Max());
    }

    public void AgregarRotulo(RotuloInterno rotulo)
    {
        Rotulos.Add(rotulo);
        Sses.First(s => s.IdSse == rotulo.IdSse).RotulosInternos.Add(rotulo);
    }

    public Task<RotuloInterno?> ObtenerRotuloPorIdAsync(int idRotulo) =>
        Task.FromResult(Rotulos.FirstOrDefault(r => r.IdRotulo == idRotulo));

    public Task<bool> ExisteOtroRotuloConNumeroAsync(int idRotulo, string numeroUnico) =>
        Task.FromResult(Rotulos.Any(r => r.IdRotulo != idRotulo && r.NumeroUnico == numeroUnico));

    public void AgregarAuditoriasRotulo(IEnumerable<AuditoriaRotulo> cambios) => Auditorias.AddRange(cambios);

    public Task GuardarCambiosAsync() => Task.CompletedTask;

    // ─── No usados por los tests actuales ──────────────────────────────────
    public Task<(int Total, List<SseResumenDto> Items)> BuscarAsync(string? busqueda, string? estado, string? area, int pagina, int porPagina) => throw new NotSupportedException();
    public Task<SseEntity?> ObtenerDetalleAsync(int id) => throw new NotSupportedException();
    public Task<SseEntity?> ObtenerCompletoParaPdfAsync(int id) => throw new NotSupportedException();
    public Task<SseEntity?> ObtenerAsync(int id) => throw new NotSupportedException();
    public Task<bool> ExisteClienteAsync(int id) => throw new NotSupportedException();
    public Task<bool> ExisteEmpresaAsync(int id) => throw new NotSupportedException();
    public Task<string?> ObtenerCodigoRpoAsync(int idPresupuesto) => throw new NotSupportedException();
    public Task<string?> ObtenerUltimoCodigoAsync(string prefijo) => throw new NotSupportedException();
    public void Agregar(SseEntity sse) => throw new NotSupportedException();
    public Task<RotuloInterno?> ObtenerRotuloConMuestraAsync(int idRotulo) => throw new NotSupportedException();
    public void AgregarMuestra(Muestra muestra) => throw new NotSupportedException();
    public Task<SseEntity?> ObtenerConPresupuestoItemsAsync(int id) => throw new NotSupportedException();
    public void AgregarResultado(Ssal.Domain.Resultado resultado) => throw new NotSupportedException();
}
