import { useState } from "react"
import { useCharacter } from "@/contexts/teamContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTranslation } from 'react-i18next';
import { ImageUploader } from '@/components/general/imageUploader';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ELEMENTS } from "@/const/element";
import { playablebPath } from "@/const/path";
import { MoreInfo } from "@/components/general/moreInfo"
import LightConePickerModal, { LightConeThumbnail } from "@/components/lightCone/lightConePickerModal"
import type { PlayablePath } from "@/schema/statsData"

export default function BaseStats() {
    const { character, editCharacter, lightCones } = useCharacter()
    const { t } = useTranslation(['builder', 'stats']);
    const equippedLightCone = lightCones.find((lightCone) => lightCone.id === character.lightConeId)
    const [isLightConePickerOpen, setIsLightConePickerOpen] = useState(false)

    const selectLightCone = (lightConeId: number | undefined) => {
        editCharacter({ name: "lightConeId", value: lightConeId })
    }

    return (
        <section className="bg-muted/40 px-4 pb-3 pt-2 border flex flex-col sm:flex-row gap-4">

            <div className='w-full max-w-sm '>
                <h2 className='font-semibold text-xl text-primary'>{t('baseStats.dataBasic')}</h2>

                <ImageUploader name='character_img' className="md:h-70" label={t('placeholders.uploadImg')} image={character.image} onChange={editCharacter} />

                <label className="text-sm block mt-2">{t('baseStats.nameCharacter')}
                    <Input
                        type="text"
                        name="name"
                        value={character.name}
                        onChange={(e) => editCharacter(e.target)}
                        placeholder={t('placeholders.name')}
                        autoComplete='off'
                    />
                </label>
            </div>

            <div className='w-full grid grid-cols-2 lg:grid-cols-3 gap-3 items-end'>
                <div className='col-span-full'>
                    <h2 className='font-semibold text-xl text-primary'>{t('baseStats.stats')}</h2>
                </div>

                <div className="text-sm col-span-full">
                    <span>{t('baseStats.lightCone')} 
                        {/* ({t('optional')}) */}
                        {/* <MoreInfo title="Nota" description="No necesitas crear un cono, puedes colocar las stats bases que tendría con el cono equipado" /> */}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        className="mt-1 h-auto min-h-9 w-full justify-start gap-3 whitespace-normal p-2 text-left"
                        onClick={() => {
                            setIsLightConePickerOpen(true)
                        }}
                    >
                        {equippedLightCone ? (
                            <>
                                <LightConeThumbnail lightCone={equippedLightCone} />
                                <span className="min-w-0 flex-1 truncate">{equippedLightCone.name}</span>
                            </>
                        ) : (
                            <span className="min-w-0 flex-1 text-muted-foreground">Sin cono de luz</span>
                        )}
                    </Button>
                </div>
                {character.lightConeId !== undefined && !equippedLightCone && (
                    <p className="text-xs col-span-full block text-destructive">
                        El cono equipado ya no está disponible. Selecciona otro cono o desequípalo.
                    </p>
                )}

                <label className="text-sm">{t('baseStats.element')}
                    <Select onValueChange={(value) => editCharacter({ name: 'element', value })} value={character.element || ''}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder={t('baseStats.element')} />
                        </SelectTrigger>
                        <SelectContent>
                            {ELEMENTS.map((element) => (
                                <SelectItem key={element} value={element}>
                                    {t(`elements.${element}`, { ns: 'stats' })}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </label>

                <label className="text-sm">{t('baseStats.path')}
                    <Select onValueChange={(value) => editCharacter({ name: 'path', value: value as PlayablePath })} value={character.path || ''}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder={t('baseStats.path')} />
                        </SelectTrigger>
                        <SelectContent>
                            {playablebPath.map((path) => (
                                <SelectItem key={path} value={path}>
                                    {t(`path.${path}`, { ns: 'stats' })}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </label>

                <label className="text-sm">{t('baseStats.hpBase')}
                    <div className="relative">
                        <Input name="hp" value={character.hp} type="number" placeholder={t('buffs.types.hpFlat', { ns: 'stats' })} min={0} onChange={(e) => editCharacter(e.target)} />
                        {equippedLightCone && (
                            <span className="absolute right-3 top-1.5 text-sm text-primary pointer-events-none">
                                +({equippedLightCone.hp || 0})
                            </span>
                        )}
                    </div>
                </label>

                <label className="text-sm">{t('baseStats.atkBase')}
                    <div className="relative">
                        <Input name="atk" value={character.atk} type="number" placeholder={t('buffs.types.atkFlat', { ns: 'stats' })} min={0} onChange={(e) => editCharacter(e.target)} />
                        {equippedLightCone && (
                            <span className="absolute right-3 top-1.5 text-sm text-primary pointer-events-none">
                                +({equippedLightCone.atk || 0})
                            </span>
                        )}
                    </div>
                </label>

                <label className="text-sm">{t('baseStats.defBase')}
                    <div className="relative">
                        <Input name="def" value={character.def} type="number" placeholder={t('buffs.types.defFlat', { ns: 'stats' })} min={0} onChange={(e) => editCharacter(e.target)} />
                        {equippedLightCone && (
                            <span className="absolute right-3 top-1.5 text-sm text-primary pointer-events-none">
                                +({equippedLightCone.def || 0})
                            </span>
                        )}
                    </div>
                </label>

                <label className="text-sm">{t('baseStats.spdBase')}
                    <div className="relative">
                        <Input name="spd" value={character.spd} type="number" placeholder={t('buffs.types.spdFlat', { ns: 'stats' })} min={0} onChange={(e) => editCharacter(e.target)} />
                        {equippedLightCone && (
                            <span className="absolute right-3 top-1.5 text-sm text-primary pointer-events-none">
                                +({equippedLightCone.spd || 0})
                            </span>
                        )}
                    </div>
                </label>

                <div>
                    <label htmlFor="maxEnergy" className="text-sm">{t('baseStats.maxEnergy')}</label>
                    <MoreInfo title="Nota" description="Para personajes que no usan energía colocar 0" />
                    <Input id="maxEnergy" name="maxEnergy" value={character.maxEnergy} type="number" placeholder={t('baseStats.maxEnergy')} min={0} onChange={(e) => editCharacter(e.target)} />
                </div>

                <label className="text-sm">
                    <span>{t(`baseStats.level`)}</span>
                    <Input name="lvl" value={character.lvl} type="number" placeholder={t(`baseStats.level`)} min={0} max={100} onChange={(e) => editCharacter(e.target)} />
                </label>
            </div>

            <LightConePickerModal
                open={isLightConePickerOpen}
                onOpenChange={setIsLightConePickerOpen}
                lightCones={lightCones}
                onSelect={(lightCone) => selectLightCone(lightCone?.id)}
                title="Seleccionar cono de luz"
                description="Elige un cono guardado para equipar en este personaje."
                includeEmptyOption
            />
        </section>
    )
}