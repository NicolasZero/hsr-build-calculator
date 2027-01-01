import type { AttackType, Element } from "@/schemas/statsData"

export interface BuffData {
    id: string
    valor: string // El valor puede ser un número o un número %
    buff: BuffType // El buff que se aplica al personaje
    origen: Origen // El origen del buff
    objetivo: Target // El objetivo del buff
    status: boolean // Si el buff esta activo
    emisorId?: string // Id del personaje que aplica el buff
    targetStat?: StatBuffDependent // La estadistica objetivo del buff si escala con otra estadistica
    umbralStat?: number // La estadistica solo escala por encima de este valor
    valorMaximo?: number // Tope para el valor calculado de un buff escalable
    targetSlot?: number // Posición del equipo afectada cuando el objetivo es "targetCharacter"
    element?: Element
    attackType?: AttackType
}

export type BuffType =
    "atkFlat" |
    "defFlat" |
    "hpFlat" |
    "spdFlat" |
    "atkPercent" |
    "defPercent" |
    "hpPercent" |
    "spdPercent" |
    "propCrit" |
    "dmgCrit" |
    "dmg" |
    "elementalDmg" |
    "typeDamage" |
    "breakEffect" |
    "breakDamage" |
    "superBreakDamage" |
    "elation" |
    "redDef" |
    "vul" |
    "penRes" |
    "redRes" |
    "originalDmg" |
    "merrymake"

// Estadísticas finales: valores escalares y bonos indexados por elemento/tipo de ataque.
export interface TotalStatsValues {
    atkPercent: number
    hpPercent: number
    defPercent: number
    spdPercent: number
    dmgCrit: number
    propCrit: number
    dmg: number
    elementalDmg: Record<Element, number>
    typeDamage: Record<AttackType, number>
    breakEffect: number
    breakDamage: number
    superBreakDamage: number
    elation: number
    redDef: number
    vul: number
    penRes: number
    originalDmg: number
    merrymake: number
}

export interface ChartData {
    buff: BuffType
    valor: number
}

export type Origen =
    "basic" |
    "skill" |
    "talent" |
    "ultimate" |
    "Trace" |
    "Eidolon" |
    "technique" |
    "lightCone" |
    "setBonus"

export type Target =
    "allAllies" |
    "thisCharacter" |
    "allAlliesExcludingThis" |
    "targetCharacter"

// Buffs que escalan con otras estadisticas
// Este personaje = el personaje que tiene el buff aplicado (el emisor)
// del Aliado = el personaje que recibe el buff
export type StatBuffDependent =
    "atkThisCharacter" |
    "defThisCharacter" |
    "hpThisCharacter" |
    "spdThisCharacter" |
    "critDmgThisCharacter" |
    "critRateThisCharacter" |
    "energyOfTarget"