import { UsersThreeIcon } from "@phosphor-icons/react"
import { useTranslation } from "react-i18next"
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
}

const numberFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 2 })

export function ActionOrderPanel({ entries, status }: ActionOrderPanelProps) {
    const { t } = useTranslation()
    return (
        <section className="flex min-h-0 flex-col rounded-xl border border-border bg-card">
            <header className="flex items-center gap-2 border-b border-border px-3 py-3">
                <UsersThreeIcon size={18} className="text-primary" />
                <h2 className="text-sm font-semibold">{t("combat.actionOrder")}</h2>
            </header>
            <ol className="flex min-h-0 flex-col gap-2 overflow-y-auto p-2">
                {entries.map((entry, index) => (
                    <li key={entry.id} className={`flex items-center gap-2 rounded-lg border px-2 py-2 ${entry.active ? "border-primary/70 bg-primary/10" : "border-border bg-background/60"} ${!entry.alive ? "opacity-40" : ""}`}>
                        <span className={`grid size-7 shrink-0 place-items-center rounded-md text-[10px] font-bold ${entry.side === "party" ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"}`}>
                            {entry.side === "party" ? "A" : "E"}{index + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs">{entry.name}</span>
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
            <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">{t("combat.avRelative")}</p>
        </section>
    )
}
