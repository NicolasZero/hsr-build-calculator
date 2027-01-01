import { isDuplicateBuff, parseBuffFormData } from "@/utils/buffForm"
import type { BuffData, Origen } from "@/schemas/buffData"

interface BuffListResult {
    nextBuffs?: BuffData[]
    error?: string
}

interface AddBuffOptions {
    allowedOrigins?: readonly Origen[]
    fixedOrigin?: Origen
}

export function addBuffFromForm(
    currentBuffs: BuffData[],
    formData: FormData,
    options: AddBuffOptions = {}
): BuffListResult {
    const result = parseBuffFormData(formData, options)
    if (!result.buff) return { error: result.error }

    const duplicate = currentBuffs.some((existingBuff) => isDuplicateBuff(existingBuff, result.buff))
    if (duplicate) return { error: "El buff ya existe." }

    return { nextBuffs: [...currentBuffs, result.buff] }
}

export function editBuffFromForm(
    currentBuffs: BuffData[],
    formData: FormData,
    buffId: string | undefined,
    options: AddBuffOptions = {}
): BuffListResult {
    if (!buffId) return { error: "No se encontró el buff que se intenta editar." }

    const result = parseBuffFormData(formData, { ...options, id: buffId })
    if (!result.buff) return { error: result.error }

    const duplicate = currentBuffs.some(
        (existingBuff) => existingBuff.id !== result.buff.id && isDuplicateBuff(existingBuff, result.buff)
    )
    if (duplicate) return { error: "El buff ya existe." }

    return {
        nextBuffs: currentBuffs.map((buff) => (buff.id === result.buff.id ? result.buff : buff)),
    }
}
