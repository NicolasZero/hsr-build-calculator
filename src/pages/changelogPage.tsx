import { CheckCircleIcon, GiftIcon } from "@phosphor-icons/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const releases = [
    {
        version: "0.5.0",
        changes: [
            "Se agrego un apartado de configuraciones",
            "Se hicieron cambios en el diseño de la aplicacion (color y estilos)",
            "Se agrego el modulo para calcular la velocidad",
        ],
    },
    {
        version: "0.4.0",
        changes: [
            "Se agrego un apartado para calcular el daño que hace un personaje",
            "Se agregaron pequeños detalles esteticos en los otros 3 apartados",
            "Se modifico el area de buffos del apartado de registro de personaje para agregar mas tipos de buffos (exultacion y ruptura)",
            "Se agrego un filtro a las graficas de estadisticas",
        ],
    },
    {
        version: "0.3.0",
        changes: [
            "Se agrego un nuevo apartado para crear teams usando los personajes registrados",
            "Se agrego una grafica que calcula los buffos que recibe un personaje de sus compañeros de team",
            "Se modifico el apartado de registrar personaje para agregar buffos dinámicos (escalables)",
            "Se agrego un apartado para ver todos los personajes registrados",
        ],
    },
    {
        version: "0.2.0",
        changes: [
            "Se cambio el formulario para que el registro de personajes sea individual",
            "Almacenamiento local agregado. Ahora los personajes registrados no se pierden al refrescar la pagina o cerrar la aplicación",
            "Se agrego un boton para cambiar el idioma",
        ],
    },
    {
        version: "0.1.0",
        changes: [
            "Se creo un formulario para registrar teams y especificar los personajes",
            "Se agrego el area para especificar los datos bases",
            "Se agrego la posibilidad de especificar que buffos aporta o recibe un personaje",
            "Se agrego una grafica que compara el aporte de los buffos segun las stats",
            "Se agrego un area para especificar los artefactos equipados del personaje",
            "Se agrego un boton para cambiar el tema de la aplicación (claro/oscuro)",
        ],
    },
] as const

export default function ChangelogPage() {
    return (
        <main className="container mx-auto min-h-[calc(100vh-140px)] max-w-4xl px-4 py-8">
            <header className="mb-8 flex items-center gap-3 border bg-muted/40 p-4">
                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <GiftIcon size={32} weight="duotone" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Registro de cambios</h1>
                    <p className="text-sm text-muted-foreground">
                        Evolución y novedades de la aplicación
                    </p>
                </div>
            </header>

            <section className="space-y-5" aria-label="Historial de versiones">
                {releases.map((release, index) => (
                    <Card key={release.version} className="relative overflow-visible">
                        {index === 0 && (
                            <span className="absolute -top-2 right-4 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-amber-950">
                                MÁS RECIENTE
                            </span>
                        )}
                        <CardHeader className="border-b">
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <CheckCircleIcon
                                    size={22}
                                    weight="duotone"
                                    className="text-primary"
                                />
                                Versión {release.version}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4">
                            <ul className="space-y-3">
                                {release.changes.map((change) => (
                                    <li
                                        key={change}
                                        className="flex items-start gap-3 text-sm leading-relaxed"
                                    >
                                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                                        <span>{change}</span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                ))}
            </section>
        </main>
    )
}