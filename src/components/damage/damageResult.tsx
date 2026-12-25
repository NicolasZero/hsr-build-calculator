const displayNumber = (value: number): string =>
    new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 }).format(Math.round(value))

export { displayNumber }

export function DamageResult({
    label,
    value,
    highlighted = false,
}: {
    label: string
    value: number
    highlighted?: boolean
}) {
    return (
        <div className={` border p-4 ${highlighted ? "border-primary bg-primary/10" : "bg-background/60"}`}>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${highlighted ? "text-primary" : ""}`}>
                {displayNumber(value)}
            </p>
        </div>
    )
}
