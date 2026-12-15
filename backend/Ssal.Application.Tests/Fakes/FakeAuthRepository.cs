using Ssal.Application.Auth;
using Ssal.Domain;

namespace Ssal.Application.Tests.Fakes;

// Repositorio falso en memoria: evita depender de Postgres real para probar la lógica de
// negocio de los casos de uso. Cada módulo que se cubra con tests necesita uno de estos.
public class FakeAuthRepository : IAuthRepository
{
    public List<Usuario> Usuarios { get; } = [];
    public List<AuditoriaSistema> Auditorias { get; } = [];

    public Task<Usuario?> ObtenerActivoPorEmailAsync(string email) =>
        Task.FromResult(Usuarios.FirstOrDefault(u => u.Email == email && u.Activo));

    public Task<Usuario?> ObtenerAsync(int id) =>
        Task.FromResult(Usuarios.FirstOrDefault(u => u.IdUsuario == id));

    public void AgregarAuditoria(AuditoriaSistema entrada) => Auditorias.Add(entrada);

    public Task GuardarCambiosAsync() => Task.CompletedTask;
}

public class FakeHashDeContrasenas : Comun.IHashDeContrasenas
{
    // Hash "falso": para el test no hace falta BCrypt real, alcanza con que Verificar
    // reconozca la contraseña en texto plano que el propio test sembró como "hash".
    public string Hashear(string passwordPlano) => passwordPlano;
    public bool Verificar(string passwordPlano, string hash) => passwordPlano == hash;
}

public class FakeGeneradorToken : IGeneradorToken
{
    public string GenerarPara(Usuario usuario) => $"token-falso-{usuario.IdUsuario}";
}
