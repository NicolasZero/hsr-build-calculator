import { MinusIcon, PlusIcon, UsersThreeIcon } from "@phosphor-icons/react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import type { BattleStatus } from "@/utils/combatSimulator"

export interface ActionOrderEntry {
    id: string
    name: string
    side: "party" | "enemy"
    value: number
    active: boolean
    alive: boolean
}

interface ActionOrderPanelProps {
    entries: ActionOrderEntry[]
    status: BattleStatus
    compact: boolean
    onToggleCompact: () => void
}

const numberFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 2 })

export function ActionOrderPanel({ entries, status, compact, onToggleCompact }: ActionOrderPanelProps) {
    const { t } = useTranslation()
    return (
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card">
            <header className={`flex items-center justify-between gap-2 border-b border-border ${compact ? "px-2 py-2" : "px-3 py-3"}`}>
                <div className="flex min-w-0 items-center gap-2">
                    <UsersThreeIcon size={18} className="shrink-0 text-primary" />
                    <h2 className="truncate text-sm font-semibold">{t("combat.actionOrder")}</h2>
                </div>
                <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="size-7 shrink-0 p-0"
                    onClick={onToggleCompact}
                    aria-label={t(compact ? "combat.expandPanel" : "combat.minimizePanel")}
                    aria-expanded={!compact}
                    title={t(compact ? "combat.expandPanel" : "combat.minimizePanel")}
                >
                    {compact ? <PlusIcon size={15} /> : <MinusIcon size={15} />}
                </Button>
            </header>
            <ol className={`flex min-h-0 flex-col overflow-y-auto ${compact ? "gap-1 p-1" : "gap-2 p-2"}`}>
                {entries.map((entry, index) => (
                    <li key={entry.id} className={`flex min-w-0 items-center gap-1.5 rounded-lg border ${compact ? "px-1.5 py-1" : "gap-2 px-2 py-2"} ${entry.active ? "border-primary/70 bg-primary/10" : "border-border bg-background/60"} ${!entry.alive ? "opacity-40" : ""}`}>
                        <span className={`grid size-6 shrink-0 place-items-center rounded-md text-[9px] font-bold ${entry.side === "party" ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"}`}>
                            {entry.side === "party" ? "A" : "E"}{index + 1}
                        </span>
                        {!compact && <span className="min-w-0 flex-1 truncate text-xs">{entry.name}</span>}
                        <span className={`font-mono text-xs tabular-nums ${entry.active ? "font-bold text-primary" : "text-muted-foreground"}`}>
                            {entry.active ? "ACT" : numberFormat.format(entry.value)}
                        </span>
                    </li>
                ))}
                {entries.length === 0 && (
                    <li className="px-2 py-6 text-center text-xs text-muted-foreground">
                        {status === "ongoing" ? t("combat.noActiveUnits") : t("combat.combatFinished")}
                    </li>
                )}
            </ol>
            {!compact && <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">{t("combat.avRelative")}</p>}
        </section>
    )
}
