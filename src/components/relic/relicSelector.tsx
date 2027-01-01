import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { subStats, relics as relicPieces, mainStatsByType, valueByMainStat } from "@/const/relicStats"
import type { RelicData, SubStatsType, MainStatsType, PieceName } from "@/schemas/relicData"
import { useState } from "react"
import { PlusIcon, XIcon } from "@phosphor-icons/react"
import { useCharacter } from "@/contexts/teamContext"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface RelicSelectorProps {
    className?: string
    value?: RelicData
    onChange?: (value: RelicData) => void
}

export default function RelicSelector({ className, value, onChange }: RelicSelectorProps) {
    const { relics: contextRelics, setRelics } = useCharacter()
    const { t } = useTranslation(['builder', 'stats']);
    const relics = value ?? contextRelics

    const updateRelics = (update: (current: RelicData) => RelicData) => {
        if (onChange) {
            onChange(update(relics))
        } else {
            setRelics(update)
        }
    }

    // UI local que no forma parte de los datos del personaje.
    const [relicOpt, setRelicOpt] = useState<string>("")
    const [mainStatOpt, setMainStatOpt] = useState<string>("")

    // Los datos se leen del formulario controlado o, por defecto, del contexto.
    const setName = relics.setName ?? ""
    const mainStats = relics.relics
    const subStat = relics.subStats

    const setSetName = (value: string) => {
        updateRelics((current) => ({ ...current, setName: value || undefined }))
    }

    const handleAddRelic = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        const piece = formData.get('piece') as PieceName
        const mainStat = formData.get('mainStat') as MainStatsType

        if (!piece || !mainStat) return
        updateRelics((current) => {
            const exists = current.relics.some((stat) => stat.piece === piece)
            return {
                ...current,
                relics: exists
                    ? current.relics.map((stat) => stat.piece === piece ? { piece, mainStat } : stat)
                    : [...current.relics, { piece, mainStat }],
            }
        })
    }

    const removeStat = (index: number, type: "main" | "sub") => {
        updateRelics((current) => ({
            ...current,
            ...(type === "main"
                ? { relics: current.relics.filter((_, idx) => idx !== index) }
                : { subStats: current.subStats.filter((_, idx) => idx !== index) }),
        }))
    }

    const handleAddSubStat = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        const stat = formData.get('stat') as SubStatsType
        const value = formData.get('value') as string
        if (!stat || !value) return
        if (subStat.length >= 24) {
            toast.error(t('alerts.tooManySubStats'))
            return
        }
        updateRelics((current) => ({
            ...current,
            subStats: [...current.subStats, { stat, value }],
        }))
    }

    return (
        <div className={cn("grid grid-cols-1 md:grid-cols-2 gap-4", className)}>
            {/* <header className="col-span-full">
                <h2 className="text-xl font-semibold text-primary">{t('relics.title')}</h2>
                <p className="text-sm text-muted-foreground">{t('relics.description')}</p>
            </header> */}

            <label className="col-span-full flex flex-col md:flex-row md:items-center gap-1 md:gap-4">
                <span className="text-sm whitespace-nowrap">{t('relics.set')}</span>
                <Input name="set" value={setName} onChange={(e) => setSetName(e.target.value)} placeholder={t('relics.set')} />
            </label>

            {/*Main stats*/}
            <section>
                <h3 className="text-lg font-semibold">{t('relics.mainStats')}</h3>
                <form onSubmit={handleAddRelic} className="flex flex-col sm:flex-row md:items-center gap-2 md:gap-4 mb-4">
                    {/* Piece selection */}
                    <Select name="piece" value={relicOpt} onValueChange={(v) => {
                        setRelicOpt(v)
                        setMainStatOpt(v === "head" ? "hpFlat" : v === "hand" ? "atkFlat" : "")
                    }}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder={t('placeholders.piece')} />
                        </SelectTrigger>
                        <SelectContent>
                            {relicPieces.map((relic) => (
                                <SelectItem key={relic} value={relic}>{t(`relics.${relic}`)}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {/* Main stat selection */}
                    <Select name="mainStat" value={mainStatOpt} onValueChange={(v) => setMainStatOpt(v)} >
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder={t('placeholders.stat')} />
                        </SelectTrigger>
                        <SelectContent>
                            {
                                relicOpt ?
                                    mainStatsByType[relicOpt as keyof typeof mainStatsByType].map((stat: string) => (
                                        <SelectItem key={stat} value={stat}>{t(`buffs.types.${stat}`, { ns: "stats" })}</SelectItem>
                                    )) : null
                            }
                        </SelectContent>
                    </Select>
                    <Button type="submit"><PlusIcon /></Button>
                </form>

                <div className="grid md:grid-cols-2 gap-4 md:px-4">
                    {mainStats.map((stat, index) => (
                        <div key={index} className="p-2 border rounded flex items-center justify-between gap-2">
                            <p className="text-sm whitespace-nowrap">{t(`relics.${stat.piece}`)}: {t(`buffs.types.${stat.mainStat}`, { ns: "stats" })} = {valueByMainStat[stat.mainStat as keyof typeof valueByMainStat]}</p>
                            <Button size="icon" variant="destructive" className="h-6 w-6" onClick={() => removeStat(index, "main")}>
                                <XIcon />
                            </Button>
                        </div>
                    ))}
                </div>
            </section>

            {/*Sub Stats*/}
            <section>
                <h3 className="text-lg font-semibold">{t('relics.subStats')}</h3>
                <form onSubmit={handleAddSubStat} className="flex flex-col sm:flex-row md:items-center gap-2 md:gap-4 mb-4" >
                    <Select name="stat">
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder={t('placeholders.stat')} />
                        </SelectTrigger>
                        <SelectContent>
                            {subStats.map((stat) => (
                                <SelectItem key={stat} value={stat}>{t(`buffs.types.${stat}`, { ns: "stats" })}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Input type="number" name="value" min={0} placeholder="Valor" step="any" inputMode="decimal" />
                    <Button type="submit"><PlusIcon /></Button>
                </form>

                <div className={`grid grid-cols-2 gap-4 max-h-55 md:px-4 overflow-auto`}>
                    {subStat.map((stat, index) => (
                        <div key={index} className="p-2 h-fit border rounded flex items-center justify-between gap-2">
                            <p className="text-sm whitespace-nowrap">{stat.stat}: {stat.value}</p>
                            <Button size="icon" variant="destructive" className="h-6 w-6" onClick={() => removeStat(index, "sub")}>
                                <XIcon />
                            </Button>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    )
}
