import type { BuffData } from "@/schemas/buffData"
import type { Character } from "@/schemas/character"
import type { StoredCharacterBuild } from "@/lib/indexedDB"
import type { StoredLightCone } from "@/schemas/lightCone"

const getEquippedLightCone = (
    character: Character,
    lightCones: StoredLightCone[]
): StoredLightCone | undefined =>
    typeof character.lightConeId === "number"
        ? lightCones.find((lightCone) => lightCone.id === character.lightConeId)
        : undefined

export const getCharacterWithLightCone = (
    character: Character,
    lightCones: StoredLightCone[]
): Character => {
    const lightCone = getEquippedLightCone(character, lightCones)
    if (!lightCone) return character

    return {
        ...character,
        hp: (Number(character.hp) || 0) + lightCone.hp,
        atk: (Number(character.atk) || 0) + lightCone.atk,
        def: (Number(character.def) || 0) + lightCone.def,
        spd: (Number(character.spd) || 0) + lightCone.spd,
    }
}

export const getBuffsWithLightCone = (
    character: Character,
    buffs: BuffData[],
    lightCones: StoredLightCone[]
): BuffData[] => {
    const lightCone = getEquippedLightCone(character, lightCones)
    if (!lightCone) return buffs

    return [
        ...buffs,
        ...lightCone.buffs.map((buff) => ({
            ...buff,
            id: `lightCone-${lightCone.id}-${buff.id}`,
        })),
    ]
}

export const applyLightConeToBuild = (
    build: StoredCharacterBuild,
    lightCones: StoredLightCone[]
): StoredCharacterBuild => ({
    ...build,
    character: getCharacterWithLightCone(build.character, lightCones),
    buffs: getBuffsWithLightCone(build.character, build.buffs, lightCones),
})
