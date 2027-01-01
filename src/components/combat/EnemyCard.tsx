import { PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import type { CombatEnemy } from "@/utils/combatSimulator"
import { getEnemyHp, getEnemyMaxHp, getPercent } from "@/utils/combatSimulator"

interface EnemyCardProps {
    enemy: CombatEnemy
    selected: boolean
    disabled: boolean
    onSelect: () => void
    onEdit: () => void
    onRemove: () => void
}

const elementColors: Record<string, string> = {
    physical: "text-foreground", fire: "text-orange-300", ice: "text-primary",
    lightning: "text-violet-300", wind: "text-emerald-300", quantum: "text-purple-300",
    imaginary: "text-yellow-200",
}
const numberFormat = new Intl.NumberFormat("es")

export function EnemyCard({ enemy, selected, disabled, onSelect, onEdit, onRemove }: EnemyCardProps) {
    const { t } = useTranslation()
    const { data } = enemy
    const hp = getEnemyHp(data)
    const maxHp = getEnemyMaxHp(data)
    const toughness = Math.max(0, data.toughness ?? data.maxToughness ?? 0)
    const maxToughness = Math.max(1, data.maxToughness ?? data.toughness ?? 1)
    const hpPercent = getPercent(hp, maxHp)
    const toughnessPercent = data.toughnessBroken ? 0 : getPercent(toughness, maxToughness)
    const weaknesses = data.weaknesses ?? [data.weakness]

    return (
        <article className={`min-w-0 rounded-xl border bg-card p-3 transition-colors ${selected ? "border-primary shadow-[0_0_22px_var(--primary)] ring-1 ring-primary/40" : "border-border"} ${hp <= 0 ? "opacity-50 grayscale" : ""}`}>
            <button type="button" className="mb-3 block w-full text-left" onClick={onSelect} disabled={disabled || hp <= 0} aria-pressed={selected}>
                <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-foreground">{data.name || t("combat.enemy")}</span>
                    {data.toughnessBroken && <span className="rounded bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200">{t("combat.broken")}</span>}
                </span>
                <span className="mt-1 block text-[11px] text-muted-foreground">{t("combat.level")} {data.lvl} · {data.speed ?? 100} SPD</span>
            </button>

            <div className="mb-1 flex justify-between text-[11px] text-foreground tabular-nums">
                <span>{t("combat.toughness")} {numberFormat.format(toughness)} / {numberFormat.format(maxToughness)}</span>
                <span>{Math.round(toughnessPercent)}%</span>
            </div>
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-muted">
                <div className={`h-full transition-none ${data.toughnessBroken ? "bg-amber-300" : "bg-primary"}`} style={{ width: `${toughnessPercent}%` }} />
            </div>
            <div className="mb-1 flex justify-between text-[11px] text-foreground tabular-nums">
                <span>{t("combat.hp")} {numberFormat.format(hp)} / {numberFormat.format(maxHp)}</span>
                <span>{Math.round(hpPercent)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-destructive" style={{ width: `${hpPercent}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
                {weaknesses.map((element) => (
                    <span key={element} className={`rounded border border-border bg-background px-1.5 py-0.5 text-[10px] capitalize ${elementColors[element] ?? "text-foreground"}`}>
                        {t(`combat.${element}`)}
                    </span>
                ))}
            </div>
            {enemy.activeDots.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                    {enemy.activeDots.map((dot) => (
                        <span
                            key={dot.id}
                            className={`rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium ${elementColors[dot.damageType] ?? "text-foreground"}`}
                        >
                            {t(`skillKit.dotTypes.${dot.dotType}`)}
                            {dot.stacks > 1 ? ` x${dot.stacks}` : ""} ({dot.turnsRemaining})
                        </span>
                    ))}
                </div>
            )}
            <div className="mt-3 flex justify-end gap-1 border-t border-border pt-2">
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2" onClick={onEdit} disabled={disabled}>
                    <PencilSimpleIcon size={14} /> {t("combat.edit")}
                </Button>
                <Button type="button" size="icon-sm" variant="ghost" aria-label={t("combat.deleteEnemy", { name: data.name })} title={t("combat.deleteEnemy", { name: data.name })} className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={onRemove} disabled={disabled}>
                    <TrashIcon size={14} />
                </Button>
            </div>
        </article>
    )
}
