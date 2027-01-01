import type { Character } from "@/schemas/character"
import type { BuffData } from "@/schemas/buffData"
import type { RelicData } from "@/schemas/relicData"
import type { SavedLightCone, StoredLightCone } from "@/schemas/lightCone"
import type { SavedRelic, StoredRelic } from "@/schemas/savedRelic"
import type { DatabaseExportData, ImportResult } from "@/lib/dbTransfer"

export interface SavedCharacterBuild {
    id?: number;
    name: string;
    character: Character;
    buffs: BuffData[];
    relics: RelicData;
    createdAt?: number;
    updatedAt?: number;
}

/** Registro tal y como se devuelve desde IndexedDB: siempre tiene id y fechas. */
export interface StoredCharacterBuild extends SavedCharacterBuild {
    id: number;
    createdAt: number;
    updatedAt: number;
}

export interface SavedTeam {
    id?: number;
    name: string;
    characters: number[];
    createdAt?: number;
    updatedAt?: number;
}

/** Registro tal y como se devuelve desde IndexedDB: siempre tiene id y fechas. */
export interface StoredTeam extends SavedTeam {
    id: number;
    createdAt: number;
    updatedAt: number;
}

const DB_NAME = "teamBuilder"
const DB_VERSION = 6

const CHARACTERS_STORE = "characters"
const TEAMS_STORE = "teams"
const LIGHT_CONES_STORE = "lightCones"
const RELICS_STORE = "relics"

let dbInstance: IDBDatabase | null = null
let dbInitPromise: Promise<IDBDatabase> | null = null

const resetConnection = () => {
    dbInstance = null
    dbInitPromise = null
}

const requestToPromise = <T,>(request: IDBRequest<T>): Promise<T> =>
    new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error ?? new Error("Error de IndexedDB"))
    })

const transactionDone = (tx: IDBTransaction): Promise<void> =>
    new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve()
        tx.onabort = () => reject(tx.error ?? new Error("Transacción de IndexedDB abortada"))
        tx.onerror = () => reject(tx.error ?? new Error("Error en la transacción de IndexedDB"))
    })

const ensureStore = (
    db: IDBDatabase,
    tx: IDBTransaction,
    name: string
): IDBObjectStore =>
    db.objectStoreNames.contains(name)
        ? tx.objectStore(name)
        : db.createObjectStore(name, { keyPath: "id", autoIncrement: true })

const ensureIndex = (
    store: IDBObjectStore,
    name: string,
    keyPath: string,
    options?: IDBIndexParameters
) => {
    if (!store.indexNames.contains(name)) {
        store.createIndex(name, keyPath, options)
    }
}

export const initDB = (): Promise<IDBDatabase> => {
    if (dbInstance) {
        return Promise.resolve(dbInstance)
    }
    if (dbInitPromise) {
        return dbInitPromise
    }

    dbInitPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION)

        request.onupgradeneeded = () => {
            const db = request.result
            const tx = request.transaction
            if (!tx) return

            // Migraciones idempotentes: cada versión se asegura de que los stores
            // e índices existan, vengan de la versión que vengan.
            const charactersStore = ensureStore(db, tx, CHARACTERS_STORE)
            ensureIndex(charactersStore, "name", "name")
            ensureIndex(charactersStore, "updatedAt", "updatedAt")

            const teamsStore = ensureStore(db, tx, TEAMS_STORE)
            ensureIndex(teamsStore, "name", "name")
            ensureIndex(teamsStore, "updatedAt", "updatedAt")

            const lightConesStore = ensureStore(db, tx, LIGHT_CONES_STORE)
            ensureIndex(lightConesStore, "name", "name")
            ensureIndex(lightConesStore, "updatedAt", "updatedAt")

            const relicsStore = ensureStore(db, tx, RELICS_STORE)
            ensureIndex(relicsStore, "name", "name")
            ensureIndex(relicsStore, "updatedAt", "updatedAt")

            // Índice antiguo sobre un array sin multiEntry: no permitía buscar por
            // personaje y solo ocupaba espacio.
            if (teamsStore.indexNames.contains("characters")) {
                teamsStore.deleteIndex("characters")
            }
        }

        request.onsuccess = () => {
            const db = request.result

            // Si otra pestaña abre una versión nueva, cerramos la conexión para no
            // bloquearla y forzamos a reabrir en la siguiente operación.
            db.onversionchange = () => {
                db.close()
                resetConnection()
            }
            db.onclose = () => resetConnection()

            dbInstance = db
            resolve(db)
        }

        request.onerror = () => {
            resetConnection()
            reject(request.error ?? new Error("No se pudo abrir IndexedDB"))
        }

        request.onblocked = () => {
            resetConnection()
            reject(new Error(
                "La base de datos está bloqueada por otra pestaña. " +
                "Cierra las demás pestañas de la aplicación y vuelve a intentarlo."
            ))
        }
    })

    return dbInitPromise
}

const openTransaction = async (
    storeNames: string | string[],
    mode: IDBTransactionMode
): Promise<IDBTransaction> => {
    try {
        const db = await initDB()
        return db.transaction(storeNames, mode)
    } catch (error) {
        // La conexión pudo cerrarse por un cambio de versión en otra pestaña.
        if (error instanceof DOMException && error.name === "InvalidStateError") {
            resetConnection()
            const db = await initDB()
            return db.transaction(storeNames, mode)
        }
        throw error
    }
}

/**
 * Ejecuta una operación dentro de una transacción y resuelve cuando la
 * transacción ha hecho commit (no cuando la petición individual responde).
 */
const withStore = async <T,>(
    storeName: string,
    mode: IDBTransactionMode,
    run: (store: IDBObjectStore) => Promise<T>
): Promise<T> => {
    const tx = await openTransaction(storeName, mode)
    const done = mode === "readonly" ? Promise.resolve() : transactionDone(tx)
    const result = await run(tx.objectStore(storeName))
    await done
    return result
}

const cloneRelics = (relics?: RelicData): RelicData => ({
    setName: relics?.setName,
    relics: relics?.relics ? relics.relics.map((relic) => ({ ...relic })) : [],
    subStats: relics?.subStats ? relics.subStats.map((subStat) => ({ ...subStat })) : [],
})

const trimName = (value: string | undefined): string => (value ?? "").trim()

const normalizeId = (id: unknown): number | undefined =>
    typeof id === "number" && Number.isFinite(id) ? id : undefined

const sortByUpdatedAt = <T extends { updatedAt: number }>(records: T[]): T[] =>
    records.sort((a, b) => b.updatedAt - a.updatedAt)

/**
 * Normaliza un registro antiguo o nuevo:
 * - Un solo nombre canónico (`name`) replicado en `character.name`.
 * - El id vive solo en el registro, nunca dentro de `character`.
 * - Garantiza buffs/relics y fechas.
 */
const normalizeBuild = (record: SavedCharacterBuild & { id: number }): StoredCharacterBuild => {
    const name = trimName(record.name) || trimName(record.character?.name)
    const character: Character = { ...record.character, name }
    delete character.id

    return {
        ...record,
        id: record.id,
        name,
        character,
        buffs: record.buffs ?? [],
        relics: cloneRelics(record.relics),
        createdAt: record.createdAt ?? record.updatedAt ?? 0,
        updatedAt: record.updatedAt ?? record.createdAt ?? 0,
    }
}

export const guardarPersonaje = async (
    build: SavedCharacterBuild
): Promise<StoredCharacterBuild> => {
    return withStore(CHARACTERS_STORE, "readwrite", async (store) => {
        const now = Date.now()
        const existing = typeof build.id === "number"
            ? await requestToPromise<SavedCharacterBuild | undefined>(store.get(build.id))
            : undefined

        const name = trimName(build.character?.name) || trimName(build.name)
        const character: Character = { ...build.character, name }
        delete character.id

        const record: SavedCharacterBuild = {
            ...(typeof build.id === "number" ? { id: build.id } : {}),
            name,
            character,
            buffs: build.buffs ?? [],
            relics: cloneRelics(build.relics),
            createdAt: existing?.createdAt ?? build.createdAt ?? now,
            updatedAt: now,
        }

        const key = await requestToPromise(store.put(record))
        const stored: SavedCharacterBuild & { id: number } = { ...record, id: Number(key) }
        return normalizeBuild(stored)
    })
}

export const obtenerPersonajes = async (): Promise<StoredCharacterBuild[]> => {
    return withStore(CHARACTERS_STORE, "readonly", async (store) => {
        const records = await requestToPromise<SavedCharacterBuild[]>(store.getAll())
        return sortByUpdatedAt(records
            .flatMap((record) => {
                const id = normalizeId(record.id)
                return id === undefined ? [] : [normalizeBuild({ ...record, id })]
            }))
    })
}

export const obtenerPersonajePorId = async (
    id: number
): Promise<StoredCharacterBuild | undefined> => {
    return withStore(CHARACTERS_STORE, "readonly", async (store) => {
        const record = await requestToPromise<SavedCharacterBuild | undefined>(store.get(id))
        if (!record || typeof record.id !== "number") return undefined
        return normalizeBuild({ ...record, id: record.id })
    })
}


// Elimina el personaje y, en la misma transacción, lo quita de los equipos
// guardados para no dejar referencias huérfanas.
export const eliminarPersonaje = async (id: number): Promise<void> => {
    const tx = await openTransaction([CHARACTERS_STORE, TEAMS_STORE], "readwrite")
    const done = transactionDone(tx)

    tx.objectStore(CHARACTERS_STORE).delete(id)

    const teamsStore = tx.objectStore(TEAMS_STORE)
    const teams = await requestToPromise<SavedTeam[]>(teamsStore.getAll())
    const now = Date.now()
    for (const team of teams) {
        if (typeof team.id === "number" && team.characters?.includes(id)) {
            teamsStore.put({
                ...team,
                characters: team.characters.filter((characterId) => characterId !== id),
                updatedAt: now,
            })
        }
    }

    await done
}

// ===== Equipos/Team ===== //
export const guardarEquipo = async (team: SavedTeam): Promise<StoredTeam> => {
    return withStore(TEAMS_STORE, "readwrite", async (store) => {
        const now = Date.now()
        const existing = typeof team.id === "number"
            ? await requestToPromise<SavedTeam | undefined>(store.get(team.id))
            : undefined

        const record: SavedTeam = {
            ...(typeof team.id === "number" ? { id: team.id } : {}),
            name: team.name.trim(),
            characters: [...team.characters],
            createdAt: existing?.createdAt ?? team.createdAt ?? now,
            updatedAt: now,
        }

        const key = await requestToPromise(store.put(record))
        return {
            ...record,
            id: Number(key),
            createdAt: record.createdAt ?? now,
            updatedAt: record.updatedAt ?? now,
        }
    })
}

export const obtenerEquipos = async (): Promise<StoredTeam[]> => {
    return withStore(TEAMS_STORE, "readonly", async (store) => {
        const records = await requestToPromise<SavedTeam[]>(store.getAll())
        return sortByUpdatedAt(records
            .flatMap((team) => {
                const id = normalizeId(team.id)
                return id === undefined ? [] : [{
                    ...team,
                    id,
                    characters: team.characters ?? [],
                    createdAt: team.createdAt ?? team.updatedAt ?? 0,
                    updatedAt: team.updatedAt ?? team.createdAt ?? 0,
                }]
            }))
    })
}

export const eliminarEquipo = async (id: number): Promise<void> => {
    return withStore(TEAMS_STORE, "readwrite", async (store) => {
        await requestToPromise(store.delete(id))
    })
}

// ===== Conos de luz ===== //
export const guardarConoLuz = async (lightCone: SavedLightCone): Promise<StoredLightCone> => {
    return withStore(LIGHT_CONES_STORE, "readwrite", async (store) => {
        const now = Date.now()
        const existing = typeof lightCone.id === "number"
            ? await requestToPromise<SavedLightCone | undefined>(store.get(lightCone.id))
            : undefined

        const record: SavedLightCone = {
            ...(typeof lightCone.id === "number" ? { id: lightCone.id } : {}),
            name: lightCone.name.trim(),
            image: lightCone.image ?? null,
            hp: lightCone.hp,
            atk: lightCone.atk,
            def: Number.isFinite(lightCone.def) ? lightCone.def : 0,
            spd: lightCone.spd,
            path: lightCone.path,
            level: lightCone.level,
            buffs: (lightCone.buffs ?? []).map((buff) => ({ ...buff })),
            createdAt: existing?.createdAt ?? lightCone.createdAt ?? now,
            updatedAt: now,
        }

        const key = await requestToPromise(store.put(record))
        return {
            ...record,
            id: Number(key),
            createdAt: record.createdAt ?? now,
            updatedAt: record.updatedAt ?? now,
        }
    })
}

export const obtenerConosLuz = async (): Promise<StoredLightCone[]> => {
    return withStore(LIGHT_CONES_STORE, "readonly", async (store) => {
        const records = await requestToPromise<SavedLightCone[]>(store.getAll())
        return sortByUpdatedAt(records
            .flatMap((record) => {
                const id = normalizeId(record.id)
                return id === undefined ? [] : [{
                    ...record,
                    id,
                    image: record.image ?? null,
                    def: Number.isFinite(record.def) ? record.def : 0,
                    buffs: record.buffs ?? [],
                    createdAt: record.createdAt ?? record.updatedAt ?? 0,
                    updatedAt: record.updatedAt ?? record.createdAt ?? 0,
                }]
            }))
    })
}

export const eliminarConoLuz = async (id: number): Promise<void> => {
    return withStore(LIGHT_CONES_STORE, "readwrite", async (store) => {
        await requestToPromise(store.delete(id))
    })
}

// ===== Reliquias ===== //
export const guardarReliquia = async (relic: SavedRelic): Promise<StoredRelic> => {
    return withStore(RELICS_STORE, "readwrite", async (store) => {
        const now = Date.now()
        const existing = typeof relic.id === "number"
            ? await requestToPromise<SavedRelic | undefined>(store.get(relic.id))
            : undefined

        const record: SavedRelic = {
            ...(typeof relic.id === "number" ? { id: relic.id } : {}),
            name: relic.name.trim(),
            mainStats: (relic.mainStats ?? []).map((stat) => ({ ...stat })),
            subStats: (relic.subStats ?? []).map((stat) => ({ ...stat })),
            buffs: (relic.buffs ?? []).map((buff) => ({ ...buff })),
            createdAt: existing?.createdAt ?? relic.createdAt ?? now,
            updatedAt: now,
        }

        const key = await requestToPromise(store.put(record))
        return {
            ...record,
            id: Number(key),
            createdAt: record.createdAt ?? now,
            updatedAt: record.updatedAt ?? now,
        }
    })
}

export const obtenerReliquias = async (): Promise<StoredRelic[]> => {
    return withStore(RELICS_STORE, "readonly", async (store) => {
        const records = await requestToPromise<SavedRelic[]>(store.getAll())
        return sortByUpdatedAt(records
            .flatMap((record) => {
                const id = normalizeId(record.id)
                return id === undefined ? [] : [{
                    ...record,
                    id,
                    mainStats: record.mainStats ?? [],
                    subStats: record.subStats ?? [],
                    buffs: record.buffs ?? [],
                    createdAt: record.createdAt ?? record.updatedAt ?? 0,
                    updatedAt: record.updatedAt ?? record.createdAt ?? 0,
                }]
            }))
    })
}

export const eliminarReliquia = async (id: number): Promise<void> => {
    return withStore(RELICS_STORE, "readwrite", async (store) => {
        await requestToPromise(store.delete(id))
    })
}


// ===== Operaciones Globales (Limpiar, Exportar, Importar) ===== //
export type { DatabaseExportData, ImportResult } from "@/lib/dbTransfer"

/**
 * Limpia todos los registros de personajes, equipos y conos de luz.
 */
export const limpiarBaseDeDatos = async (): Promise<void> => {
    const tx = await openTransaction([CHARACTERS_STORE, TEAMS_STORE, LIGHT_CONES_STORE, RELICS_STORE], "readwrite")
    const done = transactionDone(tx)
    tx.objectStore(CHARACTERS_STORE).clear()
    tx.objectStore(TEAMS_STORE).clear()
    tx.objectStore(LIGHT_CONES_STORE).clear()
    tx.objectStore(RELICS_STORE).clear()
    await done
}

/**
 * Exporta toda la base de datos (personajes y equipos).
 */
export const exportarBaseDeDatosCompleta = async (): Promise<DatabaseExportData> => {
    const [characters, teams, lightCones, relics] = await Promise.all([
        obtenerPersonajes(),
        obtenerEquipos(),
        obtenerConosLuz(),
        obtenerReliquias(),
    ])
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        type: "full",
        characters,
        teams,
        lightCones,
        relics,
    }
}

/**
 * Exporta un personaje individual por su id.
 */
export const exportarPersonajePorId = async (id: number): Promise<DatabaseExportData | null> => {
    const character = await obtenerPersonajePorId(id)
    if (!character) return null
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        type: "character",
        characters: [character],
    }
}

/**
 * Exporta un cono de luz individual por su id.
 */
export const exportarConoLuzPorId = async (id: number): Promise<DatabaseExportData | null> => {
    const lightCone = (await obtenerConosLuz()).find((item) => item.id === id)
    if (!lightCone) return null
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        type: "lightCone",
        characters: [],
        lightCones: [lightCone],
    }
}

/**
 * Exporta una reliquia individual por su id.
 */
export const exportarReliquiaPorId = async (id: number): Promise<DatabaseExportData | null> => {
    const relic = (await obtenerReliquias()).find((item) => item.id === id)
    if (!relic) return null
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        type: "relic",
        characters: [],
        relics: [relic],
    }
}

/**
 * Importa datos a la base de datos (personajes y opcionalmente equipos).
 * Puede operar en modo 'merge' (añadir) o 'replace' (limpia antes).
 */
export const importarDatos = async (
    data: DatabaseExportData,
    mode: "merge" | "replace" = "merge"
): Promise<ImportResult> => {
    if (!data || !Array.isArray(data.characters)) {
        throw new Error("El archivo no tiene un formato válido de exportación")
    }

    if (mode === "replace") {
        await limpiarBaseDeDatos()
    }

    let importedCharacters = 0
    let importedTeams = 0
    let importedLightCones = 0
    let importedRelics = 0

    // Si reemplaza o fusiona, mapeamos ids de personajes para reasignar ids a los equipos
    const characterIdMap = new Map<number, number>()
    const lightConeIdMap = new Map<number, number>()
    const relicIdMap = new Map<number, number>()

    if (Array.isArray(data.lightCones) && data.lightCones.length > 0) {
        for (const lightCone of data.lightCones) {
            const oldId = lightCone.id
            const lightConeToSave: SavedLightCone = { ...lightCone }
            if (mode === "merge") delete lightConeToSave.id
            const saved = await guardarConoLuz(lightConeToSave)
            if (typeof oldId === "number") {
                lightConeIdMap.set(oldId, saved.id)
            }
            importedLightCones++
        }
    }

    if (Array.isArray(data.relics) && data.relics.length > 0) {
        for (const relic of data.relics) {
            const relicToSave: SavedRelic = { ...relic }
            if (mode === "merge") delete relicToSave.id
            const saved = await guardarReliquia(relicToSave)
            if (typeof relic.id === "number") {
                relicIdMap.set(relic.id, saved.id)
            }
            importedRelics++
        }
    }

    for (const charBuild of data.characters) {
        const oldId = charBuild.id
        const equippedLightConeId = charBuild.character.lightConeId
        const equippedRelicSetId = charBuild.character.relicSetId
        const toSave: SavedCharacterBuild = {
            ...charBuild,
            character: {
                ...charBuild.character,
                ...(typeof equippedLightConeId === "number" && lightConeIdMap.has(equippedLightConeId)
                    ? { lightConeId: lightConeIdMap.get(equippedLightConeId) }
                    : {}),
                ...(typeof equippedRelicSetId === "number" && relicIdMap.has(equippedRelicSetId)
                    ? { relicSetId: relicIdMap.get(equippedRelicSetId) }
                    : {}),
            },
            ...(mode === "replace" ? { id: charBuild.id } : {}),
        }
        if (mode === "merge") {
            delete toSave.id
        }
        const saved = await guardarPersonaje(toSave)
        if (typeof oldId === "number") {
            characterIdMap.set(oldId, saved.id)
        }
        importedCharacters++
    }

    if (Array.isArray(data.teams) && data.teams.length > 0) {
        for (const team of data.teams) {
            const mappedCharacters = (team.characters ?? []).map((cid) =>
                characterIdMap.has(cid) ? characterIdMap.get(cid)! : cid
            )

            const teamToSave: SavedTeam = {
                name: team.name,
                characters: mappedCharacters,
                ...(mode === "replace" && typeof team.id === "number" ? { id: team.id } : {}),
            }
            await guardarEquipo(teamToSave)
            importedTeams++
        }
    }

    return {
        importedCharacters,
        importedTeams,
        importedLightCones,
        importedRelics,
    }
}
