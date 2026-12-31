import type { TFunction } from "i18next"
import type { BuffType } from "@/schema/buffData"
import type { AttackType, Element } from "@/schema/statsData"

export function getBuffLabel(
    t: TFunction,
    buff: BuffType,
    element?: Element,
    attackType?: AttackType,
): string {
    if (buff === "elementalDmg" && element) {
        return t("buffs.labels.elementalDmg", { element: t(`elements.${element}`) })
    }

    if (buff === "typeDamage" && attackType) {
        return t("buffs.labels.typeDamage", { type: t(`battle.attackType.${attackType}`) })
    }

    return t(`buffs.types.${buff}`)
}
