import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router"
import { FloppyDiskIcon, PencilIcon, TrashIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useCharacter } from "@/contexts/teamContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ImageUploader } from "@/components/general/imageUploader"
import { BuffForm } from "@/components/characterBuilder/buffsTable/buffModal"
import LightConePickerModal from "@/components/lightCone/lightConePickerModal"
import { buffTarget, buffType, statBuffDependiente } from "@/const/buffType"
import { attackType } from "@/const/battleData"
import { ELEMENTS } from "@/const/element"
import { TEAM_SIZE } from "@/const/team"
import { playablebPath } from "@/const/path"
import { eliminarConoLuz, guardarConoLuz, obtenerConosLuz } from "@/lib/indexedDB"
import type { BuffData, StatBuffDependent } from "@/schema/buffData"
import type { SavedLightCone, StoredLightCone } from "@/schema/lightCone"
import type { AttackType, Element, PlayablePath } from "@/schema/statsData"

function isOption<T extends readonly string[]>(
    options: T,
    value: FormDataEntryValue | null
): value is T[number] {
    return typeof value === "string" && options.some((option) => option === value)
}

const initialForm = (): SavedLightCone => ({
    name: "",
    image: null,
    hp: 0,
    atk: 0,
    def: 0,
    spd: 0,
    path: "preservation",
    buffs: [],
})

export default function CreateLightConePage() {
    const { t } = useTranslation("stats")
    const { lightCones: savedLightCones, refreshLightCones } = useCharacter()
    const location = useLocation()
    const navigate = useNavigate()
    const locationState: unknown = location.state
    const requestedLightConeId =
        typeof locationState === "object" &&
        locationState !== null &&
        "lightConeId" in locationState &&
        typeof locationState.lightConeId === "number"
            ? locationState.lightConeId
            : undefined
    const selectedLightCone = savedLightCones.find((lightCone) => lightCone.id === requestedLightConeId)
    const [form, setForm] = useState(() => selectedLightCone
        ? { ...selectedLightCone, buffs: selectedLightCone.buffs.map((buff) => ({ ...buff })) }
        : initialForm())
    const [lightCones, setLightCones] = useState<StoredLightCone[]>([])
    const [buffError, setBuffError] = useState("")
    const [buffFormKey, setBuffFormKey] = useState(0)
    const [isSaving, setIsSaving] = useState(false)
    const [isConePickerOpen, setIsConePickerOpen] = useState(false)

    useEffect(() => {
        let isActive = true
        obtenerConosLuz()
            .then((records) => {
                if (isActive) setLightCones(records)
            })
            .catch((error: unknown) => {
                console.error("No se pudieron cargar los conos de luz", error)
                toast.error("No se pudieron cargar los conos de luz guardados.")
            })
        return () => {
            isActive = false
        }
    }, [])

    useEffect(() => {
        if (requestedLightConeId === undefined) return
        navigate(location.pathname, { replace: true, state: null })
    }, [location.pathname, navigate, requestedLightConeId])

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
        if (!isOption(buffType, buff) || !isOption(["lightCone"] as const, origen) || !isOption(buffTarget, objetivo)) {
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
                setBuffError("Selecciona un tipo de ataque válido.")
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

    const saveLightCone = async (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!form.name.trim()) {
            toast.error("Ingresa el nombre del cono de luz.")
            return
        }
        if ([form.hp, form.atk, form.def, form.spd].some((value) => !Number.isFinite(value) || value < 0)) {
            toast.error("Las estadísticas base deben ser números válidos mayores o iguales a 0.")
            return
        }

        const isEditing = typeof form.id === "number"
        setIsSaving(true)
        try {
            const saved = await guardarConoLuz({ ...form, name: form.name.trim() })
            await refreshLightCones()
            setLightCones((current) => current.some((lightCone) => lightCone.id === saved.id)
                ? current.map((lightCone) => lightCone.id === saved.id ? saved : lightCone)
                : [saved, ...current])
            setForm(initialForm())
            setBuffFormKey((key) => key + 1)
            toast.success(isEditing
                ? `Cono de luz "${saved.name}" actualizado.`
                : `Cono de luz "${saved.name}" guardado.`)
        } catch (error) {
            console.error("No se pudo guardar el cono de luz", error)
            toast.error("No se pudo guardar el cono de luz.")
        } finally {
            setIsSaving(false)
        }
    }

    const deleteLightCone = async (lightCone: StoredLightCone) => {
        try {
            await eliminarConoLuz(lightCone.id)
            await refreshLightCones()
            setLightCones((current) => current.filter((entry) => entry.id !== lightCone.id))
            if (form.id === lightCone.id) {
                setForm(initialForm())
                setBuffFormKey((key) => key + 1)
            }
            toast.success(`Cono de luz "${lightCone.name}" eliminado.`)
        } catch (error) {
            console.error("No se pudo eliminar el cono de luz", error)
            toast.error("No se pudo eliminar el cono de luz.")
        }
    }

    const loadLightCone = (lightCone: StoredLightCone) => {
        setForm({
            ...lightCone,
            buffs: lightCone.buffs.map((buff) => ({ ...buff })),
        })
        setBuffError("")
        setBuffFormKey((key) => key + 1)
    }

    return (
        <main className="flex flex-col gap-6 mt-4 px-4 md:px-8 max-w-7xl mx-auto w-full">
            <header className="p-4 bg-muted/40 border">
                <div className="flex items-center gap-2 text-2xl">
                    <PencilIcon className="text-primary" />
                    <h1 className="font-semibold">Registrar cono de luz</h1>
                </div>
                <p className="text-sm text-muted-foreground">Guarda sus estadísticas base y los buffs propios del cono.</p>
            </header>

            <form id="light-cone-form" onSubmit={saveLightCone} className="bg-muted/40 px-4 py-4 border flex flex-col gap-5">
                <section className="grid gap-4 md:grid-cols-[minmax(0,1fr)_2fr]">
                    <div className="flex flex-col gap-3">
                        <ImageUploader
                            name="lightConeImage"
                            className="h-100"
                            label="Subir imagen (opcional)"
                            image={form.image}
                            onChange={({ value }) => setForm((current) => ({ ...current, image: value }))}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <h2 className="col-span-full text-xl font-semibold text-primary">Detalles del cono</h2>
                        <label className="text-sm col-span-full">
                            Nombre del cono de luz
                            <Input
                                value={form.name}
                                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                                placeholder="Nombre del cono de luz"
                                required
                                autoComplete="off"
                            />
                        </label>
                        <label className="text-sm">
                            HP base
                            <Input type="number" min={0} step="any" value={form.hp} onChange={(event) => setForm((current) => ({ ...current, hp: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm">
                            ATQ base
                            <Input type="number" min={0} step="any" value={form.atk} onChange={(event) => setForm((current) => ({ ...current, atk: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm">
                            DEF base
                            <Input type="number" min={0} step="any" value={form.def} onChange={(event) => setForm((current) => ({ ...current, def: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm">
                            VEL base
                            <Input type="number" min={0} step="any" value={form.spd} onChange={(event) => setForm((current) => ({ ...current, spd: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm col-span-2 md:col-span-1">
                            Vía
                            <Select value={form.path} onValueChange={(value) => setForm((current) => ({ ...current, path: value as PlayablePath }))}>
                                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {playablebPath.map((path) => (
                                        <SelectItem key={path} value={path}>{t(`path.${path}`)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </label>
                    </div>
                </section>
            </form>

            <section className="bg-muted/40 px-4 py-4 border">
                <h2 className="text-xl font-semibold text-primary mb-3">Buffs propios del cono</h2>
                <BuffForm
                    key={buffFormKey}
                    type="add"
                    onSubmit={addBuff}
                    error={buffError}
                    fixedOrigin="lightCone"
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
                <Button form="light-cone-form" type="submit" disabled={isSaving}>
                    <FloppyDiskIcon size={18} />
                    {isSaving ? "Guardando..." : typeof form.id === "number" ? "Actualizar cono de luz" : "Guardar cono de luz"}
                </Button>
            </div>

            <section className="flex flex-wrap items-center justify-between gap-3 border bg-muted/40 px-4 py-4">
                <div>
                    <h2 className="text-xl font-semibold text-primary">Conos registrados ({lightCones.length})</h2>
                    <p className="text-sm text-muted-foreground">Carga un cono guardado para editar sus datos.</p>
                </div>
                <Button type="button" variant="outline" onClick={() => setIsConePickerOpen(true)}>
                    <PencilIcon size={18} />
                    Cargar cono para editar
                </Button>
            </section>

            <LightConePickerModal
                open={isConePickerOpen}
                onOpenChange={setIsConePickerOpen}
                lightCones={lightCones}
                onSelect={(lightCone) => {
                    if (lightCone) loadLightCone(lightCone)
                }}
                onDelete={(lightCone) => void deleteLightCone(lightCone)}
                title="Seleccionar cono de luz"
                description="Elige un cono guardado para cargarlo en el formulario y editarlo."
                emptyDescription="Guarda un cono antes de intentar editarlo."
            />
        </main>
    )
}