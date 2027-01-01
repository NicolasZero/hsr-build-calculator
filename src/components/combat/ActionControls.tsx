import { PlayIcon, SparkleIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTranslation } from "react-i18next"
import type { ActionTargetMode, ActionType, BattleStatus, Combatant, CombatEnemy } from "@/utils/combatSimulator"
import { getActionDefinition, MAX_SKILL_POINTS, getEnemyHp } from "@/utils/combatSimulator"

interface ActionControlsProps {
    actor: Combatant | null
    party: Combatant[]
    enemies: CombatEnemy[]
    targetId: string
    allyTargetId: number | null
    targetMode: ActionTargetMode
    selectedAction: ActionType
    skillPoints: number
    status: BattleStatus
    damagePreviews: Record<ActionType, number>
    onTargetChange: (id: string) => void
    onAllyTargetChange: (id: number) => void
    onActionChange: (action: ActionType) => void
    onTargetModeChange: (mode: ActionTargetMode) => void
    onExecute: () => void
}

export function ActionControls({
    actor,
    party,
    enemies,
    targetId,
    allyTargetId,
    targetMode,
    selectedAction,
    skillPoints,
    status,
    damagePreviews,
    onTargetChange,
    onAllyTargetChange,
    onActionChange,
    onTargetModeChange,
    onExecute,
}: ActionControlsProps) {
    const { t } = useTranslation()
    const activeEnemies = enemies.filter((enemy) => getEnemyHp(enemy.data) > 0)
    const canAct = !!actor && status === "ongoing"
    const actionLabel = actor
        ? getActionDefinition(actor, selectedAction).name
        : selectedAction === "basic" ? t("combat.basic") : t("combat.skill")
    const selectedSkill = actor ? getActionDefinition(actor, selectedAction) : null
    const cannotAffordSelectedSkill = Boolean(selectedSkill && selectedSkill.spCost > skillPoints)
    const selectsAlly = selectedSkill?.targetType === "single_ally"
    const selectsEnemy = !selectedSkill || ["single_enemy", "blast", "aoe_enemy", "bounce"].includes(selectedSkill.targetType)
    const needsTarget = selectsAlly || selectsEnemy
    const activeParty = party.filter((member) => member.hp > 0)
    const validAllyTarget = allyTargetId !== null
        && activeParty.some((member) => member.id === allyTargetId)
    const selectedTarget = selectsAlly
        ? `ally:${validAllyTarget ? allyTargetId : actor?.id ?? ""}`
        : selectsEnemy
            ? activeEnemies.some((enemy) => enemy.id === targetId) ? targetId : activeEnemies[0]?.id ?? ""
            : ""
    const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 })

    return (
        <section className="rounded-xl border border-border bg-card p-3">
            <div className="mb-3 flex items-center justify-between">
                <div>
                    <h2 className="text-sm font-semibold">{t("combat.commands")}</h2>
                    <p className="text-xs text-muted-foreground">{actor ? t("combat.actingTurn", { name: actor.name }) : status === "ongoing" ? t("combat.enemyActing") : t("combat.combatFinished")}</p>
                </div>
                <div className="flex items-center gap-1.5" aria-label={t("combat.sp", { current: skillPoints, max: MAX_SKILL_POINTS })}>
                    {Array.from({ length: MAX_SKILL_POINTS }, (_, index) => (
                        <span key={index} className={`size-2.5 rotate-45 rounded-[2px] ${index < skillPoints ? "bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.3)]" : "bg-muted"}`} />
                    ))}
                    <span className="ml-1 font-mono text-xs tabular-nums text-foreground">{t("combat.sp", { current: skillPoints, max: MAX_SKILL_POINTS })}</span>
                </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <label className="space-y-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t("combat.target")}
                    <Select
                        value={selectedTarget}
                        onValueChange={selectsAlly
                            ? (value) => onAllyTargetChange(Number(value.slice("ally:".length)))
                            : onTargetChange}
                        disabled={!canAct || !needsTarget || (selectsAlly ? activeParty.length === 0 : selectsEnemy && activeEnemies.length === 0)}
                    >
                        <SelectTrigger className="h-9"><SelectValue placeholder={needsTarget ? t("combat.noActiveEnemies") : t("combat.noTargetRequired")} /></SelectTrigger>
                        <SelectContent>
                            {selectsAlly
                                ? activeParty.map((member) => <SelectItem key={member.id} value={`ally:${member.id}`}>{member.name}</SelectItem>)
                                : selectsEnemy && activeEnemies.map((enemy) => <SelectItem key={enemy.id} value={enemy.id}>{enemy.data.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </label>
                <div className="space-y-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t("combat.range")}
                    <div className="flex h-9 items-center rounded-md border border-border bg-background p-0.5">
                        {(["single", "blast", "aoe"] as const).map((mode) => (
                            <button key={mode} type="button" disabled={!canAct || selectedSkill?.targetType !== "single_enemy"} onClick={() => onTargetModeChange(mode)} className={`h-full rounded px-2 text-xs ${targetMode === mode ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}>{t(`combat.${mode}`)}</button>
                        ))}
                    </div>
                </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
                {(["basic", "skill"] as ActionType[]).map((key) => {
                    const item = actor ? getActionDefinition(actor, key) : null
                    const disabled = !canAct || !item || (item.spCost > 0 && skillPoints < item.spCost)
                    const spChange = item ? item.spCost > 0 ? `−${item.spCost}` : `+${Math.abs(item.spCost)}` : "0"
                    return (
                        <button key={key} type="button" disabled={disabled} onClick={() => onActionChange(key)} className={`rounded-lg border p-2 text-left ${selectedAction === key ? "border-primary/60 bg-primary/10" : "border-border bg-background"} disabled:cursor-not-allowed disabled:opacity-40`}>
                            <span className="block text-xs font-medium text-foreground">{item?.name ?? (key === "basic" ? t("combat.basic") : t("combat.skill"))}</span>
                            <span className="mt-1 block font-mono text-[10px] text-muted-foreground tabular-nums">{t("combat.actionStats", { multiplier: Math.round((item?.multiplier ?? 0) * 100), toughness: item?.toughnessDamage ?? 0, sp: spChange })}</span>
                            <span className="mt-1 block font-mono text-[10px] text-primary tabular-nums">{t("combat.expectedDamageValue", { value: numberFormat.format(damagePreviews[key]) })}</span>
                        </button>
                    )
                })}
            </div>
            <Button type="button" className="mt-3 w-full" disabled={!canAct || cannotAffordSelectedSkill} onClick={onExecute}>
                <PlayIcon size={16} weight="fill" /> {t("combat.execute", { action: actionLabel })}
                <span className="ml-auto hidden items-center gap-1 text-[10px] opacity-80 sm:flex"><SparkleIcon size={13} /> {t("combat.expectedDamage")}</span>
            </Button>
            {actor && <p className="mt-2 text-center text-[10px] text-muted-foreground">{t("combat.damagePreview", { name: actor.name })}</p>}
        </section>
    )
}
