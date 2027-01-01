import { ImageIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ELEMENTS } from "@/const/element"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import type { EnemyData } from "@/schemas/enemyData"
import type { Element } from "@/schemas/statsData"
import { DamageField } from "./damageField"

interface EnemyEditorProps {
    enemy: EnemyData | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onUpdate: <K extends keyof EnemyData>(key: K, value: EnemyData[K]) => void
    onToggleWeakness: (element: Element) => void
    onImageChange: (event: React.ChangeEvent<HTMLInputElement>) => void
    translateElement: (element: Element) => string
    numberValue: (value: string) => number
}

export function EnemyEditor({
    enemy,
    open,
    onOpenChange,
    onUpdate,
    onToggleWeakness,
    onImageChange,
    translateElement,
    numberValue,
}: EnemyEditorProps) {
    const imageUrl = useBlobUrl(enemy?.image)
    const maxHP = enemy?.maxHP && enemy.maxHP > 0 ? enemy.maxHP : 100
    const hpPercent = Math.min(100, Math.max(0, ((enemy?.hp ?? maxHP) / maxHP) * 100))
    const displayedHpPercent = Number(hpPercent.toFixed(2))

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Editar enemigo</DialogTitle>
                    <DialogDescription>
                        Configura el nombre, nivel, debilidades y opciones avanzadas del enemigo.
                    </DialogDescription>
                </DialogHeader>

                {enemy && (
                    <div className="space-y-5">
                        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
                            <div className="grid content-start gap-4 sm:grid-cols-2">
                                <DamageField label="Nombre">
                                    <Input
                                        value={enemy.name}
                                        onChange={(event) => onUpdate("name", event.target.value)}
                                    />
                                </DamageField>
                                <DamageField label="Nivel">
                                    <Input
                                        type="number"
                                        min="1"
                                        value={enemy.lvl}
                                        onChange={(event) => onUpdate("lvl", Math.max(1, numberValue(event.target.value)))}
                                    />
                                </DamageField>
                                <DamageField label="Vida actual (%)">
                                    <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="any"
                                        value={displayedHpPercent}
                                        onChange={(event) => {
                                            const percentage = Math.min(100, Math.max(0, numberValue(event.target.value)))
                                            if (enemy.maxHP !== maxHP) onUpdate("maxHP", maxHP)
                                            onUpdate("hp", maxHP * percentage / 100)
                                        }}
                                    />
                                </DamageField>
                                <div className="sm:col-span-2">
                                    <span className="text-sm font-medium">Debilidades elementales</span>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {ELEMENTS.map((element) => {
                                            const selected = (enemy.weaknesses ?? [enemy.weakness]).includes(element)
                                            return (
                                                <label
                                                    key={element}
                                                    className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-sm transition-colors ${selected
                                                        ? "border-primary bg-primary/10"
                                                        : "bg-background/50"
                                                        }`}
                                                >
                                                    <Checkbox
                                                        checked={selected}
                                                        onCheckedChange={() => onToggleWeakness(element)}
                                                    />
                                                    <span>{translateElement(element)}</span>
                                                </label>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                            <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden  border border-dashed bg-background/40 p-3 text-center text-sm text-muted-foreground">
                                {imageUrl ? (
                                    <img
                                        src={imageUrl}
                                        alt={`Imagen de ${enemy.name || "enemigo"}`}
                                        className="h-40 w-full object-cover"
                                    />
                                ) : (
                                    <>
                                        <ImageIcon size={28} className="mb-2" />
                                        Añadir imagen del enemigo
                                    </>
                                )}
                                <input
                                    className="sr-only"
                                    type="file"
                                    accept="image/*"
                                    onChange={onImageChange}
                                />
                            </label>
                        </div>

                        <div className=" border bg-background/40 p-4">
                            <p className="font-medium">Opciones avanzadas del enemigo</p>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {ELEMENTS.map((element) => (
                                    <DamageField key={element} label={`RES ${translateElement(element)} (%)`}>
                                        <Input
                                            type="number"
                                            step="any"
                                            value={enemy.elementalResistance[element]}
                                            onChange={(event) => {
                                                onUpdate("elementalResistance", {
                                                    ...enemy.elementalResistance,
                                                    [element]: numberValue(event.target.value),
                                                })
                                            }}
                                        />
                                    </DamageField>
                                ))}
                                <DamageField label="Reducción de DEF (%)">
                                    <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="any"
                                        value={enemy.defenseReduction ?? 0}
                                        onChange={(event) => onUpdate("defenseReduction", numberValue(event.target.value))}
                                    />
                                </DamageField>
                                <DamageField label="Vulnerabilidad (%)">
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={enemy.vulnerability ?? 0}
                                        onChange={(event) => onUpdate("vulnerability", numberValue(event.target.value))}
                                    />
                                </DamageField>
                                <DamageField label="Mitigación de daño (%)">
                                    <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="any"
                                        value={enemy.mitigation ?? 0}
                                        onChange={(event) => onUpdate("mitigation", numberValue(event.target.value))}
                                    />
                                </DamageField>
                                <label className="flex cursor-pointer items-center gap-2 self-end border px-3 py-2 text-sm">
                                    <Checkbox
                                        checked={enemy.toughnessBroken ?? false}
                                        onCheckedChange={(checked) => onUpdate("toughnessBroken", checked === true)}
                                    />
                                    <span>Firmeza rota</span>
                                </label>
                            </div>
                        </div>
                    </div>
                )}

                <DialogFooter>
                    <Button type="button" onClick={() => onOpenChange(false)}>
                        Listo
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
