import { useTranslation } from "react-i18next"
import type { BuffType } from "@/schemas/buffData"
import type { AttackType, Element } from "@/schemas/statsData"
import { getBuffLabel } from "@/utils/buffLabel"

interface TranslatedBuffLabelProps {
    translationKey: string
    slot?: number
    detailTranslationKey?: string
    buff?: BuffType
    element?: Element
    attackType?: AttackType
}

export default function TranslatedBuffLabel({
    translationKey,
    slot,
    detailTranslationKey,
    buff,
    element,
    attackType,
}: TranslatedBuffLabelProps) {
    const { t } = useTranslation("stats")
    if (slot !== undefined) return t("buffs.targets.targetCharacterWithSlot", { slot })
    if (buff) return getBuffLabel(t, buff, element, attackType)

    const label = t(translationKey)
    return detailTranslationKey ? `${label} (${t(detailTranslationKey)})` : label
}
