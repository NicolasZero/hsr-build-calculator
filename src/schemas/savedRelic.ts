import type { BuffData } from "@/schema/buffData"
import type { MainStat, SubStat } from "@/schemas/relicData"

export interface SavedRelic {
    id?: number
    name: string
    mainStats: MainStat[]
    subStats: SubStat[]
    buffs: BuffData[]
    createdAt?: number
    updatedAt?: number
}

export interface StoredRelic extends SavedRelic {
    id: number
    createdAt: number
    updatedAt: number
}
