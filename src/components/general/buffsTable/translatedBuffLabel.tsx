import { useTranslation } from "react-i18next"

interface TranslatedBuffLabelProps {
    translationKey: string
    slot?: number
    detailTranslationKey?: string
}

export default function TranslatedBuffLabel({ translationKey, slot, detailTranslationKey }: TranslatedBuffLabelProps) {
    const { t } = useTranslation("stats")
    const label = slot === undefined
        ? t(translationKey)
        : t("buffs.targets.targetCharacterWithSlot", { slot })
    return detailTranslationKey
        ? `${label} (${t(detailTranslationKey)})`
        : label
}
