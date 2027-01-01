import { PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react"
import type { SavedCharacterBuild } from "@/lib/indexedDB"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import CharacterImage from "@/components/characters/characterImage"
import { useTranslation } from "react-i18next"
import { ElementsIcon } from "@/utils/elementsIcon"

interface CharacterCardProps {
    character: SavedCharacterBuild
    isCurrent: boolean
    viewMode: "large" | "medium" | "small" | "list"
    // formatRegistrationDate: (timestamp?: number) => string
    onEdit: (character: SavedCharacterBuild) => void
    onDelete: (character: SavedCharacterBuild) => void
}

export default function CharacterCard({
    character,
    isCurrent,
    viewMode,
    // formatRegistrationDate,
    onEdit,
    onDelete,
}: CharacterCardProps) {
    const isList = viewMode === "list"
    const { t } = useTranslation('stats');
    const { t: tDataBank } = useTranslation("dataBank")

    if (isList) {
        return (
            <tr className="border-b last:border-b-0">
                <th scope="row" className="px-4 py-3 font-medium">
                    <span className="me-2">{character.name}</span>
                    {isCurrent && (
                        <span className="inline-flex text-nowrap items-center gap-1.5 px-2.5 py-1.5 w-fit text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-in fade-in duration-200 rounded-full">
                            <span className="w-2 h-2 bg-amber-500 animate-pulse rounded-full" />
                            {tDataBank("dataBank.characterEditing")}
                        </span>
                    )}
                </th>
                <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">{tDataBank("dataBank.characterLevelAbbreviation")} {character.character?.lvl}</span>
                        <ElementsIcon element={character.character.element} />
                    </div>
                </td>
                <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onEdit(character)}
                            aria-label={tDataBank("dataBank.editCharacter", { name: character.name })}
                            disabled={character.id === undefined}
                        >
                            <PencilSimpleIcon />
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => onDelete(character)}
                            aria-label={tDataBank("dataBank.deleteCharacter", { name: character.name })}
                            disabled={character.id === undefined}
                        >
                            <TrashIcon />
                        </Button>
                    </div>
                </td>
            </tr>
        )
    }

    return (
        <Card className={viewMode === "small" ? "p-0 gap-0 h-fit" : " h-fit"}>
            <CharacterImage
                image={character.character?.image}
                name={character.name}
                className={`w-full object-cover ${viewMode === "large" ? "aspect-4/3" : "aspect-square"}`}
            />

            {(viewMode == "large" || viewMode == "medium") && (
                <CardHeader className="max-sm:px-1">
                    <CardTitle className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-1">
                            <ElementsIcon element={character.character.element} />
                            <span className="truncate">{character.name}</span>
                        </div>

                        {isCurrent && (
                            <span className="inline-flex text-nowrap items-center gap-1.5 px-2.5 py-0.5 w-fit text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-in fade-in duration-200 rounded-full">
                                <span className="w-2 h-2 bg-amber-500 animate-pulse rounded-full" />
                                {tDataBank("dataBank.characterEditing")}
                            </span>
                        )}
                    </CardTitle>
                </CardHeader>
            )}
            {viewMode == "large" && (
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        {t(`path.${character.character.path}`)}
                    </p>
                </CardContent>
            )}
            <CardFooter className="flex flex-wrap justify-end gap-1 p-2">
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onEdit(character)}
                    aria-label={tDataBank("dataBank.editCharacter", { name: character.name })}
                    disabled={character.id === undefined}
                >
                    <PencilSimpleIcon />
                    {viewMode == "large" && tDataBank("dataBank.edit")}
                </Button>

                <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => onDelete(character)}
                    aria-label={tDataBank("dataBank.deleteCharacter", { name: character.name })}
                    disabled={character.id === undefined}
                >
                    <TrashIcon />
                    {viewMode == "large" && tDataBank("dataBank.delete")}
                </Button>
            </CardFooter>
        </Card>
    )
}