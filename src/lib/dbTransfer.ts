import type { StoredCharacterBuild, StoredTeam } from "@/lib/indexedDB"
import type { StoredLightCone } from "@/schemas/lightCone"
import type { StoredRelic } from "@/schemas/savedRelic"

export interface DatabaseExportData {
    version: number
    exportedAt: string
    type: "full" | "character" | "lightCone" | "relic"
    characters: StoredCharacterBuild[]
    teams?: StoredTeam[]
    lightCones?: StoredLightCone[]
    relics?: StoredRelic[]
}

export interface ImportResult {
    importedCharacters: number
    importedTeams: number
    importedLightCones: number
    importedRelics: number
}
