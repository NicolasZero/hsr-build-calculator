import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { DiamondsFourIcon, MagnifyingGlassIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react"
import { useTranslation } from "react-i18next"
import { useCharacter } from "@/contexts/teamContext"
import { valueByMainStat } from "@/const/relicStats"
import { eliminarReliquia } from "@/lib/indexedDB"
import type { StoredRelic } from "@/schemas/savedRelic"
import type { PieceName } from "@/schemas/relicData"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import uhEtoBleh from '@/assets/uh_eto_bleh.webp'

const PAGE_SIZE = 18
const PIECES: PieceName[] = ["head", "hand", "body", "feet", "Sphere", "rope"]

export default function SavedRelicsPage() {
    const { savedRelicSets, refreshRelicSets, isLoading, error } = useCharacter()
    const { t } = useTranslation(["dataBank", "builder", "stats"])
    const navigate = useNavigate()
    const [search, setSearch] = useState("")
    const [pagination, setPagination] = useState({ searchTerm: "", visibleCount: PAGE_SIZE })
    const [relicToDelete, setRelicToDelete] = useState<StoredRelic | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const loadMoreRef = useRef<HTMLDivElement>(null)

    const filteredRelics = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase()
        return savedRelicSets.filter((relic) =>
            relic.name.toLocaleLowerCase().includes(normalizedSearch)
        )
    }, [savedRelicSets, search])

    const visibleCount = pagination.searchTerm === search ? pagination.visibleCount : PAGE_SIZE
    const visibleRelics = filteredRelics.slice(0, visibleCount)
    const hasMoreRelics = visibleRelics.length < filteredRelics.length

    useEffect(() => {
        const target = loadMoreRef.current
        if (!target || !hasMoreRelics) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setPagination((current) => ({
                        searchTerm: search,
                        visibleCount: Math.min(
                            (current.searchTerm === search ? current.visibleCount : PAGE_SIZE) + PAGE_SIZE,
                            filteredRelics.length
                        ),
                    }))
                }
            },
            { rootMargin: "200px" }
        )
        observer.observe(target)
        return () => observer.disconnect()
    }, [filteredRelics.length, hasMoreRelics, search, visibleCount])

    const handleEdit = (relic: StoredRelic) => {
        navigate("/create/relics", { state: { relic } })
    }

    const handleDelete = async () => {
        if (!relicToDelete) return

        setIsDeleting(true)
        try {
            await eliminarReliquia(relicToDelete.id)
            await refreshRelicSets()
            toast.success(t("dataBank.relicDeleted", { name: relicToDelete.name }))
            setRelicToDelete(null)
        } catch (deleteError) {
            console.error("No se pudo eliminar la reliquia guardada", deleteError)
            toast.error(t("dataBank.relicDeleteFailed", { name: relicToDelete.name }))
        } finally {
            setIsDeleting(false)
        }
    }

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:px-8">
            <header className="flex flex-wrap items-center justify-between gap-4 border bg-muted/40 p-4">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-2xl">
                        <DiamondsFourIcon className="shrink-0 text-primary" aria-hidden="true" />
                        <h2 className="font-semibold">{t("dataBank.savedRelicsTitle")}</h2>
                    </div>
                    <p className="text-sm text-muted-foreground">{t("dataBank.savedRelicsDescription")}</p>
                </div>
                <Button type="button" className="w-full sm:w-auto" onClick={() => navigate("/create/relics")}>
                    {t("dataBank.createRelic")}
                </Button>
            </header>

            {error ? (
                <div className="border border-destructive/50 bg-destructive/5 p-6 text-center">
                    <p className="font-medium text-destructive">{t("dataBank.relicsLoadError")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{error}</p>
                </div>
            ) : isLoading ? (
                <div className="border border-dashed p-10 text-center">
                    <p className="text-sm text-muted-foreground">{t("dataBank.loadingRelics")}</p>
                </div>
            ) : savedRelicSets.length === 0 ? (
                <section className="border border-dashed p-10 text-center">
                    <img src={uhEtoBleh} alt="uh Eto Bleh" className="mx-auto mb-3 w-52" />
                    <h2 className="font-semibold">{t("dataBank.noSavedRelics")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{t("dataBank.noSavedRelicsDescription")}</p>
                    <Button type="button" className="mt-4" onClick={() => navigate("/create/relics")}>
                        {t("dataBank.createRelic")}
                    </Button>
                </section>
            ) : (
                <>
                    <div className="relative">
                        <MagnifyingGlassIcon
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            name="search_relic"
                            placeholder={t("dataBank.searchRelics")}
                            aria-label={t("dataBank.searchRelics")}
                            autoComplete="off"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            className="pl-9"
                        />
                    </div>

                    {filteredRelics.length === 0 ? (
                        <div className="border border-dashed p-10 text-center">
                            <h2 className="font-semibold">{t("dataBank.noRelicsFound")}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t("dataBank.noRelicsFoundDescription", { name: search.trim() })}
                            </p>
                        </div>
                    ) : (
                        <>
                            <section
                                aria-label={t("dataBank.savedRelicsTitle")}
                                className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                            >
                                {visibleRelics.map((relic) => (
                                    <article key={relic.id} className="flex min-w-0 flex-col gap-4 border bg-card p-4">
                                        <div className="min-w-0">
                                            <h3 className="wrap-break-word text-lg font-semibold">{relic.name}</h3>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {t("dataBank.relicBuffCount", { count: relic.buffs.length })}
                                            </p>
                                        </div>

                                        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                            {PIECES.map((piece) => {
                                                const mainStat = relic.mainStats.find((stat) => stat.piece === piece)
                                                return (
                                                    <div key={piece} className="min-w-0 border bg-muted/40 p-2">
                                                        <dt className="text-xs text-muted-foreground">
                                                            {t(`relics.${piece}`, { ns: "builder" })}
                                                        </dt>
                                                        <dd className="mt-1 wrap-break-word text-sm font-medium">
                                                            {mainStat
                                                                ? `${t(`buffs.types.${mainStat.mainStat}`, { ns: "stats" })} · ${valueByMainStat[mainStat.mainStat]}`
                                                                : t("dataBank.noMainStat")}
                                                        </dd>
                                                    </div>
                                                )
                                            })}
                                        </dl>

                                        {relic.subStats.length > 0 && (
                                            <div>
                                                <h4 className="text-sm font-medium">{t("dataBank.relicSubStats")}</h4>
                                                <ul className="mt-2 flex flex-wrap gap-2">
                                                    {relic.subStats.map((stat, index) => (
                                                        <li
                                                            key={`${stat.stat}-${index}`}
                                                            className="max-w-full wrap-break-word border bg-muted/40 px-2 py-1 text-xs"
                                                        >
                                                            {t(`buffs.types.${stat.stat}`, { ns: "stats" })}: {stat.value}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        <div className="mt-auto flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                className="w-full sm:w-auto"
                                                onClick={() => setRelicToDelete(relic)}
                                                aria-label={t("dataBank.deleteRelic", { name: relic.name })}
                                            >
                                                <TrashIcon aria-hidden="true" />
                                                {t("dataBank.delete")}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="w-full sm:w-auto"
                                                onClick={() => handleEdit(relic)}
                                                aria-label={t("dataBank.editRelic", { name: relic.name })}
                                            >
                                                <PencilSimpleIcon aria-hidden="true" />
                                                {t("dataBank.edit")}
                                            </Button>
                                        </div>
                                    </article>
                                ))}
                            </section>
                            <div ref={loadMoreRef} className="py-2 text-center text-sm text-muted-foreground" aria-live="polite">
                                {hasMoreRelics
                                    ? t("dataBank.showingRelics", { visible: visibleRelics.length, total: filteredRelics.length })
                                    : t("dataBank.foundRelics", { count: filteredRelics.length })}
                            </div>
                        </>
                    )}
                </>
            )}

            <Dialog
                open={relicToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) setRelicToDelete(null)
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("dataBank.confirmDeleteRelicTitle")}</DialogTitle>
                        <DialogDescription>
                            {t("dataBank.confirmDeleteRelicDescription", { name: relicToDelete?.name })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setRelicToDelete(null)}
                            disabled={isDeleting}
                        >
                            {t("dataBank.cancel")}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleDelete()}
                            disabled={isDeleting}
                        >
                            {isDeleting ? t("dataBank.deleting") : t("dataBank.delete")}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    )
}
