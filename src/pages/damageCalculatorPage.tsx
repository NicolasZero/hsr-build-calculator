import { useMemo, useState, type ChangeEvent, type SubmitEvent } from "react"
import { Link } from "react-router"
import { CalculatorIcon, CrosshairIcon, FolderOpenIcon, ImageIcon, PencilSimpleIcon, PlusIcon, ShieldIcon, SwordIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DamageHistory, type DamageHistoryEntry } from "@/components/damage/damageHistory"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTeam } from "@/contexts/teamContext"
import Loader from "@/components/layout/loader"
import { attackTarget } from "@/const/battleData"
import { enemyDefault } from "@/const/enemyTemplate"
import type { EnemyData } from "@/schema/enemyData"
import type { AttackTarget, Element } from "@/schema/statsData"
import { useBlobUrl } from "@/hooks/useBlobUrl"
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
    elation: "Daño de Exultación",
    superBreak: "Daño de Super Break",
}

const MAX_ENEMIES = 7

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
}

interface DamageAttackResult {
    total: DamageCalculationResult
    segments: DamageSegment[]
}

const numberValue = (value: string): number => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
}

const displayNumber = (value: number): string =>
    new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 }).format(Math.round(value))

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

export default function DamageCalculatorPage() {
    const { t } = useTranslation('stats');
    const { activeTeam, teamMembers, teamStats, teams, isLoading } = useTeam()
    const [isLoadTeamOpen, setIsLoadTeamOpen] = useState(false)
    const [selectedMemberId, setSelectedMemberId] = useState("")
    const [attackElement, setAttackElement] = useState<Element>("physical")
    const [attackStat, setAttackStat] = useState<AttackStat>("atk")
    const [skillMultiplier, setSkillMultiplier] = useState("100")
    const [attackTargetType, setAttackTargetType] = useState<AttackTarget>("single")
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

    // Elation-specific inputs
    const [punchline, setPunchline] = useState("0")
    const [certifiedBanger, setCertifiedBanger] = useState("0")
    const [hasCertifiedBanger, setHasCertifiedBanger] = useState(false)

    // Super Break-specific inputs
    const [toughnessReduction, setToughnessReduction] = useState("30")
    const [toughnessEfficiency, setToughnessEfficiency] = useState("0")

    const chosenMember =
        teamMembers.find((member) => String(member.id) === selectedMemberId) ?? null
    const memberStats = chosenMember ? teamStats[chosenMember.id]?.total : null
    const enemy = enemies[activeEnemyIndex] ?? enemies[0]
    const editingEnemy = editingEnemyIndex !== null ? enemies[editingEnemyIndex] ?? null : null
    const editingEnemyImageUrl = useBlobUrl(editingEnemy?.image)

    const result = useMemo<DamageAttackResult | null>(() => {
        if (!hasAttacked || !chosenMember || !memberStats) return null
        const character = chosenMember.build.character
        const effectiveResistance = enemy.elementalResistance[attackElement] ?? 0

        const sharedInput = {
            damageType,
            baseStat: getStatValue(attackStat, character, memberStats),
            damageBonus: memberStats.dmg,
            originalDmg: memberStats.originalDmg,
            critRate: memberStats.propCrit,
            critDamage: memberStats.dmgCrit,
            attackerLevel: Number(character.lvl) || 80,
            enemyLevel: enemy.lvl,
            enemyResistance: effectiveResistance,
            resistancePenetration: memberStats.penRes,
            defenseReduction: (enemy.defenseReduction ?? 0) + memberStats.redDef,
            // defenseIgnore: enemy.defenseIgnore ?? 0,
            defenseIgnore: memberStats.redDef ?? 0,
            vulnerability: (enemy.vulnerability ?? 0) + memberStats.vul,
            mitigation: enemy.mitigation ?? 0,
            toughnessBroken: enemy.toughnessBroken ?? false,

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
        }
        const groups = attackTargetType === "bounce"
            ? hitGroups
            : [{
                id: "single-hit",
                multiplier: numberValue(skillMultiplier),
                hits: 1,
                toughnessReduction: numberValue(toughnessReduction),
            }]
        const segments = groups.map((group) => ({
            ...group,
            result: calculateDamage({
                ...sharedInput,
                skillMultiplier: group.multiplier,
                toughnessReduction:
                    damageType === "superBreak" && attackTargetType === "bounce"
                        ? group.toughnessReduction
                        : numberValue(toughnessReduction),
            }),
        }))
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
        hasAttacked, chosenMember, memberStats, skillMultiplier, enemy,
        attackElement, attackStat, damageType, punchline, certifiedBanger,
        hasCertifiedBanger, toughnessReduction, toughnessEfficiency,
        attackTargetType, hitGroups,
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
                originalDmg: memberStats.originalDmg,
                critRate: memberStats.propCrit,
                critDamage: memberStats.dmgCrit,
                attackerLevel: Number(character.lvl) || 80,
                enemyLevel: item.lvl,
                enemyResistance: item.elementalResistance[attackElement] ?? 0,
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
                skillMultiplier: numberValue(skillMultiplier),
            })

            return {
                index,
                enemy: item,
                result: calc,
            }
        })
    }, [
        hasAttacked, chosenMember, memberStats, enemies, activeEnemyIndex,
        attackTargetType, damageType, attackStat, attackElement,
        punchline, certifiedBanger, hasCertifiedBanger,
        toughnessReduction, toughnessEfficiency, skillMultiplier,
    ])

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

    const handleTeamLoaded = () => {
        setSelectedMemberId("")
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
        setHasAttacked(true)
    }

    const registerDamage = () => {
        if (!result || !chosenMember) return

        setDamageHistory((current) => [
            ...current,
            {
                id: crypto.randomUUID(),
                characterName: chosenMember.name,
                damageType: DAMAGE_TYPE_LABELS[damageType],
                element: attackElement,
                enemyName: enemy.name || "Enemigo",
                damageLabel: "Sin crítico",
                damage: result.total.nonCritical,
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
                <img src={uhEtoBleh} alt="uh Eto Bleh" className="mx-auto mb-3 w-52" />

                <Card className="w-full max-w-lg text-center">
                    <CardHeader>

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
                        <Field label="Personaje que ataca">
                            <Select
                                value={selectedMemberId}
                                onValueChange={setSelectedMemberId}
                                disabled={teamMembers.length === 0}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Elige un integrante" />
                                </SelectTrigger>
                                <SelectContent>
                                    {teamMembers.map((member) => (
                                        <SelectItem key={member.id} value={String(member.id)}>
                                            {member.slot}. {member.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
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
                        <Field label="Tipo de ataque">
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
                            <Field label={damageType === "superBreak" ? "Multiplicador de UltraRuptura (%)" : "Multiplicador de habilidad (%)"}>
                                <Input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={skillMultiplier}
                                    onChange={(event) => setSkillMultiplier(event.target.value)}
                                    required
                                />
                            </Field>
                        )}
                    </div>

                    {attackTargetType === "bounce" && (
                        <div className="mt-4 rounded-lg border p-4">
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
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <label className="flex cursor-pointer items-center gap-2 self-end rounded-lg border px-3 py-2 text-sm">
                                <Checkbox
                                    checked={hasCertifiedBanger}
                                    onCheckedChange={(checked) => setHasCertifiedBanger(checked === true)}
                                />
                                <span>Tiene Certified Banger</span>
                            </label>
                            {hasCertifiedBanger ? (
                                <Field label="Certified Banger (stacks)">
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={certifiedBanger}
                                        onChange={(event) => setCertifiedBanger(event.target.value)}
                                    />
                                </Field>
                            ) : (
                                <Field label="Punchline (stacks)">
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={punchline}
                                        onChange={(event) => setPunchline(event.target.value)}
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

                    {teamMembers.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {teamMembers.map((member) => (
                                <TeamMemberBadge
                                    key={member.id}
                                    member={member}
                                    selected={chosenMember?.id === member.id}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border bg-muted/40 p-4 md:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <ShieldIcon size={22} className="text-primary" />
                            <h2 className="text-lg font-semibold">
                                Enemigos ({enemies.length}/{MAX_ENEMIES})
                            </h2>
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

                <Dialog
                    open={editingEnemy !== null}
                    onOpenChange={(open) => {
                        if (!open) setEditingEnemyIndex(null)
                    }}
                >
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Editar enemigo</DialogTitle>
                            <DialogDescription>
                                Configura el nombre, nivel, debilidades y opciones avanzadas del enemigo.
                            </DialogDescription>
                        </DialogHeader>

                        {editingEnemy && (
                            <div className="space-y-5">
                                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
                                    <div className="grid content-start gap-4 sm:grid-cols-2">
                                        <Field label="Nombre">
                                            <Input
                                                value={editingEnemy.name}
                                                onChange={(event) => updateEnemy("name", event.target.value)}
                                            />
                                        </Field>
                                        <Field label="Nivel">
                                            <Input
                                                type="number"
                                                min="1"
                                                value={editingEnemy.lvl}
                                                onChange={(event) =>
                                                    updateEnemy("lvl", Math.max(1, numberValue(event.target.value)))
                                                }
                                            />
                                        </Field>
                                        <div className="sm:col-span-2">
                                            <span className="text-sm font-medium">Debilidades elementales</span>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {ELEMENTS.map((element) => {
                                                    const selected = (
                                                        editingEnemy.weaknesses ?? [editingEnemy.weakness]
                                                    ).includes(element)
                                                    return (
                                                        <label
                                                            key={element}
                                                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${selected
                                                                ? "border-primary bg-primary/10"
                                                                : "bg-background/50"
                                                                }`}
                                                        >
                                                            <Checkbox
                                                                checked={selected}
                                                                onCheckedChange={() => toggleWeakness(element)}
                                                            />
                                                            <span>{t(`elements.${element}`)}</span>
                                                        </label>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                    <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed bg-background/40 p-3 text-center text-sm text-muted-foreground">
                                        {editingEnemyImageUrl ? (
                                            <img
                                                src={editingEnemyImageUrl}
                                                alt={`Imagen de ${editingEnemy.name || "enemigo"}`}
                                                className="h-40 w-full rounded-lg object-cover"
                                            />
                                        ) : (
                                            <>
                                                <ImageIcon size={28} className="mb-2" />
                                                Añadir imagen del enemigo
                                            </>
                                        )}
                                        <input
                                            className="sr-only"
                                            type="file"
                                            accept="image/*"
                                            onChange={handleEnemyImage}
                                        />
                                    </label>
                                </div>

                                <div className="rounded-xl border bg-background/40 p-4">
                                    <p className="font-medium">Opciones avanzadas del enemigo</p>
                                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {ELEMENTS.map((element) => (
                                            <Field key={element} label={`RES ${t(`elements.${element}`)} (%)`}>
                                                <Input
                                                    type="number"
                                                    step="any"
                                                    value={editingEnemy.elementalResistance[element]}
                                                    onChange={(event) => {
                                                        if (editingEnemyIndex === null) return
                                                        const value = numberValue(event.target.value)
                                                        setEnemies((current) =>
                                                            current.map((item, index) =>
                                                                index === editingEnemyIndex
                                                                    ? {
                                                                        ...item,
                                                                        elementalResistance: {
                                                                            ...item.elementalResistance,
                                                                            [element]: value,
                                                                        },
                                                                    }
                                                                    : item
                                                            )
                                                        )
                                                    }}
                                                />
                                            </Field>
                                        ))}
                                        <Field label="Reducción de DEF (%)">
                                            <Input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="any"
                                                value={editingEnemy.defenseReduction ?? 0}
                                                onChange={(event) =>
                                                    updateEnemy("defenseReduction", numberValue(event.target.value))
                                                }
                                            />
                                        </Field>
                                        <Field label="Vulnerabilidad (%)">
                                            <Input
                                                type="number"
                                                min="0"
                                                step="any"
                                                value={editingEnemy.vulnerability ?? 0}
                                                onChange={(event) =>
                                                    updateEnemy("vulnerability", numberValue(event.target.value))
                                                }
                                            />
                                        </Field>
                                        <Field label="Mitigación de daño (%)">
                                            <Input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="any"
                                                value={editingEnemy.mitigation ?? 0}
                                                onChange={(event) =>
                                                    updateEnemy("mitigation", numberValue(event.target.value))
                                                }
                                            />
                                        </Field>
                                        <label className="flex cursor-pointer items-center gap-2 self-end rounded-lg border px-3 py-2 text-sm">
                                            <Checkbox
                                                checked={editingEnemy.toughnessBroken ?? false}
                                                onCheckedChange={(checked) =>
                                                    updateEnemy("toughnessBroken", checked === true)
                                                }
                                            />
                                            <span>Firmeza rota</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}

                        <DialogFooter>
                            <Button type="button" onClick={() => setEditingEnemyIndex(null)}>
                                Listo
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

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
                                {chosenMember.name} · {DAMAGE_TYPE_LABELS[damageType]} · {[attackElement]} · {enemy.name || "Enemigo"}
                            </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {attackTargetType === "bounce" ? "Daño total del ataque" : "Daño estimado por impacto"}
                        </p>
                    </div>
                    <div className={`grid gap-3 ${canCrit ? "sm:grid-cols-2" : "sm:grid-cols-1 max-w-sm"}`}>
                        <DamageResult label="Sin crítico" value={result.total.nonCritical} />
                        {canCrit && (
                            <DamageResult label="Crítico" value={result.total.critical} highlighted />
                        )}
                    </div>
                    {affectedEnemyResults.length > 0 && (
                        <div className="mt-4 rounded-xl border bg-background/60 p-4">
                            <h3 className="text-sm font-medium">Enemigos afectados ({affectedEnemyResults.length})</h3>
                            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {affectedEnemyResults.map(({ index, enemy: affected, result: affectedResult }) => (
                                    <div key={index} className="rounded-lg border bg-background/80 p-3 text-sm">
                                        <p className="font-medium">
                                            {affected.name || "Enemigo"} <span className="text-xs text-muted-foreground">(Nv. {affected.lvl})</span>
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
                    <Button type="button" className="mt-4" onClick={registerDamage}>
                        <PlusIcon size={18} />
                        Registrar daño
                    </Button>
                    {attackTargetType === "bounce" && (
                        <div className="mt-4 rounded-lg border bg-background/60 p-4">
                            <h3 className="font-medium">Desglose de impactos</h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {result.segments.reduce((total, segment) => total + segment.hits, 0)} impactos en total
                            </p>
                            <ul className="mt-2 flex flex-col gap-2 text-sm text-muted-foreground">
                                {result.segments.map((segment) => (
                                    <li key={segment.id}>
                                        {segment.multiplier}% {damageType === "superBreak" ? "de UltraRuptura" : "de habilidad"}
                                        {damageType === "superBreak" && ` · firmeza efectiva: ${segment.result.effectiveToughnessReduction?.toFixed(2)}`}
                                        {" · "}{segment.hits} {segment.hits === 1 ? "impacto" : "impactos"} · {displayNumber(segment.result.expected)} por impacto · subtotal: {displayNumber(segment.result.expected * segment.hits)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <details className="mt-4 text-sm">
                        <summary className="cursor-pointer font-medium">Ver desglose del cálculo</summary>
                        <ul className="mt-3 grid gap-2 text-muted-foreground sm:grid-cols-2">
                            {damageType === "general" && (
                                <li>Stat usada: {displayNumber(getStatValue(attackStat, chosenMember.build.character, memberStats))}</li>
                            )}
                            <li>Daño base: {displayNumber(result.total.baseDamage)}</li>
                            <li>Original DMG Mult: x{result.total.originalDmgMultiplier.toFixed(3)}</li>
                            <li>Multiplicador DEF: {(result.total.defenseMultiplier * 100).toFixed(1)}%</li>
                            <li>RES efectiva: {result.total.effectiveResistance.toFixed(1)}% (x{result.total.resistanceMultiplier.toFixed(3)})</li>
                            <li>Multiplicador de vulnerabilidad: x{result.total.vulnerabilityMultiplier.toFixed(3)}</li>
                            <li>Mitigación restante: {(result.total.mitigationMultiplier * 100).toFixed(1)}%</li>
                            <li>Broken Mult: x{result.total.brokenMultiplier.toFixed(1)}</li>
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
                    <p className="mt-4 text-xs text-muted-foreground">
                        Fórmula de daño basada en las mecánicas de HSR: incluye DEF, RES, vulnerabilidad, mitigación, multiplicador de firmeza rota y crítico.
                    </p>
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

function DamageResult({
    label,
    value,
    highlighted = false,
}: {
    label: string
    value: number
    highlighted?: boolean
}) {
    return (
        <div className={`rounded-xl border p-4 ${highlighted ? "border-primary bg-primary/10" : "bg-background/60"}`}>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${highlighted ? "text-primary" : ""}`}>
                {displayNumber(value)}
            </p>
        </div>
    )
}

function TeamMemberBadge({
    member,
    selected,
}: {
    member: ReturnType<typeof useTeam>["teamMembers"][number]
    selected: boolean
}) {
    const imageUrl = useBlobUrl(member.build.character.image)

    return (
        <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${selected ? "border-primary bg-primary/10" : "bg-background/50"}`}>
            {imageUrl ? (
                <img src={imageUrl} alt="" className="size-8 rounded-full object-cover" />
            ) : (
                <span className="flex size-8 items-center justify-center rounded-full bg-muted font-semibold">
                    {member.name.slice(0, 1).toUpperCase()}
                </span>
            )}
            <span><span className="text-muted-foreground">{member.slot}.</span> {member.name}</span>
        </div>
    )
}

function EnemyCard({
    enemy,
    isActive,
    isAffected,
    canRemove,
    onSelect,
    onEdit,
    onRemove,
    translateElement,
}: {
    enemy: EnemyData
    isActive: boolean
    isAffected: boolean
    canRemove: boolean
    onSelect: () => void
    onEdit: () => void
    onRemove: () => void
    translateElement: (element: Element) => string
}) {
    const imageUrl = useBlobUrl(enemy.image)
    const weaknesses = enemy.weaknesses ?? [enemy.weakness]

    return (
        <div
            onClick={onSelect}
            className={`flex cursor-pointer flex-col justify-between gap-3 rounded-xl border p-3 transition-colors ${isActive
                ? "border-primary bg-primary/10"
                : isAffected
                    ? "border-amber-500/50 bg-amber-500/10"
                    : "bg-background/60 hover:bg-background/80"
                }`}
        >
            <div className="flex items-start gap-3">
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={`Imagen de ${enemy.name || "enemigo"}`}
                        className="size-12 shrink-0 rounded-lg object-cover"
                    />
                ) : (
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <ShieldIcon size={20} />
                    </div>
                )}
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-medium">{enemy.name || "Enemigo"}</p>
                        {isActive && (
                            <span className="shrink-0 rounded bg-primary/20 px-1.5 py-0.5 text-xs font-medium text-primary">
                                Objetivo
                            </span>
                        )}
                        {!isActive && isAffected && (
                            <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                                Afectado
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground">Nivel {enemy.lvl}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                        {weaknesses.map((element) => (
                            <span
                                key={element}
                                className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
                            >
                                {translateElement(element)}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(event) => {
                        event.stopPropagation()
                        onEdit()
                    }}
                >
                    <PencilSimpleIcon size={14} />
                    Editar
                </Button>
                {canRemove && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(event) => {
                            event.stopPropagation()
                            onRemove()
                        }}
                        aria-label={`Eliminar ${enemy.name || "enemigo"}`}
                    >
                        <TrashIcon size={14} />
                    </Button>
                )}
            </div>
        </div>
    )
}
