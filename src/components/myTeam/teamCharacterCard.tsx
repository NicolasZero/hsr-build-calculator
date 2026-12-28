import type { SavedCharacterBuild } from "@/lib/indexedDB"
import { Button } from "@/components/ui/button"
import { TrashIcon, ArrowClockwiseIcon, PlusIcon } from "@phosphor-icons/react"
import CharacterPortrait from "@/components/general/characterPortrait"
import { ElementsIcon } from "@/utils/elementsIcon"

interface Props {
    selectedBuild: SavedCharacterBuild | null
    characterName: string
    isEditing: boolean
    id: number
    openCharacterModal: (id: number) => void
    removeCharacter: (id: number) => void
}

export default function TeamCharacterCard({
    selectedBuild,
    characterName,
    isEditing,
    id,
    openCharacterModal,
    removeCharacter,
}: Props) {

    return (
        <article className="flex items-center gap-3 border bg-background p-3">
            <CharacterPortrait className="w-[35%] h-37.5" build={selectedBuild} onClick={() => openCharacterModal(id)} />

            <section className="flex-1 h-full flex flex-col justify-between">
                {isEditing && (
                    <span className="inline-flex text-nowrap items-center gap-1.5 px-2.5 py-0.5 w-fit text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-in fade-in duration-200 rounded-full">
                            <span className="w-2 h-2 bg-amber-500 animate-pulse rounded-full" />
                        En edición
                    </span>
                )}
                <div className="mb-2 flex items-center gap-2">
                    { selectedBuild && <ElementsIcon element={selectedBuild?.character.element} />}
                    <p className="truncate text-xl font-medium">
                        {characterName ? `${characterName.length > 15 ? characterName.slice(0, 15) + "..." : characterName}` : "Personaje"}
                    </p>
                </div>
                {selectedBuild && (
                    <>
                        <p className="font-medium text-sm text-muted-foreground">Stats Bases:</p>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <p>HP: {selectedBuild.character.hp || "—"}</p>
                            <p>ATQ: {selectedBuild.character.atk || "—"}</p>
                            <p>DEF: {selectedBuild.character.def || "—"}</p>
                            <p>VEL: {selectedBuild.character.spd || "—"}</p>
                        </div>
                    </>
                )}

                <div className="flex gap-2 mt-1">
                    <Button type="button" title={selectedBuild ? "Cambiar": "Agregar"} onClick={() => openCharacterModal(id)}>

                        {selectedBuild ?
                        <ArrowClockwiseIcon /> : <PlusIcon/> }
                    </Button>

                    {selectedBuild && (
                        <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            onClick={() => removeCharacter(id)}
                            aria-label={`Quitar personaje ${id}`}
                            title="Quitar personaje"
                        >
                            <TrashIcon />
                        </Button>
                    )}
                </div>
            </section>
        </article>
    )
}