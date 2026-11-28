import { useState } from "react"
import { CalculatorIcon, FolderOpenIcon, UserCircleIcon } from "@phosphor-icons/react"
import { LoadTeamModal } from "@/components/myTeam/loadTeamModal"
import TeamCharacterModal from "@/components/myTeam/teamCharacterModal"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTeam } from "@/contexts/teamContext"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import { getCharacterName } from "@/lib/characterBuild"
import { calculateTotalStats } from "@/utils/calculateTotalStats"
import type { SavedCharacterBuild, StoredTeam } from "@/lib/indexedDB"

const GAME_MODES = {
    moc: { label: "Salón olvidado (MoC)", firstCycleAV: 150, nextCycleAV: 100, maxCycles: 10 },
    pf: { label: "Pura Ficción (PF)", firstCycleAV: 150, nextCycleAV: 100, maxCycles: 4 },
    as: { label: "Arbitraje Atípico", firstCycleAV: 300, nextCycleAV: 100, maxCycles: 6 },
    apoc: { label: "Espejismo Apocalíptico", firstCycleAV: 2000, nextCycleAV: 0, maxCycles: 1 },
} as const

type GameMode = keyof typeof GAME_MODES
type InputSource = "manual" | "character" | "team"
type CalculationMode = "actions" | "speed"

interface CycleResult {
    cycle: number
    av: number
    advance: number
    actions: number
    totalActions: number
}

const formatNumber = (value: number, maximumFractionDigits = 2) =>
    new Intl.NumberFormat("es-ES", { maximumFractionDigits }).format(value)

const parseNumber = (value: string): number | null => {
    if (value.trim() === "") return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
}

function Field({
    label,
    children,
}: {
    label: string
    children: React.ReactNode
}) {
    return (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>{label}</span>
            {children}
        </label>
    )
}

function CharacterChoiceButton({
    character,
    onClick,
}: {
    character?: SavedCharacterBuild
    onClick: () => void
}) {
    const imageUrl = useBlobUrl(character?.character?.image)

    return (
        <Button
            type="button"
            variant="outline"
            className="h-auto w-full justify-start gap-3 whitespace-normal p-2 text-left"
            onClick={onClick}
        >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {imageUrl ? (
                    <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                    <UserCircleIcon size={24} className="text-muted-foreground" />
                )}
            </span>
            <span className="truncate">
                {character ? getCharacterName(character) : "Seleccionar personaje"}
            </span>
        </Button>
    )
}

function TeamMemberChoiceButton({
    member,
    selected,
    onClick,
}: {
    member: ReturnType<typeof useTeam>["teamMembers"][number]
    selected: boolean
    onClick: () => void
}) {
    const imageUrl = useBlobUrl(member.build.character.image)

    return (
        <Button
            type="button"
            variant={selected ? "default" : "outline"}
            aria-pressed={selected}
            className="h-auto min-w-0 justify-start gap-2 whitespace-normal p-2 text-left"
            onClick={onClick}
        >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {imageUrl ? (
                    <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                    <UserCircleIcon size={24} className="text-muted-foreground" />
                )}
            </span>
            <span className="truncate">{member.name}</span>
        </Button>
    )
}

export default function SpeedCalculatorPage() {
    const { savedCharacters, buildsById, teamMembers, teamStats, teams, activeTeam, isLoading } = useTeam()
    const [inputSource, setInputSource] = useState<InputSource>("manual")
    const [calculationMode, setCalculationMode] = useState<CalculationMode>("actions")
    const [gameMode, setGameMode] = useState<GameMode>("moc")
    const [cycleCount, setCycleCount] = useState("2")
    const [manualSpeed, setManualSpeed] = useState("134")
    const [selectedCharacterId, setSelectedCharacterId] = useState("")
    const [selectedMemberId, setSelectedMemberId] = useState("")
    const [targetActions, setTargetActions] = useState("5")
    const [firstCycleAdvance, setFirstCycleAdvance] = useState("0")
    const [nextCycleAdvance, setNextCycleAdvance] = useState("0")
    const [isLoadTeamOpen, setIsLoadTeamOpen] = useState(false)
    const [isCharacterModalOpen, setIsCharacterModalOpen] = useState(false)

    const selectedCharacter = savedCharacters.find(
        (build) => String(build.id) === selectedCharacterId
    )
    const selectedMember =
        teamMembers.find((member) => String(member.id) === selectedMemberId) ?? teamMembers[0]
    const selectedTeamSpeed = selectedMember
        ? teamStats[selectedMember.id]?.total.spdPercent
        : undefined
    const selectedCharacterStats = selectedCharacter
        ? calculateTotalStats(
            selectedCharacter.character,
            selectedCharacter.buffs,
            selectedCharacter.relics
        ).total
        : undefined
    const sourceSpeed = inputSource === "manual"
        ? parseNumber(manualSpeed)
        : inputSource === "character" && selectedCharacter && selectedCharacterStats
            ? (Number(selectedCharacter.character.spd) || 0) * (1 + selectedCharacterStats.spdPercent / 100)
            : inputSource === "team" && selectedMember && selectedTeamSpeed !== undefined
                ? (Number(selectedMember.build.character.spd) || 0) * (1 + selectedTeamSpeed / 100)
                : null

    const modeSettings = GAME_MODES[gameMode]
    const parsedCycleCount = Number(cycleCount)
    const validCycleCount = Number.isInteger(parsedCycleCount)
        && parsedCycleCount >= 1
        && parsedCycleCount <= modeSettings.maxCycles
    const periodCount = gameMode === "apoc" ? 1 : parsedCycleCount
    const validFirstAdvance = parseNumber(firstCycleAdvance)
    const validNextAdvance = parseNumber(nextCycleAdvance)
    const validTargetActions = parseNumber(targetActions)
    const validTarget = validTargetActions !== null
        && Number.isInteger(validTargetActions)
        && validTargetActions >= 1
    const validPeriod = gameMode === "apoc" || validCycleCount
    const validInputs = validPeriod
        && validFirstAdvance !== null
        && validFirstAdvance >= 0
        && validNextAdvance !== null
        && validNextAdvance >= 0
    const totalAV = gameMode === "apoc"
        ? 2000
        : validCycleCount
            ? modeSettings.firstCycleAV + modeSettings.nextCycleAV * (parsedCycleCount - 1)
            : 0
    const totalAdvance = validFirstAdvance !== null && validNextAdvance !== null
        ? (validFirstAdvance + validNextAdvance * Math.max(0, periodCount - 1)) / 100
        : 0
    const requiredSpeed = validInputs && validTarget && totalAV > 0
        ? Math.max(0, ((validTargetActions! - totalAdvance) * 10000) / totalAV)
        : null
    const calculationSpeed = calculationMode === "speed" ? requiredSpeed : sourceSpeed
    const validSpeed = calculationSpeed !== null && calculationSpeed >= 0

    const cycleResults: CycleResult[] = []
    let previousActions = 0
    if (validInputs && validSpeed) {
        for (let cycle = 1; cycle <= periodCount; cycle++) {
            const av = gameMode === "apoc"
                ? 2000
                : modeSettings.firstCycleAV + modeSettings.nextCycleAV * (cycle - 1)
            const advance = (validFirstAdvance! + validNextAdvance! * (cycle - 1)) / 100
            const totalActions = Math.floor((av * calculationSpeed) / 10000 + advance + 1e-9)
            cycleResults.push({
                cycle,
                av,
                advance,
                actions: totalActions - previousActions,
                totalActions,
            })
            previousActions = totalActions
        }
    }

    const handleTeamSelect = (team: StoredTeam) => {
        setInputSource("team")
        setSelectedMemberId(String(team.characters.find((id) => buildsById.has(id)) ?? ""))
    }

    return (
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 md:px-8">
            <header className="rounded-2xl border bg-muted/40 p-4">
                <div className="flex items-center gap-2 text-2xl">
                    <CalculatorIcon className="text-primary" />
                    <h1 className="font-semibold">Calculadora de velocidad</h1>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                    Calcula cuántas acciones tendrá un personaje o la velocidad necesaria para alcanzar una meta.
                </p>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle>Configuración</CardTitle>
                    <CardDescription>
                        Usa una velocidad manual, una build guardada o carga un equipo y selecciona a uno de sus integrantes.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                    <Field label="Calcular">
                        <Select
                            value={calculationMode}
                            onValueChange={(value) => setCalculationMode(value as CalculationMode)}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="actions">Acciones por ciclo</SelectItem>
                                <SelectItem value="speed">Velocidad necesaria</SelectItem>
                            </SelectContent>
                        </Select>
                    </Field>

                    <Field label="Modo de juego">
                        <Select
                            value={gameMode}
                            onValueChange={(value) => {
                                const nextMode = value as GameMode
                                setGameMode(nextMode)
                                if (nextMode !== "apoc" && Number(cycleCount) > GAME_MODES[nextMode].maxCycles) {
                                    setCycleCount(String(GAME_MODES[nextMode].maxCycles))
                                }
                            }}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {Object.entries(GAME_MODES).map(([key, mode]) => (
                                    <SelectItem key={key} value={key}>{mode.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>

                    {gameMode === "apoc" ? (
                        <Field label="Barra de acción">
                            <Input value="2000 AV" readOnly aria-label="Barra de acción de 2000 AV" />
                        </Field>
                    ) : (
                        <Field label={`Cantidad de ciclos (1–${modeSettings.maxCycles})`}>
                            <Input
                                type="number"
                                min={1}
                                max={modeSettings.maxCycles}
                                step={1}
                                value={cycleCount}
                                onChange={(event) => setCycleCount(event.target.value)}
                                aria-invalid={!validCycleCount}
                            />
                        </Field>
                    )}

                    <Field label="Usar velocidad de">
                        <Select
                            value={inputSource}
                            onValueChange={(value) => setInputSource(value as InputSource)}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="manual">Ingresar velocidad manual</SelectItem>
                                <SelectItem value="character">Personaje guardado</SelectItem>
                                <SelectItem value="team">Equipo cargado</SelectItem>
                            </SelectContent>
                        </Select>
                    </Field>

                    {inputSource === "manual" && (
                        <Field label="Velocidad total">
                            <Input
                                type="number"
                                min={0}
                                step="any"
                                value={manualSpeed}
                                onChange={(event) => setManualSpeed(event.target.value)}
                                placeholder="Ej. 134"
                            />
                        </Field>
                    )}

                    {inputSource === "character" && (
                        <div className="flex flex-col gap-1.5">
                            <span className="text-sm font-medium">Personaje guardado</span>
                            <CharacterChoiceButton
                                character={selectedCharacter}
                                onClick={() => setIsCharacterModalOpen(true)}
                            />
                            {savedCharacters.length === 0 && !isLoading && (
                                <span className="text-xs text-muted-foreground">No hay personajes guardados todavía.</span>
                            )}
                        </div>
                    )}

                    {inputSource === "team" && (
                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-medium">Equipo guardado</span>
                            <Button
                                type="button"
                                variant="outline"
                                className="justify-start"
                                onClick={() => setIsLoadTeamOpen(true)}
                            >
                                <FolderOpenIcon size={17} />
                                {activeTeam ? `${activeTeam.name}` : "Cargar equipo guardado"}
                            </Button>
                            {teamMembers.length > 0 && (
                                <div className="grid grid-cols-2 gap-2">
                                    {teamMembers.map((member) => (
                                        <TeamMemberChoiceButton
                                            key={member.id}
                                            member={member}
                                            selected={selectedMember?.id === member.id}
                                            onClick={() => setSelectedMemberId(String(member.id))}
                                        />
                                    ))}
                                </div>
                            )}
                            {teamMembers.length === 0 && (
                                <span className="text-xs text-muted-foreground">Carga un equipo para seleccionar un personaje.</span>
                            )}
                            {teams.length === 0 && !isLoading && (
                                <span className="text-xs text-muted-foreground">No hay equipos guardados todavía.</span>
                            )}
                        </div>
                    )}

                    <Field label="AA acumulado en el primer ciclo (%)">
                        <Input
                            type="number"
                            min={0}
                            step="any"
                            value={firstCycleAdvance}
                            onChange={(event) => setFirstCycleAdvance(event.target.value)}
                        />
                    </Field>
                    {gameMode !== "apoc" && (
                        <Field label="AA adicional en cada ciclo siguiente (%)">
                            <Input
                                type="number"
                                min={0}
                                step="any"
                                value={nextCycleAdvance}
                                onChange={(event) => setNextCycleAdvance(event.target.value)}
                            />
                        </Field>
                    )}

                    {calculationMode === "speed" && (
                        <Field label="Acciones objetivo al final del periodo">
                            <Input
                                type="number"
                                min={1}
                                step={1}
                                value={targetActions}
                                onChange={(event) => setTargetActions(event.target.value)}
                                aria-invalid={!validTarget}
                            />
                        </Field>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Resultado</CardTitle>
                    <CardDescription>
                        AV del ciclo dividido entre 10.000 / velocidad, más el avance de acción acumulado.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {!validPeriod && (
                        <p className="rounded-xl border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive">
                            Ingresa una cantidad de ciclos válida para este modo de juego.
                        </p>
                    )}
                    {calculationMode === "speed" && !validTarget && (
                        <p className="rounded-xl border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive">
                            La meta debe ser un número entero de acciones mayor que cero.
                        </p>
                    )}
                    {inputSource !== "manual" && calculationMode === "actions" && sourceSpeed === null && (
                        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
                            {inputSource === "character"
                                ? "Selecciona un personaje guardado para calcular sus acciones."
                                : "Carga un equipo y selecciona uno de sus personajes."}
                        </p>
                    )}
                    {calculationMode === "actions" && inputSource === "manual" && sourceSpeed === null && (
                        <p className="rounded-xl border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive">
                            Ingresa una velocidad válida.
                        </p>
                    )}
                    {calculationMode === "speed" && requiredSpeed !== null && (
                        <div className="rounded-xl border bg-primary/5 p-4">
                            <p className="text-sm text-muted-foreground">
                                Velocidad mínima para {formatNumber(validTargetActions!)} acciones en {gameMode === "apoc" ? "la barra de 2000 AV" : `${periodCount} ciclo(s)`}
                            </p>
                            <p className="mt-1 text-3xl font-bold text-primary">{formatNumber(requiredSpeed)}</p>
                            {sourceSpeed !== null && (
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Velocidad seleccionada: {formatNumber(sourceSpeed)}
                                </p>
                            )}
                        </div>
                    )}
                    {calculationMode === "actions" && sourceSpeed !== null && validInputs && (
                        <div className="rounded-xl border bg-primary/5 p-4">
                            <p className="text-sm text-muted-foreground">Acciones totales en el periodo</p>
                            <p className="mt-1 text-3xl font-bold text-primary">
                                {cycleResults.at(-1)?.totalActions ?? 0}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Velocidad calculada: {formatNumber(sourceSpeed)}
                            </p>
                        </div>
                    )}

                    {cycleResults.length > 0 && (
                        <div className="overflow-x-auto rounded-xl border">
                            <table className="w-full min-w-[520px] text-left text-sm">
                                <thead className="bg-muted/60">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">{gameMode === "apoc" ? "Tramo" : "Ciclo"}</th>
                                        <th className="px-3 py-2 font-medium">AV acumulado</th>
                                        <th className="px-3 py-2 font-medium">AA acumulado</th>
                                        <th className="px-3 py-2 font-medium">Acciones del ciclo</th>
                                        <th className="px-3 py-2 font-medium">Acciones totales</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cycleResults.map((result) => (
                                        <tr key={result.cycle} className="border-t">
                                            <td className="px-3 py-2">{result.cycle}</td>
                                            <td className="px-3 py-2">{formatNumber(result.av)} AV</td>
                                            <td className="px-3 py-2">{formatNumber(result.advance * 100)}%</td>
                                            <td className={`px-3 py-2 ${result.actions > 1 ? 'text-emerald-500' : result.actions < 1 ? 'text-yellow-500' : ''}`}>{result.actions} </td>
                                            <td className="px-3 py-2 font-semibold">{result.totalActions}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                        Estimación acumulada: el AA indicado se suma al final de cada ciclo; no simula el momento exacto en que se usan las habilidades.
                    </p>
                </CardContent>
            </Card>

            <LoadTeamModal
                open={isLoadTeamOpen}
                onOpenChange={setIsLoadTeamOpen}
                onTeamSelect={handleTeamSelect}
                allowDelete={false}
            />
            <TeamCharacterModal
                open={isCharacterModalOpen}
                onOpenChange={setIsCharacterModalOpen}
                characters={savedCharacters}
                onSelect={(character) => {
                    if (typeof character.id === "number") {
                        setSelectedCharacterId(String(character.id))
                    }
                }}
                description="Elige una build guardada para calcular su velocidad y acciones."
            />
        </main>
    )
}
