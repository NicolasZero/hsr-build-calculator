import { lazy, Suspense, useState } from 'react'
import { useCharacter, useTeam } from '@/contexts/teamContext'
import { validation } from '@/utils/validation'
import { FolderOpenIcon, PlusIcon, FloppyDiskIcon, PencilIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next';
import { toast } from "sonner"
import BaseData from '@/components/characterBuilder/baseData'
import RelicSelector from '@/components/characterBuilder/relicSelector'
import BuffsSelector from '@/components/general/buffsSelector'
import TeamCharacterModal from '@/components/myTeam/teamCharacterModal'

const TotalStats = lazy(() => import('@/components/characterBuilder/characterStats'))

export default function TeamBuilderPage() {
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [isCharacterModalOpen, setIsCharacterModalOpen] = useState(false)
    const { t } = useTranslation('builder');

    const {
        character,
        characterId,
        loadCharacter,
        saveCharacter,
        resetCharacter,
        isDirty,
    } = useCharacter()
    const { savedCharacters } = useTeam()

    type SaveType = 'Updated' | 'SavedNew' | 'Saved'

    const handleSave = async (saveType: SaveType = 'Updated') => {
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
                    >
                        <FolderOpenIcon size={18} />
                        <span>{t('buttons.registered')}</span>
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

            {/* Formulario principal */}
            <BaseData />

            <RelicSelector className='bg-muted/40 px-4 py-2 border' />

            <BuffsSelector className='bg-muted/40 px-4 py-2 border' />

            <Suspense fallback={<div>Cargando gráfico...</div>}>
                <TotalStats className="bg-muted/40 px-4 py-2 border" />
            </Suspense>

            <TeamCharacterModal
                open={isCharacterModalOpen}
                onOpenChange={setIsCharacterModalOpen}
                characters={savedCharacters}
                onSelect={(savedCharacter) => void handleLoadCharacter(savedCharacter.id, savedCharacter.name)}
                description="Elige un personaje guardado para cargarlo y editarlo."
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