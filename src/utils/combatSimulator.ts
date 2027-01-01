import type { TeamMember, TeamMemberStats } from "@/contexts/teamContext"
import { ELEMENTS } from "@/const/element"
import type { EnemyData } from "@/schema/enemyData"
import type { AttackType, Element } from "@/schema/statsData"
import type { TotalStatsValues } from "@/schema/buffData"
import { buildDamageInput, createDefaultEnemy } from "@/utils/damageCalculator"
import { calculateDamage, getStatValue } from "@/utils/calculateDamage"
import { calculateTotalStats } from "@/utils/calculateTotalStats"

export type ActionType = "basic" | "skill"
export type ActionTargetMode = "single" | "blast" | "aoe"
export type BattleStatus = "ongoing" | "victory" | "defeat"
export type CombatLogCategory = "turn" | "damage" | "break" | "state"

export interface Combatant {
    id: number
    name: string
    element: Element
    image: Blob | null;
    level: number
    base: { atk: number; hp: number; def: number }
    stats: TotalStatsValues
    maxHp: number
    hp: number
    speed: number
    energy: number
    maxEnergy: number
    nextActionAt: number
    damageDealt: number
    turnsTaken: number
    breaksCaused: number
}

export interface CombatEnemy {
    id: string
    data: EnemyData
    nextActionAt: number
}

export interface CombatLogEntry {
    id: string
    text: string
    category: CombatLogCategory
    damage?: number
}

export interface CombatState {
    party: Combatant[]
    enemies: CombatEnemy[]
    skillPoints: number
    actionValue: number
    status: BattleStatus
    log: CombatLogEntry[]
}

export interface BattleTurn {
    side: "party" | "enemy"
    index: number
    actionAt: number
}

export interface ActionDefinition {
    name: string
    multiplier: number
    toughness: number
    energyGain: number
    skillPointChange: number
    attackCategory: AttackType
}

export const ACTIONS: Record<ActionType, ActionDefinition> = {
    basic: { name: "Ataque básico", multiplier: 100, toughness: 10, energyGain: 20, skillPointChange: 1, attackCategory: "basic" },
    skill: { name: "Habilidad", multiplier: 200, toughness: 20, energyGain: 30, skillPointChange: -1, attackCategory: "skill" },
}

export const MAX_SKILL_POINTS = 5
export const MAX_COMBAT_ENEMIES = 5
const ENEMY_DAMAGE_PERCENT = 8
const MAX_LOG_ENTRIES = 300
const numberFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 0 })

export const getEnemyHp = (enemy: EnemyData) => Math.max(0, enemy.hp ?? enemy.maxHP ?? 1)
export const getEnemyMaxHp = (enemy: EnemyData) => Math.max(1, enemy.maxHP ?? enemy.hp ?? 1)
export const getPercent = (current: number, maximum: number) =>
    Math.min(100, Math.max(0, (current / Math.max(1, maximum)) * 100))

export function isElement(value: string): value is Element {
    return ELEMENTS.includes(value as Element)
}

export function createParty(
    members: TeamMember[],
    teamStats: Record<number, TeamMemberStats>
): Combatant[] {
    return members.map((member) => {
        const character = member.build.character
        const stats = teamStats[member.id]?.total ?? calculateTotalStats(
            character,
            member.build.buffs,
            member.build.relics,
            undefined,
            member.slot
        ).total
        const base = {
            atk: Number(character.atk) || 0,
            hp: Number(character.hp) || 0,
            def: Number(character.def) || 0,
        }
        const maxHp = Math.max(1, getStatValue("hp", base, stats))
        const maxEnergy = Math.max(1, Number(character.maxEnergy) || 120)

        return {
            id: member.id,
            name: member.name,
            element: character.element ?? "physical",
            level: Math.max(1, Number(character.lvl) || 80),
            image: character.image,
            base,
            stats,
            maxHp,
            hp: maxHp,
            speed: Math.max(1, (Number(character.spd) || 100) * (1 + stats.spdPercent * 0.01)),
            energy: 0,
            maxEnergy,
            nextActionAt: 0,
            damageDealt: 0,
            turnsTaken: 0,
            breaksCaused: 0,
        }
    })
}

export function createInitialState(party: Combatant[]): CombatState {
    const enemy = createDefaultEnemy(0)
    return {
        party: party.map((member) => ({
            ...member,
            hp: member.maxHp,
            energy: 0,
            nextActionAt: 0,
            damageDealt: 0,
            turnsTaken: 0,
            breaksCaused: 0,
        })),
        enemies: [{ id: "enemy-0", data: enemy, nextActionAt: 0 }],
        skillPoints: 3,
        actionValue: 0,
        status: "ongoing",
        log: [{
            id: crypto.randomUUID(),
            text: "Comienza el combate. Los aliados eligen sus acciones.",
            category: "state",
        }],
    }
}

export function getBattleStatus(party: Combatant[], enemies: CombatEnemy[]): BattleStatus {
    if (!party.some((member) => member.hp > 0)) return "defeat"
    if (!enemies.some((enemy) => getEnemyHp(enemy.data) > 0)) return "victory"
    return "ongoing"
}

export function getNextTurn(state: CombatState): BattleTurn | null {
    const turns: BattleTurn[] = [
        ...state.party.flatMap((member, index) =>
            member.hp > 0 ? [{ side: "party" as const, index, actionAt: member.nextActionAt }] : []
        ),
        ...state.enemies.flatMap((enemy, index) =>
            getEnemyHp(enemy.data) > 0
                ? [{ side: "enemy" as const, index, actionAt: enemy.nextActionAt }]
                : []
        ),
    ]
    turns.sort((left, right) =>
        left.actionAt - right.actionAt ||
        (left.side === right.side ? left.index - right.index : left.side === "party" ? -1 : 1)
    )
    return turns[0] ?? null
}

function addLog(
    log: CombatLogEntry[],
    text: string,
    category: CombatLogCategory = "state",
    damage?: number
): CombatLogEntry[] {
    return [...log, { id: crypto.randomUUID(), text, category, damage }].slice(-MAX_LOG_ENTRIES)
}

export function resolveEnemyTurns(state: CombatState): CombatState {
    let nextState = state
    let resolvedTurns = 0
    let turn = getNextTurn(nextState)

    while (nextState.status === "ongoing" && turn?.side === "enemy" && resolvedTurns < 1000) {
        const enemy = nextState.enemies[turn.index]
        const enemyIndex = turn.index
        const actionAt = turn.actionAt
        const target = nextState.party
            .map((member, index) => ({ member, index }))
            .filter(({ member }) => member.hp > 0)
            .sort((left, right) =>
                left.member.hp / left.member.maxHp - right.member.hp / right.member.maxHp
            )[0]
        if (!enemy || !target) break

        const damage = Math.max(1, Math.round(target.member.maxHp * ENEMY_DAMAGE_PERCENT * 0.01))
        const party = nextState.party.map((member, index) =>
            index === target.index ? { ...member, hp: Math.max(0, member.hp - damage) } : member
        )
        const enemies = nextState.enemies.map((item, index) =>
            index === enemyIndex
                ? { ...item, nextActionAt: actionAt + 10000 / Math.max(1, item.data.speed ?? 100) }
                : item
        )
        const status = getBattleStatus(party, enemies)
        nextState = {
            ...nextState,
            party,
            enemies,
            actionValue: actionAt,
            status,
            log: addLog(
                nextState.log,
                `${enemy.data.name} ataca a ${target.member.name} y causa ${numberFormat.format(damage)} de daño${status === "defeat" ? ". El equipo cae derrotado." : "."}`,
                "damage",
                damage
            ),
        }
        resolvedTurns += 1
        turn = getNextTurn(nextState)
    }

    return nextState
}

function getTargetIndexes(
    enemies: CombatEnemy[],
    targetId: string,
    mode: ActionTargetMode
): number[] {
    const targetIndex = enemies.findIndex(
        (enemy) => enemy.id === targetId && getEnemyHp(enemy.data) > 0
    )
    if (targetIndex < 0) {
        const firstActive = enemies.findIndex((enemy) => getEnemyHp(enemy.data) > 0)
        if (firstActive < 0) return []
        return mode === "aoe"
            ? enemies.map((enemy, index) => getEnemyHp(enemy.data) > 0 ? index : -1).filter((index) => index >= 0)
            : [firstActive]
    }
    if (mode === "single") return [targetIndex]
    if (mode === "aoe") {
        return enemies.flatMap((enemy, index) =>
            getEnemyHp(enemy.data) > 0 ? [index] : []
        )
    }
    return [targetIndex - 1, targetIndex, targetIndex + 1].filter(
        (index) => index >= 0 && index < enemies.length && getEnemyHp(enemies[index].data) > 0
    )
}

function getDamageForTarget(actor: Combatant, target: CombatEnemy, action: ActionDefinition): number {
    const stats = actor.stats
    const damageInput = buildDamageInput({
        damageType: "general",
        baseStat: getStatValue("atk", actor.base, stats),
        attackElement: actor.element,
        attackCategory: action.attackCategory,
        attackerLevel: actor.level,
        damageBonus: stats.dmg,
        elementalDamageBonus: stats.elementalDmg[actor.element] ?? 0,
        typeDamageBonus: stats.typeDamage[action.attackCategory] ?? 0,
        originalDmg: stats.originalDmg,
        critRate: stats.propCrit,
        critDamage: stats.dmgCrit,
        resistancePenetration: stats.penRes,
        defenseIgnore: stats.redDef,
        vulnerability: stats.vul,
        elation: stats.elation,
        merrymake: stats.merrymake,
        punchline: 0,
        certifiedBanger: 0,
        hasCertifiedBanger: false,
        toughnessReduction: action.toughness,
        toughnessEfficiency: 0,
        breakEffect: stats.breakEffect,
        breakDamage: stats.breakDamage,
        superBreakDamage: stats.superBreakDamage,
    }, target.data, action.multiplier)
    return Math.max(0, Math.floor(calculateDamage(damageInput).expected))
}

export function getActionDamagePreview(
    actor: Combatant | null,
    enemies: CombatEnemy[],
    targetId: string,
    targetMode: ActionTargetMode,
    actionType: ActionType
): number {
    if (!actor) return 0
    const action = ACTIONS[actionType]
    return getTargetIndexes(enemies, targetId, targetMode).reduce(
        (total, index) => total + getDamageForTarget(actor, enemies[index], action),
        0
    )
}

export function performAction(
    state: CombatState,
    actionType: ActionType,
    targetId: string,
    targetMode: ActionTargetMode
): CombatState {
    let nextState = resolveEnemyTurns(state)
    const turn = getNextTurn(nextState)
    if (nextState.status !== "ongoing" || turn?.side !== "party") return nextState

    const actor = nextState.party[turn.index]
    const action = ACTIONS[actionType]
    if (actionType === "skill" && nextState.skillPoints <= 0) return nextState
    const targetIndexes = getTargetIndexes(nextState.enemies, targetId, targetMode)
    if (!actor || targetIndexes.length === 0) return nextState

    let totalDamage = 0
    let breaks = 0
    const hitLogs: { text: string; category: CombatLogCategory; damage?: number }[] = []
    const enemies = nextState.enemies.map((enemy, index) => {
        if (!targetIndexes.includes(index)) return enemy
        const damage = getDamageForTarget(actor, enemy, action)
        totalDamage += damage
        const hp = Math.max(0, getEnemyHp(enemy.data) - damage)
        const weaknesses = enemy.data.weaknesses ?? [enemy.data.weakness]
        const toughness = Math.max(0, enemy.data.toughness ?? enemy.data.maxToughness ?? 0)
        const reducesToughness = weaknesses.includes(actor.element) && !enemy.data.toughnessBroken
        const remainingToughness = reducesToughness
            ? Math.max(0, toughness - action.toughness)
            : toughness
        const breaksToughness = reducesToughness && toughness > 0 && remainingToughness === 0
        if (breaksToughness) breaks += 1
        hitLogs.push({
            text: `${enemy.data.name} recibe ${numberFormat.format(damage)} de daño${hp === 0 ? " y es derrotado." : "."}`,
            category: "damage",
            damage,
        })
        if (breaksToughness) {
            hitLogs.push({
                text: `${enemy.data.name} pierde toda su firmeza y queda en ruptura.`,
                category: "break",
            })
        }
        return {
            ...enemy,
            data: {
                ...enemy.data,
                hp,
                toughness: remainingToughness,
                toughnessBroken: enemy.data.toughnessBroken || breaksToughness,
            },
        }
    })

    const party = nextState.party.map((member, index) =>
        index === turn.index
            ? {
                ...member,
                energy: Math.min(member.maxEnergy, member.energy + action.energyGain),
                nextActionAt: turn.actionAt + 10000 / member.speed,
                damageDealt: member.damageDealt + totalDamage,
                turnsTaken: member.turnsTaken + 1,
                breaksCaused: member.breaksCaused + breaks,
            }
            : member
    )
    const skillPoints = Math.max(
        0,
        Math.min(MAX_SKILL_POINTS, nextState.skillPoints + action.skillPointChange)
    )
    const status = getBattleStatus(party, enemies)
    const logs = [
        `${actor.name} usa ${action.name.toLowerCase()}${targetMode === "single" ? "" : ` (${targetMode === "blast" ? "Blast" : "AoE"})`}.`,
        ...hitLogs.map(({ text }) => text),
        ...(status === "victory" ? ["Victoria. Todos los enemigos fueron derrotados."] : []),
    ]
    const categories = ["turn" as const, ...hitLogs.map(({ category }) => category)]
    const damages = [undefined, ...hitLogs.map(({ damage }) => damage)]
    const log = logs.reduce(
        (currentLog, line, index) => addLog(currentLog, line, categories[index], damages[index]),
        nextState.log
    )
    nextState = {
        ...nextState,
        party,
        enemies,
        skillPoints,
        actionValue: turn.actionAt,
        status,
        log,
    }
    return resolveEnemyTurns(nextState)
}

export function performUltimate(
    state: CombatState,
    actorId: number,
    targetId: string,
    targetMode: ActionTargetMode
): CombatState {
    if (state.status !== "ongoing") return state
    const actorIndex = state.party.findIndex((member) => member.id === actorId && member.hp > 0)
    if (actorIndex < 0) return state
    const actor = state.party[actorIndex]
    if (actor.energy < actor.maxEnergy) return state

    const ultimate: ActionDefinition = {
        name: "Definitiva",
        multiplier: 300,
        toughness: 30,
        energyGain: 0,
        skillPointChange: 0,
        attackCategory: "ultimate",
    }
    const targetIndexes = getTargetIndexes(state.enemies, targetId, targetMode)
    if (targetIndexes.length === 0) return state

    let totalDamage = 0
    let breaks = 0
    const hitLogs: { text: string; category: CombatLogCategory; damage?: number }[] = []
    const enemies = state.enemies.map((enemy, index) => {
        if (!targetIndexes.includes(index)) return enemy
        const damage = getDamageForTarget(actor, enemy, ultimate)
        totalDamage += damage
        const hp = Math.max(0, getEnemyHp(enemy.data) - damage)
        const weaknesses = enemy.data.weaknesses ?? [enemy.data.weakness]
        const toughness = Math.max(0, enemy.data.toughness ?? enemy.data.maxToughness ?? 0)
        const reducesToughness = weaknesses.includes(actor.element) && !enemy.data.toughnessBroken
        const remainingToughness = reducesToughness ? Math.max(0, toughness - ultimate.toughness) : toughness
        const breaksToughness = reducesToughness && toughness > 0 && remainingToughness === 0
        if (breaksToughness) breaks += 1
        hitLogs.push({
            text: `${enemy.data.name} recibe ${numberFormat.format(damage)} de daño${hp === 0 ? " y es derrotado." : "."}`,
            category: "damage",
            damage,
        })
        if (breaksToughness) hitLogs.push({
            text: `${enemy.data.name} pierde toda su firmeza y queda en ruptura.`,
            category: "break",
        })
        return {
            ...enemy,
            data: {
                ...enemy.data,
                hp,
                toughness: remainingToughness,
                toughnessBroken: enemy.data.toughnessBroken || breaksToughness,
            },
        }
    })
    const party = state.party.map((member, index) =>
        index === actorIndex
            ? {
                ...member,
                energy: 0,
                damageDealt: member.damageDealt + totalDamage,
                breaksCaused: member.breaksCaused + breaks,
            }
            : member
    )
    const status = getBattleStatus(party, enemies)
    let log = addLog(state.log, `${actor.name} activa su definitiva (${targetMode === "single" ? "objetivo único" : targetMode === "blast" ? "Blast" : "AoE"}).`, "turn")
    for (const entry of hitLogs) log = addLog(log, entry.text, entry.category, entry.damage)
    if (status === "victory") log = addLog(log, "Victoria. Todos los enemigos fueron derrotados.", "state")
    return { ...state, party, enemies, status, log }
}

export function updateBattleEnemy(
    state: CombatState,
    enemyId: string,
    update: (enemy: EnemyData) => EnemyData
): CombatState {
    return {
        ...state,
        enemies: state.enemies.map((enemy) =>
            enemy.id === enemyId ? { ...enemy, data: update(enemy.data) } : enemy
        ),
    }
}

export function removeBattleEnemy(state: CombatState, enemyId: string): CombatState {
    const enemies = state.enemies.filter((enemy) => enemy.id !== enemyId)
    const status = getBattleStatus(state.party, enemies)
    return {
        ...state,
        enemies,
        status,
        log: addLog(state.log, "Un enemigo fue retirado del combate.", "state"),
    }
}

export function resolveEntireCombat(state: CombatState, targetId: string): CombatState {
    if (state.status !== "ongoing") return state
    let next = state
    let actions = 0
    while (next.status === "ongoing" && actions < 1000) {
        const turn = getNextTurn(next)
        if (!turn) break
        if (turn.side === "enemy") {
            next = resolveEnemyTurns(next)
        } else {
            next = performAction(next, "basic", targetId, "single")
            actions += 1
        }
    }
    if (next.status === "ongoing" && actions >= 1000) {
        next = { ...next, log: addLog(next.log, "La resolución automática se detuvo tras 1000 acciones.", "state") }
    }
    return next
}
