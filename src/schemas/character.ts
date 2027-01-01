import type { Element, PlayablePath } from "@/schemas/statsData"
import type { CharacterSkillKit } from "@/types/skillKit"

export interface Character {
    id?: number;
    name: string;
    atk: number | string;
    lvl: number | string;
    hp: number | string;
    spd: number | string;
    def: number | string;
    element: Element | null;
    path: PlayablePath | null;
    lightConeId?: number;
    relicSetId?: number;
    maxEnergy: number | string;
    image: Blob | null;
    skillKit?: CharacterSkillKit;
}