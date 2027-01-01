import { useEffect, useState } from "react"
import { useLocation } from "react-router"
import { FloppyDiskIcon, FolderOpenIcon, PencilIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { useCharacter } from "@/contexts/teamContext"
import { Button } from "@/components/ui/button"
import RelicSelector from "@/components/relic/relicSelector"
import BuffsSelector from "@/components/general/buffsSelector"
import RelicPickerModal from "@/components/relic/relicPickerModal"
import { eliminarReliquia, guardarReliquia, obtenerReliquias } from "@/lib/indexedDB"
import type { BuffData } from "@/schemas/buffData"
import type { RelicData } from "@/schemas/relicData"
import type { SavedRelic, StoredRelic } from "@/schemas/savedRelic"

const initialForm = (): SavedRelic => ({
    name: "",
    mainStats: [],
    subStats: [],
    buffs: [],
})

export default function CreateRelicPage() {
    const { refreshRelicSets } = useCharacter()
    const location = useLocation()
    const relicToEdit = (location.state as { relic?: StoredRelic } | null)?.relic
    const [form, setForm] = useState<SavedRelic>(() => relicToEdit
        ? {
            ...relicToEdit,
            mainStats: relicToEdit.mainStats.map((stat) => ({ ...stat })),
            subStats: relicToEdit.subStats.map((stat) => ({ ...stat })),
            buffs: (relicToEdit.buffs ?? []).map((buff) => ({ ...buff })),
        }
        : initialForm())
    const [relics, setRelics] = useState<StoredRelic[]>([])
    const [isSaving, setIsSaving] = useState(false)
    const [isRelicPickerOpen, setIsRelicPickerOpen] = useState(false)

    function loadRelic(relic: StoredRelic) {
        setForm({
            ...relic,
            mainStats: relic.mainStats.map((stat) => ({ ...stat })),
            subStats: relic.subStats.map((stat) => ({ ...stat })),
            buffs: (relic.buffs ?? []).map((buff) => ({ ...buff })),
        })
    }

    useEffect(() => {
        let isActive = true
        obtenerReliquias()
            .then((records) => {
                if (isActive) {
                    setRelics(records)
                }
            })
            .catch((error: unknown) => {
                console.error("No se pudieron cargar las reliquias", error)
                toast.error("No se pudieron cargar las reliquias guardadas.")
            })
        return () => {
            isActive = false
        }
    }, [])

    const updateFormRelics = (stats: RelicData) => {
        setForm((current) => ({
            ...current,
            name: stats.setName ?? "",
            mainStats: stats.relics,
            subStats: stats.subStats,
        }))
    }

    const updateBuffs = (updater: BuffData[] | ((current: BuffData[]) => BuffData[])) => {
        setForm((current) => ({
            ...current,
            buffs: typeof updater === "function" ? updater(current.buffs) : updater,
        }))
    }

    const saveRelic = async (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!form.name.trim()) {
            toast.error("Ingresa el nombre de la reliquia.")
            return
        }
        if (form.subStats.some(({ value }) => {
            const parsed = Number(value)
            return !value.trim() || !Number.isFinite(parsed) || parsed < 0
        })) {
            toast.error("Las subestadísticas deben ser números válidos mayores o iguales a 0.")
            return
        }

        const isEditing = typeof form.id === "number"
        setIsSaving(true)
        try {
            const saved = await guardarReliquia({
                ...form,
                name: form.name.trim(),
            })
            await refreshRelicSets()
            setRelics((current) => current.some((relic) => relic.id === saved.id)
                ? current.map((relic) => relic.id === saved.id ? saved : relic)
                : [saved, ...current])
            setForm(initialForm())
            toast.success(isEditing
                ? `Reliquia "${saved.name}" actualizada.`
                : `Reliquia "${saved.name}" guardada.`)
        } catch (error) {
            console.error("No se pudo guardar la reliquia", error)
            toast.error("No se pudo guardar la reliquia.")
        } finally {
            setIsSaving(false)
        }
    }

    const deleteRelic = async (relic: StoredRelic) => {
        try {
            await eliminarReliquia(relic.id)
            await refreshRelicSets()
            setRelics((current) => current.filter((entry) => entry.id !== relic.id))
            if (form.id === relic.id) {
                setForm(initialForm())
            }
            toast.success(`Reliquia "${relic.name}" eliminada.`)
        } catch (error) {
            console.error("No se pudo eliminar la reliquia", error)
            toast.error("No se pudo eliminar la reliquia.")
        }
    }

    const selectorValue: RelicData = {
        setName: form.name || undefined,
        relics: form.mainStats,
        subStats: form.subStats,
    }

    return (
        <main className="flex flex-col gap-6 mt-4 px-4 md:px-8 max-w-7xl mx-auto w-full">
            <header className="flex max-sm:flex-col justify-between items-center gap-2 p-4 bg-muted/40 border">
                <div>
                    <div className="flex items-center gap-2 text-2xl">
                        <PencilIcon className="text-primary" />
                        <h1 className="font-semibold">Registrar reliquia</h1>
                    </div>
                    <p className="text-sm text-muted-foreground">Guarda las estadísticas y los buffs propios de la reliquia.</p>
                </div>
                <Button type="button" variant="outline" onClick={() => setIsRelicPickerOpen(true)}>
                    <FolderOpenIcon size={18} />
                    Cargar reliquia
                </Button>
            </header>

            <section className="bg-muted/40 px-4 pb-4 border flex flex-col gap-5">
                <form id="relic-form" onSubmit={saveRelic} />
                <RelicSelector
                    value={selectorValue}
                    onChange={updateFormRelics}
                />
            </section>

            <BuffsSelector
                className="bg-muted/40 px-4 py-4 border"
                title="Buffs del Artefacto y Ornamento"
                fixedOrigin="setBonus"
                buffs={form.buffs}
                onBuffsChange={updateBuffs}
            />

            <div className="flex justify-end">
                {typeof form.id === "number" && (
                    <Button type="button" variant="outline" className="mr-2" onClick={() => setForm(initialForm())}>
                        Cancelar edición
                    </Button>
                )}
                <Button form="relic-form" type="submit" disabled={isSaving}>
                    <FloppyDiskIcon size={18} />
                    {isSaving ? "Guardando..." : typeof form.id === "number" ? "Actualizar reliquia" : "Guardar reliquia"}
                </Button>
            </div>

            <RelicPickerModal
                open={isRelicPickerOpen}
                onOpenChange={setIsRelicPickerOpen}
                relics={relics}
                onSelect={(relic) => {
                    if (relic) loadRelic(relic)
                }}
                onDelete={(relic) => void deleteRelic(relic)}
            />
        </main>
    )
}
