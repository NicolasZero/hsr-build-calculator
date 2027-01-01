import { ArrowClockwiseIcon, FastForwardIcon, PlayIcon, SwordIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import type { BattleStatus, Combatant } from "@/utils/combatSimulator"

export interface CombatSummary {
    status: BattleStatus
    actionValue: number
    party: Combatant[]
}

interface TopBarProps {
    actionValue: number
    cycle: number
    cycleAvRemaining: number
    waveCount: number
    status: BattleStatus
    busy?: boolean
    summary: CombatSummary | null
    onNextTurn: () => void
    onSimulateAll: () => void
    onRestart: () => void
    onCloseSummary: () => void
}

const numberFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 2 })

export function TopBar({
    actionValue,
    cycle,
    cycleAvRemaining,
    waveCount,
    status,
    busy = false,
    summary,
    onNextTurn,
    onSimulateAll,
    onRestart,
    onCloseSummary,
}: TopBarProps) {
    const { t } = useTranslation()
    const finished = status !== "ongoing"
    const totalDamage = summary?.party.reduce((total, member) => total + member.damageDealt, 0) ?? 0

    return (
        <>
            <header className="flex flex-col gap-4 border-b border-border bg-background/95 px-4 py-3 text-foreground shadow-lg md:flex-row md:items-center md:justify-between md:px-6">
                <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                        <SwordIcon size={22} />
                    </span>
                    <div>
                        <h1 className="font-semibold tracking-wide">{t("combat.title")}</h1>
                        <p className="text-xs text-muted-foreground">{t("combat.subtitle")}</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <div className="flex gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 tabular-nums">
                        <span>{t("combat.cycle")} <b className="text-primary">{cycle}</b></span>
                        <span>{t("combat.av")} <b className="text-primary">{numberFormat.format(cycleAvRemaining)}</b></span>
                        <span>{t("combat.wave")} <b className="text-primary">1/{waveCount}</b></span>
                        <span className="hidden text-muted-foreground sm:inline">{t("combat.totalAv", { value: numberFormat.format(actionValue) })}</span>
                    </div>
                    <Button size="sm" onClick={onNextTurn} disabled={finished || busy}>
                        <PlayIcon size={16} weight="fill" /> {t("combat.nextTurn")}
                    </Button>
                    <Button size="sm" variant="outline" onClick={onSimulateAll} disabled={finished || busy} className="border-amber-500/50 bg-muted/40 text-amber-300 hover:bg-amber-400/10">
                        <FastForwardIcon size={16} /> {t("combat.simulateAll")}
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label={t("combat.restart")} title={t("combat.restart")} onClick={onRestart}>
                        <ArrowClockwiseIcon size={18} />
                    </Button>
                </div>
            </header>

            <Dialog open={summary !== null} onOpenChange={(open) => { if (!open) onCloseSummary() }}>
                <DialogContent className="border border-border bg-background text-foreground sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl">{summary?.status === "victory" ? t("combat.victory") : summary?.status === "defeat" ? t("combat.defeat") : t("combat.stopped")}</DialogTitle>
                        <DialogDescription className="text-muted-foreground">
                            {t("combat.finalSummary", { av: summary ? numberFormat.format(summary.actionValue) : "0", damage: numberFormat.format(totalDamage) })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="overflow-hidden rounded-lg border border-border">
                        <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-3 bg-muted/40 px-3 py-2 text-xs uppercase tracking-wide text-muted-foreground">
                            <span>{t("combat.character")}</span><span>{t("combat.damage")}</span><span>{t("combat.teamShare")}</span><span>{t("combat.turns")}</span><span>{t("combat.breaks")}</span>
                        </div>
                        {summary?.party.map((member) => (
                            <div key={member.id} className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-3 border-t border-border px-3 py-2 text-sm tabular-nums">
                                <span className="truncate">{member.name}</span>
                                <span>{numberFormat.format(member.damageDealt)}</span>
                                <span>{totalDamage > 0 ? `${numberFormat.format(member.damageDealt / totalDamage * 100)}%` : "0%"}</span>
                                <span>{member.turnsTaken}</span>
                                <span>{member.breaksCaused}</span>
                            </div>
                        ))}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={onCloseSummary}>{t("combat.backToCombat")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
