import type { FormEvent } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { ELEMENTS } from "@/const/element"
import { useTranslation } from "react-i18next"
import type { Element } from "@/schemas/statsData"
import type { EnemyData } from "@/schemas/enemyData"

interface EnemyModalProps {
    open: boolean
    enemy: EnemyData | null
    title: string
    onOpenChange: (open: boolean) => void
    onDraftChange: (enemy: EnemyData) => void
    onSave: (enemy: EnemyData) => void
}

export function EnemyModal({ open, enemy, title, onOpenChange, onDraftChange, onSave }: EnemyModalProps) {
    const { t } = useTranslation()
    const draft = enemy
    if (!draft) return null
    const weaknesses = draft.weaknesses ?? [draft.weakness]
    const update = <K extends keyof EnemyData>(key: K, value: EnemyData[K]) =>
        onDraftChange({ ...draft, [key]: value })
    const numeric = (key: "lvl" | "maxHP" | "hp" | "speed" | "maxToughness" | "toughness", value: string) => {
        const parsed = Number(value)
        if (!Number.isFinite(parsed)) return
        const nextValue = Math.max(key === "lvl" || key === "maxHP" || key === "speed" ? 1 : 0, parsed)
        const next = { ...draft, [key]: nextValue }
        if (key === "maxHP") next.hp = Math.min(draft.hp ?? nextValue, nextValue)
        if (key === "maxToughness") next.toughness = Math.min(draft.toughness ?? nextValue, nextValue)
        onDraftChange(next)
    }
    const toggleWeakness = (element: Element, checked: boolean) => {
        const nextWeaknesses = checked
            ? [...weaknesses, element]
            : weaknesses.filter((weakness) => weakness !== element)
        const elementalResistance = { ...draft.elementalResistance, [element]: checked ? 0 : 20 }
        onDraftChange({
            ...draft,
            weakness: nextWeaknesses[0] ?? "physical",
            weaknesses: nextWeaknesses,
            elementalResistance,
        })
    }
    const setResistance = (element: Element, value: string) => {
        const parsed = Number(value)
        if (!Number.isFinite(parsed)) return
        onDraftChange({
            ...draft,
            elementalResistance: { ...draft.elementalResistance, [element]: parsed },
        })
    }
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const maxHP = Math.max(1, Number(draft.maxHP ?? draft.hp ?? 1))
        const maxToughness = Math.max(0, Number(draft.maxToughness ?? draft.toughness ?? 0))
        const clean: EnemyData = {
            ...draft,
            name: draft.name.trim() || "Enemigo",
            lvl: Math.max(1, Number(draft.lvl) || 1),
            speed: Math.max(1, Number(draft.speed) || 1),
            maxHP,
            hp: Math.min(maxHP, Math.max(0, Number(draft.hp ?? maxHP))),
            maxToughness,
            toughness: Math.min(maxToughness, Math.max(0, Number(draft.toughness ?? maxToughness))),
            weaknesses,
            weakness: weaknesses[0] ?? "physical",
        }
        onSave(clean)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto border border-border bg-background text-foreground sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="text-muted-foreground">{t("combat.enemyConfiguration")}</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-xs text-muted-foreground">{t("combat.name")}<Input value={draft.name} onChange={(event) => update("name", event.target.value)} required /></label>
                        <label className="space-y-1 text-xs text-muted-foreground">{t("combat.level")}<Input type="number" min={1} value={draft.lvl} onChange={(event) => numeric("lvl", event.target.value)} /></label>
                        <label className="space-y-1 text-xs text-muted-foreground">{t("combat.currentHp")}<Input type="number" min={0} value={draft.hp ?? draft.maxHP ?? 1} onChange={(event) => numeric("hp", event.target.value)} /></label>
                        <label className="space-y-1 text-xs text-muted-foreground">{t("combat.maxHp")}<Input type="number" min={1} value={draft.maxHP ?? 1} onChange={(event) => numeric("maxHP", event.target.value)} /></label>
                        <label className="space-y-1 text-xs text-muted-foreground">{t("combat.speed")}<Input type="number" min={1} value={draft.speed ?? 100} onChange={(event) => numeric("speed", event.target.value)} /></label>
                        <label className="space-y-1 text-xs text-muted-foreground">{t("combat.currentToughness")}<Input type="number" min={0} value={draft.toughness ?? draft.maxToughness ?? 0} onChange={(event) => numeric("toughness", event.target.value)} /></label>
                        <label className="space-y-1 text-xs text-muted-foreground">{t("combat.maxToughness")}<Input type="number" min={0} value={draft.maxToughness ?? 0} onChange={(event) => numeric("maxToughness", event.target.value)} /></label>
                    </div>
                    <fieldset className="space-y-2">
                        <legend className="mb-2 text-sm font-medium">{t("combat.weaknesses")}</legend>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {ELEMENTS.map((element) => (
                                <label key={element} className="flex items-center gap-2 rounded border border-border p-2 text-xs capitalize">
                                    <Checkbox checked={weaknesses.includes(element)} onCheckedChange={(checked) => toggleWeakness(element, checked === true)} />
                                    {t(`combat.${element}`)}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <fieldset className="space-y-2">
                        <legend className="mb-2 text-sm font-medium">{t("combat.resistances")}</legend>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {ELEMENTS.map((element) => (
                                <label key={element} className="space-y-1 text-xs text-muted-foreground">{t(`combat.${element}`)}
                                    <Input type="number" step="any" value={draft.elementalResistance[element]} onChange={(event) => setResistance(element, event.target.value)} />
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("combat.cancel")}</Button>
                        <Button type="submit">{t("combat.saveEnemy")}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
