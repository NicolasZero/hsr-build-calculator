import type { BuffData } from "@/schema/buffData"
import type { PlayablePath } from "@/schemas/statsData"

export interface SavedLightCone {
    id?: number;
    name: string;
    image: Blob | null;
    hp: number;
    atk: number;
    def: number;
    spd: number;
    path: PlayablePath;
    level: number;
    buffs: BuffData[];
    createdAt?: number;
    updatedAt?: number;
}

export interface StoredLightCone extends SavedLightCone {
    id: number;
    createdAt: number;
    updatedAt: number;
}
