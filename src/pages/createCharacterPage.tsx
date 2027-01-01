import { lazy, Suspense, useState } from 'react'
import { useCharacter, useTeam } from '@/contexts/teamContext'
import { validation } from '@/utils/validation'
import { FolderOpenIcon, PlusIcon, FloppyDiskIcon, PencilIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next';
import { toast } from "sonner"
import BaseData from '@/components/characters/baseData'
import EquippedBuffsSection from '@/components/general/equippedBuffsSection'
import RelicSelector from '@/components/relic/relicSelector'
import BuffsSelector from '@/components/general/buffsSelector'
import CharacterPickerModal from '@/components/characters/CharacterPickerModal'
import RelicPickerModal from '@/components/relic/relicPickerModal'
import { getEquippedRelicSet } from '@/lib/relicBuild'
import { guardarConoLuz, guardarReliquia } from '@/lib/indexedDB'
import { createDefaultRelics } from '@/const/relicStats'
import { buffOrigin } from '@/const/buffType'
import { SkillKitEditor } from '@/components/characters/skillKitEditor'
import type { CharacterSkillKit } from '@/types/skillKit'
import { characterSkillKitSchema } from '@/schemas/skillKitSchema'
// import { MoreInfo } from "@/components/general/moreInfo"

const TotalStats = lazy(() => import('@/components/characters/characterStats'))

export default function TeamBuilderPage() {
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [isCharacterModalOpen, setIsCharacterModalOpen] = useState(false)
    const [activeTab, setActiveTab] = useState<'character' | 'skillKit'>('character')
    const { t } = useTranslation('builder');
    const { t: tCommon } = useTranslation();

    const {
        character,
        characterId,
        lightCones,
        savedRelicSets,
        editCharacter,
        setRelics,
        loadCharacter,
        saveCharacter,
        resetCharacter,
        refreshLightCones,
        refreshRelicSets,
        isDirty,
    } = useCharacter()
    const { savedCharacters } = useTeam()
    const equippedLightCone = lightCones.find((lightCone) => lightCone.id === character.lightConeId)
    const equippedRelicSet = getEquippedRelicSet(character, savedRelicSets)
    const [isRelicPickerOpen, setIsRelicPickerOpen] = useState(false)

    type SaveType = 'Updated' | 'SavedNew' | 'Saved'

    const handleSave = async (saveType: SaveType = 'Updated') => {
        if (character.skillKit) {
            const kitValidation = characterSkillKitSchema.safeParse(character.skillKit)
            if (!kitValidation.success) {
                toast.error(tCommon('skillKit.invalidKit'), {
                    description: kitValidation.error.issues.map((issue) => issue.message).join(', '),
                })
                return
            }
        }

        const { isValid, errors } = validation(character, t)

        if (!isValid) {
            toast.error(t('alerts.characterError'), {
                description: errors,
            })
            return
        }

        setIsSaving(true)

        try {
            const res = await saveCharacter(saveType === 'SavedNew')
            if (res.success) {
                toast.success(
                    t(`alerts.character${saveType}`, { name: character.name })
                )
            } else {
                toast.error(t('alerts.characterError'))
            }
        } catch {
            toast.error(t('alerts.characterError'))
        } finally {
            setIsSaving(false)
        }
    }

    const handleNewCharacter = () => {
        resetCharacter()
        setActiveTab('character')
        toast.success(t('alerts.characterReset'))
    }

    const handleLoadCharacter = async (id: number | undefined, name: string) => {
        if (id === undefined) return

        const loaded = await loadCharacter(id)
        if (loaded) {
            toast.success(`"${name}" está listo para editar.`)
        } else {
            toast.error(`No se pudo cargar "${name}" para editarlo.`)
        }
    }

    const handleToggleLightConeBuffStatus = async (buffId: string) => {
        if (!equippedLightCone) return

        try {
            await guardarConoLuz({
                ...equippedLightCone,
                buffs: equippedLightCone.buffs.map((buff) =>
                    buff.id === buffId ? { ...buff, status: !buff.status } : buff
                ),
            })
            await refreshLightCones()
        } catch (error) {
            console.error("No se pudo cambiar el estado del buff del cono:", error)
            toast.error("No se pudo cambiar el estado del buff.")
        }
    }

    const handleToggleRelicSetBuffStatus = async (buffId: string) => {
        if (!equippedRelicSet) return

        try {
            await guardarReliquia({
                ...equippedRelicSet,
                buffs: equippedRelicSet.buffs.map((buff) =>
                    buff.id === buffId ? { ...buff, status: !buff.status } : buff
                ),
            })
            await refreshRelicSets()
        } catch (error) {
            console.error("No se pudo cambiar el estado del buff del set:", error)
            toast.error("No se pudo cambiar el estado del buff.")
        }
    }

    return (
        <main className='flex flex-col gap-6 mt-4 px-4 md:px-8 max-w-7xl mx-auto w-full'>
            {/* Barra superior de gestión y carga de personajes */}
            <header className='flex flex-col sm:flex-row justify-between gap-4 p-4 bg-muted/40 border'>
                <div>
                    {isDirty && (
                        <span className="inline-flex text-nowrap items-center gap-1.5 px-2.5 py-0.5 w-fit text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-in fade-in duration-200 rounded-full">
                            <span className="w-2 h-2 bg-amber-500 animate-pulse rounded-full" />
                            {t('builder.unsavedChanges')}
                        </span>
                    )}
                    <div className="flex items-center gap-2 text-2xl" role='titulo'>
                        <PencilIcon className="text-primary" />
                        <h2 className=" font-semibold">{t('builder.title')}</h2>
                    </div>
                    <p className='text-sm text-muted-foreground' role='descripcion'>
                        {t('builder.description')}
                    </p>
                </div>

                <div className='flex justify-end items-center gap-2.5 flex-wrap' role='gestion-characters'>
                    <Button
                        type='button'
                        variant='outline'
                        onClick={() => setIsCharacterModalOpen(true)}
                        className='shadow-xs'
                        disabled={savedCharacters.length < 1}
                    >
                        <FolderOpenIcon size={18} />
                        <span>{t('buttons.load')}</span>
                        {savedCharacters.length > 0 && (
                            <span className='ml-1 px-1.5 py-0.2 text-[11px] font-semibold dark:bg-cyan-950 bg-purple-100 text-primary '>
                                {savedCharacters.length}
                            </span>
                        )}
                    </Button>

                    <Button
                        type='button'
                        variant='ghost'
                        onClick={handleNewCharacter}
                        className='text-muted-foreground hover:text-foreground'
                    >
                        <PlusIcon size={16} />
                        <span>{t('buttons.new')}</span>
                    </Button>
                </div>
            </header>

            <div className="flex flex-wrap gap-2 border-b pb-3" role="tablist" aria-label={t('builder.title')}>
                <Button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'character'}
                    variant={activeTab === 'character' ? 'default' : 'outline'}
                    onClick={() => setActiveTab('character')}
                >
                    {tCommon('skillKit.characterTab')}
                </Button>
                <Button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'skillKit'}
                    variant={activeTab === 'skillKit' ? 'default' : 'outline'}
                    onClick={() => setActiveTab('skillKit')}
                >
                    {tCommon('skillKit.title')}
                </Button>
            </div>

            {activeTab === 'character' ? (
                <>
                    <BaseData />

                    <section className='bg-muted/40 px-4 py-2 border'>
                        <div className="flex max-sm:flex-col mb-3 justify-between gap-3 items-center">
                            <div>
                                <h2 className="text-xl font-semibold text-primary">Equipamiento del personaje</h2>
                                <p className="text-sm text-muted-foreground">
                                    Equipa un set de artefactos que hayas guardado o crea uno nuevo para este personaje
                                </p>
                            </div>

                            <Button type="button" variant="outline" onClick={() => setIsRelicPickerOpen(true)}>
                                {equippedRelicSet ? "Cambiar set" : "Equipar set"}
                            </Button>
                        </div>
                        <RelicSelector />
                    </section>

                    <BuffsSelector
                        className='bg-muted/40 px-4 py-2 border'
                        allowedOrigins={buffOrigin.filter((origin) => origin !== "lightCone" && origin !== "setBonus")}
                    />

                    <EquippedBuffsSection
                        title="Buffs del cono de luz"
                        buffs={equippedLightCone?.buffs ?? []}
                        onToggleStatus={equippedLightCone ? (buffId) => void handleToggleLightConeBuffStatus(buffId) : undefined}
                        emptyMessage={equippedLightCone
                            ? `${equippedLightCone.name} no tiene buffs registrados.`
                            : "Equipa un cono de luz para ver sus buffs."}
                    />

                    <EquippedBuffsSection
                        title="Buffs de los artefactos"
                        buffs={equippedRelicSet?.buffs ?? []}
                        onToggleStatus={equippedRelicSet ? (buffId) => void handleToggleRelicSetBuffStatus(buffId) : undefined}
                        emptyMessage={equippedRelicSet
                            ? `${equippedRelicSet.name} no tiene buffs registrados.`
                            : character.relicSetId !== undefined
                                ? "El set equipado ya no está disponible."
                                : "Equipa un set de reliquias para ver sus buffs."}
                    />

                    <Suspense fallback={<div>Cargando gráfico...</div>}>
                        <TotalStats className="bg-muted/40 px-4 py-2 border" />
                    </Suspense>
                </>
            ) : (
                <SkillKitEditor
                    skillKit={character.skillKit}
                    onChange={(skillKit: CharacterSkillKit) => editCharacter({ name: 'skillKit', value: skillKit })}
                />
            )}

            <CharacterPickerModal
                open={isCharacterModalOpen}
                onOpenChange={setIsCharacterModalOpen}
                characters={savedCharacters}
                onSelect={(savedCharacter) => void handleLoadCharacter(savedCharacter.id, savedCharacter.name)}
                description="Elige un personaje guardado para cargarlo y editarlo."
            />

            <RelicPickerModal
                open={isRelicPickerOpen}
                onOpenChange={setIsRelicPickerOpen}
                relics={savedRelicSets}
                onSelect={(relicSet) => {
                    editCharacter({
                        name: "relicSetId",
                        value: relicSet?.id,
                    })
                    setRelics(relicSet
                        ? {
                            setName: relicSet.name,
                            relics: relicSet.mainStats.map((stat) => ({ ...stat })),
                            subStats: relicSet.subStats.map((stat) => ({ ...stat })),
                        }
                        : createDefaultRelics())
                }}
                title="Equipar set de reliquias"
                description="Elige un set guardado para aplicar sus stats y buffs a este personaje."
                emptyDescription="Registra un set de reliquias para poder equiparlo."
                includeEmptyOption
            />

            {/* Botones de acción inferior */}
            <section className='flex items-center justify-end gap-3 flex-wrap'>
                {characterId ? (
                    <>
                        <Button
                            type='button'
                            variant='outline'
                            disabled={isSaving}
                            onClick={() => handleSave('SavedNew')}
                            className='px-5'
                        >
                            <PlusIcon size={18} />
                            <span>{t('buttons.saveNew')}</span>
                        </Button>

                        <Button
                            type='button'
                            disabled={isSaving}
                            onClick={() => handleSave('Updated')}
                            className={`px-6 font-semibold shadow-md transition-all ${isDirty ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                        >
                            <FloppyDiskIcon size={18} />
                            <span>{isSaving ? t('buttons.saveLoading') : t('buttons.update')}</span>
                        </Button>
                    </>
                ) : (
                    <Button
                        type='button'
                        disabled={isSaving}
                        onClick={() => handleSave('Saved')}
                        className={`px-6 font-semibold shadow-md transition-all ${isDirty ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                    >
                        <FloppyDiskIcon size={18} />
                        <span>{isSaving ? t('buttons.saveLoading') : t('buttons.save')}</span>
                    </Button>
                )}
            </section>
        </main>
    )
}