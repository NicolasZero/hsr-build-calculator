import type { StoredCharacterBuild } from "@/lib/indexedDB"
import type { Character } from "@/schema/character"
import type { BuffData } from "@/schema/buffData"
import type { RelicData } from "@/schema/relicData"
import type { StoredRelic } from "@/schema/savedRelic"

export const getEquippedRelicSet = (
    character: Character,
    savedRelicSets: StoredRelic[]
): StoredRelic | undefined =>
    typeof character.relicSetId === "number"
        ? savedRelicSets.find((relicSet) => relicSet.id === character.relicSetId)
        : undefined

export const getRelicsWithEquippedSet = (
    character: Character,
    relics: RelicData,
    savedRelicSets: StoredRelic[]
): RelicData => {
    const relicSet = getEquippedRelicSet(character, savedRelicSets)
    if (!relicSet) return relics

    return {
        setName: relicSet.name,
        relics: relicSet.mainStats,
        subStats: relicSet.subStats,
    }
}

export const getBuffsWithEquippedRelicSet = (
    character: Character,
    buffs: BuffData[],
    savedRelicSets: StoredRelic[]
): BuffData[] => {
    const relicSet = getEquippedRelicSet(character, savedRelicSets)
    if (!relicSet) return buffs

    return [
        ...buffs,
        ...relicSet.buffs.map((buff) => ({
            ...buff,
            id: `relicSet-${relicSet.id}-${buff.id}`,
        })),
    ]
}

export const applyRelicSetToBuild = (
    build: StoredCharacterBuild,
    savedRelicSets: StoredRelic[]
): StoredCharacterBuild => ({
    ...build,
    relics: getRelicsWithEquippedSet(build.character, build.relics, savedRelicSets),
    buffs: getBuffsWithEquippedRelicSet(build.character, build.buffs, savedRelicSets),
})
