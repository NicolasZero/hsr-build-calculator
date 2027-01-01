import { PlusIcon, TargetIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import { EnemyCard } from "@/components/combat/EnemyCard"
import type { CombatEnemy } from "@/utils/combatSimulator"
import { MAX_COMBAT_ENEMIES, type ActionTargetMode, type BattleStatus } from "@/utils/combatSimulator"

interface EnemyStageProps {
    enemies: CombatEnemy[]
    targetId: string
    targetMode: ActionTargetMode
    status: BattleStatus
    onTargetModeChange: (mode: ActionTargetMode) => void
    onSelectTarget: (id: string) => void
    onAddEnemy: () => void
    onEditEnemy: (enemy: CombatEnemy) => void
    onRemoveEnemy: (id: string) => void
}

const targetModes: { value: ActionTargetMode }[] = [
    { value: "single" },
    { value: "blast" },
    { value: "aoe" },
]

export function EnemyStage({
    enemies,
    targetId,
    targetMode,
    status,
    onTargetModeChange,
    onSelectTarget,
    onAddEnemy,
    onEditEnemy,
    onRemoveEnemy,
}: EnemyStageProps) {
    const { t } = useTranslation()
    return (
        <section className="flex min-h-0 flex-col rounded-xl border border-border bg-muted/40 p-3 md:p-4">
            <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="font-semibold text-foreground">{t("combat.enemyStage")}</h2>
                    <p className="text-xs text-muted-foreground">{t("combat.selectPrimaryTarget")}</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex"><TargetIcon size={14} /> {t("combat.range")}</span>
                    <div className="flex rounded-lg border border-border bg-background p-0.5">
                        {targetModes.map((mode) => (
                            <button key={mode.value} type="button" disabled={status !== "ongoing"} onClick={() => onTargetModeChange(mode.value)} className={`rounded-md px-2 py-1 text-xs ${targetMode === mode.value ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                                {t(`combat.${mode.value}`)}
                            </button>
                        ))}
                    </div>
                    <Button type="button" size="sm" variant="outline" onClick={onAddEnemy} disabled={status !== "ongoing" || enemies.length >= MAX_COMBAT_ENEMIES}>
                        <PlusIcon size={15} /> {t("combat.addEnemy")}
                    </Button>
                </div>
            </header>
            <div className="grid min-h-0 flex-1 content-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {enemies.map((enemy) => (
                    <EnemyCard
                        key={enemy.id}
                        enemy={enemy}
                        selected={targetId === enemy.id}
                        disabled={status !== "ongoing"}
                        onSelect={() => onSelectTarget(enemy.id)}
                        onEdit={() => onEditEnemy(enemy)}
                        onRemove={() => onRemoveEnemy(enemy.id)}
                    />
                ))}
                {enemies.length === 0 && <p className="col-span-full py-10 text-center text-sm text-muted-foreground">{t("combat.noEnemies")}</p>}
            </div>
        </section>
    )
}
