import type { TeamMember, TeamMemberStats } from "@/contexts/teamContext"
import { ELEMENTS } from "@/const/element"
import type { EnemyData } from "@/schemas/enemyData"
import type { AttackType, Element } from "@/schemas/statsData"
import type { TotalStatsValues } from "@/schemas/buffData"
import { buildDamageInput, createDefaultEnemy } from "@/utils/damageCalculator"
import { calculateDamage, getStatValue } from "@/utils/calculateDamage"
import { calculateTotalStats } from "@/utils/calculateTotalStats"
import { createDpsSingleTargetSkillKit } from "@/data/skillKitPresets"
import type {
    CharacterSkillKit,
    DotType,
    FollowUpTrigger,
    ScalingStat,
    SkillDefinition,
    SkillEffect,
} from "@/types/skillKit"

export type ActionType = "basic" | "skill"
export type ActionTargetMode = "single" | "blast" | "aoe"
export type BattleStatus = "ongoing" | "victory" | "defeat"
export type CombatLogCategory = "turn" | "damage" | "break" | "state"

export interface ActiveDot {
    id: string
    sourceId: number
    dotType: DotType
    multiplier: number
    scalingStat: ScalingStat
    damageType: Element
    turnsRemaining: number
    stacks: number
    maxStacks?: number
}

export interface QueuedAction {
    actorId: number
    skill: SkillDefinition
    targetId: string
}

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
    shield: number
    skillKit: CharacterSkillKit
    activeEffects: ActiveSkillEffect[]
    followUpStacks: number
    followUpCooldown: number
    nextActionAt: number
    damageDealt: number
    turnsTaken: number
    breaksCaused: number
}

export interface CombatEnemy {
    id: string
    data: EnemyData
    shield: number
    activeEffects: ActiveSkillEffect[]
    activeDots: ActiveDot[]
    nextActionAt: number
}

export interface ActiveSkillEffect {
    effect: SkillEffect
    turnsRemaining: number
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
    pendingFollowUps: QueuedAction[]
    log: CombatLogEntry[]
}

export interface BattleTurn {
    side: "party" | "enemy"
    index: number
    actionAt: number
}

export const MAX_SKILL_POINTS = 5
export const MAX_COMBAT_ENEMIES = 5
const ENEMY_DAMAGE_PERCENT = 8
const MAX_LOG_ENTRIES = 300
const MAX_FOLLOW_UPS_PER_STEP = 20
const numberFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 0 })

const DOT_ELEMENT_MAP: Record<DotType, Element> = {
    bleed: "physical",
    burn: "fire",
    shock: "lightning",
    wind_shear: "wind",
}

const DOT_LABEL_MAP: Record<DotType, string> = {
    bleed: "Sangrado",
    burn: "Quemadura",
    shock: "Electrocución",
    wind_shear: "Intemperie",
}

export const getActionDefinition = (member: Combatant, actionType: ActionType): SkillDefinition =>
    member.skillKit[actionType]

export const getUltimateEnergyCost = (member: Combatant): number =>
    member.skillKit.ultimate.energyCost ?? member.maxEnergy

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
            shield: 0,
            skillKit: character.skillKit ?? createDpsSingleTargetSkillKit(),
            activeEffects: [],
            followUpStacks: 0,
            followUpCooldown: 0,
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
            shield: 0,
            activeEffects: [],
            followUpStacks: 0,
            followUpCooldown: 0,
            nextActionAt: 0,
            damageDealt: 0,
            turnsTaken: 0,
            breaksCaused: 0,
        })),
        enemies: [{
            id: "enemy-0",
            data: enemy,
            shield: 0,
            activeEffects: [],
            activeDots: [],
            nextActionAt: 0,
        }],
        skillPoints: 3,
        actionValue: 0,
        status: "ongoing",
        pendingFollowUps: [],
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

function calculateDotDamageForEnemy(
    actor: Combatant,
    target: CombatEnemy,
    dot: ActiveDot
): number {
    if (dot.multiplier <= 0 || dot.stacks <= 0) return 0
    const stats = getEffectiveStats(actor)
    const vulnerability = target.activeEffects
        .filter((active) => active.effect.type === "debuff" && ["dmg_taken", "vulnerability"].includes(active.effect.stat ?? ""))
        .reduce((total, active) => total + active.effect.value * 100, 0)
    const defenseReduction = target.activeEffects
        .filter((active) => active.effect.type === "debuff" && active.effect.stat === "def_reduction")
        .reduce((total, active) => total + active.effect.value * 100, 0)
    const enemy = {
        ...target.data,
        vulnerability: (target.data.vulnerability ?? 0) + vulnerability,
        defenseReduction: (target.data.defenseReduction ?? 0) + defenseReduction,
    }
    const damageInput = buildDamageInput({
        damageType: "dot",
        baseStat: getStatValue(dot.scalingStat, actor.base, stats),
        attackElement: dot.damageType,
        attackCategory: "skill",
        attackerLevel: actor.level,
        damageBonus: stats.dmg,
        elementalDamageBonus: stats.elementalDmg[dot.damageType] ?? 0,
        typeDamageBonus: 0,
        originalDmg: stats.originalDmg,
        critRate: 0,
        critDamage: 0,
        resistancePenetration: stats.penRes,
        defenseIgnore: stats.redDef,
        vulnerability: stats.vul,
        elation: stats.elation,
        merrymake: stats.merrymake,
        punchline: 0,
        certifiedBanger: 0,
        hasCertifiedBanger: false,
        toughnessReduction: 0,
        toughnessEfficiency: 0,
        breakEffect: stats.breakEffect,
        breakDamage: stats.breakDamage,
        superBreakDamage: stats.superBreakDamage,
    }, enemy, dot.multiplier * dot.stacks * 100)
    return Math.max(0, Math.floor(calculateDamage(damageInput).expected))
}

function enqueueFollowUps(
    state: CombatState,
    trigger: FollowUpTrigger,
    sourceActorId: number | null,
    targetId: string
): CombatState {
    if (state.status !== "ongoing") return state
    const fallbackEnemyId = state.enemies.find((enemy) => getEnemyHp(enemy.data) > 0)?.id ?? targetId
    const resolvedTargetId = state.enemies.some((enemy) => enemy.id === targetId && getEnemyHp(enemy.data) > 0)
        ? targetId
        : fallbackEnemyId
    if (!resolvedTargetId) return state

    let pendingFollowUps = state.pendingFollowUps
    const party = state.party.map((member) => {
        const followUp = member.skillKit.followUp
        if (member.hp <= 0 || !followUp || followUp.trigger !== trigger) return member
        if (member.followUpCooldown > 0) return member

        if (trigger === "on_ally_attack" || trigger === "on_ally_ultimate") {
            if (member.id === sourceActorId) return member
        } else if (trigger === "on_hit_taken") {
            if (member.id !== sourceActorId) return member
        } else if (trigger === "on_stack_full") {
            const required = Math.max(1, followUp.requiredStacks ?? 1)
            if (member.followUpStacks < required) return member
        }

        pendingFollowUps = [
            ...pendingFollowUps,
            {
                actorId: member.id,
                skill: followUp.skill,
                targetId: resolvedTargetId,
            },
        ]
        return {
            ...member,
            followUpStacks: trigger === "on_stack_full" ? 0 : member.followUpStacks,
            followUpCooldown: followUp.cooldownTurns ?? 0,
        }
    })

    return pendingFollowUps === state.pendingFollowUps
        ? state
        : { ...state, party, pendingFollowUps }
}

function resolvePendingFollowUps(state: CombatState): CombatState {
    let nextState = state
    let count = 0
    while (
        nextState.status === "ongoing" &&
        nextState.pendingFollowUps.length > 0 &&
        count < MAX_FOLLOW_UPS_PER_STEP
    ) {
        const [queued, ...rest] = nextState.pendingFollowUps
        nextState = { ...nextState, pendingFollowUps: rest }
        const actorIndex = nextState.party.findIndex(
            (member) => member.id === queued.actorId && member.hp > 0
        )
        if (actorIndex < 0) continue
        const targetId = nextState.enemies.some(
            (enemy) => enemy.id === queued.targetId && getEnemyHp(enemy.data) > 0
        )
            ? queued.targetId
            : nextState.enemies.find((enemy) => getEnemyHp(enemy.data) > 0)?.id ?? queued.targetId
        nextState = resolvePartySkill(
            nextState,
            actorIndex,
            queued.skill,
            targetId,
            "single",
            null,
            false,
            true
        )
        count += 1
    }
    return nextState
}

export function resolveEnemyTurns(state: CombatState): CombatState {
    let nextState = resolvePendingFollowUps(state)
    let resolvedTurns = 0
    let turn = getNextTurn(nextState)

    while (nextState.status === "ongoing" && turn?.side === "enemy" && resolvedTurns < 1000) {
        const enemyIndex = turn.index
        const actionAt = turn.actionAt
        let currentEnemy = nextState.enemies[enemyIndex]
        if (!currentEnemy) break

        // 1. Resolve active DoTs before the enemy acts
        if (currentEnemy.activeDots.length > 0) {
            let log = nextState.log
            let enemyHp = getEnemyHp(currentEnemy.data)
            let enemyShield = currentEnemy.shield
            let party = nextState.party
            const remainingDots: ActiveDot[] = []

            for (const dot of currentEnemy.activeDots) {
                if (enemyHp <= 0) break
                const caster = party.find((member) => member.id === dot.sourceId) ?? party[0]
                if (!caster) continue
                const dotDamage = calculateDotDamageForEnemy(caster, currentEnemy, dot)
                const shieldAbsorbed = Math.min(enemyShield, dotDamage)
                const hpDamage = dotDamage - shieldAbsorbed
                enemyShield -= shieldAbsorbed
                enemyHp = Math.max(0, enemyHp - hpDamage)
                party = party.map((member) =>
                    member.id === caster.id
                        ? { ...member, damageDealt: member.damageDealt + dotDamage }
                        : member
                )
                const nextTurns = dot.turnsRemaining - 1
                const turnWord = nextTurns === 1 ? "1 turno restante" : `${nextTurns} turnos restantes`
                const stackSuffix = dot.stacks > 1 ? ` x${dot.stacks}` : ""
                log = addLog(
                    log,
                    `${currentEnemy.data.name} sufre ${numberFormat.format(dotDamage)} DMG por ${DOT_LABEL_MAP[dot.dotType]}${stackSuffix} (${nextTurns > 0 ? turnWord : "expira"}).${enemyHp === 0 ? " Y es derrotado." : ""}`,
                    "damage",
                    dotDamage
                )
                if (nextTurns > 0) {
                    remainingDots.push({ ...dot, turnsRemaining: nextTurns })
                }
            }

            const enemiesAfterDot = nextState.enemies.map((item, index) =>
                index === enemyIndex
                    ? {
                        ...item,
                        shield: enemyShield,
                        activeDots: remainingDots,
                        data: { ...item.data, hp: enemyHp },
                    }
                    : item
            )
            const statusAfterDot = getBattleStatus(party, enemiesAfterDot)
            if (statusAfterDot === "victory") {
                log = addLog(log, "Victoria. Todos los enemigos fueron derrotados.", "state")
            }
            nextState = {
                ...nextState,
                party,
                enemies: enemiesAfterDot,
                actionValue: actionAt,
                status: statusAfterDot,
                log,
            }
            currentEnemy = nextState.enemies[enemyIndex]
            if (nextState.status !== "ongoing" || getEnemyHp(currentEnemy.data) <= 0) {
                resolvedTurns += 1
                turn = getNextTurn(nextState)
                continue
            }
        }

        // 2. Enemy selects target and attacks
        const target = nextState.party
            .map((member, index) => ({ member, index }))
            .filter(({ member }) => member.hp > 0)
            .sort((left, right) =>
                left.member.hp / left.member.maxHp - right.member.hp / right.member.maxHp
            )[0]
        if (!target) break

        const damage = Math.max(1, Math.round(target.member.maxHp * ENEMY_DAMAGE_PERCENT * 0.01))
        const shieldAbsorbed = Math.min(target.member.shield, damage)
        const hpDamage = damage - shieldAbsorbed
        const party = nextState.party.map((member, index) =>
            index === target.index
                ? { ...member, shield: member.shield - shieldAbsorbed, hp: Math.max(0, member.hp - hpDamage) }
                : member
        )
        const enemies = nextState.enemies.map((item, index) =>
            index === enemyIndex
                ? {
                    ...item,
                    activeEffects: tickEffects(item.activeEffects),
                    nextActionAt: actionAt + 10000 / Math.max(1, item.data.speed ?? 100),
                }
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
                `${currentEnemy.data.name} ataca a ${target.member.name} y causa ${numberFormat.format(hpDamage)} de daño${shieldAbsorbed > 0 ? ` (${numberFormat.format(shieldAbsorbed)} absorbido por el escudo)` : ""}${status === "defeat" ? ". El equipo cae derrotado." : "."}`,
                "damage",
                damage
            ),
        }

        // 3. Trigger counter follow-ups (on_hit_taken) and resolve them immediately
        if (nextState.status === "ongoing" && nextState.party[target.index]?.hp > 0) {
            nextState = enqueueFollowUps(nextState, "on_hit_taken", target.member.id, currentEnemy.id)
            nextState = resolvePendingFollowUps(nextState)
        }

        resolvedTurns += 1
        turn = getNextTurn(nextState)
    }

    return nextState
}

interface SkillTarget {
    index: number
    multiplier: number
}

function getSkillTargets(
    enemies: CombatEnemy[],
    targetId: string,
    skill: Pick<SkillDefinition, "targetType" | "multiplier" | "adjacentMultiplier" | "bounceCount">,
    targetMode: ActionTargetMode = "single"
): SkillTarget[] {
    const activeIndexes = enemies.flatMap((enemy, index) =>
        getEnemyHp(enemy.data) > 0 ? [index] : []
    )
    if (activeIndexes.length === 0 || !["single_enemy", "blast", "aoe_enemy", "bounce"].includes(skill.targetType)) {
        return []
    }

    const requestedIndex = enemies.findIndex((enemy) => enemy.id === targetId)
    const selectedIndex = activeIndexes.includes(requestedIndex) ? requestedIndex : activeIndexes[0]
    const multiplier = skill.multiplier ?? 0
    const usesTargetMode = skill.targetType === "single_enemy" && targetMode !== "single"
    const targetType = usesTargetMode
        ? targetMode === "blast" ? "blast" : "aoe_enemy"
        : skill.targetType
    const adjacentMultiplier = usesTargetMode
        ? multiplier
        : skill.adjacentMultiplier ?? 0

    switch (targetType) {
        case "blast":
            return [selectedIndex - 1, selectedIndex, selectedIndex + 1]
                .filter((index) => activeIndexes.includes(index))
                .map((index) => ({
                    index,
                    multiplier: index === selectedIndex ? multiplier : adjacentMultiplier,
                }))
        case "aoe_enemy":
            return activeIndexes.map((index) => ({ index, multiplier }))
        case "bounce": {
            const start = activeIndexes.indexOf(selectedIndex)
            const count = Math.max(1, skill.bounceCount ?? 1)
            return Array.from({ length: count }, (_, hit) => ({
                index: activeIndexes[(start + hit) % activeIndexes.length],
                multiplier,
            }))
        }
        case "single_enemy":
            return [{ index: selectedIndex, multiplier }]
        default:
            return []
    }
}

function getEffectiveStats(actor: Combatant): TotalStatsValues {
    const stats = { ...actor.stats }
    for (const active of actor.activeEffects) {
        if (active.effect.type !== "buff") continue
        const value = active.effect.value * 100
        switch (active.effect.stat) {
            case "atk_percent": stats.atkPercent += value; break
            case "hp_percent": stats.hpPercent += value; break
            case "def_percent": stats.defPercent += value; break
            case "crit_dmg": stats.dmgCrit += value; break
            case "crit_rate": stats.propCrit += value; break
            case "dmg":
            case "dmg_percent": stats.dmg += value; break
            case "break_effect": stats.breakEffect += value; break
        }
    }
    return stats
}

function getDamageForTarget(
    actor: Combatant,
    target: CombatEnemy,
    skill: SkillDefinition,
    multiplier: number
): number {
    if (skill.damageType === "none" || multiplier <= 0) return 0
    const stats = getEffectiveStats(actor)
    const scalingStat = skill.scalingStat ?? "atk"
    const attackCategory: AttackType = skill.type === "basic"
        ? "basic"
        : skill.type === "ultimate"
            ? "ultimate"
            : "skill"
    const vulnerability = target.activeEffects
        .filter((active) => active.effect.type === "debuff" && ["dmg_taken", "vulnerability"].includes(active.effect.stat ?? ""))
        .reduce((total, active) => total + active.effect.value * 100, 0)
    const defenseReduction = target.activeEffects
        .filter((active) => active.effect.type === "debuff" && active.effect.stat === "def_reduction")
        .reduce((total, active) => total + active.effect.value * 100, 0)
    const enemy = {
        ...target.data,
        vulnerability: (target.data.vulnerability ?? 0) + vulnerability,
        defenseReduction: (target.data.defenseReduction ?? 0) + defenseReduction,
    }
    const damageInput = buildDamageInput({
        damageType: "general",
        baseStat: getStatValue(scalingStat, actor.base, stats),
        attackElement: skill.damageType,
        attackCategory,
        attackerLevel: actor.level,
        damageBonus: stats.dmg,
        elementalDamageBonus: stats.elementalDmg[skill.damageType] ?? 0,
        typeDamageBonus: stats.typeDamage[attackCategory] ?? 0,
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
        toughnessReduction: skill.toughnessDamage,
        toughnessEfficiency: 0,
        breakEffect: stats.breakEffect,
        breakDamage: stats.breakDamage,
        superBreakDamage: stats.superBreakDamage,
    }, enemy, multiplier * 100)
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
    const skill = getActionDefinition(actor, actionType)
    return getSkillTargets(enemies, targetId, skill, targetMode).reduce(
        (total, target) => total + skill.hits.reduce(
            (hitTotal, hit) => hitTotal + getDamageForTarget(actor, enemies[target.index], skill, target.multiplier * hit.ratio),
            0
        ),
        0
    )
}

function effectTargets(
    effect: SkillEffect,
    actorIndex: number,
    party: Combatant[],
    enemies: CombatEnemy[],
    targetId: string,
    allyTargetId: number | null
): { side: "party" | "enemy"; index: number }[] {
    if (effect.target === "self") {
        return [{ side: "party", index: actorIndex }]
    }
    if (effect.target === "single_ally") {
        const selectedIndex = party.findIndex((member) => member.id === allyTargetId && member.hp > 0)
        return [{ side: "party", index: selectedIndex >= 0 ? selectedIndex : actorIndex }]
    }
    if (effect.target === "all_allies") {
        return party.flatMap((member, index) => member.hp > 0 ? [{ side: "party" as const, index }] : [])
    }
    const targets = getSkillTargets(enemies, targetId, {
        targetType: effect.target,
        multiplier: 1,
        adjacentMultiplier: 1,
        bounceCount: 1,
    }, "single")
    return targets.map(({ index }) => ({ side: "enemy", index }))
}

function applySkillEffects(
    state: CombatState,
    actorIndex: number,
    skill: SkillDefinition,
    targetId: string,
    allyTargetId: number | null
): CombatState {
    let party = state.party
    let enemies = state.enemies
    let skillPoints = state.skillPoints
    let log = state.log
    const actor = state.party[actorIndex]
    const sourceStats = getEffectiveStats(actor)

    for (const effect of skill.effects) {
        if ((effect.chance ?? 1) < 1 && Math.random() >= (effect.chance ?? 1)) continue
        const targets = effectTargets(effect, actorIndex, party, enemies, targetId, allyTargetId)
        if (effect.type === "sp_change") {
            skillPoints = Math.max(0, Math.min(MAX_SKILL_POINTS, skillPoints + Math.trunc(effect.value)))
            log = addLog(log, `${skill.name}: SP ${effect.value >= 0 ? "+" : ""}${Math.trunc(effect.value)}.`, "state")
            continue
        }

        for (const target of targets) {
            const scale = effect.scalingStat
                ? getStatValue(effect.scalingStat, actor.base, sourceStats) * effect.value
                : effect.value
            if (target.side === "party") {
                party = party.map((member, index) => {
                    if (index !== target.index) return member
                    if (effect.type === "heal") {
                        const amount = Math.max(0, Math.round(scale))
                        log = addLog(log, `${member.name} recupera ${numberFormat.format(amount)} HP.`, "state")
                        return { ...member, hp: Math.min(member.maxHp, member.hp + amount) }
                    }
                    if (effect.type === "shield") {
                        const amount = Math.max(0, Math.round(scale))
                        log = addLog(log, `${member.name} obtiene ${numberFormat.format(amount)} de escudo.`, "state")
                        return { ...member, shield: member.shield + amount }
                    }
                    if (effect.type === "energy_regen") {
                        return { ...member, energy: Math.min(member.maxEnergy, member.energy + effect.value) }
                    }
                    if (effect.type === "action_advance") {
                        return {
                            ...member,
                            nextActionAt: Math.max(state.actionValue, member.nextActionAt - 10000 / member.speed * effect.value),
                        }
                    }
                    if (effect.type === "add_stack") {
                        const add = Math.max(1, Math.trunc(effect.value || 1))
                        const nextStacks = member.followUpStacks + add
                        log = addLog(log, `${member.name} obtiene +${add} carga (${nextStacks}).`, "state")
                        return { ...member, followUpStacks: nextStacks }
                    }
                    if ((effect.type === "buff" || effect.type === "debuff") && effect.duration > 0) {
                        return {
                            ...member,
                            activeEffects: [
                                ...member.activeEffects.filter((active) => active.effect.id !== effect.id),
                                { effect, turnsRemaining: effect.duration },
                            ],
                        }
                    }
                    return member
                })
            } else {
                enemies = enemies.map((enemy, index) => {
                    if (index !== target.index) return enemy
                    if (effect.type === "heal") {
                        const amount = Math.max(0, Math.round(scale))
                        return { ...enemy, data: { ...enemy.data, hp: Math.min(getEnemyMaxHp(enemy.data), getEnemyHp(enemy.data) + amount) } }
                    }
                    if (effect.type === "shield") return { ...enemy, shield: enemy.shield + Math.max(0, Math.round(scale)) }
                    if (effect.type === "action_advance") {
                        return {
                            ...enemy,
                            nextActionAt: Math.max(state.actionValue, enemy.nextActionAt - 10000 / Math.max(1, enemy.data.speed ?? 100) * effect.value),
                        }
                    }
                    if (effect.type === "apply_dot" && effect.dot) {
                        const dotCfg = effect.dot
                        const maxStacks = dotCfg.maxStacks ?? (dotCfg.dotType === "wind_shear" ? 5 : 1)
                        const existing = enemy.activeDots.find(
                            (active) => active.sourceId === actor.id && active.dotType === dotCfg.dotType
                        )
                        const nextDot: ActiveDot = existing
                            ? {
                                ...existing,
                                multiplier: dotCfg.multiplier,
                                scalingStat: dotCfg.scalingStat,
                                turnsRemaining: Math.max(existing.turnsRemaining, dotCfg.duration),
                                stacks: Math.min(maxStacks, existing.stacks + 1),
                                maxStacks,
                            }
                            : {
                                id: `${actor.id}-${dotCfg.dotType}`,
                                sourceId: actor.id,
                                dotType: dotCfg.dotType,
                                multiplier: dotCfg.multiplier,
                                scalingStat: dotCfg.scalingStat,
                                damageType: DOT_ELEMENT_MAP[dotCfg.dotType],
                                turnsRemaining: Math.max(1, dotCfg.duration),
                                stacks: 1,
                                maxStacks,
                            }
                        const stackSuffix = nextDot.stacks > 1 ? ` x${nextDot.stacks}` : ""
                        log = addLog(
                            log,
                            `${enemy.data.name} recibe ${DOT_LABEL_MAP[dotCfg.dotType]}${stackSuffix} (${nextDot.turnsRemaining} ${nextDot.turnsRemaining === 1 ? "turno" : "turnos"}).`,
                            "state"
                        )
                        return {
                            ...enemy,
                            activeDots: [
                                ...enemy.activeDots.filter((active) => active.id !== nextDot.id),
                                nextDot,
                            ],
                        }
                    }
                    if ((effect.type === "buff" || effect.type === "debuff") && effect.duration > 0) {
                        return {
                            ...enemy,
                            activeEffects: [
                                ...enemy.activeEffects.filter((active) => active.effect.id !== effect.id),
                                { effect, turnsRemaining: effect.duration },
                            ],
                        }
                    }
                    return enemy
                })
            }
        }
        if (effect.type === "buff" || effect.type === "debuff") {
            log = addLog(log, `${skill.name} aplica ${effect.stat ?? effect.type} (${effect.duration} turnos).`, "state")
        }
    }
    let nextState: CombatState = { ...state, party, enemies, skillPoints, log }
    if (skill.effects.some((effect) => effect.type === "add_stack")) {
        nextState = enqueueFollowUps(nextState, "on_stack_full", actor.id, targetId)
    }
    return nextState
}

function tickEffects(effects: ActiveSkillEffect[]): ActiveSkillEffect[] {
    return effects.flatMap((active) =>
        active.turnsRemaining > 1
            ? [{ ...active, turnsRemaining: active.turnsRemaining - 1 }]
            : []
    )
}

function resolvePartySkill(
    state: CombatState,
    actorIndex: number,
    skill: SkillDefinition,
    targetId: string,
    targetMode: ActionTargetMode,
    allyTargetId: number | null,
    takesTurn: boolean,
    isFollowUp: boolean = false
): CombatState {
    const actor = state.party[actorIndex]
    if (!isFollowUp && skill.spCost > 0 && state.skillPoints < skill.spCost) return state
    const energyCost = takesTurn || isFollowUp ? 0 : skill.energyCost ?? actor.maxEnergy
    if (!takesTurn && !isFollowUp && actor.energy < energyCost) return state

    const skillTargets = getSkillTargets(state.enemies, targetId, skill, targetMode)
    let totalDamage = 0
    let breaks = 0
    let brokenEnemyId: string | null = null
    let enemies = state.enemies
    let log = addLog(
        state.log,
        isFollowUp
            ? `${actor.name} lanza Ataque Adicional: ${skill.name}.`
            : takesTurn
                ? `${actor.name} usa ${skill.name}.`
                : `${actor.name} activa ${skill.name}.`,
        "turn"
    )
    for (const skillTarget of skillTargets) {
        if (skillTarget.multiplier <= 0 || skill.damageType === "none") continue
        for (const hit of skill.hits) {
            const enemy = enemies[skillTarget.index]
            if (getEnemyHp(enemy.data) <= 0) break
            const damage = getDamageForTarget(actor, enemy, skill, skillTarget.multiplier * hit.ratio)
            totalDamage += damage
            const shieldDamage = Math.min(enemy.shield, damage)
            const hpDamage = damage - shieldDamage
            const hp = Math.max(0, getEnemyHp(enemy.data) - hpDamage)
            const damageType = skill.damageType
            const weaknesses = enemy.data.weaknesses ?? [enemy.data.weakness]
            const toughness = Math.max(0, enemy.data.toughness ?? enemy.data.maxToughness ?? 0)
            const toughnessDamage = skill.toughnessDamage * hit.toughnessRatio
            const reducesToughness = weaknesses.includes(damageType) && !enemy.data.toughnessBroken
            const remainingToughness = reducesToughness
                ? Math.max(0, toughness - toughnessDamage)
                : toughness
            const breaksToughness = reducesToughness && toughness > 0 && remainingToughness === 0
            if (breaksToughness) {
                breaks += 1
                brokenEnemyId = enemy.id
            }
            enemies = enemies.map((currentEnemy, index) => index === skillTarget.index
                ? {
                    ...currentEnemy,
                    shield: currentEnemy.shield - shieldDamage,
                    data: {
                        ...currentEnemy.data,
                        hp,
                        toughness: remainingToughness,
                        toughnessBroken: currentEnemy.data.toughnessBroken || breaksToughness,
                    },
                }
                : currentEnemy)
            log = addLog(
                log,
                `${enemy.data.name} recibe ${numberFormat.format(damage)} de daño${shieldDamage > 0 ? ` (${numberFormat.format(shieldDamage)} absorbido por el escudo)` : ""}${hp === 0 ? " y es derrotado." : "."}`,
                "damage",
                damage
            )
            if (breaksToughness) {
                log = addLog(log, `${enemy.data.name} pierde toda su firmeza y queda en ruptura.`, "break")
            }
        }
    }

    const actorTurn = takesTurn ? getNextTurn(state) : null
    const party = state.party.map((member, index) => index === actorIndex
        ? {
            ...member,
            energy: Math.min(member.maxEnergy, Math.max(0, member.energy - energyCost) + skill.energyGain),
            activeEffects: takesTurn ? tickEffects(member.activeEffects) : member.activeEffects,
            followUpCooldown: takesTurn && member.followUpCooldown > 0
                ? member.followUpCooldown - 1
                : member.followUpCooldown,
            ...(actorTurn ? { nextActionAt: actorTurn.actionAt + 10000 / member.speed } : {}),
            damageDealt: member.damageDealt + totalDamage,
            turnsTaken: member.turnsTaken + (takesTurn ? 1 : 0),
            breaksCaused: member.breaksCaused + breaks,
        }
        : member)
    const skillPoints = isFollowUp
        ? state.skillPoints
        : Math.max(0, Math.min(MAX_SKILL_POINTS, state.skillPoints - skill.spCost))
    let nextState: CombatState = {
        ...state,
        party,
        enemies,
        skillPoints,
        actionValue: actorTurn?.actionAt ?? state.actionValue,
        status: getBattleStatus(party, enemies),
        log,
    }
    nextState = applySkillEffects(nextState, actorIndex, skill, targetId, allyTargetId)

    if (nextState.status === "ongoing" && !isFollowUp) {
        if (brokenEnemyId) {
            nextState = enqueueFollowUps(nextState, "on_enemy_broken", actor.id, brokenEnemyId)
        }
        if (takesTurn) {
            nextState = enqueueFollowUps(nextState, "on_ally_attack", actor.id, targetId)
        } else if (skill.type === "ultimate") {
            nextState = enqueueFollowUps(nextState, "on_ally_ultimate", actor.id, targetId)
        }
    }

    if (nextState.status === "victory") {
        nextState = { ...nextState, log: addLog(nextState.log, "Victoria. Todos los enemigos fueron derrotados.", "state") }
    }
    return nextState
}

export function performAction(
    state: CombatState,
    actionType: ActionType,
    targetId: string,
    targetMode: ActionTargetMode,
    allyTargetId: number | null = null
): CombatState {
    const nextState = resolveEnemyTurns(state)
    const turn = getNextTurn(nextState)
    if (nextState.status !== "ongoing" || turn?.side !== "party") return nextState
    const afterSkill = resolvePartySkill(
        nextState,
        turn.index,
        getActionDefinition(nextState.party[turn.index], actionType),
        targetId,
        targetMode,
        allyTargetId,
        true
    )
    const afterFollowUps = resolvePendingFollowUps(afterSkill)
    return resolveEnemyTurns(afterFollowUps)
}

export function performUltimate(
    state: CombatState,
    actorId: number,
    targetId: string,
    targetMode: ActionTargetMode,
    allyTargetId: number | null = null
): CombatState {
    if (state.status !== "ongoing") return state
    const actorIndex = state.party.findIndex((member) => member.id === actorId && member.hp > 0)
    if (actorIndex < 0) return state
    const stateAfterUltimate = resolvePartySkill(
        state,
        actorIndex,
        state.party[actorIndex].skillKit.ultimate,
        targetId,
        targetMode,
        allyTargetId,
        false
    )
    if (stateAfterUltimate === state) return state
    return resolvePendingFollowUps(stateAfterUltimate)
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
