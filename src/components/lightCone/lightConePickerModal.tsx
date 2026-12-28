import { useState } from "react"
import { ImageSquareIcon, MagnifyingGlassIcon, SparkleIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useBlobUrl } from "@/hooks/useBlobUrl"
import type { StoredLightCone } from "@/schema/lightCone"

interface LightConePickerModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    lightCones: StoredLightCone[]
    onSelect: (lightCone: StoredLightCone | undefined) => void
    onDelete?: (lightCone: StoredLightCone) => void
    title: string
    description: string
    emptyDescription: string
    includeEmptyOption?: boolean
}

export function LightConeThumbnail({ lightCone }: { lightCone: StoredLightCone }) {
    const imageUrl = useBlobUrl(lightCone.image)

    return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border bg-muted">
            {imageUrl ? (
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
                <ImageSquareIcon size={24} className="text-muted-foreground" />
            )}
        </div>
    )
}

export default function LightConePickerModal({
    open,
    onOpenChange,
    lightCones,
    onSelect,
    onDelete,
    title,
    description,
    emptyDescription,
    includeEmptyOption = false,
}: LightConePickerModalProps) {
    const [search, setSearch] = useState("")
    const filteredLightCones = lightCones.filter((lightCone) =>
        lightCone.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
    )

    const handleOpenChange = (nextOpen: boolean) => {
        setSearch("")
        onOpenChange(nextOpen)
    }

    const handleSelect = (lightCone: StoredLightCone | undefined) => {
        onSelect(lightCone)
        handleOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col overflow-hidden p-6">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <SparkleIcon size={22} className="text-primary" />
                        <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
                    </div>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                {lightCones.length > 0 && (
                    <div className="relative my-2">
                        <MagnifyingGlassIcon
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            name="lightConeSearch"
                            placeholder="Buscar por nombre..."
                            aria-label="Buscar conos de luz por nombre"
                            autoComplete="off"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            className="pl-9"
                        />
                    </div>
                )}

                <div className="flex-1 space-y-2 overflow-y-auto py-1">
                    {includeEmptyOption && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleSelect(undefined)}
                            className="h-auto w-full justify-start p-3 text-left"
                        >
                            Sin cono de luz
                        </Button>
                    )}
                    {lightCones.length === 0 ? (
                        <div className="border border-dashed px-4 py-10 text-center">
                            <p className="font-medium">No hay conos de luz guardados</p>
                            <p className="mt-1 text-sm text-muted-foreground">{emptyDescription}</p>
                        </div>
                    ) : filteredLightCones.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No se encontraron conos que coincidan con “{search}”.
                        </p>
                    ) : (
                        filteredLightCones.map((lightCone) => (
                            <div key={lightCone.id} className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => handleSelect(lightCone)}
                                    className="h-auto min-w-0 flex-1 justify-start gap-3 whitespace-normal p-3 text-left"
                                >
                                    <LightConeThumbnail lightCone={lightCone} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-semibold">{lightCone.name}</span>
                                        <span className="mt-1 block text-xs text-muted-foreground">
                                            HP {lightCone.hp || "—"} · ATQ {lightCone.atk || "—"}
                                            {" · "}DEF {lightCone.def || "—"} · VEL {lightCone.spd || "—"}
                                        </span>
                                    </span>
                                </Button>
                                {onDelete && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="icon"
                                        aria-label={`Eliminar cono de luz ${lightCone.name}`}
                                        onClick={() => onDelete(lightCone)}
                                    >
                                        <TrashIcon />
                                    </Button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
