import { useBlobUrl } from "@/hooks/useBlobUrl"
import { useTeam } from "@/contexts/teamContext"

export function TeamMemberBadge({
    member,
    selected,
    onClick,
}: {
    member: ReturnType<typeof useTeam>["teamMembers"][number]
    selected: boolean
    onClick?: () => void
}) {
    const imageUrl = useBlobUrl(member.build.character.image)

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${selected ? "border-primary bg-primary/10" : "border-border bg-background/50 hover:bg-muted"} ${onClick ? "cursor-pointer" : ""}`}
        >
            {imageUrl ? (
                <img src={imageUrl} alt="" className="size-8 rounded-full object-cover" />
            ) : (
                <span className="flex size-8 items-center justify-center rounded-full bg-muted font-semibold">
                    {member.name.slice(0, 1).toUpperCase()}
                </span>
            )}
            <span><span className="text-muted-foreground">{member.slot}.</span> {member.name}</span>
        </button>
    )
}
