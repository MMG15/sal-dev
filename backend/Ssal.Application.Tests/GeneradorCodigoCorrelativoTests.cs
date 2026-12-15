using Ssal.Application.Comun;

namespace Ssal.Application.Tests;

public class GeneradorCodigoCorrelativoTests
{
    [Fact]
    public void SinCodigoPrevio_EmpiezaEn001()
    {
        Assert.Equal("CF-20261215-001", GeneradorCodigoCorrelativo.Siguiente("CF-20261215-", null));
    }

    [Fact]
    public void ConCodigoPrevio_Incrementa()
    {
        Assert.Equal("CF-20261215-002", GeneradorCodigoCorrelativo.Siguiente("CF-20261215-", "CF-20261215-001"));
    }

    [Fact]
    public void CambiaElPrefijo_ReiniciaEn001()
    {
        // Simula el cambio de día: el "último código" que se le pasa ya viene filtrado por
        // prefijo desde el repositorio, así que acá solo se prueba el caso límite de un único
        // dígito worth de diferencia para no depender de esa lógica externa.
        Assert.Equal("CF-20261216-001", GeneradorCodigoCorrelativo.Siguiente("CF-20261216-", null));
    }

    [Fact]
    public void RespetaLaCantidadDeDigitos()
    {
        Assert.Equal("ROT-0001", GeneradorCodigoCorrelativo.Siguiente("ROT-", null, digitos: 4));
    }
}
