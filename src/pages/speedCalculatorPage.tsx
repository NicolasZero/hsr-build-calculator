import { useMemo, useState } from "react"
import { CalculatorIcon, FolderOpenIcon, UserCircleIcon } from "@phosphor-icons/react"
import { LoadTeamModal } from "@/components/myTeam/loadTeamModal"
import CharacterPickerModal from "@/components/characters/CharacterPickerModal"
import { SpeedCalculatorResults } from "@/components/speed/speedCalculatorResults"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTeam } from "@/contexts/teamContext"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import { getCharacterName } from "@/lib/characterBuild"
import { calculateTotalStats } from "@/utils/calculateTotalStats"
import {
    calculateTotalSpeed,
    findRequiredSpeed,
    formatNumber,
    GAME_MODES,
    parseNumber,
    simulateCycles,
    type CalculationMode,
    type CycleResult,
    type GameMode,
    type InputSource,
} from "@/utils/speedCalculator"
import type { SavedCharacterBuild, StoredTeam } from "@/lib/indexedDB"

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
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border bg-muted">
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
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border bg-muted">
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
    const [manualBaseSpeed, setManualBaseSpeed] = useState("134")
    const [manualPercentSpeed, setManualPercentSpeed] = useState("0")
    const [manualFlatSpeed, setManualFlatSpeed] = useState("0")
    const [selectedCharacterId, setSelectedCharacterId] = useState("")
    const [selectedMemberId, setSelectedMemberId] = useState("")
    const [targetActions, setTargetActions] = useState("5")
    const [firstCycleAdvance, setFirstCycleAdvance] = useState("0")
    const [nextCycleAdvance, setNextCycleAdvance] = useState("0")
    const [delayPercent, setDelayPercent] = useState("0")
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
    const selectedCharacterStats = useMemo(
        () => selectedCharacter
            ? calculateTotalStats(
                selectedCharacter.character,
                selectedCharacter.buffs,
                selectedCharacter.relics
            ).total
            : undefined,
        [selectedCharacter]
    )
    const manualBase = parseNumber(manualBaseSpeed)
    const manualPercent = parseNumber(manualPercentSpeed)
    const manualFlat = parseNumber(manualFlatSpeed)
    const validManualSpeed = manualBase !== null
        && manualBase >= 0
        && manualPercent !== null
        && manualPercent >= 0
        && manualFlat !== null
        && manualFlat >= 0
    const calculatedManualSpeed = validManualSpeed
        ? calculateTotalSpeed(manualBase!, manualPercent!, manualFlat!)
        : null
    const sourceSpeed = inputSource === "manual"
        ? calculatedManualSpeed
        : inputSource === "character" && selectedCharacter && selectedCharacterStats
            ? calculateTotalSpeed(Number(selectedCharacter.character.spd) || 0, selectedCharacterStats.spdPercent)
            : inputSource === "team" && selectedMember && selectedTeamSpeed !== undefined
                ? calculateTotalSpeed(Number(selectedMember.build.character.spd) || 0, selectedTeamSpeed)
                : null

    const modeSettings = GAME_MODES[gameMode]
    const parsedCycleCount = Number(cycleCount)
    const validCycleCount = Number.isInteger(parsedCycleCount)
        && parsedCycleCount >= 1
        && parsedCycleCount <= modeSettings.maxCycles
    const periodCount = gameMode === "apoc" ? 1 : parsedCycleCount
    const validFirstAdvance = parseNumber(firstCycleAdvance)
    const validNextAdvance = parseNumber(nextCycleAdvance)
    const validDelay = parseNumber(delayPercent)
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
        && validDelay !== null
        && validDelay >= 0
    const totalAV = gameMode === "apoc"
        ? 2000
        : validCycleCount
            ? modeSettings.firstCycleAV + modeSettings.nextCycleAV * (parsedCycleCount - 1)
            : 0
    const simBaseOptions = useMemo(() => ({
        periodCount,
        firstCycleAV: gameMode === "apoc" ? 2000 : modeSettings.firstCycleAV,
        nextCycleAV: gameMode === "apoc" ? 0 : modeSettings.nextCycleAV,
        firstCycleAdvance: validFirstAdvance ?? 0,
        nextCycleAdvance: gameMode === "apoc" ? 0 : (validNextAdvance ?? 0),
        delayPercent: validDelay ?? 0,
    }), [
        periodCount,
        gameMode,
        modeSettings.firstCycleAV,
        modeSettings.nextCycleAV,
        validFirstAdvance,
        validNextAdvance,
        validDelay,
    ])
    const requiredSpeed = useMemo(
        () => validInputs && validTarget && totalAV > 0
            ? findRequiredSpeed(validTargetActions!, simBaseOptions)
            : null,
        [validInputs, validTarget, totalAV, validTargetActions, simBaseOptions]
    )
    const calculationSpeed = calculationMode === "speed" ? requiredSpeed : sourceSpeed
    const validSpeed = calculationSpeed !== null && calculationSpeed >= 0
    const cumulativeAdvance = validPeriod
        ? (validFirstAdvance ?? 0) / 100
            + (gameMode === "apoc" ? 0 : (validNextAdvance ?? 0) / 100 * Math.max(0, periodCount - 1))
        : 0
    const approximateRequiredSpeed = validTarget && totalAV > 0
        ? Math.max(0, (validTargetActions! - cumulativeAdvance) * 10000 / totalAV)
        : null

    const cycleResults: CycleResult[] = useMemo(
        () => validInputs && validSpeed
            ? simulateCycles({ ...simBaseOptions, speed: calculationSpeed })
            : [],
        [validInputs, validSpeed, simBaseOptions, calculationSpeed]
    )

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
                        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
                            <Field label="SPD base">
                                <Input
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={manualBaseSpeed}
                                    onChange={(event) => setManualBaseSpeed(event.target.value)}
                                    placeholder="Ej. 134"
                                    aria-invalid={manualBase === null || manualBase < 0}
                                />
                            </Field>
                            <Field label="SPD porcentual (%)">
                                <Input
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={manualPercentSpeed}
                                    onChange={(event) => setManualPercentSpeed(event.target.value)}
                                    aria-invalid={manualPercent === null || manualPercent < 0}
                                />
                            </Field>
                            <Field label="SPD plana">
                                <Input
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={manualFlatSpeed}
                                    onChange={(event) => setManualFlatSpeed(event.target.value)}
                                    aria-invalid={manualFlat === null || manualFlat < 0}
                                />
                            </Field>
                            <p className="text-xs text-muted-foreground sm:col-span-3">
                                SPD total = SPD base × (1 + SPD%) + SPD plana
                                {calculatedManualSpeed !== null && (
                                    <>. Resultado: <strong>{formatNumber(calculatedManualSpeed)}</strong> SPD.</>
                                )}
                            </p>
                        </div>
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

                    <Field label="Adelanto al iniciar el primer ciclo (%)">
                        <Input
                            type="number"
                            min={0}
                            step="any"
                            value={firstCycleAdvance}
                            onChange={(event) => setFirstCycleAdvance(event.target.value)}
                        />
                    </Field>
                    {gameMode !== "apoc" && (
                        <Field label="Adelanto adicional al iniciar cada ciclo siguiente (%)">
                            <Input
                                type="number"
                                min={0}
                                step="any"
                                value={nextCycleAdvance}
                                onChange={(event) => setNextCycleAdvance(event.target.value)}
                            />
                        </Field>
                    )}
                    <Field label="Retraso al iniciar cada ciclo (%)">
                        <Input
                            type="number"
                            min={0}
                            step="any"
                            value={delayPercent}
                            onChange={(event) => setDelayPercent(event.target.value)}
                        />
                    </Field>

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

            <SpeedCalculatorResults
                calculationMode={calculationMode}
                gameMode={gameMode}
                inputSource={inputSource}
                periodCount={periodCount}
                validPeriod={validPeriod}
                validTarget={validTarget}
                validTargetActions={validTargetActions}
                validInputs={validInputs}
                sourceSpeed={sourceSpeed}
                requiredSpeed={requiredSpeed}
                approximateRequiredSpeed={approximateRequiredSpeed}
                delayPercent={validDelay}
                cycleResults={cycleResults}
            />

            <LoadTeamModal
                open={isLoadTeamOpen}
                onOpenChange={setIsLoadTeamOpen}
                onTeamSelect={handleTeamSelect}
                allowDelete={false}
            />
            <CharacterPickerModal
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
