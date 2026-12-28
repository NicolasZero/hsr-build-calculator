import { CheckCircleIcon, ShootingStarIcon } from "@phosphor-icons/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const releases = [
    {
        version: "0.7",
        changes: [
            "Se agregó la lista de cambios y novedades",
            "Se cambio el selector de personajes del módulo de daño",
            "Se agregaron más opciones al módulo de daño",
            "Se modifico el selector de buffos en el modulo de creacion de personajes"
        ],
    },
    {
        version: "0.6",
        changes: [
            "Se agregó el cálculo de Exultacion al módulo de daño",
            "Se agregó el cálculo de Ultra Ruptura al módulo de daño",
            "Se agregó la carga de personajes y equipos desde el calculador",
            "Se agregó el módulo de configuraciones",
            "Se agregó la exportación e importación de personajes y equipos",
            "Se modificó el módulo de cálculo de daño para hacerlo más completo"
        ],
    },
    {
        version: "0.5",
        changes: [
            "Se agregó un módulo de configuraciones",
            "Se hicieron cambios en el diseño de la aplicación (color y estilos)",
            "Se agregó el módulo para calcular la velocidad",
        ],
    },
    {
        version: "0.4",
        changes: [
            "Se agregó un módulo para calcular el daño que hace un personaje",
            "Se agregaron pequeños detalles estéticos en los otros módulos",
            "Se modificó el área de buffs del módulo de registro de personaje para agregar más tipos de buffs (Exultación y ruptura)",
            "Se agregó un filtro a las gráficas de estadísticas",
        ],
    },
    {
        version: "0.3",
        changes: [
            "Se agregó un nuevo módulo para crear equipos usando los personajes registrados",
            "Se agregó una gráfica que calcula los buffs que recibe un personaje de sus compañeros de equipo",
            "Se modificó el módulo de registrar personaje para agregar buffs dinámicos (escalables)",
            "Se agregó un módulo para ver todos los personajes registrados",
        ],
    },
    {
        version: "0.2",
        changes: [
            "Se cambió el formulario para que el registro de personajes sea individual",
            "Almacenamiento local agregado. Ahora los personajes registrados no se pierden al refrescar la pagina o cerrar la aplicación",
            "Se agregó un botón para cambiar el idioma",
        ],
    },
    {
        version: "0.1",
        changes: [
            "Se creó un formulario para registrar equipos y especificar los personajes",
            "Se agregó el área para especificar los datos base",
            "Se agregó la posibilidad de especificar qué buffs aporta o recibe un personaje",
            "Se agregó una gráfica que compara el aporte de los buffs según las estadísticas",
            "Se agregó un área para especificar los artefactos equipados del personaje",
            "Se agregó un botón para cambiar el tema de la aplicación (claro/oscuro)",
        ],
    },
] as const

const futurePlans = [
    "Agregar módulo de creación de conos de luz",
    "Agregar un sistema para comparar personajes o equipos",
    "Simulación de combates",
    "Agregar sistema de favoritos y filtros para buscar personajes y equipos",
    "Modo offline y descargable (android y pc)",
    "Mejorar la interfaz para pc, teléfonos y tablets"
] as const

export default function ChangelogPage() {
    return (
        <main className="container mx-auto min-h-[calc(100vh-140px)] max-w-4xl px-4 py-8">
            <header className="mb-8 flex items-center gap-3 border bg-muted/40 p-4">
                <div className="bg-primary/10 p-2 text-primary">
                    <ShootingStarIcon size={32} weight="duotone" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Cambios y actualizaciones</h1>
                    <p className="text-sm text-muted-foreground">
                        Evolución y novedades de la aplicación
                    </p>
                </div>
            </header>

            <section className="mb-8" aria-label="Planes para futuras actualizaciones">
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle className="text-lg">Planes para futuras actualizaciones</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-3">
                            {futurePlans.map((plan, i) => (
                                <li
                                    key={i}
                                    className="flex items-start gap-3 text-sm leading-relaxed"
                                >
                                    <span className="text-primary">-</span>
                                    {plan}
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            </section>

            <section className="space-y-5" aria-label="Historial de versiones">
                {releases.map((release, index) => (
                    <Card key={release.version} className="relative overflow-visible">
                        {index === 0 && (
                            <span className="absolute -top-2 right-4 bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-amber-950">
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
                        <CardContent>
                            <ul className="space-y-3">
                                {release.changes.map((change) => (
                                    <li
                                        key={change}
                                        className="flex items-start gap-3 text-sm leading-relaxed"
                                    >
                                        <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-primary" />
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