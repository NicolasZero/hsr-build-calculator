import { useEffect, useMemo, useRef, useState } from "react"
import { ImageSquareIcon, MagnifyingGlassIcon, SparkleIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import type { StoredLightCone } from "@/schemas/lightCone"
import type { PlayablePath } from "@/schemas/statsData"
import { playablebPath } from "@/const/path"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

const PAGE_SIZE = 24
type SortStat = "none" | "hp" | "atk" | "def"
type SortDirection = "asc" | "desc"

interface LightConePickerModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    lightCones: StoredLightCone[]
    onSelect: (lightCone: StoredLightCone | undefined) => void
    onDelete?: (lightCone: StoredLightCone) => void
    title: string
    description: string
    emptyDescription?: string
    includeEmptyOption?: boolean
}

export function LightConeThumbnail({ lightCone }: { lightCone: StoredLightCone }) {
    const imageUrl = useBlobUrl(lightCone.image)

    return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border bg-muted">
            {imageUrl ? (
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
                <ImageSquareIcon size={24} className="text-muted-foreground" />
            )}
        </div>
    )
}

export default function LightConePickerModal({
    open,
    onOpenChange,
    lightCones,
    onSelect,
    title,
    description,
    emptyDescription,
    includeEmptyOption = false,
}: LightConePickerModalProps) {
    const { t } = useTranslation("stats")
    const [search, setSearch] = useState("")
    const [selectedPath, setSelectedPath] = useState<"all" | PlayablePath>("all")
    const [sortStat, setSortStat] = useState<SortStat>("none")
    const [sortDirection, setSortDirection] = useState<SortDirection>("asc")
    const [pagination, setPagination] = useState({ criteria: "", visibleCount: PAGE_SIZE })
    const listRef = useRef<HTMLDivElement>(null)
    const loadMoreRef = useRef<HTMLDivElement>(null)
    const criteria = `${search}\u0000${selectedPath}\u0000${sortStat}\u0000${sortDirection}`
    const navigate = useNavigate()


    const filteredLightCones = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase()
        const matchingLightCones = lightCones.filter((lightCone) =>
            lightCone.name.toLocaleLowerCase().includes(normalizedSearch) &&
            (selectedPath === "all" || lightCone.path === selectedPath)
        )

        if (sortStat === "none") return matchingLightCones

        return matchingLightCones.sort((a, b) => {
            const statDifference = a[sortStat] - b[sortStat]
            return (sortDirection === "asc" ? statDifference : -statDifference) ||
                a.name.localeCompare(b.name)
        })
    }, [lightCones, search, selectedPath, sortStat, sortDirection])
    const visibleCount = pagination.criteria === criteria ? pagination.visibleCount : PAGE_SIZE
    const visibleLightCones = filteredLightCones.slice(0, visibleCount)
    const hasMoreLightCones = visibleLightCones.length < filteredLightCones.length

    useEffect(() => {
        const target = loadMoreRef.current
        const root = listRef.current
        if (!target || !root || !hasMoreLightCones) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setPagination((current) => ({
                        criteria,
                        visibleCount: Math.min(
                            (current.criteria === criteria ? current.visibleCount : PAGE_SIZE) + PAGE_SIZE,
                            filteredLightCones.length
                        ),
                    }))
                }
            },
            { root, rootMargin: "200px" }
        )
        observer.observe(target)

        return () => observer.disconnect()
    }, [criteria, filteredLightCones.length, hasMoreLightCones, visibleCount])

    const handleOpenChange = (nextOpen: boolean) => {
        setSearch("")
        setSelectedPath("all")
        setSortStat("none")
        setSortDirection("asc")
        setPagination({ criteria: "", visibleCount: PAGE_SIZE })
        onOpenChange(nextOpen)
    }

    const handleSelect = (lightCone: StoredLightCone | undefined) => {
        onSelect(lightCone)
        handleOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col overflow-hidden p-6">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <SparkleIcon size={22} className="text-primary" />
                        <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
                    </div>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                {lightCones.length > 0 && (
                    <div className="my-2 space-y-2">
                        <div className="relative">
                            <MagnifyingGlassIcon
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                            />
                            <Input
                                name="lightConeSearch"
                                placeholder="Buscar por nombre..."
                                aria-label="Buscar conos de luz por nombre"
                                autoComplete="off"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Select
                                value={selectedPath}
                                onValueChange={(value) => setSelectedPath(value as "all" | PlayablePath)}
                            >
                                <SelectTrigger aria-label="Filtrar por vía" className="grow">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Vía</SelectItem>
                                    {playablebPath.map((path) => (
                                        <SelectItem key={path} value={path}>{t(`path.${path}`)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={sortStat} onValueChange={(value) => setSortStat(value as SortStat)}>
                                <SelectTrigger aria-label="Ordenar por estadística">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Stats</SelectItem>
                                    <SelectItem value="hp">HP</SelectItem>
                                    <SelectItem value="atk">ATQ</SelectItem>
                                    <SelectItem value="def">DEF</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button
                                value={sortDirection}
                                onClick={() => setSortDirection(sortDirection === "asc" ? "desc" : "asc")}
                                disabled={sortStat === "none"}
                            >
                                {sortDirection === "asc" ? "DESC" : "ASC"}
                            </Button>
                        </div>
                    </div>
                )}

                <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto py-1">
                    {includeEmptyOption && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleSelect(undefined)}
                            className="h-auto w-full justify-start p-3 text-left"
                        >
                            Sin cono de luz
                        </Button>
                    )}
                    {lightCones.length === 0 ? (
                        <div className="border border-dashed px-4 py-10 text-center">
                            <p className="font-medium">No hay conos de luz guardados</p>
                            <p className="mt-1 text-sm text-muted-foreground">{emptyDescription}</p>
                            {includeEmptyOption && (
                                <Button type="button" className="mt-4" onClick={() => navigate("/light-cones")}>
                                    Ir al registro de conos
                                </Button>
                            )}
                        </div>
                    ) : filteredLightCones.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No se encontraron conos que coincidan con los filtros.
                        </p>
                    ) : (
                        <>
                            {visibleLightCones.map((lightCone) => (
                                <div key={lightCone.id} className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => handleSelect(lightCone)}
                                        className="h-auto min-w-0 flex-1 justify-start gap-3 whitespace-normal p-3 text-left"
                                    >
                                        <LightConeThumbnail lightCone={lightCone} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-semibold">{lightCone.name}</span>
                                            <span className="mt-1 block text-xs text-muted-foreground">
                                                LV {lightCone.level} · HP {lightCone.hp || "—"} · ATQ {lightCone.atk || "—"}
                                                {" · "}DEF {lightCone.def || "—"}
                                            </span>
                                        </span>
                                    </Button>
                                </div>
                            ))}
                            <div ref={loadMoreRef} className="py-2 text-center text-xs text-muted-foreground" aria-live="polite">
                                {hasMoreLightCones
                                    ? `Mostrando ${visibleLightCones.length} de ${filteredLightCones.length} conos`
                                    : `Se encontraron ${filteredLightCones.length} conos`}
                            </div>
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
