import { enemyDefault } from "@/const/enemyTemplate"
import type { EnemyData } from "@/schemas/enemyData"
import type { AttackType, Element } from "@/schemas/statsData"
import type { DamageCalculationResult, DamageType } from "@/utils/calculateDamage"

export type AttackStat = "atk" | "hp" | "def"

export const STAT_LABELS: Record<AttackStat, string> = {
    atk: "ATQ",
    hp: "HP",
    def: "DEF",
}

export const DAMAGE_TYPE_LABELS: Record<DamageType, string> = {
    general: "Daño General",
    elation: "Exultación",
    superBreak: "Ultra Ruptura",
    dot: "Daño en el Tiempo (DoT)",
}

export const MAX_ENEMIES = 7

export type BounceTargetMode = "highestHp" | "lowestHp" | "evenly" | "random"

export const BOUNCE_TARGET_LABELS: Record<BounceTargetMode, string> = {
    highestHp: "Enemigo con más vida",
    lowestHp: "Enemigo con menos vida",
    evenly: "Repartido equitativamente",
    random: "Aleatorio",
}

export interface HitGroup {
    id: string
    multiplier: number
    hits: number
    toughnessReduction: number
}

export interface DamageSegment extends HitGroup {
    result: DamageCalculationResult
    targetName: string
}

export interface DamageAttackResult {
    total: DamageCalculationResult
    segments: DamageSegment[]
}

export const numberValue = (value: string): number => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
}

export function createDefaultEnemy(index = 0): EnemyData {
    const baseName = enemyDefault.name || "Enemigo"
    return {
        ...enemyDefault,
        name: index === 0 ? baseName : `${baseName} ${index + 1}`,
        weaknesses: [...(enemyDefault.weaknesses ?? [enemyDefault.weakness])],
        elementalResistance: { ...enemyDefault.elementalResistance },
    }
}

export const getEnemyHpPercent = (enemy: EnemyData): number => {
    const maxHP = enemy.maxHP && enemy.maxHP > 0 ? enemy.maxHP : 100
    return Math.min(100, Math.max(0, ((enemy.hp ?? maxHP) / maxHP) * 100))
}

const getEnemyCurrentHP = (enemy: EnemyData): number => {
    const maxHP = enemy.maxHP && enemy.maxHP > 0 ? enemy.maxHP : 100
    return enemy.hp ?? maxHP
}

export const getBounceHitAllocations = (
    hits: number,
    enemies: EnemyData[],
    activeEnemyIndex: number,
    mode: BounceTargetMode,
    evenHitOffset = 0
): { index: number; hits: number }[] => {
    const eligibleEnemies = enemies
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => getEnemyHpPercent(item) > 0)
        .sort(
            (left, right) =>
                (left.index - activeEnemyIndex + enemies.length) % enemies.length -
                (right.index - activeEnemyIndex + enemies.length) % enemies.length
        )
    const targets = eligibleEnemies.length > 0
        ? eligibleEnemies
        : [{ item: enemies[activeEnemyIndex], index: activeEnemyIndex }]

    if (mode === "highestHp" || mode === "lowestHp") {
        const target = targets.reduce((best, candidate) => {
            const hpDifference = getEnemyCurrentHP(candidate.item) - getEnemyCurrentHP(best.item)
            return mode === "highestHp"
                ? hpDifference > 0 ? candidate : best
                : hpDifference < 0 ? candidate : best
        })
        return [{ index: target.index, hits }]
    }

    const allocations = new Map<number, number>()
    if (mode === "evenly") {
        const hitsPerEnemy = Math.floor(hits / targets.length)
        const remainingHits = hits % targets.length
        targets.forEach(({ index }) => {
            if (hitsPerEnemy > 0) allocations.set(index, hitsPerEnemy)
        })
        for (let hit = 0; hit < remainingHits; hit += 1) {
            const target = targets[(evenHitOffset + hit) % targets.length]
            allocations.set(target.index, (allocations.get(target.index) ?? 0) + 1)
        }
    } else {
        for (let hit = 0; hit < hits; hit += 1) {
            const target = targets[Math.floor(Math.random() * targets.length)]
            allocations.set(target.index, (allocations.get(target.index) ?? 0) + 1)
        }
    }

    return Array.from(allocations, ([index, allocatedHits]) => ({
        index,
        hits: allocatedHits,
    }))
}

export const getEnemyElementalResistance = (
    enemy: EnemyData,
    attackElement: Element
): number => {
    const weaknesses = enemy.weaknesses ?? [enemy.weakness]
    if (weaknesses.includes(attackElement)) return 0
    return enemy.elementalResistance[attackElement] ?? 20
}

export interface DamageBuildContext {
    damageType: DamageType
    baseStat: number
    attackElement: Element
    attackCategory: AttackType
    attackerLevel: number
    damageBonus: number
    elementalDamageBonus: number
    typeDamageBonus: number
    originalDmg: number
    critRate: number
    critDamage: number
    resistancePenetration: number
    defenseIgnore: number
    vulnerability: number
    elation: number
    merrymake: number
    punchline: number
    certifiedBanger: number
    hasCertifiedBanger: boolean
    toughnessReduction: number
    toughnessEfficiency: number
    breakEffect: number
    breakDamage: number
    superBreakDamage: number
}

export function buildDamageInput(
    context: DamageBuildContext,
    target: EnemyData,
    skillMultiplier: number,
    toughnessReduction = context.toughnessReduction
) {
    return {
        damageType: context.damageType,
        baseStat: context.baseStat,
        skillMultiplier,
        damageBonus: context.damageBonus,
        elementalDamageBonus: context.elementalDamageBonus,
        typeDamageBonus: context.typeDamageBonus,
        originalDmg: context.originalDmg,
        critRate: context.critRate,
        critDamage: context.critDamage,
        attackerLevel: context.attackerLevel,
        enemyLevel: target.lvl,
        enemyResistance: getEnemyElementalResistance(target, context.attackElement),
        resistancePenetration: context.resistancePenetration,
        defenseReduction: target.defenseReduction ?? 0,
        defenseIgnore: context.defenseIgnore,
        vulnerability: (target.vulnerability ?? 0) + context.vulnerability,
        mitigation: target.mitigation ?? 0,
        toughnessBroken: target.toughnessBroken ?? false,
        elation: context.elation,
        merrymake: context.merrymake,
        punchline: context.punchline,
        certifiedBanger: context.certifiedBanger,
        hasCertifiedBanger: context.hasCertifiedBanger,
        toughnessReduction,
        toughnessEfficiency: context.toughnessEfficiency,
        breakEffect: context.breakEffect,
        breakDamage: context.breakDamage,
        superBreakDamage: context.superBreakDamage,
    }
}
