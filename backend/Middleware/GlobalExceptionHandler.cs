using Microsoft.AspNetCore.Diagnostics;

namespace Ssal.Api.Middleware;

// Último nivel de defensa: cualquier excepción no capturada por un caso de uso (que normalmente
// devuelve Resultado.Fallido en vez de tirar una excepción) cae acá. Se registra completa en el
// log y se devuelve un ProblemDetails genérico (RFC 9110), sin filtrar el detalle interno al
// cliente ni dejar la request sin ningún rastro.
public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        logger.LogError(exception, "Excepción no controlada en {Metodo} {Path}", httpContext.Request.Method, httpContext.Request.Path);

        httpContext.Response.StatusCode = StatusCodes.Status500InternalServerError;
        httpContext.Response.ContentType = "application/problem+json";

        await httpContext.Response.WriteAsJsonAsync(new
        {
            type = "https://tools.ietf.org/html/rfc9110#section-15.6.1",
            title = "Ocurrió un error inesperado. Reportalo con el id de abajo.",
            status = StatusCodes.Status500InternalServerError,
            traceId = httpContext.TraceIdentifier
        }, cancellationToken);

        return true;
    }
}
