import { useState } from "react"
import { CheckIcon, MinusIcon, PlusIcon, UsersThreeIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import type { StoredCharacterBuild, StoredTeam } from "@/lib/indexedDB"
import type { TeamCharacterIds } from "@/contexts/teamContext"
import type { CombatEnemy } from "@/utils/combatSimulator"
import { MAX_COMBAT_ENEMIES } from "@/utils/combatSimulator"
import { useTranslation } from "react-i18next"

interface CombatSetupProps {
    characters: StoredCharacterBuild[]
    teams: StoredTeam[]
    buildsById: Map<number, StoredCharacterBuild>
    characterIds: TeamCharacterIds
    enemies: CombatEnemy[]
    onSetTeamSlot: (slot: number, characterId: number | null) => void
    onLoadTeam: (team: StoredTeam) => void
    onAddEnemy: () => void
    onEditEnemy: (enemy: CombatEnemy) => void
    onRemoveEnemy: (id: string) => void
    onStart: () => void
}

function CharacterPortrait({ build, className = "" }: { build?: StoredCharacterBuild; className?: string }) {
    const imageUrl = useBlobUrl(build?.character.image)

    return imageUrl ? (
        <img src={imageUrl} alt={build?.name ?? ""} className={`object-cover ${className}`} />
    ) : (
        <div className={`grid place-items-center bg-muted text-xs text-muted-foreground ${className}`}>
            <UsersThreeIcon size={20} />
        </div>
    )
}

export function CombatSetup({
    characters,
    teams,
    buildsById,
    characterIds,
    enemies,
    onSetTeamSlot,
    onLoadTeam,
    onAddEnemy,
    onEditEnemy,
    onRemoveEnemy,
    onStart,
}: CombatSetupProps) {
    const { t } = useTranslation()
    const [selectorMode, setSelectorMode] = useState<"characters" | "teams">("characters")
    const selectedIds = characterIds.filter((id): id is number => id !== null)
    const hasPartyMember = selectedIds.length > 0

    const toggleCharacter = (id: number) => {
        const selectedSlot = characterIds.findIndex((characterId) => characterId === id)
        if (selectedSlot >= 0) {
            onSetTeamSlot(selectedSlot, null)
            return
        }

        const emptySlot = characterIds.findIndex((characterId) => characterId === null)
        if (emptySlot >= 0) onSetTeamSlot(emptySlot, id)
    }

    const teamMatchesSelection = (team: StoredTeam) => {
        const teamIds = team.characters.filter((id) => buildsById.has(id)).slice(0, 4)
        return teamIds.length === selectedIds.length
            && teamIds.every((id, index) => id === selectedIds[index])
    }

    return (
        <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-7xl flex-col gap-5 p-4 md:px-8">
            <header>
                <h1 className="text-2xl font-semibold">{t("combat.setupTitle")}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{t("combat.setupDescription")}</p>
            </header>

            <div className="grid gap-4 lg:grid-cols-2">
                <section className="flex min-h-[22rem] max-h-[60vh] flex-col rounded-xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="font-semibold">{t("combat.teamSelector")}</h2>
                            <p className="text-xs text-muted-foreground">{t("combat.teamSelectorDescription")}</p>
                        </div>
                        <div className="flex rounded-lg border border-border bg-background p-1" role="group" aria-label={t("combat.teamSelector")}>
                            <Button
                                type="button"
                                size="sm"
                                variant={selectorMode === "characters" ? "default" : "ghost"}
                                aria-pressed={selectorMode === "characters"}
                                onClick={() => setSelectorMode("characters")}
                            >
                                {t("combat.savedCharacters")}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={selectorMode === "teams" ? "default" : "ghost"}
                                aria-pressed={selectorMode === "teams"}
                                onClick={() => setSelectorMode("teams")}
                            >
                                {t("combat.savedTeams")}
                            </Button>
                        </div>
                    </div>

                    <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
                        {selectorMode === "characters" ? (
                            characters.length === 0 ? (
                                <p className="py-12 text-center text-sm text-muted-foreground">{t("combat.noSavedCharacters")}</p>
                            ) : (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                                    {characters.map((build) => {
                                        const selected = characterIds.includes(build.id)
                                        const full = !selected && !characterIds.includes(null)
                                        return (
                                            <button
                                                key={build.id}
                                                type="button"
                                                className={`overflow-hidden rounded-lg border text-left transition-colors ${selected ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/60"} disabled:cursor-not-allowed disabled:opacity-50`}
                                                aria-pressed={selected}
                                                disabled={full}
                                                onClick={() => toggleCharacter(build.id)}
                                            >
                                                <span className="relative block aspect-square">
                                                    <CharacterPortrait build={build} className="size-full" />
                                                    {selected && (
                                                        <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                                                            <CheckIcon size={15} weight="bold" />
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="block truncate px-2 py-2 text-xs font-medium">{build.name}</span>
                                            </button>
                                        )
                                    })}
                                </div>
                            )
                        ) : teams.length === 0 ? (
                            <p className="py-12 text-center text-sm text-muted-foreground">{t("combat.noSavedTeams")}</p>
                        ) : (
                            <div className="space-y-2">
                                {teams.map((team) => {
                                    const members = team.characters.flatMap((id) => {
                                        const build = buildsById.get(id)
                                        return build ? [build] : []
                                    }).slice(0, 4)
                                    const selected = teamMatchesSelection(team)
                                    return (
                                        <button
                                            key={team.id}
                                            type="button"
                                            className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/60"}`}
                                            aria-pressed={selected}
                                            onClick={() => onLoadTeam(team)}
                                        >
                                            <span className="flex -space-x-2">
                                                {members.map((build) => (
                                                    <CharacterPortrait key={build.id} build={build} className="size-10 rounded-full border-2 border-card" />
                                                ))}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium">{team.name}</span>
                                                <span className="block text-xs text-muted-foreground">{t("combat.teamMemberCount", { count: members.length })}</span>
                                            </span>
                                            {selected && <CheckIcon className="shrink-0 text-primary" size={18} weight="bold" />}
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                </section>

                <section className="flex min-h-[22rem] max-h-[60vh] flex-col rounded-xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="font-semibold">{t("combat.enemySetup")}</h2>
                            <p className="text-xs text-muted-foreground">{t("combat.enemySetupDescription")}</p>
                        </div>
                        <Button type="button" size="sm" variant="outline" onClick={onAddEnemy} disabled={enemies.length >= MAX_COMBAT_ENEMIES}>
                            <PlusIcon size={15} /> {t("combat.addEnemy")}
                        </Button>
                    </div>
                    <div className="mt-4 space-y-2 overflow-y-auto">
                        {enemies.map((enemy) => (
                            <article key={enemy.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-3">
                                <div className="min-w-0 flex-1">
                                    <h3 className="truncate text-sm font-medium">{enemy.data.name || t("combat.enemy")}</h3>
                                    <p className="text-xs text-muted-foreground">
                                        {t("combat.hp")} {enemy.data.hp ?? enemy.data.maxHP} / {enemy.data.maxHP}
                                        {" · "}{enemy.data.speed} SPD
                                        {" · "}{t("combat.toughness")} {enemy.data.toughness ?? enemy.data.maxToughness} / {enemy.data.maxToughness}
                                    </p>
                                    <p className="mt-1 truncate text-xs text-muted-foreground">
                                        {(enemy.data.weaknesses ?? [enemy.data.weakness]).map((element) => t(`combat.${element}`)).join(", ")}
                                    </p>
                                </div>
                                <div className="flex shrink-0 gap-1">
                                    <Button type="button" size="sm" variant="outline" onClick={() => onEditEnemy(enemy)}>{t("combat.edit")}</Button>
                                    <Button
                                        type="button"
                                        size="icon-sm"
                                        variant="ghost"
                                        aria-label={t("combat.deleteEnemy", { name: enemy.data.name })}
                                        title={t("combat.deleteEnemy", { name: enemy.data.name })}
                                        disabled={enemies.length <= 1}
                                        onClick={() => onRemoveEnemy(enemy.id)}
                                    >
                                        <MinusIcon size={15} />
                                    </Button>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            </div>

            <section className="rounded-xl border border-border bg-card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="font-semibold">{t("combat.teamSlots")}</h2>
                        <p className="text-xs text-muted-foreground">{t("combat.teamSlotsDescription")}</p>
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">{selectedIds.length} / 4</span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {Array.from({ length: 4 }, (_, slot) => {
                        const id = characterIds[slot]
                        const build = id === null ? undefined : buildsById.get(id)
                        return (
                            <div key={slot} className="flex min-w-0 items-center gap-3 rounded-lg border border-border p-2">
                                {build ? (
                                    <CharacterPortrait build={build} className="size-12 shrink-0 rounded-md" />
                                ) : (
                                    <div className="grid size-12 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                                        <PlusIcon size={18} />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="text-[10px] uppercase text-muted-foreground">{t("combat.teamSlot", { number: slot + 1 })}</p>
                                    <p className="truncate text-xs font-medium">{build?.name ?? t("combat.emptySlot")}</p>
                                </div>
                                {build && (
                                    <Button
                                        type="button"
                                        size="icon-sm"
                                        variant="ghost"
                                        aria-label={t("combat.removeTeamMember", { name: build.name })}
                                        onClick={() => onSetTeamSlot(slot, null)}
                                    >
                                        <MinusIcon size={15} />
                                    </Button>
                                )}
                            </div>
                        )
                    })}
                </div>
            </section>

            <div className="flex justify-end">
                <Button type="button" size="lg" onClick={onStart} disabled={!hasPartyMember || enemies.length === 0}>
                    {t("combat.startCombat")}
                </Button>
            </div>
        </main>
    )
}
