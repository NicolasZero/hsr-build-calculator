import { PencilSimpleIcon, ShieldIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import type { EnemyData } from "@/schemas/enemyData"
import type { Element } from "@/schemas/statsData"

export function EnemyCard({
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
    const maxHP = enemy.maxHP && enemy.maxHP > 0 ? enemy.maxHP : 100
    const hpPercent = Number(
        Math.min(100, Math.max(0, ((enemy.hp ?? maxHP) / maxHP) * 100)).toFixed(2)
    )

    return (
        <article
            onClick={onSelect}
            className={`flex cursor-pointer flex-col justify-between gap-3 border p-3 transition-colors ${isActive
                ? "border-primary bg-primary/10"
                : isAffected
                    ? "border-amber-500/50 bg-amber-500/10"
                    : "bg-background/60 hover:bg-background/80"
                }`}
        >
            <section className="flex items-center justify-between gap-1">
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
            </section>

            <section className="flex gap-3">
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={`Imagen de ${enemy.name || "enemigo"}`}
                        className="size-20 md:size-26 shrink-0 object-cover"
                    />
                ) : (
                    <div className="flex size-12 md:size-20 shrink-0 items-center justify-center bg-muted text-muted-foreground">
                        <ShieldIcon size={20} />
                    </div>
                )}
                <div>
                    <p className="text-xs text-muted-foreground">Nivel {enemy.lvl} - Vida: {hpPercent}%</p>
                    {/* <p className="text-xs text-muted-foreground"></p> */}
                    <div className="mt-1.5 flex flex-wrap gap-1">
                        {weaknesses.map((element) => (
                            <span
                                key={element}
                                className="bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
                            >
                                {translateElement(element)}
                            </span>
                        ))}
                    </div>
                </div>
            </section>

            <section className="text-end">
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
            </section>

        </article>
    )
}
