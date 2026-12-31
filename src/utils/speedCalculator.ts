export const GAME_MODES = {
    moc: { label: "Salón olvidado (MoC)", firstCycleAV: 150, nextCycleAV: 100, maxCycles: 10 },
    pf: { label: "Pura Ficción (PF)", firstCycleAV: 150, nextCycleAV: 100, maxCycles: 4 },
    as: { label: "Arbitraje Atípico", firstCycleAV: 300, nextCycleAV: 100, maxCycles: 6 },
    apoc: { label: "Espejismo Apocalíptico", firstCycleAV: 2000, nextCycleAV: 0, maxCycles: 1 },
} as const

export type GameMode = keyof typeof GAME_MODES
export type InputSource = "manual" | "character" | "team"
export type CalculationMode = "actions" | "speed"

export interface CycleResult {
    cycle: number
    av: number
    advance: number
    actions: number
    totalActions: number
}

export interface SimulateOptions {
    speed: number
    periodCount: number
    firstCycleAV: number
    nextCycleAV: number
    firstCycleAdvance: number
    nextCycleAdvance: number
    delayPercent: number
}

const EPS = 1e-9

export function simulateCycles({
    speed,
    periodCount,
    firstCycleAV,
    nextCycleAV,
    firstCycleAdvance,
    nextCycleAdvance,
    delayPercent,
}: SimulateOptions): CycleResult[] {
    if (speed <= 0 || periodCount <= 0) {
        return Array.from({ length: Math.max(0, periodCount) }, (_, i) => {
            const cycle = i + 1
            const av = firstCycleAV + nextCycleAV * i
            const advance = (firstCycleAdvance + nextCycleAdvance * i) / 100
            return { cycle, av, advance, actions: 0, totalActions: 0 }
        })
    }

    const baseAV = 10000 / speed
    let currentAV = baseAV
    let totalActions = 0
    const results: CycleResult[] = []

    for (let cycle = 1; cycle <= periodCount; cycle++) {
        const cycleLength = cycle === 1 ? firstCycleAV : nextCycleAV
        const cumulativeAV = firstCycleAV + nextCycleAV * (cycle - 1)
        const cycleAdvance = (cycle === 1 ? firstCycleAdvance : nextCycleAdvance) / 100
        const cumulativeAdvance = (firstCycleAdvance + nextCycleAdvance * (cycle - 1)) / 100

        const netAdvance = cycleAdvance - delayPercent / 100
        currentAV = Math.max(0, currentAV - baseAV * netAdvance)

        let remainingCycleAV = cycleLength
        let cycleActions = 0

        while (currentAV <= remainingCycleAV + EPS) {
            remainingCycleAV -= currentAV
            cycleActions += 1
            totalActions += 1
            currentAV = baseAV
        }

        currentAV = Math.max(0, currentAV - remainingCycleAV)

        results.push({
            cycle,
            av: cumulativeAV,
            advance: cumulativeAdvance,
            actions: cycleActions,
            totalActions,
        })
    }

    return results
}

export function findRequiredSpeed(
    targetActions: number,
    options: Omit<SimulateOptions, "speed">
): number {
    if (targetActions <= 0) return 0
    const totalActionsAt = (speed: number) =>
        simulateCycles({ ...options, speed }).at(-1)?.totalActions ?? 0

    let low = 0
    let high = 500
    while (totalActionsAt(high) < targetActions && high < 10000) {
        high *= 2
    }

    for (let i = 0; i < 60; i++) {
        const mid = (low + high) / 2
        if (totalActionsAt(mid) >= targetActions) {
            high = mid
        } else {
            low = mid
        }
    }

    return high
}

export const formatNumber = (value: number, maximumFractionDigits = 2) =>
    new Intl.NumberFormat("es-ES", { maximumFractionDigits }).format(value)

export const parseNumber = (value: string): number | null => {
    if (value.trim() === "") return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
}

export function calculateTotalSpeed(baseSpeed: number, percentSpeed = 0, flatSpeed = 0): number {
    return baseSpeed * (1 + percentSpeed / 100) + flatSpeed
}
