import type { StoredCharacterBuild, StoredTeam } from "@/lib/indexedDB"
import type { StoredLightCone } from "@/schema/lightCone"
import type { StoredRelic } from "@/schema/savedRelic"

export interface DatabaseExportData {
    version: number
    exportedAt: string
    type: "full" | "character"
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
