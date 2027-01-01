import { useMemo, useState } from "react"
import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Loader from "@/components/layout/loader"
import { ActionControls } from "@/components/combat/ActionControls"
import { ActionOrderPanel, type ActionOrderEntry } from "@/components/combat/ActionOrderPanel"
import { AllyHud } from "@/components/combat/AllyHud"
import { CombatLogPanel } from "@/components/combat/CombatLogPanel"
import { EnemyModal } from "@/components/combat/EnemyModal"
import { EnemyStage } from "@/components/combat/EnemyStage"
import { TopBar, type CombatSummary } from "@/components/combat/TopBar"
import { useTeam } from "@/contexts/teamContext"
import { createDefaultEnemy } from "@/utils/damageCalculator"
import {
    createInitialState,
    createParty,
    getBattleStatus,
    getEnemyHp,
    getActionDamagePreview,
    getNextTurn,
    MAX_COMBAT_ENEMIES,
    performAction,
    performUltimate,
    removeBattleEnemy,
    resolveEnemyTurns,
    resolveEntireCombat,
    updateBattleEnemy,
    type ActionTargetMode,
    type ActionType,
    type CombatEnemy,
    type CombatState,
} from "@/utils/combatSimulator"
import type { EnemyData } from "@/schema/enemyData"

export default function CombatSimulatorPage() {
    const { t } = useTranslation()
    const { teamMembers, teamStats, isLoading, error } = useTeam()
    const roster = useMemo(() => createParty(teamMembers, teamStats), [teamMembers, teamStats])
    const rosterKey = teamMembers.map((member) =>
        `${member.id}:${member.build.updatedAt}:${JSON.stringify(teamStats[member.id]?.total ?? null)}`
    ).join("|")

    if (isLoading) {
        return <main className="mx-auto w-full max-w-6xl p-4 md:px-8"><Loader /></main>
    }

    if (error) {
        return (
            <main className="mx-auto w-full max-w-6xl p-4 md:px-8">
                <Card><CardContent className="p-5 text-destructive">{error}</CardContent></Card>
            </main>
        )
    }

    if (teamMembers.length === 0) {
        return (
            <main className="mx-auto flex min-h-[60vh] w-full max-w-6xl items-center justify-center p-4 md:px-8">
                <Card className="w-full max-w-lg text-center">
                    <CardHeader>
                        <CardTitle>{t("combat.teamEmpty")}</CardTitle>
                        <CardDescription>{t("combat.selectTeam")}</CardDescription>
                    </CardHeader>
                    <CardContent><Button asChild><Link to="/teams">{t("combat.configureTeam")}</Link></Button></CardContent>
                </Card>
            </main>
        )
    }

    return <CombatSimulatorBattle key={rosterKey} roster={roster} />
}

function CombatSimulatorBattle({ roster }: { roster: ReturnType<typeof createParty> }) {
    const [battle, setBattle] = useState<CombatState>(() => createInitialState(roster))
    const [targetId, setTargetId] = useState("enemy-0")
    const [targetMode, setTargetMode] = useState<ActionTargetMode>("single")
    const [selectedAction, setSelectedAction] = useState<ActionType>("basic")
    const [enemyDraft, setEnemyDraft] = useState<EnemyData | null>(null)
    const [editingEnemyId, setEditingEnemyId] = useState<string | null>(null)
    const [summary, setSummary] = useState<CombatSummary | null>(null)

    const currentTurn = getNextTurn(battle)
    const actor = currentTurn?.side === "party" ? battle.party[currentTurn.index] : null
    const battleFinished = battle.status !== "ongoing"
    const { t } = useTranslation()
    const modalTitle = editingEnemyId ? t("combat.editEnemy") : t("combat.addEnemyTitle")

    const orderEntries: ActionOrderEntry[] = [
        ...battle.party.flatMap((member) => member.hp > 0 ? [{
            id: `ally-${member.id}`,
            name: member.name,
            side: "party" as const,
            value: Math.max(0, member.nextActionAt - battle.actionValue),
            active: currentTurn?.side === "party" && battle.party[currentTurn.index]?.id === member.id,
            alive: true,
        }] : []),
        ...battle.enemies.flatMap((enemy) => getEnemyHp(enemy.data) > 0 ? [{
            id: enemy.id,
            name: enemy.data.name,
            side: "enemy" as const,
            value: Math.max(0, enemy.nextActionAt - battle.actionValue),
            active: currentTurn?.side === "enemy" && battle.enemies[currentTurn.index]?.id === enemy.id,
            alive: true,
        }] : []),
    ].sort((left, right) => left.value - right.value || (left.side === "party" ? -1 : 1))

    const cycle = battle.actionValue < 150
        ? 0
        : Math.floor((battle.actionValue - 150) / 100) + 1
    const cycleEndAV = cycle === 0 ? 150 : 150 + cycle * 100
    const cycleAvRemaining = Math.max(0, cycleEndAV - battle.actionValue)

    const nextTurn = () => {
        if (battleFinished) return
        if (currentTurn?.side === "enemy") {
            setBattle((current) => resolveEnemyTurns(current))
            return
        }
        if (actor) setBattle((current) => performAction(current, selectedAction, targetId, targetMode))
    }

    const executeAction = () => {
        if (!actor || battleFinished) return
        setBattle((current) => performAction(current, selectedAction, targetId, targetMode))
    }

    const activateUltimate = (memberId: number) => {
        if (battleFinished) return
        setBattle((current) => performUltimate(current, memberId, targetId, targetMode))
    }

    const restart = () => {
        setBattle(createInitialState(roster))
        setTargetId("enemy-0")
        setTargetMode("single")
        setSelectedAction("basic")
        setEnemyDraft(null)
        setEditingEnemyId(null)
        setSummary(null)
    }

    const clearLog = () => {
        setBattle((current) => ({ ...current, log: [] }))
    }

    const simulateAll = () => {
        const result = resolveEntireCombat(battle, targetId)
        setBattle(result)
        setSummary(result)
    }

    const openAddEnemy = () => {
        if (battle.enemies.length >= MAX_COMBAT_ENEMIES) return
        const draft = createDefaultEnemy(battle.enemies.length)
        draft.name = `Enemigo ${battle.enemies.length + 1}`
        setEditingEnemyId(null)
        setEnemyDraft(draft)
    }

    const openEditEnemy = (enemy: CombatEnemy) => {
        setEditingEnemyId(enemy.id)
        setEnemyDraft({
            ...enemy.data,
            elementalResistance: { ...enemy.data.elementalResistance },
            weaknesses: [...(enemy.data.weaknesses ?? [enemy.data.weakness])],
        })
    }

    const saveEnemy = (data: EnemyData) => {
        if (editingEnemyId) {
            setBattle((current) => {
                const updated = updateBattleEnemy(current, editingEnemyId, () => data)
                return { ...updated, status: getBattleStatus(updated.party, updated.enemies) }
            })
        } else {
            setBattle((current) => {
                if (current.enemies.length >= MAX_COMBAT_ENEMIES) return current
                const next = {
                    ...current,
                    enemies: [...current.enemies, {
                        id: crypto.randomUUID(),
                        data,
                        nextActionAt: current.actionValue,
                    }],
                }
                return { ...next, status: getBattleStatus(next.party, next.enemies) }
            })
        }
        setEnemyDraft(null)
        setEditingEnemyId(null)
    }

    const removeEnemy = (id: string) => {
        if (battle.enemies.length <= 1 || battleFinished) return
        setBattle((current) => removeBattleEnemy(current, id))
        if (targetId === id) {
            const replacement = battle.enemies.find((enemy) => enemy.id !== id && getEnemyHp(enemy.data) > 0)
            if (replacement) setTargetId(replacement.id)
        }
    }

    return (
        <main className="flex min-h-[calc(100vh-4rem)] flex-col bg-background text-foreground">
            <TopBar
                actionValue={battle.actionValue}
                cycle={cycle}
                cycleAvRemaining={cycleAvRemaining}
                waveCount={1}
                status={battle.status}
                summary={summary}
                onNextTurn={nextTurn}
                onSimulateAll={simulateAll}
                onRestart={restart}
                onCloseSummary={() => setSummary(null)}
            />
            <div className="grid min-h-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(150px,0.7fr)_minmax(360px,2.4fr)_minmax(250px,1fr)]">
                <ActionOrderPanel entries={orderEntries} status={battle.status} />
                <EnemyStage
                    enemies={battle.enemies}
                    targetId={targetId}
                    targetMode={targetMode}
                    status={battle.status}
                    onTargetModeChange={setTargetMode}
                    onSelectTarget={setTargetId}
                    onAddEnemy={openAddEnemy}
                    onEditEnemy={openEditEnemy}
                    onRemoveEnemy={removeEnemy}
                />
                <CombatLogPanel entries={battle.log} actionValue={battle.actionValue} onClear={clearLog} />
            </div>
            <footer className="space-y-3 border-t border-border bg-background/95 p-3 md:px-4">
                <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(330px,0.75fr)]">
                    <AllyHud
                        party={battle.party}
                        activeId={actor?.id ?? null}
                        disabled={battleFinished}
                        onActivateUltimate={activateUltimate}
                    />
                    <ActionControls
                        actor={actor}
                        enemies={battle.enemies}
                        targetId={targetId}
                        targetMode={targetMode}
                        selectedAction={selectedAction}
                        skillPoints={battle.skillPoints}
                        status={battle.status}
                        damagePreviews={{
                            basic: getActionDamagePreview(actor, battle.enemies, targetId, targetMode, "basic"),
                            skill: getActionDamagePreview(actor, battle.enemies, targetId, targetMode, "skill"),
                        }}
                        onTargetChange={setTargetId}
                        onActionChange={setSelectedAction}
                        onTargetModeChange={setTargetMode}
                        onExecute={executeAction}
                    />
                </div>
                {battleFinished && <p className="text-center text-xs font-medium text-primary">{battle.status === "victory" ? t("combat.victoryMessage") : t("combat.defeatMessage")}</p>}
            </footer>
            <EnemyModal
                open={enemyDraft !== null}
                enemy={enemyDraft}
                title={modalTitle}
                onOpenChange={(open) => {
                    if (!open) {
                        setEnemyDraft(null)
                        setEditingEnemyId(null)
                    }
                }}
                onDraftChange={setEnemyDraft}
                onSave={saveEnemy}
            />
        </main>
    )
}
