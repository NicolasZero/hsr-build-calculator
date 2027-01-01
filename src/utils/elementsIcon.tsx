import { useId } from "react"
import {
    AtomIcon,
    FireIcon,
    LightningIcon,
    SnowflakeIcon,
    SwordIcon,
    TreeIcon,
    WindIcon,
} from "@phosphor-icons/react"
import type { Element } from "@/schemas/statsData"

const ELEMENT_ICONS = {
    fire: FireIcon,
    ice: SnowflakeIcon,
    imaginary: TreeIcon,
    physical: SwordIcon,
    quantum: AtomIcon,
    lightning: LightningIcon,
    wind: WindIcon,
} satisfies Record<Element, typeof FireIcon>

const ELEMENT_GRADIENTS: Record<Element, [string, string]> = {
    fire: ["#fb5146", "#ffd166"],
    ice: ["#38bdf8", "#c4f1ff"],
    imaginary: ["#eab308", "#fff1a6"],
    physical: ["#cbd5e1", "#64748b"],
    quantum: ["#8b5cf6", "#f4f2fd"],
    lightning: ["#b340bc", "#feaeff"],
    wind: ["#34d399", "#bef264"],
}

export function ElementsIcon({ element }: { element: Element | null }) {
    const gradientId = useId()

    if (!element) {
        return null
    }

    const Icon = ELEMENT_ICONS[element]
    const [startColor, endColor] = ELEMENT_GRADIENTS[element]

    return (
        <svg className="size-5" viewBox="0 0 256 256" aria-hidden="true">
            <defs>
                <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={startColor} />
                    <stop offset="100%" stopColor={endColor} />
                </linearGradient>
            </defs>
            <Icon
                width="100%"
                height="100%"
                color={`url(#${gradientId})`}
                weight="duotone"
            />
        </svg>
    )
}
