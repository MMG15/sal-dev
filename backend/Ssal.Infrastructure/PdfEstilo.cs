using System.Reflection;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Ssal.Infrastructure;

// Encabezado, pie de página y paleta compartidos por los 3 PDFs del sistema (Presupuesto, SSE,
// Informe de resultados), para que se vean como el mismo documento institucional.
public static class PdfEstilo
{
    public const string VerdeOscuro = "#0b5f67";
    public const string Teal = "#0f7c86";
    public const string TealClaro = "#e3f4f5";
    public const string GrisTexto = "#444444";
    public const string GrisBorde = "#d1d5db";

    private static byte[]? _logoCache;

    // Firmas escaneadas disponibles, mapeadas por "Nombre Apellido" tal como lo arma
    // ArmarFirmantes. Marta Gaido (aprobación final) y Daniela Ramirez (Responsable de área MIC)
    // están activas; Laura Ortiz y Luciana Ortiz quedan guardadas como recurso embebido, listas
    // para activarse acá el día que firmen desde el sistema.
    private static readonly Dictionary<string, string> _recursoFirma = new()
    {
        ["Marta Gaido"] = "Ssal.Infrastructure.Assets.Firmas.marta_gaido.png",
        ["Daniela Ramirez"] = "Ssal.Infrastructure.Assets.Firmas.daniela_ramirez.png",
        // ["Laura Ortiz"] = "Ssal.Infrastructure.Assets.Firmas.laura_ortiz.png",
        // ["Luciana Ortiz"] = "Ssal.Infrastructure.Assets.Firmas.luciana_ortiz.png",
    };

    private static readonly Dictionary<string, byte[]> _firmaCache = [];

    // Devuelve la imagen de la firma escaneada de esta persona, o null si todavía no tiene una
    // cargada (el bloque de firmas cae de nuevo al formato solo-texto en ese caso).
    public static byte[]? FirmaImagen(string nombreCompleto)
    {
        if (_firmaCache.TryGetValue(nombreCompleto, out var cacheado)) return cacheado;
        if (!_recursoFirma.TryGetValue(nombreCompleto, out var recurso)) return null;

        var asm = Assembly.GetExecutingAssembly();
        using var stream = asm.GetManifestResourceStream(recurso);
        if (stream is null) return null;
        using var mem = new MemoryStream();
        stream.CopyTo(mem);
        var bytes = mem.ToArray();
        _firmaCache[nombreCompleto] = bytes;
        return bytes;
    }

    // El logo se embebe en la DLL (ver Ssal.Infrastructure.csproj) para no depender de en qué
    // carpeta esté corriendo el servidor.
    public static byte[] Logo()
    {
        if (_logoCache is not null) return _logoCache;
        var asm = Assembly.GetExecutingAssembly();
        using var stream = asm.GetManifestResourceStream("Ssal.Infrastructure.Assets.logo.png")
            ?? throw new InvalidOperationException("No se encontró el logo embebido (Assets/logo.png).");
        using var mem = new MemoryStream();
        stream.CopyTo(mem);
        _logoCache = mem.ToArray();
        return _logoCache;
    }

    public static void Encabezado(IContainer container, string tituloDocumento, string numero)
    {
        container.Column(col =>
        {
            col.Item().Row(row =>
            {
                row.ConstantItem(220).Image(Logo()).FitWidth();
                row.RelativeItem().AlignRight().Column(c =>
                {
                    c.Item().Text(tituloDocumento).FontSize(13).Bold().FontColor(VerdeOscuro);
                    c.Item().Text($"N° {numero}").FontSize(11).SemiBold().FontColor(Teal);
                    c.Item().PaddingTop(2).Text("Cel./WhatsApp: 264-4839453").FontSize(8.5f).FontColor(GrisTexto);
                });
            });
            col.Item().PaddingTop(8).LineHorizontal(1.5f).LineColor(Teal);
        });
    }

    // Pie institucional (franja de certificación IRAM/ISO 9001 + datos de contacto del
    // laboratorio), igual en los 3 PDFs del sistema — tal como aparece en los documentos reales
    // del LCC — seguido de la línea propia del sistema (responsable que emitió + página).
    public static void Pie(IContainer container, string responsable, DateTime fechaEmision)
    {
        container.Column(col =>
        {
            col.Item().Background(Teal).Padding(6).Text(
                "Laboratorio con Sistema de Gestión de Calidad Certificado por IRAM según la Norma ISO 9001:2015 con número de registro RI 9000:4150"
            ).FontSize(8).SemiBold().FontColor(Colors.White).AlignCenter();

            col.Item().PaddingTop(3).Text(
                "Avenida Ignacio de la Roza 1516 oeste (5400) Rivadavia – San Juan  |  Tel. (0264) 429-2375/429-2397  |  WhatsApp 264-6710553"
            ).FontSize(7.5f).FontColor(GrisTexto).AlignCenter();

            col.Item().Text(
                "www.uccuyosj.edu.ar  |  lab-control@uccuyo.edu.ar  |  laboratoriograffignaucc@gmail.com"
            ).FontSize(7.5f).FontColor(GrisTexto).AlignCenter();

            col.Item().PaddingTop(4).LineHorizontal(0.5f).LineColor(GrisBorde);
            col.Item().PaddingTop(3).Row(row =>
            {
                row.RelativeItem().Text($"Responsable: {responsable} · Emitido el {fechaEmision:dd/MM/yyyy HH:mm}")
                    .FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                row.AutoItem().Text(t =>
                {
                    t.Span("Página ").FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                    t.CurrentPageNumber().FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                    t.Span(" de ").FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                    t.TotalPages().FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                });
            });
        });
    }

    // Notas legales que el informe de resultados en papel imprime siempre arriba de las firmas
    // (específicas de "resultados", no aplican a Presupuesto ni SSE).
    public static void NotasInforme(IContainer container)
    {
        container.Column(col =>
        {
            col.Spacing(2);
            col.Item().Text("1  Los resultados se refieren exclusivamente a la muestra recibida y analizada.        NOTA: F.R. Fecha de resultados")
                .FontSize(7).FontColor(Colors.Grey.Darken1);
            col.Item().Text("2  El LCC no se hace responsable por el origen y denominación de la muestra que le ha sido confiada al análisis; salvo que la misma haya sido obtenida por personal calificado de éste Laboratorio.")
                .FontSize(7).FontColor(Colors.Grey.Darken1);
            col.Item().Text("3  En la realización de las tareas solicitadas, el LCC no admitirá la presencia de personal ajeno al mismo.")
                .FontSize(7).FontColor(Colors.Grey.Darken1);
        });
    }

    public static IContainer CeldaEncabezadoTabla(IContainer c) => c
        .DefaultTextStyle(t => t.SemiBold().FontColor(Colors.White).FontSize(9))
        .Background(VerdeOscuro).Padding(6);

    public static IContainer CeldaTabla(IContainer c) => c
        .BorderBottom(0.5f).BorderColor(GrisBorde).Padding(6);

    // Bloque de firmas digitales reales (reemplaza la línea en blanco "Persona y cargo (sello)"
    // de los documentos en papel): solo lista a quienes ya firmaron, no a los que faltan. Si hay
    // una firma escaneada cargada para esa persona (ver FirmaImagen), se estampa arriba del
    // nombre, igual que en los informes en papel; si no, queda el formato solo-texto de antes.
    public static void BloqueFirmas(IContainer container, List<(string Nombre, string Cargo)> firmantes, DateTime fechaEmision)
    {
        if (firmantes.Count == 0) return;

        container.Border(1).BorderColor(GrisBorde).Padding(10).Column(c =>
        {
            c.Item().Text("Este documento fue validado digitalmente dentro del sistema por los siguientes responsables:")
                .FontSize(8.5f).Italic();
            c.Item().PaddingTop(10).Row(row =>
            {
                foreach (var f in firmantes)
                {
                    row.RelativeItem().Column(cc =>
                    {
                        var imagen = FirmaImagen(f.Nombre);
                        if (imagen is not null)
                            cc.Item().Height(42).AlignCenter().Image(imagen).FitHeight();
                        else
                            cc.Item().Height(42);

                        cc.Item().PaddingTop(2).BorderTop(0.5f).BorderColor(GrisBorde).PaddingTop(2).AlignCenter()
                            .Text(f.Nombre).SemiBold().FontSize(8.5f);
                        cc.Item().AlignCenter().Text(f.Cargo).FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                        cc.Item().AlignCenter().Text(fechaEmision.ToString("dd/MM/yyyy")).FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                    });
                }
            });
        });
    }

    // A partir del historial de firmas del ciclo vigente, arma la lista (Nombre, Cargo) lista
    // para mostrar: un responsable por área que ya firmó, y la aprobación final si ya se dio.
    public static List<(string Nombre, string Cargo)> ArmarFirmantes(IEnumerable<Ssal.Domain.FirmaDocumento> eventosCicloActual)
    {
        var resultado = new List<(string, string)>();
        foreach (var e in eventosCicloActual.OrderBy(e => e.IdFirma))
        {
            var nombre = $"{e.Firmante.Nombre} {e.Firmante.Apellido}";
            if (e.TipoFirma == "responsable" && e.Area is not null)
                resultado.Add((nombre, $"Responsable de área {e.Area}"));
            else if (e.TipoFirma == "aprobacion")
                resultado.Add((nombre, "Aprobación final — Director Técnico"));
        }
        return resultado;
    }
}
