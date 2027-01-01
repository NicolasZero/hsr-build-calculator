import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Card, CardContent } from "@/components/ui/card"
import Loader from "@/components/layout/loader"
import { ActionControls } from "@/components/combat/ActionControls"
import { ActionOrderPanel, type ActionOrderEntry } from "@/components/combat/ActionOrderPanel"
import { AllyHud } from "@/components/combat/AllyHud"
import { CombatSetup } from "@/components/combat/CombatSetup"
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
import type { EnemyData } from "@/schemas/enemyData"

export default function CombatSimulatorPage() {
    const { t } = useTranslation()
    const {
        teamMembers,
        teamStats,
        savedCharacters,
        buildsById,
        currentTeamCharacterIds,
        setTeamSlot,
        teams,
        loadTeam,
        isLoading,
        error,
    } = useTeam()
    const roster = useMemo(() => createParty(teamMembers, teamStats), [teamMembers, teamStats])
    const rosterKey = teamMembers.map((member) =>
        `${member.id}:${member.build.updatedAt}:${JSON.stringify(teamStats[member.id]?.total ?? null)}`
    ).join("|")
    const [combatStarted, setCombatStarted] = useState(false)
    const [setupEnemies, setSetupEnemies] = useState<CombatEnemy[]>(() => [{
        id: "enemy-0",
        data: createDefaultEnemy(0),
        shield: 0,
        activeEffects: [],
        activeDots: [],
        nextActionAt: 0,
    }])
    const [enemyDraft, setEnemyDraft] = useState<EnemyData | null>(null)
    const [editingEnemyId, setEditingEnemyId] = useState<string | null>(null)
    const modalTitle = editingEnemyId ? t("combat.editEnemy") : t("combat.addEnemyTitle")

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

    const openAddEnemy = () => {
        if (setupEnemies.length >= MAX_COMBAT_ENEMIES) return
        const draft = createDefaultEnemy(setupEnemies.length)
        draft.name = `${t("combat.enemy")} ${setupEnemies.length + 1}`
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
            setSetupEnemies((current) => current.map((enemy) =>
                enemy.id === editingEnemyId ? { ...enemy, data } : enemy
            ))
        } else {
            setSetupEnemies((current) => {
                if (current.length >= MAX_COMBAT_ENEMIES) return current
                return [...current, {
                    id: crypto.randomUUID(),
                    data,
                    shield: 0,
                    activeEffects: [],
                    activeDots: [],
                    nextActionAt: 0,
                }]
            })
        }
        setEnemyDraft(null)
        setEditingEnemyId(null)
    }

    const removeSetupEnemy = (id: string) => {
        if (setupEnemies.length <= 1) return
        setSetupEnemies((current) => current.filter((enemy) => enemy.id !== id))
    }

    if (combatStarted) {
        return <CombatSimulatorBattle key={rosterKey} roster={roster} initialEnemies={setupEnemies} />
    }

    return (
        <>
            <CombatSetup
                characters={savedCharacters}
                teams={teams}
                buildsById={buildsById}
                characterIds={currentTeamCharacterIds}
                enemies={setupEnemies}
                onSetTeamSlot={setTeamSlot}
                onLoadTeam={loadTeam}
                onAddEnemy={openAddEnemy}
                onEditEnemy={openEditEnemy}
                onRemoveEnemy={removeSetupEnemy}
                onStart={() => setCombatStarted(true)}
            />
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
        </>
    )
}

function createBattleState(roster: ReturnType<typeof createParty>, initialEnemies: CombatEnemy[]): CombatState {
    const state = createInitialState(roster)
    return {
        ...state,
        enemies: initialEnemies.map((enemy) => ({
            ...enemy,
            data: {
                ...enemy.data,
                elementalResistance: { ...enemy.data.elementalResistance },
                weaknesses: [...(enemy.data.weaknesses ?? [enemy.data.weakness])],
            },
            shield: enemy.shield ?? 0,
            activeEffects: [...(enemy.activeEffects ?? [])],
            activeDots: [...(enemy.activeDots ?? [])],
            nextActionAt: 0,
        })),
    }
}

function CombatSimulatorBattle({
    roster,
    initialEnemies,
}: {
    roster: ReturnType<typeof createParty>
    initialEnemies: CombatEnemy[]
}) {
    const [battle, setBattle] = useState<CombatState>(() => createBattleState(roster, initialEnemies))
    const [targetId, setTargetId] = useState(initialEnemies[0]?.id ?? "")
    const [allyTargetId, setAllyTargetId] = useState<number | null>(roster[0]?.id ?? null)
    const [targetMode, setTargetMode] = useState<ActionTargetMode>("single")
    const [selectedAction, setSelectedAction] = useState<ActionType>("basic")
    const [summary, setSummary] = useState<CombatSummary | null>(null)
    const [orderCompact, setOrderCompact] = useState(false)
    const [logCompact, setLogCompact] = useState(false)
    const [enemyDraft, setEnemyDraft] = useState<EnemyData | null>(null)
    const [editingEnemyId, setEditingEnemyId] = useState<string | null>(null)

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
    const panelGridClass = orderCompact
        ? logCompact
            ? "lg:grid-cols-[minmax(6rem,0.38fr)_minmax(0,2.4fr)_minmax(6rem,0.38fr)]"
            : "lg:grid-cols-[minmax(6rem,0.38fr)_minmax(0,2.4fr)_minmax(11rem,1fr)]"
        : logCompact
            ? "lg:grid-cols-[minmax(9rem,0.7fr)_minmax(0,2.4fr)_minmax(6rem,0.38fr)]"
            : "lg:grid-cols-[minmax(9rem,0.7fr)_minmax(0,2.4fr)_minmax(11rem,1fr)]"

    const nextTurn = () => {
        if (battleFinished) return
        if (currentTurn?.side === "enemy") {
            setBattle((current) => resolveEnemyTurns(current))
            return
        }
        if (actor) setBattle((current) => performAction(current, selectedAction, targetId, targetMode, allyTargetId))
    }

    const executeAction = () => {
        if (!actor || battleFinished) return
        setBattle((current) => performAction(current, selectedAction, targetId, targetMode, allyTargetId))
    }

    const activateUltimate = (memberId: number) => {
        if (battleFinished) return
        setBattle((current) => performUltimate(current, memberId, targetId, targetMode, allyTargetId))
    }

    const restart = () => {
        setBattle(createBattleState(roster, initialEnemies))
        setTargetId(initialEnemies[0]?.id ?? "")
        setAllyTargetId(roster[0]?.id ?? null)
        setTargetMode("single")
        setSelectedAction("basic")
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
        draft.name = `${t("combat.enemy")} ${battle.enemies.length + 1}`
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
                        shield: 0,
                        activeEffects: [],
                        activeDots: [],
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
            <div className={`grid min-h-0 flex-1 gap-3 p-3 ${panelGridClass}`}>
                <ActionOrderPanel entries={orderEntries} status={battle.status} compact={orderCompact} onToggleCompact={() => setOrderCompact((compact) => !compact)} />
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
                <CombatLogPanel entries={battle.log} actionValue={battle.actionValue} onClear={clearLog} compact={logCompact} onToggleCompact={() => setLogCompact((compact) => !compact)} />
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
                        party={battle.party}
                        enemies={battle.enemies}
                        targetId={targetId}
                        allyTargetId={allyTargetId}
                        targetMode={targetMode}
                        selectedAction={selectedAction}
                        skillPoints={battle.skillPoints}
                        status={battle.status}
                        damagePreviews={{
                            basic: getActionDamagePreview(actor, battle.enemies, targetId, targetMode, "basic"),
                            skill: getActionDamagePreview(actor, battle.enemies, targetId, targetMode, "skill"),
                        }}
                        onTargetChange={setTargetId}
                        onAllyTargetChange={setAllyTargetId}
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
