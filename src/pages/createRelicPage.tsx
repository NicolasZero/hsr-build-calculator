import { useEffect, useState } from "react"
import { FloppyDiskIcon, PencilIcon, TrashIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import RelicSelector from "@/components/characterBuilder/relicSelector"
import { BuffForm } from "@/components/characterBuilder/buffsTable/buffModal"
import { buffTarget, buffType, statBuffDependiente } from "@/const/buffType"
import { attackType } from "@/const/battleData"
import { ELEMENTS } from "@/const/element"
import { TEAM_SIZE } from "@/const/team"
import { eliminarReliquia, guardarReliquia, obtenerReliquias } from "@/lib/indexedDB"
import type { BuffData, StatBuffDependent } from "@/schema/buffData"
import type { RelicData } from "@/schema/relicData"
import type { SavedRelic, StoredRelic } from "@/schema/savedRelic"
import type { AttackType, Element } from "@/schema/statsData"

function isOption<T extends readonly string[]>(
    options: T,
    value: FormDataEntryValue | null
): value is T[number] {
    return typeof value === "string" && options.some((option) => option === value)
}

const initialForm = (): SavedRelic => ({
    name: "",
    mainStats: [],
    subStats: [],
    buffs: [],
})

export default function CreateRelicPage() {
    const { t } = useTranslation("stats")
    const [form, setForm] = useState(initialForm)
    const [relics, setRelics] = useState<StoredRelic[]>([])
    const [buffError, setBuffError] = useState("")
    const [buffFormKey, setBuffFormKey] = useState(0)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        let isActive = true
        obtenerReliquias()
            .then((records) => {
                if (isActive) setRelics(records)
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

    const addBuff = (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const rawValue = data.get("valor")
        const value = typeof rawValue === "string" ? Number(rawValue) : Number.NaN
        const buff = data.get("buff")
        const origen = data.get("origen")
        const objetivo = data.get("objetivo")
        const status = data.get("status")

        if (typeof rawValue !== "string" || rawValue.trim() === "" || !Number.isFinite(value)) {
            setBuffError("Ingresa un valor numérico válido.")
            return
        }
        if (!isOption(buffType, buff) || !isOption(["setBonus"] as const, origen) || !isOption(buffTarget, objetivo)) {
            setBuffError("Completa correctamente los campos del buff.")
            return
        }
        if (status !== "true" && status !== "false") {
            setBuffError("El estado del buff no es válido.")
            return
        }

        let element: Element | undefined
        const elementValue = data.get("element")
        if (buff === "elementalDmg") {
            if (!isOption(ELEMENTS, elementValue)) {
                setBuffError("Selecciona un elemento válido para el buff.")
                return
            }
            element = elementValue
        }

        let buffAttackType: AttackType | undefined
        const attackTypeValue = data.get("attackType")
        if (buff === "typeDamage") {
            if (!isOption(attackType, attackTypeValue)) {
                setBuffError("Selecciona un tipo de ataque válido para el buff.")
                return
            }
            buffAttackType = attackTypeValue
        }

        let targetStat: StatBuffDependent | undefined
        const targetStatValue = data.get("targetStat")
        if (targetStatValue !== null) {
            if (!isOption(statBuffDependiente, targetStatValue)) {
                setBuffError("Selecciona una estadística válida para el escalado.")
                return
            }
            targetStat = targetStatValue
        }

        let umbralStat: number | undefined
        const rawUmbralStat = data.get("umbralStat")
        if (targetStat && rawUmbralStat !== null && rawUmbralStat !== "") {
            const value = Number(rawUmbralStat)
            if (typeof rawUmbralStat !== "string" || !Number.isFinite(value) || value < 0) {
                setBuffError("Ingresa un umbral válido (mayor o igual a 0).")
                return
            }
            umbralStat = value
        }

        let valorMaximo: number | undefined
        const rawValorMaximo = data.get("valorMaximo")
        if (targetStat && rawValorMaximo !== null && rawValorMaximo !== "") {
            const value = Number(rawValorMaximo)
            if (typeof rawValorMaximo !== "string" || !Number.isFinite(value) || value < 0) {
                setBuffError("Ingresa un valor máximo válido (mayor o igual a 0).")
                return
            }
            valorMaximo = value
        }

        let targetSlot: number | undefined
        const targetSlotValue = data.get("targetSlot")
        if (objetivo === "targetCharacter") {
            const value = typeof targetSlotValue === "string" ? Number(targetSlotValue) : Number.NaN
            if (!Number.isInteger(value) || value < 1 || value > TEAM_SIZE) {
                setBuffError("Selecciona una posición válida del equipo.")
                return
            }
            targetSlot = value
        }

        const newBuff: BuffData = {
            id: crypto.randomUUID(),
            valor: String(value),
            buff,
            origen,
            objetivo,
            status: status === "true",
            ...(targetStat !== undefined ? { targetStat } : {}),
            ...(umbralStat !== undefined ? { umbralStat } : {}),
            ...(valorMaximo !== undefined ? { valorMaximo } : {}),
            ...(targetSlot !== undefined ? { targetSlot } : {}),
            ...(element !== undefined ? { element } : {}),
            ...(buffAttackType !== undefined ? { attackType: buffAttackType } : {}),
        }
        const duplicate = form.buffs.some((existingBuff) =>
            existingBuff.buff === newBuff.buff &&
            existingBuff.valor === newBuff.valor &&
            existingBuff.objetivo === newBuff.objetivo &&
            existingBuff.targetStat === newBuff.targetStat &&
            existingBuff.umbralStat === newBuff.umbralStat &&
            existingBuff.valorMaximo === newBuff.valorMaximo &&
            existingBuff.targetSlot === newBuff.targetSlot &&
            existingBuff.element === newBuff.element &&
            existingBuff.attackType === newBuff.attackType
        )
        if (duplicate) {
            setBuffError("El buff ya existe.")
            return
        }

        setForm((current) => ({ ...current, buffs: [...current.buffs, newBuff] }))
        setBuffError("")
        setBuffFormKey((key) => key + 1)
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
            setRelics((current) => current.some((relic) => relic.id === saved.id)
                ? current.map((relic) => relic.id === saved.id ? saved : relic)
                : [saved, ...current])
            setForm(initialForm())
            setBuffFormKey((key) => key + 1)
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
            setRelics((current) => current.filter((entry) => entry.id !== relic.id))
            if (form.id === relic.id) {
                setForm(initialForm())
                setBuffFormKey((key) => key + 1)
            }
            toast.success(`Reliquia "${relic.name}" eliminada.`)
        } catch (error) {
            console.error("No se pudo eliminar la reliquia", error)
            toast.error("No se pudo eliminar la reliquia.")
        }
    }

    const loadRelic = (relic: StoredRelic) => {
        setForm({
            ...relic,
            mainStats: relic.mainStats.map((stat) => ({ ...stat })),
            subStats: relic.subStats.map((stat) => ({ ...stat })),
            buffs: relic.buffs.map((buff) => ({ ...buff })),
        })
        setBuffError("")
        setBuffFormKey((key) => key + 1)
    }

    const selectorValue: RelicData = {
        setName: form.name || undefined,
        relics: form.mainStats,
        subStats: form.subStats,
    }

    return (
        <main className="flex flex-col gap-6 mt-4 px-4 md:px-8 max-w-7xl mx-auto w-full">
            <header className="p-4 bg-muted/40 border">
                <div className="flex items-center gap-2 text-2xl">
                    <PencilIcon className="text-primary" />
                    <h1 className="font-semibold">Registrar reliquia</h1>
                </div>
                <p className="text-sm text-muted-foreground">Guarda las estadísticas y los buffs propios de la reliquia.</p>
            </header>

            <section className="bg-muted/40 px-4 py-4 border flex flex-col gap-5">
                <form id="relic-form" onSubmit={saveRelic} />
                <RelicSelector
                    value={selectorValue}
                    onChange={updateFormRelics}
                />
            </section>

            <section className="bg-muted/40 px-4 py-4 border">
                <h2 className="text-xl font-semibold text-primary mb-3">Buffs propios de la reliquia</h2>
                <BuffForm
                    key={buffFormKey}
                    type="add"
                    onSubmit={addBuff}
                    error={buffError}
                    fixedOrigin="setBonus"
                    showCancel={false}
                    submitLabel="Agregar buff"
                />

                {form.buffs.length > 0 && (
                    <ul className="mt-4 flex flex-col gap-2">
                        {form.buffs.map((buff) => (
                            <li key={buff.id} className="flex items-center justify-between gap-3 border p-2 text-sm">
                                <span>
                                    {t(`buffs.types.${buff.buff}`)}: {buff.valor}
                                    {buff.element ? ` (${t(`elements.${buff.element}`)})` : ""}
                                    {buff.attackType ? ` (${t(`battle.attackType.${buff.attackType}`)})` : ""}
                                </span>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon"
                                    aria-label={`Eliminar buff ${buff.buff}`}
                                    onClick={() => setForm((current) => ({
                                        ...current,
                                        buffs: current.buffs.filter((entry) => entry.id !== buff.id),
                                    }))}
                                >
                                    <TrashIcon />
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <div className="flex justify-end">
                {typeof form.id === "number" && (
                    <Button type="button" variant="outline" className="mr-2" onClick={() => {
                        setForm(initialForm())
                        setBuffFormKey((key) => key + 1)
                    }}>
                        Cancelar edición
                    </Button>
                )}
                <Button form="relic-form" type="submit" disabled={isSaving}>
                    <FloppyDiskIcon size={18} />
                    {isSaving ? "Guardando..." : typeof form.id === "number" ? "Actualizar reliquia" : "Guardar reliquia"}
                </Button>
            </div>

            <section className="border bg-muted/40 px-4 py-4">
                <div className="mb-3">
                    <h2 className="text-xl font-semibold text-primary">Reliquias registradas ({relics.length})</h2>
                    <p className="text-sm text-muted-foreground">Selecciona una reliquia guardada para editarla.</p>
                </div>
                {relics.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No hay reliquias registradas.</p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {relics.map((relic) => (
                            <li key={relic.id} className="flex items-center gap-2 border p-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-auto min-w-0 flex-1 justify-start whitespace-normal text-left"
                                    onClick={() => loadRelic(relic)}
                                >
                                    <span className="truncate font-semibold">{relic.name}</span>
                                    <span className="ml-2 text-xs text-muted-foreground">
                                        {relic.mainStats.length} stats principales · {relic.subStats.length} substats · {relic.buffs.length} buffs
                                    </span>
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon"
                                    aria-label={`Eliminar reliquia ${relic.name}`}
                                    onClick={() => void deleteRelic(relic)}
                                >
                                    <TrashIcon />
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    )
}