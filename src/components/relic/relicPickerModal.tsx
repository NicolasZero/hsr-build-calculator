import { useState } from "react"
import { MagnifyingGlassIcon, SparkleIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { StoredRelic } from "@/schemas/savedRelic"

interface RelicPickerModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    relics: StoredRelic[]
    onSelect: (relic: StoredRelic | undefined) => void
    onDelete?: (relic: StoredRelic) => void
    title?: string
    description?: string
    emptyDescription?: string
    includeEmptyOption?: boolean
}

export default function RelicPickerModal({
    open,
    onOpenChange,
    relics,
    onSelect,
    title = "Seleccionar reliquia",
    description = "Elige una reliquia guardada para cargarla en el formulario y editarla.",
    emptyDescription = "Guarda una reliquia antes de intentar editarla.",
    includeEmptyOption = false,
}: RelicPickerModalProps) {
    const [search, setSearch] = useState("")
    const filteredRelics = relics.filter((relic) =>
        relic.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
    )

    const handleOpenChange = (nextOpen: boolean) => {
        setSearch("")
        onOpenChange(nextOpen)
    }

    const handleSelect = (relic: StoredRelic | undefined) => {
        onSelect(relic)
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

                {relics.length > 0 && (
                    <div className="relative my-2">
                        <MagnifyingGlassIcon
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            name="relicSearch"
                            placeholder="Buscar por nombre..."
                            aria-label="Buscar reliquias por nombre"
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
                            Sin set equipado
                        </Button>
                    )}
                    {relics.length === 0 ? (
                        <div className="border border-dashed px-4 py-10 text-center">
                            <p className="font-medium">No hay reliquias guardadas</p>
                            <p className="mt-1 text-sm text-muted-foreground">{emptyDescription}</p>
                        </div>
                    ) : filteredRelics.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No se encontraron reliquias que coincidan con “{search}”.
                        </p>
                    ) : (
                        filteredRelics.map((relic) => (
                            <div key={relic.id} className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => handleSelect(relic)}
                                    className="h-auto min-w-0 flex-1 justify-start whitespace-normal p-3 text-left"
                                >
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-semibold">{relic.name}</span>
                                        <span className="mt-1 block text-xs text-muted-foreground">
                                            {relic.mainStats.length} stats principales · {relic.subStats.length} substats · {relic.buffs.length} buffs
                                        </span>
                                    </span>
                                </Button>
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
