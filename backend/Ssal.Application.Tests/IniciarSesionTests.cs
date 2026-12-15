using Ssal.Application.Auth;
using Ssal.Application.Tests.Fakes;
using Ssal.Domain;

namespace Ssal.Application.Tests;

public class IniciarSesionTests
{
    private static (IniciarSesion caso, FakeAuthRepository repo) Preparar()
    {
        var repo = new FakeAuthRepository();
        repo.Usuarios.Add(new Usuario
        {
            IdUsuario = 1,
            Nombre = "Marta",
            Apellido = "Gaido",
            Email = "admin@ssal.uccuyo.edu.ar",
            PasswordHash = "Admin1234!",
            Activo = true,
            IdRol = 1,
            Rol = new Rol { IdRol = 1, Codigo = "ROL-01", Nombre = "Admin general" }
        });
        return (new IniciarSesion(repo, new FakeHashDeContrasenas(), new FakeGeneradorToken()), repo);
    }

    [Fact]
    public async Task CredencialesCorrectas_DevuelveTokenYAuditaOk()
    {
        var (caso, repo) = Preparar();

        var resultado = await caso.EjecutarAsync("admin@ssal.uccuyo.edu.ar", "Admin1234!");

        Assert.True(resultado.Ok);
        Assert.Equal("token-falso-1", resultado.Valor!.Token);
        Assert.Contains(repo.Auditorias, a => a.Accion == "login_ok" && a.IdUsuario == 1);
    }

    [Fact]
    public async Task PasswordIncorrecta_FallaYAuditaFallido()
    {
        var (caso, repo) = Preparar();

        var resultado = await caso.EjecutarAsync("admin@ssal.uccuyo.edu.ar", "mala");

        Assert.False(resultado.Ok);
        Assert.Contains(repo.Auditorias, a => a.Accion == "login_fallido" && a.Objetivo == "admin@ssal.uccuyo.edu.ar");
    }

    [Fact]
    public async Task UsuarioInexistente_Falla()
    {
        var (caso, _) = Preparar();

        var resultado = await caso.EjecutarAsync("noexiste@x.com", "cualquiera");

        Assert.False(resultado.Ok);
    }

    [Fact]
    public async Task UsuarioDesactivado_NoPuedeLoguearse()
    {
        var (caso, repo) = Preparar();
        repo.Usuarios[0].Activo = false;

        var resultado = await caso.EjecutarAsync("admin@ssal.uccuyo.edu.ar", "Admin1234!");

        Assert.False(resultado.Ok);
    }
}
