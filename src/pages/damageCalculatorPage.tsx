import { useMemo, useState, type ChangeEvent, type SubmitEvent } from "react"
import { Link } from "react-router"
import { CalculatorIcon, CrosshairIcon, FolderOpenIcon, PlusIcon, ShieldIcon, SwordIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DamageHistory, type DamageHistoryEntry } from "@/components/damage/damageHistory"
import { DamageField as Field } from "@/components/damage/damageField"
import { DamageResult } from "@/components/damage/damageResult"
import { displayNumber } from "@/utils/displayNumber"
import { EnemyCard } from "@/components/damage/enemyCard"
import { EnemyEditor } from "@/components/damage/enemyEditor"
import { TeamMemberBadge } from "@/components/damage/teamMemberBadge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTeam } from "@/contexts/teamContext"
import Loader from "@/components/layout/loader"
import { attackTarget, attackType } from "@/const/battleData"
import { enemyDefault } from "@/const/enemyTemplate"
import type { EnemyData } from "@/schema/enemyData"
import type { AttackTarget, AttackType, Element } from "@/schema/statsData"
import type { StoredTeam } from "@/lib/indexedDB"
import { LoadTeamModal } from "@/components/myTeam/loadTeamModal"
import {
    calculateDamage,
    getStatValue,
    type DamageCalculationResult,
    type DamageType
} from "@/utils/calculateDamage"
import { ELEMENTS } from "@/const/element"
import { useTranslation } from 'react-i18next';
import uhEtoBleh from '@/assets/uh_eto_bleh.webp'

type AttackStat = "atk" | "hp" | "def"

const STAT_LABELS: Record<AttackStat, string> = {
    atk: "ATQ",
    hp: "HP",
    def: "DEF",
}

const DAMAGE_TYPE_LABELS: Record<DamageType, string> = {
    general: "Daño General",
    elation: "Exultación",
    superBreak: "Ultra Ruptura",
}

const MAX_ENEMIES = 7

type BounceTargetMode = "highestHp" | "lowestHp" | "evenly" | "random"

const BOUNCE_TARGET_LABELS: Record<BounceTargetMode, string> = {
    highestHp: "Enemigo con más vida",
    lowestHp: "Enemigo con menos vida",
    evenly: "Repartido equitativamente",
    random: "Aleatorio",
}

function createDefaultEnemy(index = 0): EnemyData {
    const baseName = enemyDefault.name || "Enemigo"
    return {
        ...enemyDefault,
        name: index === 0 ? baseName : `${baseName} ${index + 1}`,
        weaknesses: [...(enemyDefault.weaknesses ?? [enemyDefault.weakness])],
        elementalResistance: { ...enemyDefault.elementalResistance },
    }
}

interface HitGroup {
    id: string
    multiplier: number
    hits: number
    toughnessReduction: number
}

interface DamageSegment extends HitGroup {
    result: DamageCalculationResult
    targetName: string
}

interface DamageAttackResult {
    total: DamageCalculationResult
    segments: DamageSegment[]
}

const numberValue = (value: string): number => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
}

const getEnemyHpPercent = (enemy: EnemyData): number => {
    const maxHP = enemy.maxHP && enemy.maxHP > 0 ? enemy.maxHP : 100
    return Math.min(100, Math.max(0, ((enemy.hp ?? maxHP) / maxHP) * 100))
}

const getEnemyCurrentHP = (enemy: EnemyData): number => {
    const maxHP = enemy.maxHP && enemy.maxHP > 0 ? enemy.maxHP : 100
    return enemy.hp ?? maxHP
}

const getBounceHitAllocations = (
    hits: number,
    enemies: EnemyData[],
    activeEnemyIndex: number,
    mode: BounceTargetMode,
    evenHitOffset = 0
): { index: number; hits: number }[] => {
    const eligibleEnemies = enemies
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => getEnemyHpPercent(item) > 0)
        .sort(
            (left, right) =>
                (left.index - activeEnemyIndex + enemies.length) % enemies.length -
                (right.index - activeEnemyIndex + enemies.length) % enemies.length
        )
    const targets = eligibleEnemies.length > 0
        ? eligibleEnemies
        : [{ item: enemies[activeEnemyIndex], index: activeEnemyIndex }]

    if (mode === "highestHp" || mode === "lowestHp") {
        const target = targets.reduce((best, candidate) => {
            const hpDifference = getEnemyCurrentHP(candidate.item) - getEnemyCurrentHP(best.item)
            return mode === "highestHp"
                ? hpDifference > 0 ? candidate : best
                : hpDifference < 0 ? candidate : best
        })
        return [{ index: target.index, hits }]
    }

    const allocations = new Map<number, number>()
    if (mode === "evenly") {
        const hitsPerEnemy = Math.floor(hits / targets.length)
        const remainingHits = hits % targets.length
        targets.forEach(({ index }) => {
            if (hitsPerEnemy > 0) allocations.set(index, hitsPerEnemy)
        })
        for (let hit = 0; hit < remainingHits; hit += 1) {
            const target = targets[(evenHitOffset + hit) % targets.length]
            allocations.set(target.index, (allocations.get(target.index) ?? 0) + 1)
        }
    } else {
        for (let hit = 0; hit < hits; hit += 1) {
            const target = targets[Math.floor(Math.random() * targets.length)]
            allocations.set(target.index, (allocations.get(target.index) ?? 0) + 1)
        }
    }

    return Array.from(allocations, ([index, allocatedHits]) => ({
        index,
        hits: allocatedHits,
    }))
}

const getEnemyElementalResistance = (
    enemy: EnemyData,
    attackElement: Element
): number => {
    const weaknesses = enemy.weaknesses ?? [enemy.weakness]
    if (weaknesses.includes(attackElement)) return 0
    return enemy.elementalResistance[attackElement] ?? 20
}

export default function DamageCalculatorPage() {
    const { t } = useTranslation('stats');
    const { activeTeam, buildsById, teamMembers, teamStats, teams, isLoading } = useTeam()
    const [isLoadTeamOpen, setIsLoadTeamOpen] = useState(false)
    const [selectedMemberId, setSelectedMemberId] = useState("")
    const [attackElement, setAttackElement] = useState<Element>("physical")
    const [attackStat, setAttackStat] = useState<AttackStat>("atk")
    const [attackCategory, setAttackCategory] = useState<AttackType>("basic")
    const [skillMultiplier, setSkillMultiplier] = useState("100")
    const [adjacentSkillMultiplier, setAdjacentSkillMultiplier] = useState("50")
    const [attackTargetType, setAttackTargetType] = useState<AttackTarget>("single")
    const [bounceTargetMode, setBounceTargetMode] = useState<BounceTargetMode>("highestHp")
    const [hitMultiplier, setHitMultiplier] = useState("100")
    const [hitCount, setHitCount] = useState("1")
    const [hitToughnessReduction, setHitToughnessReduction] = useState("30")
    const [hitGroups, setHitGroups] = useState<HitGroup[]>([])
    const [hitGroupError, setHitGroupError] = useState("")
    const [damageType, setDamageType] = useState<DamageType>("general")
    const [enemies, setEnemies] = useState<EnemyData[]>(() => [createDefaultEnemy(0)])
    const [activeEnemyIndex, setActiveEnemyIndex] = useState(0)
    const [editingEnemyIndex, setEditingEnemyIndex] = useState<number | null>(null)
    const [hasAttacked, setHasAttacked] = useState(false)
    const [damageHistory, setDamageHistory] = useState<DamageHistoryEntry[]>([])
    const [damageHistoryMode, setDamageHistoryMode] = useState<"nonCritical" | "critical">("nonCritical")

    // Elation-specific inputs
    const [punchline, setPunchline] = useState("0")
    const [certifiedBanger, setCertifiedBanger] = useState("0")
    const [hasCertifiedBanger, setHasCertifiedBanger] = useState(false)

    // Super Break-specific inputs
    const [toughnessReduction, setToughnessReduction] = useState("30")
    const [toughnessEfficiency, setToughnessEfficiency] = useState("0")

    const chosenMember =
        teamMembers.find((member) => String(member.id) === selectedMemberId) ??
        teamMembers[0] ??
        null
    const memberStats = chosenMember ? teamStats[chosenMember.id]?.total : null
    const enemy = enemies[activeEnemyIndex] ?? enemies[0]
    const editingEnemy = editingEnemyIndex !== null ? enemies[editingEnemyIndex] ?? null : null

    const result = useMemo<DamageAttackResult | null>(() => {
        if (!hasAttacked || !chosenMember || !memberStats) return null
        const character = chosenMember.build.character
        const createSharedInput = (target: EnemyData) => ({
            damageType,
            baseStat: getStatValue(attackStat, character, memberStats),
            damageBonus: memberStats.dmg,
            elementalDamageBonus: memberStats.elementalDmg[attackElement],
            typeDamageBonus: memberStats.typeDamage[attackCategory],
            originalDmg: memberStats.originalDmg,
            critRate: memberStats.propCrit,
            critDamage: memberStats.dmgCrit,
            attackerLevel: Number(character.lvl) || 80,
            enemyLevel: target.lvl,
            enemyResistance: getEnemyElementalResistance(target, attackElement),
            resistancePenetration: memberStats.penRes,
            defenseReduction: (target.defenseReduction ?? 0) + memberStats.redDef,
            // defenseIgnore: target.defenseIgnore ?? 0,
            defenseIgnore: memberStats.redDef ?? 0,
            vulnerability: (target.vulnerability ?? 0) + memberStats.vul,
            mitigation: target.mitigation ?? 0,
            toughnessBroken: target.toughnessBroken ?? false,

            // Elation
            elation: memberStats.elation,
            merrymake: memberStats.merrymake,
            punchline: numberValue(punchline),
            certifiedBanger: numberValue(certifiedBanger),
            hasCertifiedBanger,

            // Super Break
            toughnessReduction: numberValue(toughnessReduction),
            toughnessEfficiency: numberValue(toughnessEfficiency),
            breakEffect: memberStats.breakEffect,
            breakDamage: memberStats.breakDamage,
            superBreakDamage: memberStats.superBreakDamage,
        })
        const groups = attackTargetType === "bounce"
            ? hitGroups
            : [{
                id: "single-hit",
                multiplier: numberValue(skillMultiplier),
                hits: 1,
                toughnessReduction: numberValue(toughnessReduction),
            }]
        const groupHitOffsets = attackTargetType === "bounce" && bounceTargetMode === "evenly"
            ? groups.map((_, index) =>
                groups.slice(0, index).reduce((total, previousGroup) => total + previousGroup.hits, 0)
            )
            : []
        const segments = groups.flatMap((group, groupIndex) => {
            const allocations = attackTargetType === "bounce"
                ? getBounceHitAllocations(
                    group.hits,
                    enemies,
                    activeEnemyIndex,
                    bounceTargetMode,
                    groupHitOffsets[groupIndex] ?? 0
                )
                : [{ index: activeEnemyIndex, hits: group.hits }]
            return allocations.map(({ index, hits }) => {
                const target = enemies[index] ?? enemy
                return {
                    ...group,
                    id: `${group.id}-${index}`,
                    hits,
                    targetName: target.name || "Enemigo",
                    result: calculateDamage({
                        ...createSharedInput(target),
                        skillMultiplier: group.multiplier,
                        toughnessReduction:
                            damageType === "superBreak" && attackTargetType === "bounce"
                                ? group.toughnessReduction
                                : numberValue(toughnessReduction),
                    }),
                }
            })
        })
        const firstResult = segments[0]?.result
        if (!firstResult) return null

        const total = segments.reduce(
            (accumulator, segment) => ({
                ...accumulator,
                baseDamage: accumulator.baseDamage + segment.result.baseDamage * segment.hits,
                nonCritical: accumulator.nonCritical + segment.result.nonCritical * segment.hits,
                critical: accumulator.critical + segment.result.critical * segment.hits,
                expected: accumulator.expected + segment.result.expected * segment.hits,
                ...(accumulator.effectiveToughnessReduction !== undefined &&
                    segment.result.effectiveToughnessReduction !== undefined
                    ? {
                        effectiveToughnessReduction:
                            accumulator.effectiveToughnessReduction +
                            segment.result.effectiveToughnessReduction * segment.hits,
                    }
                    : {}),
            }),
            { ...firstResult, baseDamage: 0, nonCritical: 0, critical: 0, expected: 0 }
        )

        return { total, segments }
    }, [
        hasAttacked, chosenMember, memberStats, skillMultiplier, enemy, enemies, activeEnemyIndex,
        attackElement, attackCategory, attackStat, damageType, punchline, certifiedBanger,
        hasCertifiedBanger, toughnessReduction, toughnessEfficiency,
        attackTargetType, bounceTargetMode, hitGroups,
    ])

    const affectedEnemyResults = useMemo(() => {
        if (!hasAttacked || !chosenMember || !memberStats) return []
        if (attackTargetType !== "blast" && attackTargetType !== "aoe") return []

        const character = chosenMember.build.character
        const targets = enemies
            .map((item, index) => ({ item, index }))
            .filter(
                ({ index }) =>
                    index !== activeEnemyIndex &&
                    (attackTargetType === "aoe" ||
                        (attackTargetType === "blast" && Math.abs(index - activeEnemyIndex) === 1))
            )

        return targets.map(({ item, index }) => {
            const calc = calculateDamage({
                damageType,
                baseStat: getStatValue(attackStat, character, memberStats),
                damageBonus: memberStats.dmg,
                elementalDamageBonus: memberStats.elementalDmg[attackElement],
                typeDamageBonus: memberStats.typeDamage[attackCategory],
                originalDmg: memberStats.originalDmg,
                critRate: memberStats.propCrit,
                critDamage: memberStats.dmgCrit,
                attackerLevel: Number(character.lvl) || 80,
                enemyLevel: item.lvl,
                enemyResistance: getEnemyElementalResistance(item, attackElement),
                resistancePenetration: memberStats.penRes,
                defenseReduction: (item.defenseReduction ?? 0) + memberStats.redDef,
                defenseIgnore: memberStats.redDef ?? 0,
                vulnerability: (item.vulnerability ?? 0) + memberStats.vul,
                mitigation: item.mitigation ?? 0,
                toughnessBroken: item.toughnessBroken ?? false,
                elation: memberStats.elation,
                merrymake: memberStats.merrymake,
                punchline: numberValue(punchline),
                certifiedBanger: numberValue(certifiedBanger),
                hasCertifiedBanger,
                toughnessReduction: numberValue(toughnessReduction),
                toughnessEfficiency: numberValue(toughnessEfficiency),
                breakEffect: memberStats.breakEffect,
                breakDamage: memberStats.breakDamage,
                superBreakDamage: memberStats.superBreakDamage,
                skillMultiplier:
                    attackTargetType === "blast"
                        ? numberValue(skillMultiplier) * numberValue(adjacentSkillMultiplier) * 0.01
                        : numberValue(skillMultiplier),
            })

            return {
                index,
                enemy: item,
                result: calc,
            }
        })
    }, [
        hasAttacked, chosenMember, memberStats, enemies, activeEnemyIndex,
        attackTargetType, damageType, attackStat, attackElement, attackCategory,
        punchline, certifiedBanger, hasCertifiedBanger,
        toughnessReduction, toughnessEfficiency, skillMultiplier,
        adjacentSkillMultiplier,
    ])

    const isMultiTargetAttack = attackTargetType === "blast" || attackTargetType === "aoe"
    const hitEnemyResults = isMultiTargetAttack && result
        ? [
            { index: activeEnemyIndex, enemy, result: result.total, isPrimaryTarget: true },
            ...affectedEnemyResults.map((affected) => ({ ...affected, isPrimaryTarget: false })),
        ]
        : []
    const totalHitDamage = hitEnemyResults.reduce(
        (total, hit) => ({
            nonCritical: total.nonCritical + hit.result.nonCritical,
            critical: total.critical + hit.result.critical,
        }),
        { nonCritical: 0, critical: 0 }
    )

    const updateEnemy = <K extends keyof EnemyData>(key: K, value: EnemyData[K]) => {
        if (editingEnemyIndex === null) return
        setEnemies((current) =>
            current.map((item, index) => (index === editingEnemyIndex ? { ...item, [key]: value } : item))
        )
    }

    const addEnemy = () => {
        if (enemies.length >= MAX_ENEMIES) return
        setEnemies((current) => {
            if (current.length >= MAX_ENEMIES) return current
            const next = [...current, createDefaultEnemy(current.length)]
            setActiveEnemyIndex(next.length - 1)
            return next
        })
    }

    const removeEnemy = (indexToRemove: number) => {
        if (enemies.length <= 1) return
        setEnemies((current) => current.filter((_, index) => index !== indexToRemove))
        setActiveEnemyIndex((current) => {
            if (current === indexToRemove) return Math.max(0, indexToRemove - 1)
            if (current > indexToRemove) return current - 1
            return current
        })
        setEditingEnemyIndex((current) => {
            if (current === null) return null
            if (current === indexToRemove) return null
            if (current > indexToRemove) return current - 1
            return current
        })
    }

    const handleTeamLoaded = (_team: StoredTeam, firstLoadedCharacterId: number) => {
        setSelectedMemberId(String(firstLoadedCharacterId))
        const element = buildsById.get(firstLoadedCharacterId)?.character.element
        if (element !== null && element !== undefined) setAttackElement(element)
        setHasAttacked(false)
    }

    const handleEnemyImage = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (file?.type.startsWith("image/")) updateEnemy("image", file)
        event.target.value = ""
    }

    const handleAttack = (event: SubmitEvent) => {
        event.preventDefault()
        if (!chosenMember || !memberStats) return
        if (attackTargetType === "bounce" && hitGroups.length === 0) {
            setHitGroupError("Agrega al menos un grupo de impactos para calcular el rebote")
            return
        }
        setHitGroupError("")
        if (damageType === "superBreak") setDamageHistoryMode("nonCritical")
        setHasAttacked(true)
    }

    const registerDamage = () => {
        if (!result || !chosenMember) return

        const isAreaAttack = attackTargetType === "blast" || attackTargetType === "aoe"
        const affectedDamage = isAreaAttack
            ? affectedEnemyResults.reduce(
                (total, affected) => total + (
                    damageHistoryMode === "critical"
                        ? affected.result.critical
                        : affected.result.nonCritical
                ),
                0
            )
            : 0
        const damage = (
            damageHistoryMode === "critical"
                ? result.total.critical
                : result.total.nonCritical
        ) + affectedDamage

        setDamageHistory((current) => [
            ...current,
            {
                id: crypto.randomUUID(),
                characterName: chosenMember.name,
                damageType: DAMAGE_TYPE_LABELS[damageType],
                element: attackElement,
                attackCategory: t(`battle.attackType.${attackCategory}`),
                enemyName: isAreaAttack
                    ? `${enemy.name || "Enemigo"} + ${affectedEnemyResults.length} objetivo${affectedEnemyResults.length === 1 ? "" : "s"}`
                    : enemy.name || "Enemigo",
                damageLabel: damageHistoryMode === "critical" ? "Crítico" : "Sin crítico",
                damage,
                registeredAt: Date.now(),
            },
        ])
    }

    const addHitGroup = () => {
        const rawMultiplier = hitMultiplier.trim()
        const rawHits = hitCount.trim()
        const multiplier = Number(hitMultiplier)
        const hits = Number(hitCount)
        if (!rawMultiplier || !Number.isFinite(multiplier) || multiplier < 0) {
            setHitGroupError("Ingresa un multiplicador válido (mayor o igual a 0)")
            return
        }
        if (!rawHits || !Number.isInteger(hits) || hits < 1) {
            setHitGroupError("La cantidad de impactos debe ser un entero mayor o igual a 1")
            return
        }
        const rawToughnessReduction = hitToughnessReduction.trim()
        const groupToughnessReduction = Number(hitToughnessReduction)
        if (
            damageType === "superBreak" &&
            (!rawToughnessReduction ||
                !Number.isFinite(groupToughnessReduction) ||
                groupToughnessReduction < 0)
        ) {
            setHitGroupError("Ingresa una reducción de firmeza válida (mayor o igual a 0)")
            return
        }
        setHitGroups((current) => [
            ...current,
            {
                id: crypto.randomUUID(),
                multiplier,
                hits,
                toughnessReduction: damageType === "superBreak"
                    ? groupToughnessReduction
                    : numberValue(toughnessReduction),
            },
        ])
        setHitGroupError("")
    }

    const toggleWeakness = (element: Element) => {
        if (editingEnemyIndex === null || !editingEnemy) return
        const weaknesses = editingEnemy.weaknesses ?? [editingEnemy.weakness]
        const isCurrentlyWeak = weaknesses.includes(element)
        const nextWeaknesses = isCurrentlyWeak
            ? weaknesses.filter((weakness) => weakness !== element)
            : [...weaknesses, element]

        // Si se marca la debilidad -> resistencia elemental pasa a 0.
        // Si se desmarca -> resistencia elemental pasa a 20.
        const nextResistance = isCurrentlyWeak ? 20 : 0

        setEnemies((current) =>
            current.map((item, index) =>
                index === editingEnemyIndex
                    ? {
                        ...item,
                        weakness: nextWeaknesses[0] ?? "physical",
                        weaknesses: nextWeaknesses,
                        elementalResistance: {
                            ...item.elementalResistance,
                            [element]: nextResistance,
                        },
                    }
                    : item
            )
        )
    }

    const canCrit = damageType !== "superBreak"

    if (isLoading) {
        return (
            <main className="mx-auto w-full max-w-6xl p-4 md:px-8">
                <Loader />
            </main>
        )
    }

    if (teamMembers.length === 0 && teams.length === 0) {
        return (
            <main className="mx-auto flex flex-col min-h-[60vh] w-full max-w-6xl items-center justify-center p-4 md:px-8">

                <Card className="w-full max-w-lg text-center">
                    <CardHeader>
                        <img src={uhEtoBleh} alt="uh Eto Bleh" className="mx-auto mb-3 w-52" />

                        <CardTitle className="text-xl">No hay personajes en tu equipo</CardTitle>
                        <CardDescription>
                            Agrega personajes a un equipo para usar la calculadora de daño.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild>
                            <Link to="/teams">Ir a equipos</Link>
                        </Button>
                    </CardContent>
                </Card>
            </main>
        )
    }

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 md:px-8">
            <header className="rounded-2xl border bg-muted/40 p-5 md:p-6">
                <div className="flex items-center gap-3">
                    <CalculatorIcon size={28} className="text-primary" />
                    <div>
                        <h1 className="text-2xl font-semibold">Calculadora de daño</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Simula el daño de una habilidad con las estadísticas y buffs de tu equipo.
                        </p>
                    </div>
                </div>
            </header>

            <form onSubmit={handleAttack} className="flex flex-col gap-5">
                <section className="rounded-2xl border bg-muted/40 p-4 md:p-6">
                    <div className="mb-4 flex items-center gap-2">
                        <CrosshairIcon size={22} className="text-primary" />
                        <h2 className="text-lg font-semibold">Equipo y ataque</h2>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Field label="Equipo seleccionado">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsLoadTeamOpen(true)}
                                disabled={isLoading}
                                className="w-full justify-between font-normal text-foreground"
                            >
                                <span className="truncate">
                                    {activeTeam?.name ?? "Seleccionar equipo..."}
                                </span>
                                <FolderOpenIcon size={18} className="shrink-0 text-muted-foreground" />
                            </Button>
                        </Field>

                        <Field label="Tipo de daño">
                            <Select value={damageType} onValueChange={(value) => setDamageType(value as DamageType)}>
                                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {(Object.entries(DAMAGE_TYPE_LABELS) as [DamageType, string][]).map(([key, label]) => (
                                        <SelectItem key={key} value={key}>{label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field label="Alcance del ataque">
                            <Select
                                value={attackTargetType}
                                onValueChange={(value) => {
                                    setAttackTargetType(value as AttackTarget)
                                    setHasAttacked(false)
                                    setHitGroupError("")
                                }}
                            >
                                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {attackTarget.map((target) => (
                                        <SelectItem key={target} value={target}>
                                            {t(`battle.attackTarget.${target}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field label="Tipo de ataque">
                            <Select
                                value={attackCategory}
                                onValueChange={(value) => setAttackCategory(value as AttackType)}
                            >
                                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {attackType.map((type) => (
                                        <SelectItem key={type} value={type}>
                                            {t(`battle.attackType.${type}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                        <Field label="Elemento del ataque">
                            <Select value={attackElement} onValueChange={(value) => setAttackElement(value as Element)}>
                                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {ELEMENTS.map((element) => (
                                        <SelectItem key={element} value={element}>{t(`elements.${element}`)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>

                        {damageType === "general" && (
                            <Field label="Stat base">
                                <Select value={attackStat} onValueChange={(value) => setAttackStat(value as AttackStat)}>
                                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {(["atk", "hp", "def"] as AttackStat[]).map((stat) => (
                                            <SelectItem key={stat} value={stat}>{STAT_LABELS[stat]}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>
                        )}

                        {attackTargetType !== "bounce" && (
                            <Field label={damageType === "superBreak" ? "Multiplicador de UltraRuptura" : "Multiplicador del ataque"}>
                                <div className="relative flex items-center">
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={skillMultiplier}
                                        onChange={(event) => setSkillMultiplier(event.target.value)}
                                        required
                                    />
                                    <span className="absolute right-3 text-sm text-muted-foreground pointer-events-none">
                                        %
                                    </span>
                                </div>
                            </Field>
                        )}

                        {attackTargetType === "blast" && (
                            <Field label="Multiplicador de adyacentes">
                                <div className="relative flex items-center">
                                    <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="any"
                                        value={adjacentSkillMultiplier}
                                        onChange={(event) => setAdjacentSkillMultiplier(event.target.value)}
                                        required
                                    />
                                    <span className="absolute right-3 text-sm text-muted-foreground pointer-events-none">
                                        %
                                    </span>
                                </div>
                            </Field>
                        )}
                    </div>

                    {attackTargetType === "bounce" && (
                        <div className="mt-4 border p-4">
                            <div className="mb-4 max-w-sm">
                                <Field label="Objetivo del rebote">
                                    <Select
                                        value={bounceTargetMode}
                                        onValueChange={(value) => setBounceTargetMode(value as BounceTargetMode)}
                                    >
                                        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {(Object.entries(BOUNCE_TARGET_LABELS) as [BounceTargetMode, string][]).map(([key, label]) => (
                                                <SelectItem key={key} value={key}>{label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>
                            </div>
                            <h3 className="font-medium">Grupos de impactos del rebote</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Agrega cada multiplicador y cuántas veces impacta. Por ejemplo: 100% × 1 y 50% × 3.
                            </p>
                            <div className={`mt-3 grid items-end gap-3 ${damageType === "superBreak" ? "sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]" : "sm:grid-cols-[1fr_1fr_auto]"}`}>
                                <Field label={damageType === "superBreak" ? "Multiplicador de UltraRuptura (%)" : "Multiplicador de habilidad (%)"}>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={hitMultiplier}
                                        onChange={(event) => setHitMultiplier(event.target.value)}
                                        required
                                    />
                                </Field>
                                {damageType === "superBreak" && (
                                    <Field label="Reducción de firmeza del grupo">
                                        <Input
                                            type="number"
                                            min="0"
                                            step="any"
                                            value={hitToughnessReduction}
                                            onChange={(event) => setHitToughnessReduction(event.target.value)}
                                            required
                                        />
                                    </Field>
                                )}
                                <Field label="Cantidad de impactos">
                                    <Input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={hitCount}
                                        onChange={(event) => setHitCount(event.target.value)}
                                        required
                                    />
                                </Field>
                                <Button type="button" onClick={addHitGroup}>Añadir grupo</Button>
                            </div>
                            {hitGroupError && <p role="alert" className="mt-2 text-sm text-destructive">{hitGroupError}</p>}
                            {hitGroups.length > 0 && (
                                <ul className="mt-4 flex flex-col gap-2">
                                    {hitGroups.map((group) => (
                                        <li key={group.id} className="flex items-center justify-between gap-3 rounded-md bg-muted/50 px-3 py-2 text-sm">
                                            <span>
                                                {group.multiplier}% · {group.hits} {group.hits === 1 ? "impacto" : "impactos"}
                                                {damageType === "superBreak" && ` · Reducción de firmeza: ${group.toughnessReduction}`}
                                            </span>
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="sm"
                                                aria-label={`Eliminar grupo ${group.multiplier}% con ${group.hits} impactos`}
                                                onClick={() => {
                                                    setHitGroups((current) => current.filter((item) => item.id !== group.id))
                                                    setHasAttacked(false)
                                                }}
                                            >
                                                Eliminar
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {/* Campos específicos de Exultación */}
                    {damageType === "elation" && (
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 p-4 border border-exultation">
                            <label className="flex cursor-pointer items-center gap-2 self-end border px-3 py-2 text-sm">
                                <Checkbox
                                    checked={hasCertifiedBanger}
                                    onCheckedChange={(checked) => setHasCertifiedBanger(checked === true)}
                                />
                                <span>Es el "Momento Aha"</span>
                            </label>
                            {hasCertifiedBanger ? (
                                <Field label="Puntos de Chistes">
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={punchline}
                                        onChange={(event) => setPunchline(event.target.value)}
                                    />
                                </Field>
                            ) : (
                                <Field label="Cantidad de Bien Hecho">
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={certifiedBanger}
                                        onChange={(event) => setCertifiedBanger(event.target.value)}
                                    />
                                </Field>
                                
                            )}
                        </div>
                    )}

                    {/* Campos específicos de Super Break */}
                    {damageType === "superBreak" && (
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {attackTargetType !== "bounce" && (
                                <Field label="Reducción de firmeza del ataque">
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={toughnessReduction}
                                        onChange={(event) => setToughnessReduction(event.target.value)}
                                    />
                                </Field>
                            )}
                            <Field label="Eficiencia de ruptura (%)">
                                <Input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={toughnessEfficiency}
                                    onChange={(event) => setToughnessEfficiency(event.target.value)}
                                />
                            </Field>
                        </div>
                    )}

                        {teamMembers.length > 0 ? (
                            <>
                        
                            <p className="text-sm mt-3">Personaje que ataca</p>
                            <div className="flex flex-wrap gap-2">
                                {teamMembers.map((member) => (
                                    <TeamMemberBadge
                                        key={member.id}
                                        member={member}
                                        selected={chosenMember?.id === member.id}
                                        onClick={() => {
                                            setSelectedMemberId(String(member.id))
                                            const element = member.build.character.element
                                            if (element !== null) setAttackElement(element)
                                        }}
                                    />
                                ))}
                            </div>
                            </>
                        ) : (
                            <p className="border border-dashed mt-3 px-3 py-2 text-sm text-muted-foreground w-fit">
                                Selecciona un equipo
                            </p>
                        )}

                </section>

                <section className="rounded-2xl border bg-muted/40 p-4 md:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <ShieldIcon size={22} className="text-primary" />
                            <h2 className="text-lg font-semibold">Enemigos</h2>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addEnemy}
                            disabled={enemies.length >= MAX_ENEMIES}
                        >
                            <PlusIcon size={16} />
                            Agregar enemigo
                        </Button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {enemies.map((item, index) => {
                            const isActive = index === activeEnemyIndex
                            const isAffected =
                                !isActive &&
                                (attackTargetType === "aoe" ||
                                    (attackTargetType === "blast" && Math.abs(index - activeEnemyIndex) === 1))

                            return (
                                <EnemyCard
                                    key={index}
                                    enemy={item}
                                    isActive={isActive}
                                    isAffected={isAffected}
                                    canRemove={enemies.length > 1}
                                    onSelect={() => setActiveEnemyIndex(index)}
                                    onEdit={() => setEditingEnemyIndex(index)}
                                    onRemove={() => removeEnemy(index)}
                                    translateElement={(element) => t(`elements.${element}`)}
                                />
                            )
                        })}
                    </div>
                </section>

                <EnemyEditor
                    enemy={editingEnemy}
                    open={editingEnemy !== null}
                    onOpenChange={(open) => {
                        if (!open) setEditingEnemyIndex(null)
                    }}
                    onUpdate={updateEnemy}
                    onToggleWeakness={toggleWeakness}
                    onImageChange={handleEnemyImage}
                    translateElement={(element) => t(`elements.${element}`)}
                    numberValue={numberValue}
                />

                <Button type="submit" size="lg" className="h-11 self-start px-6" disabled={!chosenMember || !memberStats}>
                    <SwordIcon size={19} />
                    Atacar y calcular daño
                </Button>
            </form>

            {result && chosenMember && memberStats && (
                <section aria-live="polite" className="rounded-2xl border border-primary/30 bg-primary/5 p-4 md:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-semibold">Resultado del ataque</h2>
                            <p className="text-sm text-muted-foreground">
                                {chosenMember.name} · {DAMAGE_TYPE_LABELS[damageType]} · {[attackElement]} · {attackTargetType === "bounce"
                                    ? `Rebote: ${BOUNCE_TARGET_LABELS[bounceTargetMode]}`
                                    : enemy.name || "Enemigo"}
                            </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {attackTargetType === "bounce" || hitEnemyResults.length > 1
                                ? "Daño total del ataque"
                                : "Daño estimado por impacto"}
                        </p>
                    </div>
                    <div className={`grid gap-3 ${canCrit ? "sm:grid-cols-2" : "sm:grid-cols-1 max-w-sm"}`}>
                        <DamageResult
                            label={hitEnemyResults.length > 1 ? "Daño total sin crítico" : "Sin crítico"}
                            value={hitEnemyResults.length > 1 ? totalHitDamage.nonCritical : result.total.nonCritical}
                        />
                        {canCrit && (
                            <DamageResult
                                label={hitEnemyResults.length > 1 ? "Daño total crítico" : "Crítico"}
                                value={hitEnemyResults.length > 1 ? totalHitDamage.critical : result.total.critical}
                                highlighted
                            />
                        )}
                    </div>
                    {hitEnemyResults.length > 0 && (
                        <div className="mt-4  border bg-background/60 p-4">
                            <h3 className="text-sm font-medium">Enemigos golpeados ({hitEnemyResults.length})</h3>
                            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {hitEnemyResults.map(({ index, enemy: affected, result: affectedResult, isPrimaryTarget }) => (
                                    <div key={index} className="border bg-background/80 p-3 text-sm">
                                        <p className="font-medium">
                                            {affected.name || "Enemigo"} <span className="text-xs text-muted-foreground">(Nv. {affected.lvl})</span>
                                            {isPrimaryTarget && (
                                                <span className="ml-1 text-xs text-primary">(Objetivo)</span>
                                            )}
                                        </p>
                                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                            <span>Sin crítico: <strong className="text-foreground tabular-nums">{displayNumber(affectedResult.nonCritical)}</strong></span>
                                            {canCrit && (
                                                <span>Crítico: <strong className="text-foreground tabular-nums">{displayNumber(affectedResult.critical)}</strong></span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        {canCrit && (
                            <div className="flex gap-1 border p-1" aria-label="Tipo de daño a registrar">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={damageHistoryMode === "nonCritical" ? "default" : "ghost"}
                                    onClick={() => setDamageHistoryMode("nonCritical")}
                                >
                                    Sin crítico
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={damageHistoryMode === "critical" ? "default" : "ghost"}
                                    onClick={() => setDamageHistoryMode("critical")}
                                >
                                    Crítico
                                </Button>
                            </div>
                        )}
                        <Button type="button" onClick={registerDamage}>
                            <PlusIcon size={18} />
                            Registrar daño
                        </Button>
                    </div>
                    {attackTargetType === "bounce" && (
                        <div className="mt-4 border bg-background/60 p-4">
                            <h3 className="font-medium">Desglose de impactos</h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {result.segments.reduce((total, segment) => total + segment.hits, 0)} impactos en total
                            </p>
                            <ul className="mt-2 flex flex-col gap-2 text-sm text-muted-foreground">
                                {result.segments.map((segment) => (
                                    <li key={segment.id}>
                                        {segment.targetName} · {segment.multiplier}% {damageType === "superBreak" ? "de UltraRuptura" : "de habilidad"}
                                        {damageType === "superBreak" && ` · firmeza efectiva: ${segment.result.effectiveToughnessReduction?.toFixed(2)}`}
                                        {" · "}{segment.hits} {segment.hits === 1 ? "impacto" : "impactos"} · {displayNumber(segment.result.expected)} por impacto · subtotal: {displayNumber(segment.result.expected * segment.hits)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <details className="mt-4 text-sm">
                        <summary className="cursor-pointer font-medium">Ver detalles del cálculo</summary>
                        <ul className="mt-3 grid gap-2 text-muted-foreground sm:grid-cols-2">
                            {damageType === "general" && (
                                <>
                                    <li>Stat usada: {displayNumber(getStatValue(attackStat, chosenMember.build.character, memberStats))}</li>
                                    <li>Aumento de Daño Mult: x{result.total.damageBoostMultiplier?.toFixed(1)}</li>
                                </>
                            )}

                            {/* <li>Daño base: {displayNumber(result.total.baseDamage)}</li> */}
                            <li>Original DMG Mult: x{result.total.originalDmgMultiplier.toFixed(1)}</li>
                            <li>Defensa Mult: {(result.total.defenseMultiplier * 100).toFixed(1)}%</li>
                            <li>RES Elemental Mult: {result.total.effectiveResistance.toFixed(0)}% (x{result.total.resistanceMultiplier.toFixed(1)})</li>
                            <li>vulnerabilidad Mult: x{result.total.vulnerabilityMultiplier.toFixed(1)}</li>
                            <li>Mitigación Mult: x{(result.total.mitigationMultiplier).toFixed(1)}</li>
                            <li>Fimeza rota Mult: x{result.total.brokenMultiplier.toFixed(1)}</li>
                            {damageType === "elation" && (
                                <>
                                    <li>Exultación Mult: x{result.total.elationMultiplier?.toFixed(3)}</li>
                                    <li>Punchline Mult: x{result.total.punchlineMultiplier?.toFixed(3)}</li>
                                    <li>Merrymake Mult: x{result.total.merrymakeMultiplier?.toFixed(3)}</li>
                                </>
                            )}
                            {damageType === "superBreak" && (
                                <>
                                    <li>Reducción de firmeza efectiva: {result.total.effectiveToughnessReduction?.toFixed(2)}</li>
                                    <li>Efecto de ruptura Mult: x{result.total.breakEffectMultiplier?.toFixed(3)}</li>
                                    <li>Daño de ruptura Mult: x{result.total.breakDmgMultiplier?.toFixed(3)}</li>
                                    <li>Super Break DMG Mult: x{result.total.superBreakDmgMultiplier?.toFixed(3)}</li>
                                </>
                            )}
                        </ul>
                    </details>
                    {/* <p className="mt-4 text-xs text-muted-foreground">
                        Fórmula de daño basada en las mecánicas de HSR: incluye DEF, RES, vulnerabilidad, mitigación, multiplicador de firmeza rota y crítico.
                    </p> */}
                </section>
            )}
            <DamageHistory
                entries={damageHistory}
                onRemove={(id) => setDamageHistory((current) => current.filter((entry) => entry.id !== id))}
                onClear={() => setDamageHistory([])}
            />
            {/* Modal para seleccionar equipo */}
            <LoadTeamModal
                open={isLoadTeamOpen}
                onOpenChange={setIsLoadTeamOpen}
                onTeamSelect={handleTeamLoaded}
            />
        </main>
    )
}

