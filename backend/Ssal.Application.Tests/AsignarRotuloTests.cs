using Ssal.Application.Sse;
using Ssal.Application.Tests.Fakes;
using Ssal.Domain;
using SseEntity = Ssal.Domain.Sse;

namespace Ssal.Application.Tests;

public class AsignarRotuloTests
{
    private static (AsignarRotulo caso, FakeSseRepository repo) Preparar(params SseEntity[] sses)
    {
        var repo = new FakeSseRepository();
        repo.Sses.AddRange(sses);
        return (new AsignarRotulo(repo), repo);
    }

    private static SseEntity NuevaSse(int id) => new() { IdSse = id, CreadoPor = 1, Area = "MIC" };

    [Fact]
    public async Task SinRotulosPrevios_AsignaElSiguienteNumeroSecuencial()
    {
        var (caso, repo) = Preparar(NuevaSse(1));
        // simula que ya existen rótulos reales 70000..70029 (como la migración de esta sesión)
        for (var n = 70000; n <= 70029; n++)
            repo.Rotulos.Add(new RotuloInterno { IdRotulo = n, IdSse = 99, NumeroUnico = n.ToString(), AsignadoPor = 1 });

        var resultado = await caso.EjecutarAsync(1, new AsignarRotuloCommand(null, null, null), idUsuario: 1);

        Assert.True(resultado.Ok);
        Assert.Equal("70030", resultado.Valor!.Single().NumeroUnico);
    }

    [Fact]
    public async Task SinNingunRotuloEnElSistema_EmpiezaEn70000()
    {
        var (caso, _) = Preparar(NuevaSse(1));

        var resultado = await caso.EjecutarAsync(1, new AsignarRotuloCommand(null, null, null), idUsuario: 1);

        Assert.True(resultado.Ok);
        Assert.Equal("70000", resultado.Valor!.Single().NumeroUnico);
    }

    [Fact]
    public async Task VariasMuestrasRepetidas_ComparteNumeroBaseConSufijoDeLetra()
    {
        var (caso, _) = Preparar(NuevaSse(1));

        var resultado = await caso.EjecutarAsync(1, new AsignarRotuloCommand(null, null, Cantidad: 3), idUsuario: 1);

        Assert.True(resultado.Ok);
        var numeros = resultado.Valor!.Select(r => r.NumeroUnico).ToList();
        Assert.Equal(["70000-A", "70000-B", "70000-C"], numeros);
    }

    [Fact]
    public async Task NumeroManual_RechazaSiYaExiste()
    {
        var (caso, repo) = Preparar(NuevaSse(1));
        repo.Rotulos.Add(new RotuloInterno { IdRotulo = 1, IdSse = 99, NumeroUnico = "70005", AsignadoPor = 1 });

        var resultado = await caso.EjecutarAsync(1, new AsignarRotuloCommand("70005", null, null), idUsuario: 1);

        Assert.False(resultado.Ok);
        Assert.Contains("ya existe", resultado.Error);
    }

    [Fact]
    public async Task SseConRotuloYaAsignado_NoPermiteAsignarOtro()
    {
        var sse = NuevaSse(1);
        var (caso, repo) = Preparar(sse);
        var existente = new RotuloInterno { IdRotulo = 1, IdSse = 1, NumeroUnico = "70000", AsignadoPor = 1 };
        repo.Rotulos.Add(existente);
        sse.RotulosInternos.Add(existente);

        var resultado = await caso.EjecutarAsync(1, new AsignarRotuloCommand(null, null, null), idUsuario: 1);

        Assert.False(resultado.Ok);
    }

    [Fact]
    public async Task CantidadSuperaElMaximo_Rechaza()
    {
        var (caso, _) = Preparar(NuevaSse(1));

        var resultado = await caso.EjecutarAsync(1, new AsignarRotuloCommand(null, null, Cantidad: 21), idUsuario: 1);

        Assert.False(resultado.Ok);
    }
}
