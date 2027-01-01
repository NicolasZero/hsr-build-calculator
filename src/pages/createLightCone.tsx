import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router"
import { FloppyDiskIcon, FolderOpenIcon, PencilIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useCharacter } from "@/contexts/teamContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ImageUploader } from "@/components/general/imageUploader"
import BuffsSelector from "@/components/general/buffsSelector"
import LightConePickerModal from "@/components/lightCone/lightConePickerModal"
import { playablebPath } from "@/const/path"
import { eliminarConoLuz, guardarConoLuz, obtenerConosLuz } from "@/lib/indexedDB"
import type { BuffData } from "@/schemas/buffData"
import type { SavedLightCone, StoredLightCone } from "@/schemas/lightCone"
import type { PlayablePath } from "@/schemas/statsData"
// import {MoreInfo} from "@/components/general/moreInfo"

const initialForm = (): SavedLightCone => ({
    name: "",
    image: null,
    hp: 0,
    atk: 0,
    def: 0,
    spd: 0,
    path: "preservation",
    buffs: [],
    level: 80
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
        ? { ...selectedLightCone, buffs: (selectedLightCone.buffs ?? []).map((buff) => ({ ...buff })) }
        : initialForm())
    const [lightCones, setLightCones] = useState<StoredLightCone[]>([])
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

    const updateBuffs = (updater: BuffData[] | ((current: BuffData[]) => BuffData[])) => {
        setForm((current) => ({
            ...current,
            buffs: typeof updater === "function" ? updater(current.buffs) : updater,
        }))
    }

    const saveLightCone = async (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!form.name.trim()) {
            toast.error("Ingresa el nombre del cono de luz.")
            return
        }
        if ([form.hp, form.atk, form.def, form.spd, form.level].some((value) => !Number.isFinite(value) || value < 0)) {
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
            buffs: (lightCone.buffs ?? []).map((buff) => ({ ...buff })),
        })
    }

    return (
        <main className="flex flex-col gap-6 mt-4 px-4 md:px-8 max-w-7xl mx-auto w-full">
            <header className="flex max-sm:flex-col justify-between gap-2 items-center p-4 bg-muted/40 border">
                <div>
                    <div className="flex items-center gap-2 text-2xl">
                        <PencilIcon className="text-primary" />
                        <h1 className="font-semibold">Registrar cono de luz</h1>
                    </div>
                    <p className="text-sm text-muted-foreground">Guarda sus estadísticas base y los buffs propios del cono.</p>
                </div>

                <Button type="button" variant="outline" onClick={() => setIsConePickerOpen(true)}>
                    <FolderOpenIcon size={18} />
                    Cargar cono
                </Button>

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
                                name="light_cone_name"
                                autoComplete="off"
                            />
                        </label>
                        <label className="text-sm">
                            HP base
                            <Input type="number" min={0} step="any" name="light_cone_hp" value={form.hp} onChange={(event) => setForm((current) => ({ ...current, hp: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm">
                            ATQ base
                            <Input type="number" min={0} step="any" name="light_cone_atk" value={form.atk} onChange={(event) => setForm((current) => ({ ...current, atk: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm">
                            DEF base
                            <Input type="number" min={0} step="any" name="light_cone_def" value={form.def} onChange={(event) => setForm((current) => ({ ...current, def: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm">
                            VEL base
                            <Input type="number" min={0} step="any" name="light_cone_spd" value={form.spd} onChange={(event) => setForm((current) => ({ ...current, spd: Number(event.target.value) }))} required />
                        </label>
                        <label className="text-sm">
                            Vía
                            <Select name="light_cone_path" value={form.path} onValueChange={(value) => setForm((current) => ({ ...current, path: value as PlayablePath }))}>
                                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {playablebPath.map((path) => (
                                        <SelectItem key={path} value={path}>{t(`path.${path}`)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </label>
                        <label className="text-sm">
                            Nivel
                            <Input type="number" name="light_cone_lvl" min={1} step="any" value={form.level} onChange={(event) => setForm((current) => ({ ...current, level: Number(event.target.value) }))} required />
                        </label>
                    </div>
                </section>
            </form>

            <BuffsSelector
                className="bg-muted/40 px-4 py-4 border"
                title="Buffs propios del cono"
                fixedOrigin="lightCone"
                buffs={form.buffs}
                onBuffsChange={updateBuffs}
            />

            <div className="flex justify-end">
                {typeof form.id === "number" && (
                    <Button type="button" variant="outline" className="mr-2" onClick={() => setForm(initialForm())}>
                        Cancelar edición
                    </Button>
                )}
                <Button form="light-cone-form" type="submit" disabled={isSaving}>
                    <FloppyDiskIcon size={18} />
                    {isSaving ? "Guardando..." : typeof form.id === "number" ? "Actualizar cono de luz" : "Guardar cono de luz"}
                </Button>
            </div>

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
