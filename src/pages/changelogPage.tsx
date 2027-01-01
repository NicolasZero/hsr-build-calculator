import { CheckCircleIcon, ShootingStarIcon } from "@phosphor-icons/react"

const releases = [
    {
        version: "0.7.1",
        changes: [
            "Se corrigio un problema que impedia especificar buffos de artefactos y conos de luz",
            "Se agrego de forma incompleta el modulo de simulador de combate para pruebas",
            "Se corrigio el boton de editar dentro del modulo Biblioteca (personajes, artefactos y conos de luz)",
        ],
    },
    {
        version: "0.7",
        changes: [
            "Se agregó la lista de cambios y novedades",
            "Se cambio el selector de personajes del módulo de daño",
            "Se agregaron más opciones al módulo de daño",
            "Se modifico el selector de buffos en el modulo de creacion de personajes",
            "Se agrego creador de conos de luz y Artefactos"
        ],
    },
    {
        version: "0.6",
        changes: [
            "Se agregó el cálculo de Exultacion al módulo de daño",
            "Se agregó el cálculo de Ultra Ruptura al módulo de daño",
            "Se agregó el poder especificar mas de 1 enemigo en el calculador",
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
                <details className="border p-2 cursor-pointer bg-">
                    <summary className="text-lg">Planes para futuras actualizaciones</summary>
                    <ul className="list-disc space-y-3 mt-2 pt-2 border-t pl-5">
                        {futurePlans.map((plan, i) => (
                            <li key={i} className="text-sm leading-relaxed">
                                {plan}
                            </li>
                        ))}
                    </ul>
                </details>
            </section>

            <section className="space-y-5" aria-label="Historial de versiones">
                {releases.map((release, index) => (
                    <details key={release.version} className="border p-2">
                        <summary className="cursor-pointer flex items-center gap-2 text-lg">
                            {/* <div className=""> */}
                            <CheckCircleIcon
                                size={22}
                                weight="duotone"
                                className="text-primary"
                            />
                            Cambios de la Versión {release.version}
                            {index === 0 && (
                                <span className="ml-auto bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-amber-950">
                                    MÁS RECIENTE
                                </span>
                            )}
                            {/* </div> */}
                        </summary>
                        <ul className="space-y-3 border-t mt-2 pt-2">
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
                    </details>
                ))}
            </section>
        </main>
    )
}