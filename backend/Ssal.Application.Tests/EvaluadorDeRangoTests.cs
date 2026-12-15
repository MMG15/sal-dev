using Ssal.Domain;

namespace Ssal.Application.Tests;

public class EvaluadorDeRangoTests
{
    private static Ssal.Domain.Analisis CrearAnalisis(decimal? min = null, decimal? max = null, string? valorEsperado = null) =>
        new() { Codigo = "X", Nombre = "Test", Area = "MIC", RangoMin = min, RangoMax = max, ValorEsperado = valorEsperado };

    [Fact]
    public void SinValorCargado_DevuelveNull()
    {
        Assert.Null(EvaluadorDeRango.FueraDeRango(null, CrearAnalisis(valorEsperado: "Ausencia")));
        Assert.Null(EvaluadorDeRango.FueraDeRango("", CrearAnalisis(valorEsperado: "Ausencia")));
    }

    [Theory]
    [InlineData("Ausencia", false)]
    [InlineData("ausencia", false)] // no distingue mayúsculas/minúsculas
    [InlineData("Presencia", true)]
    public void ValorEsperadoTexto_ComparaIgnorandoMayusculas(string valor, bool esperadoFueraDeRango)
    {
        Assert.Equal(esperadoFueraDeRango, EvaluadorDeRango.FueraDeRango(valor, CrearAnalisis(valorEsperado: "Ausencia")));
    }

    [Theory]
    [InlineData("5", false)]
    [InlineData("10", false)]
    [InlineData("4.99", true)]
    [InlineData("10.01", true)]
    public void RangoNumerico_DetectaFueraDeLimites(string valor, bool esperadoFueraDeRango)
    {
        Assert.Equal(esperadoFueraDeRango, EvaluadorDeRango.FueraDeRango(valor, CrearAnalisis(min: 5, max: 10)));
    }

    [Fact]
    public void RangoNumerico_ValorNoNumerico_DevuelveNull()
    {
        Assert.Null(EvaluadorDeRango.FueraDeRango("no numérico", CrearAnalisis(min: 5, max: 10)));
    }

    [Fact]
    public void SinRangoNiValorEsperado_NoEsEvaluable()
    {
        Assert.Null(EvaluadorDeRango.FueraDeRango("cualquier cosa", CrearAnalisis()));
    }
}
