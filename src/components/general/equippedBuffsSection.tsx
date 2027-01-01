import { useTranslation } from "react-i18next"
import type { BuffData } from "@/schemas/buffData"
import { PowerIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { getBuffLabel } from "@/utils/buffLabel"

interface EquippedBuffsSectionProps {
    title: string
    emptyMessage: string
    buffs: BuffData[]
    onToggleStatus?: (buffId: string) => void
}

export default function EquippedBuffsSection({
    title,
    emptyMessage,
    buffs,
    onToggleStatus,
}: EquippedBuffsSectionProps) {
    const { t } = useTranslation("stats")

    return (
        <section className="border bg-muted/40 px-4 py-4">
            <h2 className="text-xl font-semibold text-primary">{title}</h2>
            {buffs.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">{emptyMessage}</p>
            ) : (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {buffs.map((buff) => {
                        const targetTranslationKey = buff.objetivo === "targetCharacter" && buff.targetSlot
                            ? "buffs.targets.targetCharacterWithSlot"
                            : `buffs.targets.${buff.objetivo}`

                        return (
                            <li key={buff.id} className="flex flex-col gap-1 border bg-background/60 p-3 text-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-medium">
                                        {buff.valor}{buff.buff.endsWith("Flat") ? "" : "%"}{" "}
                                        {getBuffLabel(t, buff.buff, buff.element, buff.attackType)}{" "}
                                        <span className={buff.status ? "text-green-600 dark:text-green-400" : "text-red-500"}>
                                            ({buff.status ? "Activo" : "Inactivo"})
                                        </span>
                                    </p>
                                    <div className="flex items-center gap-2">
                                        {onToggleStatus && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                title="Cambiar estado del buff"
                                                aria-label={`${buff.status ? "Desactivar" : "Activar"} buff ${buff.buff} (${buff.valor})`}
                                                onClick={() => onToggleStatus(buff.id)}
                                            >
                                                <PowerIcon />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    {t(targetTranslationKey, {
                                        ...(buff.objetivo === "targetCharacter" && buff.targetSlot
                                            ? { slot: buff.targetSlot }
                                            : {}),
                                    })}
                                </span>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
