import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import {HammerIcon} from "@phosphor-icons/react"

const createPages = [
    { label: "Crear personaje", path: "/create/charaters" },
    { label: "Crear artefactos", path: "/create/relics" },
    { label: "Crear conos de luz", path: "/create/light-cones" },
]

export default function HomePage() {
    return (
        <main className="mx-auto flex min-h-[65vh] w-full max-w-5xl flex-col items-center justify-center gap-8 px-4 py-12 text-center">
            <div className="space-y-4">
                <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                    Bienvenido al calculador de builds
                </h1>
                <p className="mx-auto max-w-2xl text-muted-foreground sm:text-lg">
                    Crea y administra personajes, artefactos y conos de luz para preparar tus builds.
                </p>
            </div>

            <nav aria-label="Crear contenido" className="grid w-full max-w-4xl gap-4 sm:grid-cols-3">
                {createPages.map(({ label, path }) => (
                    <Button key={path} asChild size="lg" className="h-auto min-h-16 whitespace-normal px-5 py-4">
                        <Link to={path}><HammerIcon/> {label}</Link>
                    </Button>
                ))}
            </nav>
        </main>
    )
}