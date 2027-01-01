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
import type { StoredLightCone } from "@/schemas/lightCone"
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
    const { t: tDataBank } = useTranslation("dataBank")
    const { t: tStats } = useTranslation("stats")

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
                        {tDataBank("dataBank.characterLevelAbbreviation")} {lightCone.level || "—"} · {tStats("buffs.types.hpFlat")} {lightCone.hp || "—"} · {tStats("buffs.types.atkFlat")} {lightCone.atk || "—"} · {tStats("buffs.types.defFlat")} {lightCone.def || "—"}
                    </span>
                </td>
                <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onEdit(lightCone)}
                            aria-label={tDataBank("dataBank.editLightCone", { name: lightCone.name })}
                        >
                            <PencilSimpleIcon />
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => onDelete(lightCone)}
                            aria-label={tDataBank("dataBank.deleteLightCone", { name: lightCone.name })}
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
                        {tDataBank("dataBank.characterLevelAbbreviation")} {lightCone.level || "—"} · {tStats("buffs.types.hpFlat")} {lightCone.hp || "—"} · {tStats("buffs.types.atkFlat")} {lightCone.atk || "—"} · {tStats("buffs.types.defFlat")} {lightCone.def || "—"}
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
                    aria-label={tDataBank("dataBank.editLightCone", { name: lightCone.name })}
                >
                    <PencilSimpleIcon />
                    {viewMode === "large" && tDataBank("dataBank.edit")}
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => onDelete(lightCone)}
                    aria-label={tDataBank("dataBank.deleteLightCone", { name: lightCone.name })}
                >
                    <TrashIcon />
                    {viewMode === "large" && tDataBank("dataBank.delete")}
                </Button>
            </CardFooter>
        </Card>
    )
}

export default function SavedLightCone() {
    const { lightCones, refreshLightCones, isLoading, error } = useCharacter()
    const { t } = useTranslation("stats")
    const { t: tDataBank } = useTranslation("dataBank")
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
        navigate("/create/light-cones", { state: { lightConeId: lightCone.id } })
    }

    const handleDelete = async () => {
        if (!lightConeToDelete) return

        setIsDeleting(true)
        try {
            await eliminarConoLuz(lightConeToDelete.id)
            await refreshLightCones()
            setLightConeToDelete(null)
            toast.success(tDataBank("dataBank.lightConeDeleted", { name: lightConeToDelete.name }))
        } catch (deleteError) {
            console.error("No se pudo eliminar el cono de luz", deleteError)
            toast.error(tDataBank("dataBank.lightConeDeleteFailed", { name: lightConeToDelete.name }))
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
                        <h2 className="font-semibold">{tDataBank("dataBank.savedLightConesTitle")}</h2>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {tDataBank("dataBank.savedLightConesDescription")}
                    </p>
                </div>
                <Button type="button" onClick={() => navigate("/create/light-cones")}>
                    + {tDataBank("dataBank.registerLightCone")}
                </Button>
            </header>

            {error ? (
                <div className="border border-destructive/50 bg-destructive/5 p-6 text-center">
                    <p className="font-medium text-destructive">{tDataBank("dataBank.lightConesLoadError")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{error}</p>
                </div>
            ) : isLoading ? (
                <div className="border border-dashed p-10 text-center">
                    <p className="text-sm text-muted-foreground">{tDataBank("dataBank.loadingLightCones")}</p>
                </div>
            ) : lightCones.length === 0 ? (
                <section className="border border-dashed p-10 text-center">
                    <img src={uhEtoBleh} alt="" className="mx-auto mb-3 w-52" />
                    <h2 className="font-semibold">{tDataBank("dataBank.noSavedLightCones")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {tDataBank("dataBank.noSavedLightConesDescription")}
                    </p>
                    <Button type="button" className="mt-4" onClick={() => navigate("/create/light-cones")}>
                        {tDataBank("dataBank.goToLightConeRegistration")}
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
                            placeholder={tDataBank("dataBank.searchLightCones")}
                            aria-label={tDataBank("dataBank.searchLightConesAriaLabel")}
                            autoComplete="off"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            className="pl-9"
                        />
                    </section>

                    <section className="flex flex-wrap gap-2" role="group" aria-label={tDataBank("dataBank.viewModeLabel")}>
                        {viewModeOptions.map((mode) => (
                            <Button
                                key={mode}
                                type="button"
                                size="icon-lg"
                                variant={viewMode === mode ? "default" : "outline"}
                                aria-pressed={viewMode === mode}
                                aria-label={tDataBank(`dataBank.viewMode${mode[0].toUpperCase()}${mode.slice(1)}`)}
                                onClick={() => setViewMode(mode)}
                            >
                                {mode === "large" ? <LargeViewIcon /> : mode === "medium" ? <GridFourIcon /> : mode === "small" ? <GridNineIcon /> : <ListBulletsIcon />}
                            </Button>
                        ))}
                    </section>

                    {filteredLightCones.length === 0 ? (
                        <div className="border border-dashed p-10 text-center">
                            <img src={uhEtoBleh} alt="" className="mx-auto mb-3 w-52" />
                            <h2 className="font-semibold">{tDataBank("dataBank.noLightConesFound")}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {tDataBank("dataBank.noLightConesFoundDescription", { name: searchTerm.trim() })}
                            </p>
                        </div>
                    ) : (
                        <>
                            {viewMode === "list" ? (
                                <div className="overflow-x-auto border">
                                    <table aria-label={tDataBank("dataBank.savedLightConesTitle")} className="w-full text-left text-sm">
                                        <thead className="bg-muted/40">
                                            <tr className="border-b">
                                                <th scope="col" className="px-4 py-3 font-medium">{tDataBank("dataBank.name")}</th>
                                                <th scope="col" className="px-4 py-3 font-medium">{tDataBank("dataBank.details")}</th>
                                                <th scope="col" className="px-4 py-3 text-right font-medium">{tDataBank("dataBank.options")}</th>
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
                                    aria-label={tDataBank("dataBank.savedLightConesTitle")}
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
                                    ? tDataBank("dataBank.showingLightCones", { visible: visibleLightCones.length, total: filteredLightCones.length })
                                    : tDataBank("dataBank.foundLightCones", { count: filteredLightCones.length })}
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
                        <DialogTitle>{tDataBank("dataBank.confirmDeleteLightConeTitle")}</DialogTitle>
                        <DialogDescription>
                            {tDataBank("dataBank.confirmDeleteLightConeDescription", { name: lightConeToDelete?.name })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setLightConeToDelete(null)}
                            disabled={isDeleting}
                        >
                            {tDataBank("dataBank.cancel")}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleDelete()}
                            disabled={isDeleting}
                        >
                            {isDeleting ? tDataBank("dataBank.deleting") : tDataBank("dataBank.delete")}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    )
}
