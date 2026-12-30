import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router"
import {
    CalendarBlankIcon,
    LightbulbIcon,
    MagnifyingGlassIcon,
    PencilSimpleIcon,
    TrashIcon,
    ImageSquareIcon as LargeViewIcon,
    GridFourIcon,
    GridNineIcon,
    ListBulletsIcon,
} from "@phosphor-icons/react"
import { useCharacter } from "@/contexts/teamContext"
import { eliminarConoLuz } from "@/lib/indexedDB"
import { formatDateTime } from "@/lib/characterBuild"
import type { StoredLightCone } from "@/schema/lightCone"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import uhEtoBleh from "@/assets/uh_eto_bleh.webp"

const PAGE_SIZE = 24
const VIEW_MODE_STORAGE_KEY = "saved-light-cones-view-mode"
type LightConeViewMode = "large" | "medium" | "small" | "list"
const viewModeOptions: LightConeViewMode[] = ["large", "medium", "small", "list"]

function LightConeImage({ lightCone, viewMode }: { lightCone: StoredLightCone; viewMode: LightConeViewMode }) {
    const imageUrl = useBlobUrl(lightCone.image)

    return (
        <>
            {imageUrl ? (
                <img src={imageUrl} alt={lightCone.name} className={`h-full w-full object-contain ${viewMode === "large" ? "aspect-4/3" : "aspect-square"}`} />
            ) : (
                <div className={`flex items-center justify-center bg-muted ${viewMode === "large" ? "aspect-4/3" : "aspect-square"}`}>
                    <LargeViewIcon size={viewMode === "small" ? 28 : 48} className="text-muted-foreground" />
                </div>
            )}
        </>
    )
}

function LightConeCard({
    lightCone,
    viewMode,
    formatRegistrationDate,
    pathName,
    onEdit,
    onDelete,
}: {
    lightCone: StoredLightCone
    viewMode: LightConeViewMode
    formatRegistrationDate: (timestamp?: number) => string
    pathName: string
    onEdit: (lightCone: StoredLightCone) => void
    onDelete: (lightCone: StoredLightCone) => void
}) {
    if (viewMode === "list") {
        return (
            <tr className="border-b last:border-b-0">
                <th scope="row" className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden border bg-muted">
                            <LightConeImage lightCone={lightCone} viewMode="small" />
                        </div>
                        <span>{lightCone.name}</span>
                    </div>
                </th>
                <td className="px-4 py-3">
                    <span>{pathName}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                        LV {lightCone.level || "—"} · HP {lightCone.hp || "—"} · ATQ {lightCone.atk || "—"} · DEF {lightCone.def || "—"}
                    </span>
                </td>
                <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onEdit(lightCone)}
                            aria-label={`Editar cono de luz ${lightCone.name}`}
                        >
                            <PencilSimpleIcon />
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => onDelete(lightCone)}
                            aria-label={`Eliminar cono de luz ${lightCone.name}`}
                        >
                            <TrashIcon />
                        </Button>
                    </div>
                </td>
            </tr>
        )
    }

    return (
        <Card className={viewMode === "small" ? "h-fit gap-0 p-0" : "h-fit"}>
            <LightConeImage lightCone={lightCone} viewMode={viewMode} />
            {(viewMode === "large" || viewMode === "medium") && (
                <CardHeader className="max-sm:px-2">
                    <CardTitle>
                        <span className="truncate">{lightCone.name}</span>
                        <p className="text-sm font-normal text-muted-foreground">{pathName}</p>
                    </CardTitle>
                </CardHeader>
            )}
            {viewMode === "large" && (
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        LV {lightCone.level || "—"} · HP {lightCone.hp || "—"} · ATQ {lightCone.atk || "—"} · DEF {lightCone.def || "—"}
                    </p>
                    <p className="mt-1 flex items-center text-sm text-muted-foreground">
                        <CalendarBlankIcon size={18} /> {formatRegistrationDate(lightCone.createdAt)}
                    </p>
                </CardContent>
            )}
            <CardFooter className="flex flex-wrap justify-end gap-1 p-2">
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onEdit(lightCone)}
                    aria-label={`Editar cono de luz ${lightCone.name}`}
                >
                    <PencilSimpleIcon />
                    {viewMode === "large" && "Editar"}
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => onDelete(lightCone)}
                    aria-label={`Eliminar cono de luz ${lightCone.name}`}
                >
                    <TrashIcon />
                    {viewMode === "large" && "Eliminar"}
                </Button>
            </CardFooter>
        </Card>
    )
}

export default function SavedLightCone() {
    const { lightCones, refreshLightCones, isLoading, error } = useCharacter()
    const { t } = useTranslation("stats")
    const navigate = useNavigate()
    const [searchTerm, setSearchTerm] = useState("")
    const [viewMode, setViewMode] = useState<LightConeViewMode>(() => {
        const savedViewMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY)
        return viewModeOptions.find((mode) => mode === savedViewMode) ?? "large"
    })
    const [pagination, setPagination] = useState({ searchTerm: "", visibleCount: PAGE_SIZE })
    const [lightConeToDelete, setLightConeToDelete] = useState<StoredLightCone | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const loadMoreRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode)
    }, [viewMode])

    const filteredLightCones = useMemo(() => {
        const normalizedSearch = searchTerm.trim().toLocaleLowerCase()
        if (!normalizedSearch) return lightCones

        return lightCones.filter((lightCone) =>
            lightCone.name.toLocaleLowerCase().includes(normalizedSearch)
        )
    }, [lightCones, searchTerm])
    const visibleCount = pagination.searchTerm === searchTerm ? pagination.visibleCount : PAGE_SIZE
    const visibleLightCones = filteredLightCones.slice(0, visibleCount)
    const hasMoreLightCones = visibleLightCones.length < filteredLightCones.length

    useEffect(() => {
        const target = loadMoreRef.current
        if (!target || !hasMoreLightCones) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setPagination((current) => ({
                        searchTerm,
                        visibleCount: Math.min(
                            (current.searchTerm === searchTerm ? current.visibleCount : PAGE_SIZE) + PAGE_SIZE,
                            filteredLightCones.length
                        ),
                    }))
                }
            },
            { rootMargin: "200px" }
        )
        observer.observe(target)

        return () => observer.disconnect()
    }, [filteredLightCones.length, hasMoreLightCones, searchTerm, visibleCount])

    const handleEdit = (lightCone: StoredLightCone) => {
        navigate("/light-cones", { state: { lightConeId: lightCone.id } })
    }

    const handleDelete = async () => {
        if (!lightConeToDelete) return

        setIsDeleting(true)
        try {
            await eliminarConoLuz(lightConeToDelete.id)
            await refreshLightCones()
            setLightConeToDelete(null)
            toast.success(`Cono de luz "${lightConeToDelete.name}" eliminado.`)
        } catch (deleteError) {
            console.error("No se pudo eliminar el cono de luz", deleteError)
            toast.error(`No se pudo eliminar "${lightConeToDelete.name}". Inténtalo de nuevo.`)
        } finally {
            setIsDeleting(false)
        }
    }

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:px-8">
            <header className="flex flex-wrap justify-between items-center border bg-muted/40 p-4">
                <div>
                    <div className="flex items-center gap-2 text-2xl">
                        <LightbulbIcon className="text-primary" />
                        <h2 className="font-semibold">Conos de luz registrados</h2>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Revisa, edita o elimina tus conos de luz guardados.
                    </p>
                </div>
                <Button type="button" onClick={() => navigate("/light-cones")}>
                    + Registrar
                </Button>
            </header>

            {error ? (
                <div className="border border-destructive/50 bg-destructive/5 p-6 text-center">
                    <p className="font-medium text-destructive">No se pudieron cargar los conos de luz</p>
                    <p className="mt-1 text-sm text-muted-foreground">{error}</p>
                </div>
            ) : isLoading ? (
                <div className="border border-dashed p-10 text-center">
                    <p className="text-sm text-muted-foreground">Cargando conos de luz guardados...</p>
                </div>
            ) : lightCones.length === 0 ? (
                <section className="border border-dashed p-10 text-center">
                    <img src={uhEtoBleh} alt="" className="mx-auto mb-3 w-52" />
                    <h2 className="font-semibold">Todavía no hay conos de luz guardados</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Registra un cono de luz para verlo aquí.
                    </p>
                    <Button type="button" className="mt-4" onClick={() => navigate("/light-cones")}>
                        Ir al registro de conos
                    </Button>
                </section>
            ) : (
                <>
                    <section className="relative">
                        <MagnifyingGlassIcon
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            type="search"
                            name="search_light_cone"
                            placeholder="Buscar por nombre..."
                            aria-label="Buscar conos de luz por nombre"
                            autoComplete="off"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            className="pl-9"
                        />
                    </section>

                    <section className="flex flex-wrap gap-2" role="group" aria-label="Modo de visualización">
                        {viewModeOptions.map((mode) => (
                            <Button
                                key={mode}
                                type="button"
                                size="icon-lg"
                                variant={viewMode === mode ? "default" : "outline"}
                                aria-pressed={viewMode === mode}
                                aria-label={`Vista ${mode}`}
                                onClick={() => setViewMode(mode)}
                            >
                                {mode === "large" ? <LargeViewIcon /> : mode === "medium" ? <GridFourIcon /> : mode === "small" ? <GridNineIcon /> : <ListBulletsIcon />}
                            </Button>
                        ))}
                    </section>

                    {filteredLightCones.length === 0 ? (
                        <div className="border border-dashed p-10 text-center">
                            <img src={uhEtoBleh} alt="" className="mx-auto mb-3 w-52" />
                            <h2 className="font-semibold">No se encontraron conos de luz</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                No hay conos que coincidan con "{searchTerm.trim()}"."
                            </p>
                        </div>
                    ) : (
                        <>
                            {viewMode === "list" ? (
                                <div className="overflow-x-auto border">
                                    <table aria-label="Conos de luz guardados" className="w-full text-left text-sm">
                                        <thead className="bg-muted/40">
                                            <tr className="border-b">
                                                <th scope="col" className="px-4 py-3 font-medium">Nombre</th>
                                                <th scope="col" className="px-4 py-3 font-medium">Detalles</th>
                                                <th scope="col" className="px-4 py-3 text-right font-medium">Opciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {visibleLightCones.map((lightCone) => (
                                                <LightConeCard
                                                    key={lightCone.id}
                                                    lightCone={lightCone}
                                                    viewMode={viewMode}
                                                    formatRegistrationDate={formatDateTime}
                                                    pathName={t(`path.${lightCone.path}`)}
                                                    onEdit={handleEdit}
                                                    onDelete={setLightConeToDelete}
                                                />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <section
                                    aria-label="Conos de luz guardados"
                                    className={
                                        viewMode === "large"
                                            ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                                            : viewMode === "medium"
                                                ? "grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"
                                                : "grid grid-cols-3 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
                                    }
                                >
                                    {visibleLightCones.map((lightCone) => (
                                        <LightConeCard
                                            key={lightCone.id}
                                            lightCone={lightCone}
                                            viewMode={viewMode}
                                            formatRegistrationDate={formatDateTime}
                                            pathName={t(`path.${lightCone.path}`)}
                                            onEdit={handleEdit}
                                            onDelete={setLightConeToDelete}
                                        />
                                    ))}
                                </section>
                            )}
                            <div ref={loadMoreRef} className="py-2 text-center text-sm text-muted-foreground" aria-live="polite">
                                {hasMoreLightCones
                                    ? `Mostrando ${visibleLightCones.length} de ${filteredLightCones.length} conos`
                                    : `Se encontraron ${filteredLightCones.length} conos`}
                            </div>
                        </>
                    )}
                </>
            )}

            <Dialog
                open={lightConeToDelete !== null}
                onOpenChange={(open) => { if (!open && !isDeleting) setLightConeToDelete(null) }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>¿Eliminar cono de luz?</DialogTitle>
                        <DialogDescription>
                            Se eliminará permanentemente
                            <span className="font-semibold text-foreground"> {lightConeToDelete?.name}</span>.
                            Esta acción no se puede deshacer.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setLightConeToDelete(null)}
                            disabled={isDeleting}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleDelete()}
                            disabled={isDeleting}
                        >
                            {isDeleting ? "Eliminando..." : "Eliminar"}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    )
}
