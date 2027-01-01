import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cloneSkillKit, createDpsSingleTargetSkillKit, skillKitPresets, type SkillKitPresetId } from "@/data/skillKitPresets"
import type {
    CharacterSkillKit,
    DamageElement,
    DotConfig,
    DotType,
    FollowUpConfig,
    FollowUpTrigger,
    HitDistribution,
    ScalingStat,
    SkillDefinition,
    SkillEffect,
    SkillEffectType,
    TargetType,
} from "@/types/skillKit"

type EditableSkillType = "basic" | "skill" | "ultimate" | "talent" | "followUp"

const skillTabs: EditableSkillType[] = ["basic", "skill", "ultimate", "talent", "followUp"]
const dotTypes: DotType[] = ["bleed", "burn", "shock", "wind_shear"]
const followUpTriggers: FollowUpTrigger[] = [
    "on_ally_attack",
    "on_enemy_broken",
    "on_hit_taken",
    "on_stack_full",
    "on_ally_ultimate",
]
const targets: TargetType[] = [
    "single_enemy",
    "blast",
    "aoe_enemy",
    "bounce",
    "single_ally",
    "all_allies",
    "self",
]
const elements: DamageElement[] = [
    "physical",
    "fire",
    "ice",
    "lightning",
    "wind",
    "quantum",
    "imaginary",
    "none",
]
const scalingStats: ScalingStat[] = ["atk", "hp", "def"]
const effectTypes: SkillEffectType[] = [
    "buff",
    "debuff",
    "heal",
    "shield",
    "action_advance",
    "energy_regen",
    "sp_change",
    "apply_dot",
    "add_stack",
]

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="space-y-1 text-xs font-medium text-muted-foreground">
            <span className="block">{label}</span>
            {children}
        </label>
    )
}

function createTalent(): SkillDefinition {
    return {
        id: crypto.randomUUID(),
        name: "Talento",
        type: "talent",
        spCost: 0,
        energyGain: 0,
        targetType: "self",
        damageType: "none",
        toughnessDamage: 0,
        hits: [{ ratio: 1, toughnessRatio: 1 }],
        effects: [],
    }
}

function createFollowUp(): FollowUpConfig {
    return {
        trigger: "on_ally_attack",
        requiredStacks: 3,
        cooldownTurns: 0,
        skill: {
            id: crypto.randomUUID(),
            name: "Ataque adicional",
            type: "followup",
            spCost: 0,
            energyGain: 10,
            targetType: "single_enemy",
            damageType: "physical",
            scalingStat: "atk",
            multiplier: 1.5,
            toughnessDamage: 30,
            hits: [{ ratio: 1, toughnessRatio: 1 }],
            effects: [],
        },
    }
}

function createDefaultDot(): DotConfig {
    return {
        dotType: "burn",
        multiplier: 2,
        scalingStat: "atk",
        duration: 2,
    }
}

function withLocalizedNames(
    kit: CharacterSkillKit,
    translate: (key: string) => string
): CharacterSkillKit {
    return {
        ...kit,
        basic: { ...kit.basic, name: translate("combat.basic") },
        skill: { ...kit.skill, name: translate("combat.skill") },
        ultimate: { ...kit.ultimate, name: translate("skillKit.skillTypes.ultimate") },
        ...(kit.talent
            ? { talent: { ...kit.talent, name: translate("skillKit.skillTypes.talent") } }
            : {}),
        ...(kit.followUp
            ? {
                followUp: {
                    ...kit.followUp,
                    skill: { ...kit.followUp.skill, name: translate("skillKit.skillTypes.followUp") },
                },
            }
            : {}),
    }
}

export function SkillKitEditor({
    skillKit,
    onChange,
}: {
    skillKit?: CharacterSkillKit
    onChange: (skillKit: CharacterSkillKit) => void
}) {
    const { t } = useTranslation()
    const fallbackKit = useMemo(
        () => withLocalizedNames(createDpsSingleTargetSkillKit(), t),
        [t]
    )
    const kit = skillKit ?? fallbackKit
    const [activeSkillType, setActiveSkillType] = useState<EditableSkillType>("basic")
    const [selectedPreset, setSelectedPreset] = useState<SkillKitPresetId>("dps-single-target")
    const showTalent = Boolean(kit.talent)
    const showFollowUp = Boolean(kit.followUp)
    const activeSkill: SkillDefinition | undefined = activeSkillType === "followUp"
        ? kit.followUp?.skill
        : kit[activeSkillType]

    const updateSkill = (update: (skill: SkillDefinition) => SkillDefinition) => {
        if (!activeSkill) return
        if (activeSkillType === "followUp") {
            if (!kit.followUp) return
            onChange({
                ...kit,
                followUp: { ...kit.followUp, skill: update(kit.followUp.skill) },
            })
            return
        }
        onChange({ ...kit, [activeSkillType]: update(activeSkill) })
    }

    const updateFollowUp = (changes: Partial<FollowUpConfig>) => {
        if (!kit.followUp) return
        onChange({ ...kit, followUp: { ...kit.followUp, ...changes } })
    }

    const applyPreset = () => {
        const preset = skillKitPresets.find(({ id }) => id === selectedPreset)
        if (!preset) return
        onChange(withLocalizedNames(cloneSkillKit(preset.kit), t))
        setActiveSkillType("basic")
    }

    const changeHitCount = (count: number) => {
        updateSkill((skill) => {
            const hits = skill.hits.slice(0, count)
            while (hits.length < count) hits.push({ ratio: 0, toughnessRatio: 0 })
            return { ...skill, hits }
        })
    }

    const distributeHits = () => {
        updateSkill((skill) => {
            const ratio = 1 / skill.hits.length
            return {
                ...skill,
                hits: skill.hits.map(() => ({ ratio, toughnessRatio: ratio })),
            }
        })
    }

    const updateHit = (index: number, field: keyof HitDistribution, value: number) => {
        updateSkill((skill) => ({
            ...skill,
            hits: skill.hits.map((hit, hitIndex) =>
                hitIndex === index ? { ...hit, [field]: Math.max(0, Math.min(1, value / 100)) } : hit
            ),
        }))
    }

    const updateEffect = (index: number, changes: Partial<SkillEffect>) => {
        updateSkill((skill) => ({
            ...skill,
            effects: skill.effects.map((effect, effectIndex) =>
                effectIndex === index ? { ...effect, ...changes } : effect
            ),
        }))
    }

    const addEffect = () => {
        updateSkill((skill) => ({
            ...skill,
            effects: [
                ...skill.effects,
                {
                    id: crypto.randomUUID(),
                    type: "buff",
                    stat: "atk_percent",
                    value: 0.1,
                    duration: 1,
                    target: "self",
                    chance: 1,
                },
            ],
        }))
    }

    const removeEffect = (id: string) => {
        updateSkill((skill) => ({
            ...skill,
            effects: skill.effects.filter((effect) => effect.id !== id),
        }))
    }

    return (
        <section className="space-y-5 border bg-muted/40 p-4">
            <header>
                <h2 className="text-xl font-semibold text-primary">{t("skillKit.title")}</h2>
                <p className="text-sm text-muted-foreground">{t("skillKit.description")}</p>
            </header>

            <div className="flex flex-col gap-2 sm:flex-row">
                <Field label={t("skillKit.quickPreset")}>
                    <select
                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                        value={selectedPreset}
                        onChange={(event) => setSelectedPreset(event.target.value as SkillKitPresetId)}
                    >
                        {skillKitPresets.map((preset) => (
                            <option key={preset.id} value={preset.id}>{t(`skillKit.presets.${preset.id}`)}</option>
                        ))}
                    </select>
                </Field>
                <div className="flex items-end">
                    <Button type="button" variant="outline" onClick={applyPreset}>{t("skillKit.applyPreset")}</Button>
                </div>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("skillKit.skills")}>
                {skillTabs
                    .filter((type) => (type !== "talent" || showTalent) && (type !== "followUp" || showFollowUp))
                    .map((type) => (
                        <Button
                            key={type}
                            type="button"
                            size="sm"
                            variant={activeSkillType === type ? "default" : "outline"}
                            role="tab"
                            aria-selected={activeSkillType === type}
                            onClick={() => setActiveSkillType(type)}
                        >
                            {t(`skillKit.skillTypes.${type}`)}
                        </Button>
                    ))}
                {!showTalent && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                            onChange({ ...kit, talent: createTalent() })
                            setActiveSkillType("talent")
                        }}
                    >
                        {t("skillKit.addTalent")}
                    </Button>
                )}
                {showTalent && (
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                            const withoutTalent = { ...kit }
                            delete withoutTalent.talent
                            onChange(withoutTalent)
                            setActiveSkillType("basic")
                        }}
                    >
                        {t("skillKit.removeTalent")}
                    </Button>
                )}
                {!showFollowUp && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                            onChange({ ...kit, followUp: createFollowUp() })
                            setActiveSkillType("followUp")
                        }}
                    >
                        {t("skillKit.addFollowUp")}
                    </Button>
                )}
                {showFollowUp && (
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                            const withoutFollowUp = { ...kit }
                            delete withoutFollowUp.followUp
                            onChange(withoutFollowUp)
                            setActiveSkillType("basic")
                        }}
                    >
                        {t("skillKit.removeFollowUp")}
                    </Button>
                )}
            </div>

            {activeSkillType === "followUp" && kit.followUp && (
                <section className="space-y-3 rounded-lg border bg-background p-3">
                    <h3 className="font-semibold">{t("skillKit.followUpConfig")}</h3>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <Field label={t("skillKit.followUpTrigger")}>
                            <select
                                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                value={kit.followUp.trigger}
                                onChange={(event) => updateFollowUp({ trigger: event.target.value as FollowUpTrigger })}
                            >
                                {followUpTriggers.map((trigger) => (
                                    <option key={trigger} value={trigger}>{t(`skillKit.followUpTriggers.${trigger}`)}</option>
                                ))}
                            </select>
                        </Field>
                        {kit.followUp.trigger === "on_stack_full" && (
                            <Field label={t("skillKit.requiredStacks")}>
                                <Input
                                    type="number"
                                    min={1}
                                    max={50}
                                    step={1}
                                    value={kit.followUp.requiredStacks ?? 3}
                                    onChange={(event) => updateFollowUp({
                                        requiredStacks: Math.max(1, Math.min(50, Math.trunc(Number(event.target.value) || 1))),
                                    })}
                                />
                            </Field>
                        )}
                        <Field label={t("skillKit.cooldownTurns")}>
                            <Input
                                type="number"
                                min={0}
                                max={10}
                                step={1}
                                value={kit.followUp.cooldownTurns ?? 0}
                                onChange={(event) => updateFollowUp({
                                    cooldownTurns: Math.max(0, Math.min(10, Math.trunc(Number(event.target.value) || 0))),
                                })}
                            />
                        </Field>
                    </div>
                </section>
            )}

            {activeSkill && (
                <div className="space-y-5">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label={t("skillKit.name")}>
                            <Input value={activeSkill.name} onChange={(event) => updateSkill((skill) => ({ ...skill, name: event.target.value }))} />
                        </Field>
                        <Field label={t("skillKit.target")}>
                            <select
                                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                value={activeSkill.targetType}
                                onChange={(event) => updateSkill((skill) => ({ ...skill, targetType: event.target.value as TargetType }))}
                            >
                                {targets.map((target) => <option key={target} value={target}>{t(`skillKit.targets.${target}`)}</option>)}
                            </select>
                        </Field>
                        <Field label={t("skillKit.element")}>
                            <select
                                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                value={activeSkill.damageType}
                                onChange={(event) => updateSkill((skill) => ({ ...skill, damageType: event.target.value as DamageElement }))}
                            >
                                {elements.map((element) => <option key={element} value={element}>{t(`combat.${element}`)}</option>)}
                            </select>
                        </Field>
                        <Field label={t("skillKit.descriptionField")}>
                            <Input value={activeSkill.description ?? ""} onChange={(event) => updateSkill((skill) => ({ ...skill, description: event.target.value }))} />
                        </Field>
                        <Field label={t("skillKit.spCost")}>
                            <Input type="number" min={-5} max={5} step={1} value={activeSkill.spCost} onChange={(event) => updateSkill((skill) => ({ ...skill, spCost: Math.max(-5, Math.min(5, Math.trunc(Number(event.target.value) || 0))) }))} />
                        </Field>
                        <Field label={t("skillKit.energyGain")}>
                            <Input type="number" min={0} max={200} value={activeSkill.energyGain} onChange={(event) => updateSkill((skill) => ({ ...skill, energyGain: Math.max(0, Math.min(200, Number(event.target.value) || 0)) }))} />
                        </Field>
                        {activeSkillType === "ultimate" && (
                            <Field label={t("skillKit.energyCost")}>
                                <Input type="number" min={0} max={300} value={activeSkill.energyCost ?? ""} onChange={(event) => updateSkill((skill) => ({ ...skill, energyCost: event.target.value === "" ? undefined : Math.max(0, Math.min(300, Number(event.target.value) || 0)) }))} />
                            </Field>
                        )}
                    </div>

                    {activeSkill.damageType !== "none" && (
                        <section className="space-y-3 rounded-lg border bg-background p-3">
                            <h3 className="font-semibold">{t("skillKit.damage")}</h3>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <Field label={t("skillKit.scalingStat")}>
                                    <select
                                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                        value={activeSkill.scalingStat ?? "atk"}
                                        onChange={(event) => updateSkill((skill) => ({ ...skill, scalingStat: event.target.value as ScalingStat }))}
                                    >
                                        {scalingStats.map((stat) => <option key={stat} value={stat}>{t(`skillKit.stats.${stat}`)}</option>)}
                                    </select>
                                </Field>
                                <Field label={t("skillKit.multiplierPercent")}>
                                    <Input type="number" min={0} step={1} value={((activeSkill.multiplier ?? 0) * 100)} onChange={(event) => updateSkill((skill) => ({ ...skill, multiplier: Math.max(0, Number(event.target.value) / 100 || 0) }))} />
                                </Field>
                                {activeSkill.targetType === "blast" && (
                                    <Field label={t("skillKit.adjacentMultiplierPercent")}>
                                        <Input type="number" min={0} step={1} value={((activeSkill.adjacentMultiplier ?? 0) * 100)} onChange={(event) => updateSkill((skill) => ({ ...skill, adjacentMultiplier: Math.max(0, Number(event.target.value) / 100 || 0) }))} />
                                    </Field>
                                )}
                                <Field label={t("skillKit.toughnessDamage")}>
                                    <Input type="number" min={0} value={activeSkill.toughnessDamage} onChange={(event) => updateSkill((skill) => ({ ...skill, toughnessDamage: Math.max(0, Number(event.target.value) || 0) }))} />
                                </Field>
                                {activeSkill.targetType === "bounce" && (
                                    <Field label={t("skillKit.bounceCount")}>
                                        <Input type="number" min={1} max={20} step={1} value={activeSkill.bounceCount ?? 1} onChange={(event) => updateSkill((skill) => ({ ...skill, bounceCount: Math.max(1, Math.min(20, Math.trunc(Number(event.target.value) || 1))) }))} />
                                    </Field>
                                )}
                            </div>
                        </section>
                    )}

                    <section className="space-y-3 rounded-lg border bg-background p-3">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h3 className="font-semibold">{t("skillKit.hitEditor")}</h3>
                                <p className="text-xs text-muted-foreground">{t("skillKit.hitHint")}</p>
                            </div>
                            <div className="flex items-end gap-2">
                                <Field label={t("skillKit.hitCount")}>
                                    <Input
                                        className="w-24"
                                        type="number"
                                        min={1}
                                        max={20}
                                        step={1}
                                        value={activeSkill.hits.length}
                                        onChange={(event) => changeHitCount(Math.max(1, Math.min(20, Math.trunc(Number(event.target.value) || 1))))}
                                    />
                                </Field>
                                <Button type="button" size="sm" variant="outline" onClick={distributeHits}>{t("skillKit.distributeHits")}</Button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            {activeSkill.hits.map((hit, index) => (
                                <div key={index} className="grid grid-cols-[auto_1fr_1fr] items-center gap-2">
                                    <span className="text-xs text-muted-foreground">{t("skillKit.hitNumber", { number: index + 1 })}</span>
                                    <Field label={t("skillKit.damageRatioPercent")}>
                                        <Input type="number" min={0} max={100} step={0.1} value={(hit.ratio * 100).toFixed(1)} onChange={(event) => updateHit(index, "ratio", Number(event.target.value) || 0)} />
                                    </Field>
                                    <Field label={t("skillKit.toughnessRatioPercent")}>
                                        <Input type="number" min={0} max={100} step={0.1} value={(hit.toughnessRatio * 100).toFixed(1)} onChange={(event) => updateHit(index, "toughnessRatio", Number(event.target.value) || 0)} />
                                    </Field>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="space-y-3 rounded-lg border bg-background p-3">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h3 className="font-semibold">{t("skillKit.effects")}</h3>
                                <p className="text-xs text-muted-foreground">{t("skillKit.effectsHint")}</p>
                            </div>
                            <Button type="button" size="sm" variant="outline" onClick={addEffect}>{t("skillKit.addEffect")}</Button>
                        </div>
                        {activeSkill.effects.length === 0 && <p className="text-sm text-muted-foreground">{t("skillKit.noEffects")}</p>}
                        {activeSkill.effects.map((effect, index) => (
                            <article key={effect.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-2 lg:grid-cols-4">
                                <Field label={t("skillKit.effectType")}>
                                    <select
                                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                        value={effect.type}
                                        onChange={(event) => {
                                            const nextType = event.target.value as SkillEffectType
                                            updateEffect(index, {
                                                type: nextType,
                                                ...(nextType === "apply_dot"
                                                    ? { dot: effect.dot ?? createDefaultDot() }
                                                    : {}),
                                            })
                                        }}
                                    >
                                        {effectTypes.map((type) => <option key={type} value={type}>{t(`skillKit.effectTypes.${type}`)}</option>)}
                                    </select>
                                </Field>
                                {effect.type === "apply_dot" ? (
                                    <>
                                        <Field label={t("skillKit.dotType")}>
                                            <select
                                                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                                value={effect.dot?.dotType ?? "burn"}
                                                onChange={(event) => updateEffect(index, {
                                                    dot: {
                                                        ...(effect.dot ?? createDefaultDot()),
                                                        dotType: event.target.value as DotType,
                                                    },
                                                })}
                                            >
                                                {dotTypes.map((dotType) => (
                                                    <option key={dotType} value={dotType}>{t(`skillKit.dotTypes.${dotType}`)}</option>
                                                ))}
                                            </select>
                                        </Field>
                                        <Field label={t("skillKit.dotMultiplierPercent")}>
                                            <Input
                                                type="number"
                                                min={0}
                                                step={1}
                                                value={((effect.dot?.multiplier ?? 0) * 100)}
                                                onChange={(event) => updateEffect(index, {
                                                    dot: {
                                                        ...(effect.dot ?? createDefaultDot()),
                                                        multiplier: Math.max(0, (Number(event.target.value) || 0) / 100),
                                                    },
                                                })}
                                            />
                                        </Field>
                                        <Field label={t("skillKit.duration")}>
                                            <Input
                                                type="number"
                                                min={1}
                                                step={1}
                                                value={effect.dot?.duration ?? 2}
                                                onChange={(event) => {
                                                    const duration = Math.max(1, Math.trunc(Number(event.target.value) || 1))
                                                    updateEffect(index, {
                                                        duration,
                                                        dot: {
                                                            ...(effect.dot ?? createDefaultDot()),
                                                            duration,
                                                        },
                                                    })
                                                }}
                                            />
                                        </Field>
                                    </>
                                ) : (
                                    <>
                                        {(effect.type === "buff" || effect.type === "debuff") && (
                                            <Field label={t("skillKit.affectedStat")}>
                                                <Input value={effect.stat ?? ""} placeholder="atk_percent" onChange={(event) => updateEffect(index, { stat: event.target.value })} />
                                            </Field>
                                        )}
                                        <Field label={t("skillKit.effectValue")}>
                                            <Input type="number" step="any" value={effect.value} onChange={(event) => updateEffect(index, { value: Number(event.target.value) || 0 })} />
                                        </Field>
                                        {(effect.type === "heal" || effect.type === "shield") && (
                                            <Field label={t("skillKit.scalingStat")}>
                                                <select
                                                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                                    value={effect.scalingStat ?? "hp"}
                                                    onChange={(event) => updateEffect(index, { scalingStat: event.target.value as ScalingStat })}
                                                >
                                                    {scalingStats.map((stat) => <option key={stat} value={stat}>{t(`skillKit.stats.${stat}`)}</option>)}
                                                </select>
                                            </Field>
                                        )}
                                        <Field label={t("skillKit.duration")}>
                                            <Input type="number" min={0} step={1} value={effect.duration} onChange={(event) => updateEffect(index, { duration: Math.max(0, Math.trunc(Number(event.target.value) || 0)) })} />
                                        </Field>
                                    </>
                                )}
                                <Field label={t("skillKit.effectTarget")}>
                                    <select
                                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                                        value={effect.target}
                                        onChange={(event) => updateEffect(index, { target: event.target.value as TargetType })}
                                    >
                                        {targets.map((target) => <option key={target} value={target}>{t(`skillKit.targets.${target}`)}</option>)}
                                    </select>
                                </Field>
                                <Field label={t("skillKit.chancePercent")}>
                                    <Input type="number" min={0} max={100} step={1} value={((effect.chance ?? 1) * 100)} onChange={(event) => updateEffect(index, { chance: Math.max(0, Math.min(1, (Number(event.target.value) || 0) / 100)) })} />
                                </Field>
                                <div className="flex items-end">
                                    <Button type="button" size="sm" variant="ghost" className="text-destructive" onClick={() => removeEffect(effect.id)}>{t("skillKit.removeEffect")}</Button>
                                </div>
                            </article>
                        ))}
                    </section>
                </div>
            )}
        </section>
    )
}
