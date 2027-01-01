import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { PlusIcon } from "@phosphor-icons/react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
    buffOrigin,
    buffTarget,
    breakBuffTypes,
    damageBuffTypes,
    buffType,
    buffTypeOptions,
    statBuffDependiente,
} from "@/const/buffType"
import { attackType } from "@/const/battleData"
import { ELEMENTS } from "@/const/element"
import { TEAM_SIZE } from "@/const/team"
import type { BuffData, BuffType, Origen, Target } from "@/schemas/buffData"
import type { AttackType, Element } from "@/schemas/statsData"

const percentBuffByFlat = {
    atkFlat: "atkPercent",
    hpFlat: "hpPercent",
    spdFlat: "spdPercent",
    defFlat: "defPercent",
} as const

const flatBuffByPercent = {
    atkPercent: "atkFlat",
    hpPercent: "hpFlat",
    spdPercent: "spdFlat",
    defPercent: "defFlat",
} as const

type FlatStatBuff = keyof typeof percentBuffByFlat

function isFlatStatBuff(buff: BuffType | "break" | "damage"): buff is FlatStatBuff {
    return buff in percentBuffByFlat
}

function isPercentStatBuff(buff: BuffType): buff is keyof typeof flatBuffByPercent {
    return buff in flatBuffByPercent
}

function isBuffType(value: string): value is BuffType {
    return buffType.some((buff) => buff === value)
}

function isBreakBuffType(value: string): value is BuffType {
    return breakBuffTypes.some((buff) => buff === value)
}

function isDamageBuffType(value: string): value is BuffType {
    return damageBuffTypes.some((buff) => buff === value)
}

function isElement(value: string): value is Element {
    return ELEMENTS.some((element) => element === value)
}

function isAttackType(value: string): value is AttackType {
    return attackType.some((type) => type === value)
}

function getBuffOption(buff: BuffType | undefined): BuffType | "break" | "damage" {
    if (!buff) return buffTypeOptions[0]
    if (breakBuffTypes.includes(buff)) return "break"
    if (damageBuffTypes.includes(buff)) return "damage"
    if (isPercentStatBuff(buff)) return flatBuffByPercent[buff]
    return buff
}

function BuffStatusField({ status, onStatusChange }: { status: boolean; onStatusChange: (status: boolean) => void }) {
    return (
        <div className="flex items-center gap-2">
            <label htmlFor="status">Status:</label>
            <Switch id="status" checked={status} onCheckedChange={onStatusChange} />
            <span className={status ? "text-green-500" : "text-red-500"}>{status ? "Activo" : "Inactivo"}</span>
        </div>
    )
}

export interface BuffFormProps {
    onSubmit: (e: React.SubmitEvent<HTMLFormElement>, type: "add" | "edit") => void
    onCancel?: () => void
    type: "add" | "edit"
    error: string
    buffToEdit?: BuffData
    fixedOrigin?: Origen
    allowedOrigins?: readonly Origen[]
    showCancel?: boolean
    submitLabel?: string
}

export function BuffForm({
    onSubmit,
    onCancel,
    type,
    error,
    buffToEdit,
    fixedOrigin,
    allowedOrigins,
    showCancel = true,
    submitLabel,
}: BuffFormProps) {
    const { t } = useTranslation("stats")
    const [dependiente, setDependiente] = useState(Boolean(buffToEdit?.targetStat))
    const [status, setStatus] = useState(buffToEdit?.status ?? true)
    const [objetivo, setObjetivo] = useState<Target>(buffToEdit?.objetivo ?? buffTarget[0])
    const [targetSlot, setTargetSlot] = useState(buffToEdit?.targetSlot ?? 1)
    const [selectedBuff, setSelectedBuff] = useState<BuffType>(buffToEdit?.buff ?? buffType[0])
    const [selectedBuffOption, setSelectedBuffOption] = useState<BuffType | "break" | "damage">(getBuffOption(buffToEdit?.buff))
    const [selectedElement, setSelectedElement] = useState<Element>(buffToEdit?.element ?? ELEMENTS[0])
    const [selectedAttackType, setSelectedAttackType] = useState<AttackType>(buffToEdit?.attackType ?? attackType[0])
    const selectedValueIsPercent = !isFlatStatBuff(selectedBuffOption) || selectedBuff.endsWith("Percent")

    const handleBuffOptionChange = (value: string) => {
        if (value === "break") {
            setSelectedBuffOption("break")
            setSelectedBuff("breakDamage")
            return
        }
        if (value === "damage") {
            setSelectedBuffOption("damage")
            setSelectedBuff("dmg")
            return
        }

        if (!isBuffType(value)) return

        setSelectedBuffOption(value)
        setSelectedBuff(value)
    }

    const handleBuffValueTypeChange = (value: string) => {
        if (!isFlatStatBuff(selectedBuffOption) || (value !== "flat" && value !== "percent")) return

        setSelectedBuff(value === "percent" ? percentBuffByFlat[selectedBuffOption] : selectedBuffOption)
    }

    return (
        <>
            {error && <p id="buff-form-error" className="text-red-500 text-sm" role="alert">{error}</p>}
            <form
                onSubmit={(e) => onSubmit(e, type)}
                aria-describedby={error ? "buff-form-error" : undefined}
                className="grid grid-cols-1 md:grid-cols-2 gap-4 md:py-4"
            >
                <input type="hidden" name="status" value={status ? "true" : "false"} />
                <input type="hidden" name="buff" value={selectedBuff} />

                <label className="text-xs">Tipo de Buff:
                    <Select value={selectedBuffOption} onValueChange={handleBuffOptionChange} required>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Tipo de Buff" />
                        </SelectTrigger>
                        <SelectContent>
                            {buffTypeOptions.map((buffTypeOption) => (
                                <SelectItem key={buffTypeOption} value={buffTypeOption}>
                                    {buffTypeOption === "break" || buffTypeOption === "damage"
                                        ? t(`buffs.categories.${buffTypeOption}`)
                                        : t(`buffs.types.${buffTypeOption}`)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </label>

                {/* Stats Plano porcentual */}
                {isFlatStatBuff(selectedBuffOption) && (
                    <label className="text-xs">
                        Tipo de valor:
                        <Select
                            value={selectedBuff.endsWith("Percent") ? "percent" : "flat"}
                            onValueChange={handleBuffValueTypeChange}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="flat">{t("buffs.valueType.flat")}</SelectItem>
                                <SelectItem value="percent">{t("buffs.valueType.percent")}</SelectItem>
                            </SelectContent>
                        </Select>
                    </label>
                )}

                {/* Tipo de ruptura */}
                {selectedBuffOption === "break" && (
                    <label className="text-xs">
                        Tipo de Ruptura:
                        <Select
                            value={selectedBuff}
                            onValueChange={(value) => {
                                if (isBreakBuffType(value)) {
                                    setSelectedBuff(value)
                                }
                            }}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {breakBuffTypes.map((buff) => (
                                    <SelectItem key={buff} value={buff}>
                                        {t(`buffs.types.${buff}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </label>
                )}

                {selectedBuffOption === "damage" && (
                    <label className="text-xs">
                        Tipo de daño:
                        <Select
                            value={selectedBuff}
                            onValueChange={(value) => {
                                if (isDamageBuffType(value)) setSelectedBuff(value)
                            }}
                            required
                        >
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {damageBuffTypes.map((buff) => (
                                    <SelectItem key={buff} value={buff}>
                                        {t(`buffs.types.${buff}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </label>
                )}
                {(selectedBuff === "dmg" || selectedBuff === "elementalDmg" || selectedBuff === "typeDamage") && (
                    <p className="text-xs text-muted-foreground md:col-span-2">
                        {t(`buffs.descriptions.${selectedBuff}`)}
                    </p>
                )}

                {selectedBuff === "elementalDmg" && (
                    <label className="text-xs">
                        Elemento:
                        <Select
                            name="element"
                            value={selectedElement}
                            onValueChange={(value) => {
                                if (isElement(value)) setSelectedElement(value)
                            }}
                            required
                        >
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {ELEMENTS.map((element) => (
                                    <SelectItem key={element} value={element}>
                                        {t(`elements.${element}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </label>
                )}

                {selectedBuff === "typeDamage" && (
                    <label className="text-xs">
                        Tipo de ataque:
                        <Select
                            name="attackType"
                            value={selectedAttackType}
                            onValueChange={(value) => {
                                if (isAttackType(value)) setSelectedAttackType(value)
                            }}
                            required
                        >
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {attackType.map((attack) => (
                                    <SelectItem key={attack} value={attack}>
                                        {t(`battle.attackType.${attack}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </label>
                )}

                <label className="text-xs">Valor:
                    <Input
                        step="any"
                        inputMode="decimal"
                        type="number"
                        required
                        name="valor"
                        placeholder={`Valor (ej: 10${selectedValueIsPercent ? "%" : ""})`}
                        defaultValue={buffToEdit?.valor}
                    />
                </label>

                <div className="border border-dashed rounded-md bg-secondary p-2 md:p-4 md:col-span-2 space-y-4">
                    <label className="flex flex-col sm:flex-row gap-2 items-center justify-between cursor-pointer">
                        <span className="text-sm font-medium">¿El buff depende de alguna stat del personaje?</span>
                        <Switch checked={dependiente} onCheckedChange={setDependiente} />
                    </label>

                    {dependiente && (
                        <>
                            <p className="text-xs text-muted-foreground italic">
                                Para conversión 1 a 1, por ejemplo, cada 1 de vel es igual 1 de exultacion. El campo "Valor" debe de ser 100%
                            </p>
                            <label className="text-xs flex flex-col gap-1">
                                <span>¿Con qué estadística escala el buff?:</span>
                                <Select name="targetStat" defaultValue={buffToEdit?.targetStat || statBuffDependiente[0]}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="¿Con cuál escala el buff?" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statBuffDependiente.map((stat) => (
                                            <SelectItem key={stat} value={stat}>
                                                {t(`buffs.dependent.${stat}`)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </label>

                            <label className="text-xs flex flex-col gap-1">
                                <span>A partir de que cantidad de stat (opcional):</span>
                                <span className="text-xs text-primary italic">
                                    El porcentaje configurado se calcula solo sobre la estadística que supere este valor.
                                </span>
                                <Input
                                    type="number"
                                    min="0"
                                    step="any"
                                    inputMode="decimal"
                                    name="umbralStat"
                                    placeholder="Desde 0"
                                    defaultValue={buffToEdit?.umbralStat}
                                />
                            </label>


                            <label className="text-xs flex flex-col gap-1">
                                <span>Valor máximo del buff (opcional):</span>
                                <span className="text-xs text-primary italic">
                                    El valor máximo del tipo de buff. Vacío para sin limite.
                                </span>
                                <Input
                                    type="number"
                                    min="0"
                                    step="any"
                                    inputMode="decimal"
                                    name="valorMaximo"
                                    placeholder="Sin límite"
                                    defaultValue={buffToEdit?.valorMaximo}
                                />
                            </label>
                        </>
                    )}
                </div>

                {fixedOrigin ? (
                    <input type="hidden" name="origen" value={fixedOrigin} />
                ) : (
                    <label className="text-xs">Origen del Buff:
                        <Select name="origen" defaultValue={buffToEdit?.origen} required>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Origen del Buff" />
                            </SelectTrigger>
                            <SelectContent>
                                {(allowedOrigins ?? buffOrigin).map((origin) => (
                                    <SelectItem key={origin} value={origin}>
                                        {t(`buffs.origins.${origin}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </label>
                )}

                <label className="text-xs">Objetivo del Buff:
                    <Select name="objetivo" value={objetivo} onValueChange={(value) => setObjetivo(value as Target)} required>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Objetivo del Buff" />
                        </SelectTrigger>
                        <SelectContent>
                            {buffTarget.map((target) => (
                                <SelectItem key={target} value={target}>
                                    {t(`buffs.targets.${target}`)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </label>

                {objetivo === "targetCharacter" && (
                    <label className="text-xs">
                        Posición del personaje objetivo:
                        <Select
                            name="targetSlot"
                            value={String(targetSlot)}
                            onValueChange={(value) => setTargetSlot(Number(value))}
                            required
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Selecciona una posición" />
                            </SelectTrigger>
                            <SelectContent>
                                {Array.from({ length: TEAM_SIZE }, (_, index) => index + 1).map((slot) => (
                                    <SelectItem key={slot} value={String(slot)}>
                                        Posición {slot}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </label>
                )}

                {buffToEdit && (
                    <BuffStatusField status={status} onStatusChange={setStatus} />
                )}

                <div className="flex justify-end gap-2 md:col-span-2">
                    {showCancel && (
                        <Button variant="outline" type="button" onClick={onCancel}>Cancelar</Button>
                    )}
                    <Button type="submit">{submitLabel ?? (type === "add" ? "Registrar" : "Editar")}</Button>
                </div>
            </form>
        </>
    )
}

interface ModalProps {
    onSubmit: (e: React.SubmitEvent<HTMLFormElement>, type: "add" | "edit") => void
    openModal: boolean
    setOpenModal: (open: boolean) => void
    error: string
    buffToEdit?: BuffData
    setBuffToEdit: (buff: BuffData | undefined) => void
    fixedOrigin?: Origen
    allowedOrigins?: readonly Origen[]
}

export default function Modal({ onSubmit, openModal, setOpenModal, error, buffToEdit, setBuffToEdit, fixedOrigin, allowedOrigins }: ModalProps) {
    const type = buffToEdit ? "edit" : "add"
    const handleOpenChange = (open: boolean) => {
        setOpenModal(open)
        if (!open) setBuffToEdit(undefined)
    }

    return (
        <Dialog open={openModal} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button type="button" onClick={() => setOpenModal(true)}>
                    <PlusIcon />Agregar Buff
                </Button>
            </DialogTrigger>
            <DialogContent className="overflow-auto max-h-[90vh] md:max-w-[60vw]" showCloseButton={false}>
                <DialogHeader>
                    <DialogTitle>{type === "add" ? "Agregar Nuevo Buff" : "Editar Buff"}</DialogTitle>
                    <DialogDescription>{type === "add" ? "Agrega los buffs de tu personaje" : "Edita los buffs de tu personaje"}</DialogDescription>
                </DialogHeader>
                <BuffForm
                    key={openModal ? `open-${buffToEdit?.id ?? "new"}` : "closed"}
                    onSubmit={onSubmit}
                    onCancel={() => handleOpenChange(false)}
                    type={type}
                    error={error}
                    buffToEdit={buffToEdit}
                    fixedOrigin={fixedOrigin}
                    allowedOrigins={allowedOrigins}
                />
            </DialogContent>
        </Dialog>
    )
}
