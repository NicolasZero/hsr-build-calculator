import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { FolderUserIcon, MagnifyingGlassIcon, ImageSquareIcon, GridFourIcon, GridNineIcon, ListBulletsIcon } from "@phosphor-icons/react"
import { useCharacter, useTeam } from "@/contexts/teamContext"
import type { SavedCharacterBuild } from "@/lib/indexedDB"
// import { formatDateTime } from "@/lib/characterBuild"
import { Button } from "@/components/ui/button"
import CharacterCard from "@/components/characters/characterCard"
import { Input } from "@/components/ui/input"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import uhEtoBleh from '@/assets/uh_eto_bleh.webp'

const PAGE_SIZE = 24
const VIEW_MODE_STORAGE_KEY = "saved-characters-view-mode"
type CharacterViewMode = "large" | "medium" | "small" | "list"
const viewModeOptions: CharacterViewMode[] = ["large", "medium", "small", "list"]

export default function SavedCharactersPage() {
    const { savedCharacters } = useTeam()
    const { loadCharacter, deleteCharacter, characterId, isLoading, error } = useCharacter()
    const { t } = useTranslation("dataBank")
    const navigate = useNavigate()
    const [searchTerm, setSearchTerm] = useState("")
    const [viewMode, setViewMode] = useState<CharacterViewMode>(() => {
        const savedViewMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY)
        return viewModeOptions.find((mode) => mode === savedViewMode) ?? "large"
    })
    const [pagination, setPagination] = useState({ searchTerm: "", visibleCount: PAGE_SIZE })
    // const [characterToView, setCharacterToView] = useState<SavedCharacterBuild | null>(null)
    const [characterToDelete, setCharacterToDelete] = useState<SavedCharacterBuild | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const loadMoreRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode)
    }, [viewMode])

    const filteredCharacters = useMemo(() => {
        const normalizedSearch = searchTerm.trim().toLocaleLowerCase()
        if (!normalizedSearch) return savedCharacters

        return savedCharacters.filter((character) =>
            character.name.toLocaleLowerCase().includes(normalizedSearch)
        )
    }, [savedCharacters, searchTerm])
    const visibleCount = pagination.searchTerm === searchTerm ? pagination.visibleCount : PAGE_SIZE
    const visibleCharacters = filteredCharacters.slice(0, visibleCount)
    const hasMoreCharacters = visibleCharacters.length < filteredCharacters.length

    useEffect(() => {
        const target = loadMoreRef.current
        if (!target || !hasMoreCharacters) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setPagination((current) => ({
                        searchTerm,
                        visibleCount: Math.min(
                            (current.searchTerm === searchTerm ? current.visibleCount : PAGE_SIZE) + PAGE_SIZE,
                            filteredCharacters.length
                        ),
                    }))
                }
            },
            { rootMargin: "200px" }
        )
        observer.observe(target)

        return () => observer.disconnect()
    }, [filteredCharacters.length, hasMoreCharacters, searchTerm, visibleCount])

    const handleEdit = async (character: SavedCharacterBuild) => {
        if (character.id === undefined) return

        const loaded = await loadCharacter(character.id)
        if (loaded) {
            navigate("/create/charaters")
        } else {
            toast.error(t("dataBank.characterLoadFailed", { name: character.name }))
        }
    }

    const handleDelete = async () => {
        if (characterToDelete?.id === undefined) return

        setIsDeleting(true)
        const deleted = await deleteCharacter(characterToDelete.id)
        setIsDeleting(false)

        if (deleted) {
            setCharacterToDelete(null)
        } else {
            toast.error(t("dataBank.characterDeleteFailed", { name: characterToDelete.name }))
        }
    }

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:px-8">
            <header className="flex flex-wrap justify-between items-center border bg-muted/40 p-4">
                <div>
                    <div className="flex items-center gap-2 text-2xl">
                        <FolderUserIcon className="text-primary" />
                        <h2 className=" font-semibold">{t("dataBank.savedCharactersTitle")}</h2>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {t("dataBank.savedCharactersDescription")}
                    </p>
                </div>
                <Button type="button" onClick={() => navigate("/create/charaters")}>
                    + {t("dataBank.registerCharacter")}
                </Button>
            </header>

            {error ? (
                <div className="border border-destructive/50 bg-destructive/5 p-6 text-center">
                    <p className="font-medium text-destructive">{t("dataBank.charactersLoadError")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{error}</p>
                </div>
            ) : isLoading ? (
                <div className="border border-dashed p-10 text-center">
                    <p className="text-sm text-muted-foreground">{t("dataBank.loadingCharacters")}</p>
                </div>
            ) : savedCharacters.length === 0 ? (
                <section className="border border-dashed p-10 text-center">
                    <img src={uhEtoBleh} alt="uh Eto Bleh" className="mx-auto mb-3 w-52" />
                    <h2 className="font-semibold">{t("dataBank.noSavedCharacters")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {t("dataBank.noSavedCharactersDescription")}
                    </p>
                    <Button type="button" className="mt-4" onClick={() => navigate("/create/charaters")}>
                        {t("dataBank.goToCharacterRegistration")}
                    </Button>
                </section>
            ) : (
                <>
                    {/* Barra de busqueda {/*  */}
                    <section className="relative">
                        <MagnifyingGlassIcon
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            type="search"
                            name="search_character"
                            placeholder={t("dataBank.searchCharacters")}
                            aria-label={t("dataBank.searchCharactersAriaLabel")}
                            autoComplete="off"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            className="pl-9"
                        />
                    </section>

                    {/* Botones para cambiar la visualizacion */}
                    <section className="flex flex-wrap gap-2" role="group" aria-label={t("dataBank.viewModeLabel")}>
                        {viewModeOptions.map((mode) => (
                            <Button
                                key={mode}
                                type="button"
                                size="icon-lg"
                                variant={viewMode === mode ? "default" : "outline"}
                                aria-pressed={viewMode === mode}
                                aria-label={t(`dataBank.viewMode${mode[0].toUpperCase()}${mode.slice(1)}`)}
                                onClick={() => setViewMode(mode)}
                            >
                                {mode == "large" ? <ImageSquareIcon /> : mode == "medium" ? <GridFourIcon /> : mode == "small" ? <GridNineIcon /> : <ListBulletsIcon />}
                            </Button>
                        ))}
                    </section>

                    {filteredCharacters.length === 0 ? (
                        <div className="border border-dashed p-10 text-center">
                            <img src={uhEtoBleh} alt="uh Eto Bleh" className="mx-auto mb-3 w-52" />
                            <h2 className="font-semibold">{t("dataBank.noCharactersFound")}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t("dataBank.noCharactersFoundDescription", { name: searchTerm.trim() })}
                            </p>
                        </div>
                    ) : (
                        <>
                            {viewMode === "list" ? (
                                <div className="overflow-x-auto border">
                                    <table aria-label={t("dataBank.savedCharactersTitle")} className="w-full text-left text-sm">
                                        <thead className="bg-muted/40">
                                            <tr className="border-b">
                                                <th scope="col" className="px-4 py-3 font-medium">{t("dataBank.name")}</th>
                                                <th scope="col" className="px-4 py-3 font-medium">{t("dataBank.details")}</th>
                                                <th scope="col" className="px-4 py-3 text-right font-medium">{t("dataBank.options")}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {visibleCharacters.map((character) => (
                                                <CharacterCard
                                                    key={character.id ?? character.name}
                                                    character={character}
                                                    isCurrent={character.id === characterId}
                                                    viewMode={viewMode}
                                                    // formatRegistrationDate={formatDateTime}
                                                    onEdit={(selected) => void handleEdit(selected)}
                                                    onDelete={setCharacterToDelete}
                                                />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <section
                                    aria-label={t("dataBank.savedCharactersTitle")}
                                    className={
                                        viewMode === "large"
                                            ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                                            : viewMode === "medium"
                                                ? "grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"
                                                : "grid grid-cols-3 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
                                    }
                                >
                                    {visibleCharacters.map((character) => (
                                        <CharacterCard
                                            key={character.id ?? character.name}
                                            character={character}
                                            isCurrent={character.id === characterId}
                                            viewMode={viewMode}
                                            // formatRegistrationDate={formatDateTime}
                                            onEdit={(selected) => void handleEdit(selected)}
                                            onDelete={setCharacterToDelete}
                                        />
                                    ))}
                                </section>
                            )}
                            <div ref={loadMoreRef} className="py-2 text-center text-sm text-muted-foreground" aria-live="polite">
                                {hasMoreCharacters
                                    ? t("dataBank.showingCharacters", { visible: visibleCharacters.length, total: filteredCharacters.length })
                                    : t("dataBank.foundCharacters", { count: filteredCharacters.length })}
                            </div>
                        </>
                    )}
                </>
            )}

            <Dialog
                open={characterToDelete !== null}
                onOpenChange={(open) => { if (!open && !isDeleting) setCharacterToDelete(null) }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("dataBank.confirmDeleteCharacterTitle")}</DialogTitle>
                        <DialogDescription>
                            {t("dataBank.confirmDeleteCharacterDescription", { name: characterToDelete?.name })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCharacterToDelete(null)}
                            disabled={isDeleting}
                        >
                            {t("dataBank.cancel")}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleDelete()}
                            disabled={isDeleting}
                        >
                            {isDeleting ? t("dataBank.deleting") : t("dataBank.delete")}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    )
}
