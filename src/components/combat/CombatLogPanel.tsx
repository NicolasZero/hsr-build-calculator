import { useMemo, useState } from "react"
import { CheckIcon, ClipboardTextIcon, MinusIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import type { CombatLogCategory, CombatLogEntry } from "@/utils/combatSimulator"

type LogFilter = "all" | CombatLogCategory
const filters: { value: LogFilter; label: string }[] = [
    { value: "all", label: "all" }, { value: "damage", label: "damage" },
    { value: "break", label: "breakFilter" }, { value: "turn", label: "turns" },
    { value: "state", label: "stateFilter" },
]
const numberFormat = new Intl.NumberFormat("es")

interface CombatLogPanelProps {
    entries: CombatLogEntry[]
    actionValue: number
    onClear: () => void
    compact: boolean
    onToggleCompact: () => void
}

export function CombatLogPanel({ entries, actionValue, onClear, compact, onToggleCompact }: CombatLogPanelProps) {
    const { t } = useTranslation()
    const [filter, setFilter] = useState<LogFilter>("all")
    const [copyError, setCopyError] = useState("")
    const [copied, setCopied] = useState(false)
    const visibleEntries = useMemo(
        () => entries.filter((entry) => filter === "all" || entry.category === filter),
        [entries, filter]
    )

    const copyLog = async () => {
        try {
            await navigator.clipboard.writeText(entries.map((entry) => entry.text).join("\n"))
            setCopied(true)
            setCopyError("")
            window.setTimeout(() => setCopied(false), 1200)
        } catch {
            setCopyError("No se pudo copiar el registro. Revisa los permisos del navegador.")
        }
    }

    return (
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card">
            <header className={`flex flex-wrap items-center justify-between gap-2 border-b border-border ${compact ? "px-2 py-2" : "px-3 py-3"}`}>
                <div>
                    <h2 className="text-sm font-semibold">{t("combat.log")}</h2>
                    {!compact && <p className="text-[10px] text-muted-foreground">{t("combat.events")} · {t("combat.av")} {numberFormat.format(actionValue)}</p>}
                </div>
                <div className="flex items-center gap-1">
                    <Button type="button" size="sm" variant="ghost" className={`h-7 ${compact ? "w-7 p-0" : "text-xs"}`} onClick={copyLog} aria-label={t(copied ? "combat.copied" : "combat.copyLog")} title={t(copied ? "combat.copied" : "combat.copyLog")}>
                        {copied ? <CheckIcon size={14} /> : <ClipboardTextIcon size={14} />}
                        {!compact && (copied ? t("combat.copied") : t("combat.copyLog"))}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" className="h-7 w-7 px-0" onClick={onToggleCompact} aria-label={t(compact ? "combat.expandPanel" : "combat.minimizePanel")} title={t(compact ? "combat.expandPanel" : "combat.minimizePanel")} aria-expanded={!compact}>
                        {compact ? <PlusIcon size={15} /> : <MinusIcon size={15} />}
                    </Button>
                    {!compact && <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground" onClick={onClear} disabled={entries.length === 0} title={t("combat.clearLog")}>
                        <TrashIcon size={14} />
                    </Button>}
                </div>
            </header>
            {!compact && <div className="flex flex-wrap gap-1 border-b border-border px-2 py-2">
                {filters.map((item) => (
                    <button key={item.value} type="button" onClick={() => setFilter(item.value)} className={`rounded-full px-2 py-1 text-[10px] ${filter === item.value ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted"}`}>
                        {t(`combat.${item.label}`)}
                    </button>
                ))}
            </div>}
            {compact && <p className="border-b border-border px-2 py-1 text-[10px] text-muted-foreground">{t("combat.events")} · {entries.length}</p>}
            {copyError && <p role="alert" className="px-3 pt-2 text-xs text-destructive">{t("combat.copyError")}</p>}
            <ol className={`flex min-h-0 flex-1 flex-col-reverse overflow-y-auto ${compact ? "gap-1 p-2" : "gap-2 p-3"}`}>
                {(compact ? visibleEntries.slice(-4) : visibleEntries).map((entry) => (
                    <li key={entry.id} className={`border-l-2 pl-2 text-xs leading-relaxed ${compact ? "line-clamp-2" : ""} ${entry.category === "break" ? "border-amber-400 text-amber-200" : entry.category === "damage" ? "border-destructive/70 text-foreground" : entry.category === "turn" ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
                        <span>{entry.text}</span>
                    </li>
                ))}
                {visibleEntries.length === 0 && <li className="py-8 text-center text-xs text-muted-foreground">{t("combat.noFilteredEvents")}</li>}
            </ol>
        </section>
    )
}
