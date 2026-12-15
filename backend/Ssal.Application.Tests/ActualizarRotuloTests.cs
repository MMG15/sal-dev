using Ssal.Application.Sse;
using Ssal.Application.Tests.Fakes;
using Ssal.Domain;

namespace Ssal.Application.Tests;

public class ActualizarRotuloTests
{
    private static (ActualizarRotulo caso, FakeSseRepository repo, RotuloInterno rotulo) Preparar()
    {
        var repo = new FakeSseRepository();
        var rotulo = new RotuloInterno { IdRotulo = 1, IdSse = 1, NumeroUnico = "70000", Descripcion = "Original", Estado = "activo", AsignadoPor = 1 };
        repo.Rotulos.Add(rotulo);
        return (new ActualizarRotulo(repo), repo, rotulo);
    }

    [Fact]
    public async Task CambiarNumero_SinMotivo_Rechaza()
    {
        var (caso, _, rotulo) = Preparar();

        var resultado = await caso.EjecutarAsync(rotulo.IdSse, rotulo.IdRotulo, new ActualizarRotuloCommand("70001", null, null, null), idUsuario: 2);

        Assert.False(resultado.Ok);
        Assert.Equal("70000", rotulo.NumeroUnico); // no se aplicó el cambio
    }

    [Fact]
    public async Task CambiarNumero_ConMotivo_AplicaYAudita()
    {
        var (caso, repo, rotulo) = Preparar();

        var resultado = await caso.EjecutarAsync(rotulo.IdSse, rotulo.IdRotulo,
            new ActualizarRotuloCommand("70001", null, null, "Pedido del laboratorio"), idUsuario: 2);

        Assert.True(resultado.Ok);
        Assert.Equal("70001", rotulo.NumeroUnico);
        var auditoria = Assert.Single(repo.Auditorias);
        Assert.Equal("numero_unico", auditoria.Campo);
        Assert.Equal("70000", auditoria.ValorAnterior);
        Assert.Equal("70001", auditoria.ValorNuevo);
        Assert.Equal("Pedido del laboratorio", auditoria.Motivo);
        Assert.Equal(2, auditoria.IdUsuario);
    }

    [Fact]
    public async Task CambiarNumero_ADuplicado_Rechaza()
    {
        var (caso, repo, rotulo) = Preparar();
        repo.Rotulos.Add(new RotuloInterno { IdRotulo = 2, IdSse = 1, NumeroUnico = "70001", AsignadoPor = 1 });

        var resultado = await caso.EjecutarAsync(rotulo.IdSse, rotulo.IdRotulo,
            new ActualizarRotuloCommand("70001", null, null, "motivo"), idUsuario: 2);

        Assert.False(resultado.Ok);
    }

    [Fact]
    public async Task SinCambiosReales_NoExigeMotivo()
    {
        var (caso, repo, rotulo) = Preparar();

        var resultado = await caso.EjecutarAsync(rotulo.IdSse, rotulo.IdRotulo,
            new ActualizarRotuloCommand("70000", "activo", null, null), idUsuario: 2);

        Assert.True(resultado.Ok);
        Assert.Empty(repo.Auditorias);
    }
}
