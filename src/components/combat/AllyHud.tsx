import { LightningIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import CharacterImage from "@/components/characters/characterImage"
import type { Combatant } from "@/utils/combatSimulator"
import { getPercent, getUltimateEnergyCost } from "@/utils/combatSimulator"

const numberFormat = new Intl.NumberFormat("es")
interface AllyHudProps {
    party: Combatant[]
    activeId: number | null
    disabled: boolean
    onActivateUltimate: (memberId: number) => void
}

export function AllyHud({ party, activeId, disabled, onActivateUltimate }: AllyHudProps) {
    const { t } = useTranslation()
    return (
        <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {party.map((member) => {
                const hpPercent = getPercent(member.hp, member.maxHp)
                const ultimateCost = getUltimateEnergyCost(member)
                // const energyPercent = getPercent(member.energy, member.maxEnergy)
                const ultimateReady = member.hp > 0 && member.energy >= ultimateCost && !disabled
                return (
                    <article key={member.id} className={`rounded-xl border bg-card ${activeId === member.id ? "-translate-y-0.5 border-primary/70" : "border-border"} ${member.hp <= 0 ? "opacity-50" : ""}`}>
                        <CharacterImage name={member.name} className="w-full object-cover aspect-square" image={member.image || undefined} />
                        <div className="p-3">

                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h3 className="truncate text-sm font-semibold text-foreground">{member.name}</h3>
                                    <p className="text-[10px] text-muted-foreground">{t(`combat.${member.element}`)}</p>
                                </div>
                                <Button type="button" size="sm" variant={ultimateReady ? "default" : "outline"} className={`h-8 shrink-0 px-2 text-[10px] ${ultimateReady ? "bg-amber-500 text-background hover:bg-amber-400" : "text-muted-foreground"}`} disabled={!ultimateReady} onClick={() => onActivateUltimate(member.id)} aria-label={t("combat.activateUltimate", { name: member.name })}>
                                    <LightningIcon size={14} weight={ultimateReady ? "fill" : "regular"} />
                                    {ultimateReady ? t("combat.ultimate") : `${numberFormat.format(member.energy)}/${numberFormat.format(ultimateCost)}`}
                                </Button>
                            </div>
                            <div className="mt-3 flex justify-between text-[10px] text-muted-foreground tabular-nums">
                                <span>{t("combat.hp")} {numberFormat.format(member.hp)} / {numberFormat.format(member.maxHp)}</span><span>{Math.round(hpPercent)}%</span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${hpPercent}%` }} /></div>
                            {/* <div className="mt-2 flex justify-between text-[10px] text-muted-foreground tabular-nums"><span>{t("combat.energy")}</span><span>{Math.round(energyPercent)}%</span></div>
                        <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted"><div className={`h-full ${ultimateReady ? "bg-amber-300" : "bg-primary"}`} style={{ width: `${energyPercent}%` }} /></div> */}
                            {member.hp <= 0 && <p className="mt-2 text-[10px] text-destructive">{t("combat.outOfCombat")}</p>}
                        </div>
                    </article>
                )
            })}
        </section>
    )
}
