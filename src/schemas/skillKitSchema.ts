import { z } from "zod"

export const dotTypeSchema = z.enum(["bleed", "burn", "shock", "wind_shear"])

export const followUpTriggerSchema = z.enum([
    "on_ally_attack",
    "on_enemy_broken",
    "on_hit_taken",
    "on_stack_full",
    "on_ally_ultimate",
])

export const dotConfigSchema = z.object({
    dotType: dotTypeSchema,
    multiplier: z.number().min(0),
    scalingStat: z.enum(["atk", "hp", "def"]).default("atk"),
    duration: z.number().int().min(1),
    maxStacks: z.number().int().min(1).max(20).optional(),
})

export const hitDistributionSchema = z.object({
    ratio: z.number().min(0).max(1),
    toughnessRatio: z.number().min(0).max(1),
})

export const skillEffectSchema = z.object({
    id: z.string().min(1),
    type: z.enum([
        "buff",
        "debuff",
        "heal",
        "shield",
        "action_advance",
        "energy_regen",
        "sp_change",
        "apply_dot",
        "add_stack",
    ]),
    stat: z.string().optional(),
    value: z.number(),
    scalingStat: z.enum(["atk", "hp", "def"]).optional(),
    duration: z.number().int().min(0).default(0),
    target: z.enum([
        "single_enemy",
        "blast",
        "aoe_enemy",
        "bounce",
        "single_ally",
        "all_allies",
        "self",
    ]),
    chance: z.number().min(0).max(1).optional().default(1),
    dot: dotConfigSchema.optional(),
})

export const skillDefinitionSchema = z.object({
    id: z.string().min(1),
    name: z.string().min(1, "El nombre es obligatorio"),
    type: z.enum(["basic", "skill", "ultimate", "talent", "technique", "followup", "dot"]),
    description: z.string().optional(),
    spCost: z.number().int().min(-5).max(5),
    energyGain: z.number().min(0).max(200),
    energyCost: z.number().min(0).max(300).optional(),
    targetType: z.enum([
        "single_enemy",
        "blast",
        "aoe_enemy",
        "bounce",
        "single_ally",
        "all_allies",
        "self",
    ]),
    damageType: z.enum([
        "physical",
        "fire",
        "ice",
        "lightning",
        "wind",
        "quantum",
        "imaginary",
        "none",
    ]),
    scalingStat: z.enum(["atk", "hp", "def"]).optional(),
    multiplier: z.number().min(0).optional(),
    adjacentMultiplier: z.number().min(0).optional(),
    toughnessDamage: z.number().min(0).default(0),
    hits: z.array(hitDistributionSchema).min(1),
    bounceCount: z.number().int().min(1).max(20).optional(),
    effects: z.array(skillEffectSchema).default([]),
})

export const followUpConfigSchema = z.object({
    trigger: followUpTriggerSchema,
    requiredStacks: z.number().int().min(1).max(50).optional(),
    cooldownTurns: z.number().int().min(0).max(10).optional(),
    skill: skillDefinitionSchema,
})

export const characterSkillKitSchema = z.object({
    basic: skillDefinitionSchema,
    skill: skillDefinitionSchema,
    ultimate: skillDefinitionSchema,
    talent: skillDefinitionSchema.optional(),
    followUp: followUpConfigSchema.optional(),
})
