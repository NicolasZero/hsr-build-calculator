import { attackType } from "@/const/battleData"
import { buffOrigin, buffTarget, buffType, statBuffDependiente } from "@/const/buffType"
import { ELEMENTS } from "@/const/element"
import { TEAM_SIZE } from "@/const/team"
import type { BuffData, Origen, StatBuffDependent, Target } from "@/schemas/buffData"
import type { AttackType, Element } from "@/schemas/statsData"

export function isOption<T extends readonly string[]>(
    options: T,
    value: FormDataEntryValue | null
): value is T[number] {
    return typeof value === "string" && options.some((option) => option === value)
}

interface ParseBuffOptions {
    allowedOrigins?: readonly Origen[]
    fixedOrigin?: Origen
    id?: string
}

type ParseBuffResult =
    | { buff: BuffData; error?: undefined }
    | { buff?: undefined; error: string }

export function parseBuffFormData(
    formData: FormData,
    options: ParseBuffOptions = {}
): ParseBuffResult {
    const rawValue = formData.get("valor")
    const valor = typeof rawValue === "string" ? Number(rawValue) : Number.NaN
    const buff = formData.get("buff")
    const originValue = options.fixedOrigin ?? formData.get("origen")
    const objetivo = formData.get("objetivo")
    const statusValue = formData.get("status")
    const elementValue = formData.get("element")
    const attackTypeValue = formData.get("attackType")

    if (typeof rawValue !== "string" || rawValue.trim() === "" || !Number.isFinite(valor)) {
        return { error: "Ingresa un valor numérico válido." }
    }
    if (!isOption(buffType, buff)) {
        return { error: "Selecciona un tipo de buff válido." }
    }
    if (!isOption(options.allowedOrigins ?? buffOrigin, originValue)) {
        return { error: "Selecciona un origen válido." }
    }
    if (!isOption(buffTarget, objetivo)) {
        return { error: "Selecciona un objetivo válido." }
    }
    if (statusValue !== "true" && statusValue !== "false") {
        return { error: "El estado del buff no es válido." }
    }

    let element: Element | undefined
    if (buff === "elementalDmg") {
        if (!isOption(ELEMENTS, elementValue)) {
            return { error: "Selecciona un elemento válido para el buff." }
        }
        element = elementValue
    }

    let buffAttackType: AttackType | undefined
    if (buff === "typeDamage") {
        if (!isOption(attackType, attackTypeValue)) {
            return { error: "Selecciona un tipo de ataque válido para el buff." }
        }
        buffAttackType = attackTypeValue
    }

    let targetStat: StatBuffDependent | undefined
    const targetStatValue = formData.get("targetStat")
    if (targetStatValue !== null) {
        if (!isOption(statBuffDependiente, targetStatValue)) {
            return { error: "Selecciona una estadística válida para el escalado." }
        }
        targetStat = targetStatValue
    }

    let umbralStat: number | undefined
    const rawUmbralStat = formData.get("umbralStat")
    if (targetStat !== undefined && rawUmbralStat !== null && rawUmbralStat !== "") {
        const parsed = Number(rawUmbralStat)
        if (typeof rawUmbralStat !== "string" || !Number.isFinite(parsed) || parsed < 0) {
            return { error: "Ingresa un umbral válido (mayor o igual a 0)." }
        }
        umbralStat = parsed
    }

    let valorMaximo: number | undefined
    const rawValorMaximo = formData.get("valorMaximo")
    if (targetStat !== undefined && rawValorMaximo !== null && rawValorMaximo !== "") {
        const parsed = Number(rawValorMaximo)
        if (typeof rawValorMaximo !== "string" || !Number.isFinite(parsed) || parsed < 0) {
            return { error: "Ingresa un valor máximo válido (mayor o igual a 0)." }
        }
        valorMaximo = parsed
    }

    let targetSlot: number | undefined
    const targetSlotValue = formData.get("targetSlot")
    if (objetivo === "targetCharacter") {
        const parsed = typeof targetSlotValue === "string" ? Number(targetSlotValue) : Number.NaN
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > TEAM_SIZE) {
            return { error: "Selecciona una posición válida del equipo." }
        }
        targetSlot = parsed
    }

    return {
        buff: {
            id: options.id ?? crypto.randomUUID(),
            valor: String(valor),
            buff,
            origen: originValue as Origen,
            objetivo: objetivo as Target,
            status: statusValue === "true",
            ...(targetStat !== undefined ? { targetStat } : {}),
            ...(umbralStat !== undefined ? { umbralStat } : {}),
            ...(valorMaximo !== undefined ? { valorMaximo } : {}),
            ...(targetSlot !== undefined ? { targetSlot } : {}),
            ...(element !== undefined ? { element } : {}),
            ...(buffAttackType !== undefined ? { attackType: buffAttackType } : {}),
        },
    }
}

export function isDuplicateBuff(existing: BuffData, candidate: BuffData): boolean {
    return (
        Number(existing.valor) === Number(candidate.valor) &&
        existing.buff === candidate.buff &&
        existing.origen === candidate.origen &&
        existing.objetivo === candidate.objetivo &&
        existing.targetStat === candidate.targetStat &&
        existing.umbralStat === candidate.umbralStat &&
        existing.valorMaximo === candidate.valorMaximo &&
        existing.targetSlot === candidate.targetSlot &&
        existing.element === candidate.element &&
        existing.attackType === candidate.attackType
    )
}
