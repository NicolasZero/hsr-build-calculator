import {
    formatNumber,
    type CalculationMode,
    type CycleResult,
    type GameMode,
    type InputSource,
} from "@/utils/speedCalculator"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface SpeedCalculatorResultsProps {
    calculationMode: CalculationMode
    gameMode: GameMode
    inputSource: InputSource
    periodCount: number
    validPeriod: boolean
    validTarget: boolean
    validTargetActions: number | null
    validInputs: boolean
    sourceSpeed: number | null
    requiredSpeed: number | null
    approximateRequiredSpeed: number | null
    delayPercent: number | null
    cycleResults: CycleResult[]
}

export function SpeedCalculatorResults({
    calculationMode,
    gameMode,
    inputSource,
    periodCount,
    validPeriod,
    validTarget,
    validTargetActions,
    validInputs,
    sourceSpeed,
    requiredSpeed,
    approximateRequiredSpeed,
    delayPercent,
    cycleResults,
}: SpeedCalculatorResultsProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Resultado</CardTitle>
                <CardDescription>
                    La simulación conserva el AV restante, aplica adelantos y retrasos usando el AV base y reinicia el AV después de cada acción.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {!validPeriod && (
                    <p className="border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive">
                        Ingresa una cantidad de ciclos válida para este modo de juego.
                    </p>
                )}
                {calculationMode === "speed" && !validTarget && (
                    <p className="border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive">
                        La meta debe ser un número entero de acciones mayor que cero.
                    </p>
                )}
                {inputSource !== "manual" && calculationMode === "actions" && sourceSpeed === null && (
                    <p className="border border-dashed p-4 text-center text-sm text-muted-foreground">
                        {inputSource === "character"
                            ? "Selecciona un personaje guardado para calcular sus acciones."
                            : "Carga un equipo y selecciona uno de sus personajes."}
                    </p>
                )}
                {calculationMode === "actions" && inputSource === "manual" && sourceSpeed === null && (
                    <p className="border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive">
                        Ingresa una velocidad válida.
                    </p>
                )}
                {calculationMode === "speed" && requiredSpeed !== null && (
                    <div className="border bg-primary/5 p-4">
                        <p className="text-sm text-muted-foreground">
                            Velocidad mínima para {formatNumber(validTargetActions!)} acciones en {gameMode === "apoc" ? "la barra de 2000 AV" : `${periodCount} ciclo(s)`}
                        </p>
                        <p className="mt-1 text-3xl font-bold text-primary">{formatNumber(requiredSpeed)}</p>
                        {approximateRequiredSpeed !== null && (delayPercent ?? 0) === 0 && (
                            <p className="mt-2 text-xs text-muted-foreground">
                                Estimación acumulada: {formatNumber(approximateRequiredSpeed)} SPD.
                                {" "}El resultado anterior usa la simulación turno a turno.
                            </p>
                        )}
                        {sourceSpeed !== null && (
                            <p className="mt-1 text-sm text-muted-foreground">
                                Velocidad seleccionada: {formatNumber(sourceSpeed)}
                            </p>
                        )}
                    </div>
                )}
                {calculationMode === "actions" && sourceSpeed !== null && validInputs && (
                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="border bg-primary/5 p-4">
                            <p className="text-sm text-muted-foreground">Acciones totales</p>
                            <p className="mt-1 text-3xl font-bold text-primary">
                                {cycleResults.at(-1)?.totalActions ?? 0}
                            </p>
                        </div>
                        <div className="border p-4">
                            <p className="text-sm text-muted-foreground">Velocidad total</p>
                            <p className="mt-1 text-2xl font-semibold">{formatNumber(sourceSpeed)} SPD</p>
                        </div>
                        <div className="border p-4">
                            <p className="text-sm text-muted-foreground">AV base</p>
                            <p className="mt-1 text-2xl font-semibold">
                                {sourceSpeed > 0 ? formatNumber(10000 / sourceSpeed) : "—"} AV
                            </p>
                        </div>
                    </div>
                )}

                {cycleResults.length > 0 && (
                    <div className="overflow-x-auto border">
                        <table className="w-full min-w-130 text-left text-sm">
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
                                        <td className={`px-3 py-2 ${result.actions > 1 ? "text-emerald-500" : result.actions < 1 ? "text-yellow-500" : ""}`}>
                                            {result.actions}
                                        </td>
                                        <td className="px-3 py-2 font-semibold">{result.totalActions}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <p className="text-xs text-muted-foreground">
                    Simulación turno a turno con AV base reiniciado tras cada acción y adelanto/retraso acotado a 0 (`max(0, AV - AV Base × (AA% - Retraso%))`). No contempla cambios de SPD a mitad de turno ni reinicios por cambio de oleada.
                </p>
            </CardContent>
        </Card>
    )
}
