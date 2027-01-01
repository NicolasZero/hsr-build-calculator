export type SkillType =
    | "basic"
    | "skill"
    | "ultimate"
    | "talent"
    | "technique"
    | "followup"
    | "dot"

export type DotType = "bleed" | "burn" | "shock" | "wind_shear"

export type FollowUpTrigger =
    | "on_ally_attack"
    | "on_enemy_broken"
    | "on_hit_taken"
    | "on_stack_full"
    | "on_ally_ultimate"

export type TargetType =
    | "single_enemy"
    | "blast"
    | "aoe_enemy"
    | "bounce"
    | "single_ally"
    | "all_allies"
    | "self"

export type ScalingStat = "atk" | "hp" | "def"

export type DamageElement =
    | "physical"
    | "fire"
    | "ice"
    | "lightning"
    | "wind"
    | "quantum"
    | "imaginary"
    | "none"

export type SkillEffectType =
    | "buff"
    | "debuff"
    | "heal"
    | "shield"
    | "action_advance"
    | "energy_regen"
    | "sp_change"
    | "apply_dot"
    | "add_stack"

export type EffectType = SkillEffectType

export interface DotConfig {
    dotType: DotType
    multiplier: number
    scalingStat: ScalingStat
    duration: number
    maxStacks?: number
}

export interface FollowUpConfig {
    trigger: FollowUpTrigger
    requiredStacks?: number
    cooldownTurns?: number
    skill: SkillDefinition
}

export interface HitDistribution {
    ratio: number
    toughnessRatio: number
}

export interface SkillEffect {
    id: string
    type: SkillEffectType
    stat?: string
    value: number
    scalingStat?: ScalingStat
    duration: number
    target: TargetType
    chance?: number
    dot?: DotConfig
}

export interface SkillDefinition {
    id: string
    name: string
    type: SkillType
    description?: string
    spCost: number
    energyGain: number
    energyCost?: number
    targetType: TargetType
    damageType: DamageElement
    scalingStat?: ScalingStat
    multiplier?: number
    adjacentMultiplier?: number
    toughnessDamage: number
    hits: HitDistribution[]
    bounceCount?: number
    effects: SkillEffect[]
}

export interface CharacterSkillKit {
    basic: SkillDefinition
    skill: SkillDefinition
    ultimate: SkillDefinition
    talent?: SkillDefinition
    followUp?: FollowUpConfig
}
