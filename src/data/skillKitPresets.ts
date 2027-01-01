import type { CharacterSkillKit, SkillDefinition, SkillType } from "@/types/skillKit"

export type SkillKitPresetId =
    | "dps-single-target"
    | "dps-blast"
    | "buffer"
    | "sustain"
    | "dot"
    | "followup"

export interface SkillKitPreset {
    id: SkillKitPresetId
    name: string
    kit: CharacterSkillKit
}

function createSkill(
    type: SkillType,
    name: string,
    values: Partial<SkillDefinition> = {}
): SkillDefinition {
    return {
        id: `skill-${type}`,
        name,
        type,
        spCost: 0,
        energyGain: 0,
        targetType: "single_enemy",
        damageType: "physical",
        scalingStat: "atk",
        multiplier: 0,
        toughnessDamage: 0,
        hits: [{ ratio: 1, toughnessRatio: 1 }],
        effects: [],
        ...values,
    }
}

function createDpsSingleTargetKit(): CharacterSkillKit {
    return {
        basic: createSkill("basic", "Ataque básico", {
            spCost: -1,
            energyGain: 20,
            multiplier: 1,
            toughnessDamage: 30,
        }),
        skill: createSkill("skill", "Habilidad", {
            spCost: 1,
            energyGain: 30,
            multiplier: 2.2,
            toughnessDamage: 60,
            hits: [
                { ratio: 0.3, toughnessRatio: 0.3 },
                { ratio: 0.7, toughnessRatio: 0.7 },
            ],
        }),
        ultimate: createSkill("ultimate", "Definitiva", {
            energyGain: 5,
            multiplier: 4,
            toughnessDamage: 90,
        }),
    }
}

function createDpsBlastKit(): CharacterSkillKit {
    const kit = createDpsSingleTargetKit()
    return {
        ...kit,
        skill: {
            ...kit.skill,
            targetType: "blast",
            multiplier: 2,
            adjacentMultiplier: 1,
        },
        ultimate: {
            ...kit.ultimate,
            targetType: "blast",
            multiplier: 3.2,
            adjacentMultiplier: 1.6,
        },
    }
}

function createBufferKit(): CharacterSkillKit {
    const kit = createDpsSingleTargetKit()
    return {
        ...kit,
        skill: createSkill("skill", "Habilidad", {
            spCost: 1,
            energyGain: 30,
            targetType: "single_ally",
            damageType: "none",
            effects: [{
                id: "buffer-skill-atk",
                type: "buff",
                stat: "atk_percent",
                value: 0.4,
                duration: 2,
                target: "single_ally",
            }],
        }),
        ultimate: createSkill("ultimate", "Definitiva", {
            energyGain: 5,
            targetType: "all_allies",
            damageType: "none",
            effects: [{
                id: "buffer-ultimate-crit",
                type: "buff",
                stat: "crit_dmg",
                value: 0.36,
                duration: 3,
                target: "all_allies",
            }],
        }),
    }
}

function createSustainKit(): CharacterSkillKit {
    const kit = createDpsSingleTargetKit()
    return {
        ...kit,
        skill: createSkill("skill", "Habilidad", {
            spCost: 1,
            energyGain: 30,
            targetType: "all_allies",
            damageType: "none",
            effects: [{
                id: "sustain-skill-heal",
                type: "heal",
                value: 0.18,
                scalingStat: "hp",
                duration: 0,
                target: "all_allies",
            }],
        }),
        ultimate: createSkill("ultimate", "Definitiva", {
            energyGain: 5,
            targetType: "all_allies",
            damageType: "none",
            effects: [{
                id: "sustain-ultimate-heal",
                type: "heal",
                value: 0.24,
                scalingStat: "hp",
                duration: 0,
                target: "all_allies",
            }],
        }),
    }
}

function createDotKit(): CharacterSkillKit {
    return {
        basic: createSkill("basic", "Corte de Viento", {
            id: "dot-basic",
            description: "Ataque básico que aplica Intemperie al objetivo.",
            spCost: -1,
            energyGain: 20,
            targetType: "single_enemy",
            damageType: "wind",
            scalingStat: "atk",
            multiplier: 1,
            toughnessDamage: 30,
            hits: [{ ratio: 1, toughnessRatio: 1 }],
            effects: [{
                id: "dot-basic-wind-shear",
                type: "apply_dot",
                value: 1,
                duration: 2,
                target: "single_enemy",
                chance: 1,
                dot: {
                    dotType: "wind_shear",
                    multiplier: 0.65,
                    scalingStat: "atk",
                    duration: 2,
                    maxStacks: 5,
                },
            }],
        }),
        skill: createSkill("skill", "Tormenta Residual", {
            id: "dot-skill",
            description: "Golpea a un enemigo y sus adyacentes, aplicando Intemperie.",
            spCost: 1,
            energyGain: 30,
            targetType: "blast",
            damageType: "wind",
            scalingStat: "atk",
            multiplier: 1.6,
            adjacentMultiplier: 0.8,
            toughnessDamage: 60,
            hits: [
                { ratio: 0.4, toughnessRatio: 0.4 },
                { ratio: 0.6, toughnessRatio: 0.6 },
            ],
            effects: [{
                id: "dot-skill-wind-shear",
                type: "apply_dot",
                value: 1,
                duration: 3,
                target: "blast",
                chance: 1,
                dot: {
                    dotType: "wind_shear",
                    multiplier: 1.2,
                    scalingStat: "atk",
                    duration: 3,
                    maxStacks: 5,
                },
            }],
        }),
        ultimate: createSkill("ultimate", "Descarga Persistente", {
            id: "dot-ultimate",
            description: "Inflige daño eléctrico en área y aplica Electrocución a todos los enemigos.",
            spCost: 0,
            energyGain: 5,
            energyCost: 120,
            targetType: "aoe_enemy",
            damageType: "lightning",
            scalingStat: "atk",
            multiplier: 1.2,
            toughnessDamage: 60,
            hits: [{ ratio: 1, toughnessRatio: 1 }],
            effects: [{
                id: "dot-ult-shock",
                type: "apply_dot",
                value: 1,
                duration: 2,
                target: "aoe_enemy",
                chance: 1,
                dot: {
                    dotType: "shock",
                    multiplier: 2.9,
                    scalingStat: "atk",
                    duration: 2,
                },
            }],
        }),
    }
}

function createFollowUpKit(): CharacterSkillKit {
    return {
        basic: createSkill("basic", "Disparo de Marca", {
            id: "fua-basic",
            description: "Genera 1 SP y añade 1 carga para el ataque adicional.",
            spCost: -1,
            energyGain: 20,
            targetType: "single_enemy",
            damageType: "fire",
            scalingStat: "atk",
            multiplier: 1,
            toughnessDamage: 30,
            hits: [{ ratio: 1, toughnessRatio: 1 }],
            effects: [{
                id: "fua-basic-stack",
                type: "add_stack",
                value: 1,
                duration: 0,
                target: "self",
                chance: 1,
            }],
        }),
        skill: createSkill("skill", "Ráfaga Coordinada", {
            id: "fua-skill",
            description: "Golpea a un enemigo y sus adyacentes, otorgando 2 cargas.",
            spCost: 1,
            energyGain: 30,
            targetType: "blast",
            damageType: "fire",
            scalingStat: "atk",
            multiplier: 2,
            adjacentMultiplier: 1,
            toughnessDamage: 60,
            hits: [
                { ratio: 0.5, toughnessRatio: 0.5 },
                { ratio: 0.5, toughnessRatio: 0.5 },
            ],
            effects: [{
                id: "fua-skill-stack",
                type: "add_stack",
                value: 2,
                duration: 0,
                target: "self",
                chance: 1,
            }],
        }),
        ultimate: createSkill("ultimate", "Sobrecarga Ígnea", {
            id: "fua-ultimate",
            description: "Gran golpe individual que además suma 2 cargas y aumenta el ATQ.",
            spCost: 0,
            energyGain: 5,
            energyCost: 110,
            targetType: "single_enemy",
            damageType: "fire",
            scalingStat: "atk",
            multiplier: 3.6,
            toughnessDamage: 90,
            hits: [{ ratio: 1, toughnessRatio: 1 }],
            effects: [
                {
                    id: "fua-ult-stack",
                    type: "add_stack",
                    value: 2,
                    duration: 0,
                    target: "self",
                    chance: 1,
                },
                {
                    id: "fua-ult-buff",
                    type: "buff",
                    stat: "atk_percent",
                    value: 0.25,
                    duration: 2,
                    target: "self",
                    chance: 1,
                },
            ],
        }),
        followUp: {
            trigger: "on_stack_full",
            requiredStacks: 3,
            cooldownTurns: 0,
            skill: createSkill("followup", "Descarga en Cadena", {
                id: "fua-followup-skill",
                description: "Se activa automáticamente al alcanzar 3 cargas.",
                spCost: 0,
                energyGain: 10,
                targetType: "aoe_enemy",
                damageType: "fire",
                scalingStat: "atk",
                multiplier: 1.8,
                toughnessDamage: 30,
                hits: [
                    { ratio: 0.25, toughnessRatio: 0.25 },
                    { ratio: 0.25, toughnessRatio: 0.25 },
                    { ratio: 0.5, toughnessRatio: 0.5 },
                ],
                effects: [],
            }),
        },
    }
}

export const skillKitPresets: SkillKitPreset[] = [
    { id: "dps-single-target", name: "DPS Single Target (Cacería)", kit: createDpsSingleTargetKit() },
    { id: "dps-blast", name: "DPS Blast (Destrucción)", kit: createDpsBlastKit() },
    { id: "buffer", name: "Buffer (Armonía)", kit: createBufferKit() },
    { id: "sustain", name: "Sustain (Abundancia / Preservación)", kit: createSustainKit() },
    { id: "dot", name: "DoT (Nihilidad)", kit: createDotKit() },
    { id: "followup", name: "Follow-Up (Ataque adicional)", kit: createFollowUpKit() },
]

export function createDpsSingleTargetSkillKit(): CharacterSkillKit {
    return createDpsSingleTargetKit()
}

export function cloneSkillKit(kit: CharacterSkillKit): CharacterSkillKit {
    const cloned = structuredClone(kit)
    const cloneSkill = (skill: SkillDefinition): SkillDefinition => ({
        ...skill,
        id: crypto.randomUUID(),
        hits: skill.hits.map((hit) => ({ ...hit })),
        effects: skill.effects.map((effect) => ({
            ...effect,
            id: crypto.randomUUID(),
            ...(effect.dot ? { dot: { ...effect.dot } } : {}),
        })),
    })
    return {
        basic: cloneSkill(cloned.basic),
        skill: cloneSkill(cloned.skill),
        ultimate: cloneSkill(cloned.ultimate),
        ...(cloned.talent ? { talent: cloneSkill(cloned.talent) } : {}),
        ...(cloned.followUp
            ? {
                followUp: {
                    ...cloned.followUp,
                    skill: cloneSkill(cloned.followUp.skill),
                },
            }
            : {}),
    }
}
