import { useMemo, useState } from "react"
import { useNavigate } from "react-router"
import {
    MagnifyingGlassIcon,
    PencilSimpleIcon,
    TrashIcon,
    UsersThreeIcon,
} from "@phosphor-icons/react"
import { useTranslation } from "react-i18next"
import { useTeam } from "@/contexts/teamContext"
import type { StoredTeam } from "@/lib/indexedDB"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import uhEtoBleh from '@/assets/uh_eto_bleh.webp'

export default function SavedTeamsPage() {
    const { teams, savedCharacters, buildsById, loadTeam, deleteTeam, isLoading, error } = useTeam()
    const { t } = useTranslation("dataBank")
    const navigate = useNavigate()
    const [nameSearch, setNameSearch] = useState("")
    const [memberFilter, setMemberFilter] = useState("all")
    const [teamToDelete, setTeamToDelete] = useState<StoredTeam | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const characters = useMemo(
        () => [...savedCharacters].sort((a, b) => a.name.localeCompare(b.name)),
        [savedCharacters]
    )
    const filteredTeams = useMemo(() => {
        const normalizedSearch = nameSearch.trim().toLocaleLowerCase()
        const selectedCharacterId = memberFilter === "all" ? null : Number(memberFilter)

        return teams.filter((team) =>
            team.name.toLocaleLowerCase().includes(normalizedSearch)
            && (selectedCharacterId === null || team.characters.includes(selectedCharacterId))
        )
    }, [teams, nameSearch, memberFilter])

    const handleEdit = (team: StoredTeam) => {
        const { loaded, omitted } = loadTeam(team)
        if (loaded === 0) {
            toast.error(t("dataBank.teamHasNoAvailableCharacters"))
            return
        }

        if (omitted > 0) {
            toast.warning(t("dataBank.teamLoadedWithOmissions", { count: omitted }))
        } else {
            toast.success(t("dataBank.teamLoaded", { name: team.name }))
        }
        navigate("/teams")
    }

    const handleDelete = async () => {
        if (!teamToDelete) return

        setIsDeleting(true)
        const deleted = await deleteTeam(teamToDelete.id)
        setIsDeleting(false)

        if (deleted) {
            toast.success(t("dataBank.teamDeleted", { name: teamToDelete.name }))
            setTeamToDelete(null)
        } else {
            toast.error(t("dataBank.teamDeleteFailed", { name: teamToDelete.name }))
        }
    }

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:px-8">
            <header className="flex flex-wrap items-center justify-between gap-4 border bg-muted/40 p-4">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-2xl">
                        <UsersThreeIcon className="shrink-0 text-primary" aria-hidden="true" />
                        <h2 className="font-semibold">{t("dataBank.savedTeamsTitle")}</h2>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {t("dataBank.savedTeamsDescription")}
                    </p>
                </div>
                <Button type="button" className="w-full sm:w-auto" onClick={() => navigate("/teams")}>
                    {t("dataBank.createTeam")}
                </Button>
            </header>

            {error ? (
                <div className="border border-destructive/50 bg-destructive/5 p-6 text-center">
                    <p className="font-medium text-destructive">{t("dataBank.teamsLoadError")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{error}</p>
                </div>
            ) : isLoading ? (
                <div className="border border-dashed p-10 text-center">
                    <p className="text-sm text-muted-foreground">{t("dataBank.loadingTeams")}</p>
                </div>
            ) : teams.length === 0 ? (
                <section className="border border-dashed p-10 text-center">
                    <img src={uhEtoBleh} alt="uh Eto Bleh" className="mx-auto mb-3 w-52" />
                    <h2 className="font-semibold">{t("dataBank.noSavedTeams")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {t("dataBank.noSavedTeamsDescription")}
                    </p>
                    <Button type="button" className="mt-4" onClick={() => navigate("/teams")}>
                        {t("dataBank.createTeam")}
                    </Button>
                </section>
            ) : (
                <>
                    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="relative">
                            <MagnifyingGlassIcon
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                type="search"
                                name="search_team"
                                placeholder={t("dataBank.searchTeams")}
                                aria-label={t("dataBank.searchTeams")}
                                autoComplete="off"
                                value={nameSearch}
                                onChange={(event) => setNameSearch(event.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <div className="flex min-w-0 items-center gap-2">
                            <label htmlFor="team-member-filter" className="shrink-0 text-sm text-muted-foreground">
                                {t("dataBank.filterTeamsByMember")}
                            </label>
                            <Select value={memberFilter} onValueChange={setMemberFilter}>
                                <SelectTrigger id="team-member-filter" className="min-w-0 flex-1">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t("dataBank.allTeamMembers")}</SelectItem>
                                    {characters.map((character) => (
                                        <SelectItem key={character.id} value={String(character.id)}>
                                            {character.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </section>

                    {filteredTeams.length === 0 ? (
                        <div className="border border-dashed p-10 text-center">
                            <h2 className="font-semibold">{t("dataBank.noTeamsFound")}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t("dataBank.noTeamsFoundDescription")}
                            </p>
                        </div>
                    ) : (
                        <section
                            aria-label={t("dataBank.savedTeamsTitle")}
                            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                        >
                            {filteredTeams.map((team) => {
                                const members = team.characters.map((id) =>
                                    buildsById.get(id)?.name ?? t("dataBank.unavailableTeamMember")
                                )

                                return (
                                    <article key={team.id} className="flex min-w-0 flex-col gap-4 border bg-card p-4">
                                        <div className="min-w-0">
                                            <h3 className="wrap-break-word text-lg font-semibold">{team.name}</h3>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {t("dataBank.teamMemberCount", { count: team.characters.length })}
                                            </p>
                                        </div>
                                        <ul className="flex flex-wrap gap-2" aria-label={t("dataBank.teamMembers")}>
                                            {members.map((member, index) => (
                                                <li
                                                    key={`${team.id}-${team.characters[index]}-${index}`}
                                                    className="max-w-full wrap-break-word border bg-muted/40 px-2 py-1 text-sm"
                                                >
                                                    {member}
                                                </li>
                                            ))}
                                        </ul>
                                        <div className="mt-auto flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                className="w-full sm:w-auto"
                                                onClick={() => setTeamToDelete(team)}
                                                aria-label={t("dataBank.deleteTeam", { name: team.name })}
                                            >
                                                <TrashIcon aria-hidden="true" />
                                                {t("dataBank.delete")}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="w-full sm:w-auto"
                                                onClick={() => handleEdit(team)}
                                                aria-label={t("dataBank.editTeam", { name: team.name })}
                                            >
                                                <PencilSimpleIcon aria-hidden="true" />
                                                {t("dataBank.edit")}
                                            </Button>
                                        </div>
                                    </article>
                                )
                            })}
                        </section>
                    )}
                </>
            )}

            <Dialog
                open={teamToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) setTeamToDelete(null)
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("dataBank.confirmDeleteTeamTitle")}</DialogTitle>
                        <DialogDescription>
                            {t("dataBank.confirmDeleteTeamDescription", { name: teamToDelete?.name })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setTeamToDelete(null)}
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
