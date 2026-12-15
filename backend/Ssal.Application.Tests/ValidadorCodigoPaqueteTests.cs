using Ssal.Application.Analisis;

namespace Ssal.Application.Tests;

public class ValidadorCodigoPaqueteTests
{
    [Theory]
    [InlineData("*36", true)]
    [InlineData("*1", true)]
    [InlineData("*123456", true)]
    [InlineData("36", false)]       // falta el asterisco
    [InlineData("*36a", false)]     // sufijo no numérico
    [InlineData("* 36", false)]     // espacio
    [InlineData("**36", false)]     // doble asterisco
    [InlineData("", false)]
    public void TieneFormatoValido_SoloAceptaAsteriscoMasNumero(string codigo, bool esperado)
    {
        Assert.Equal(esperado, ValidadorCodigoPaquete.TieneFormatoValido(codigo));
    }
}
