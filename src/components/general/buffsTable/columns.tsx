import type { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { TrashIcon, PenIcon, PowerIcon } from "@phosphor-icons/react"
import type { BuffData } from "@/schema/buffData"
import TranslatedBuffLabel from "./translatedBuffLabel"

declare module "@tanstack/react-table" {
    interface TableMeta<TData> {
        removeRow: (id: string) => void
        editRow: (buff: TData) => void
        toggleRowStatus: (id: string) => void
    }
}

export const columns: ColumnDef<BuffData>[] = [
    { accessorKey: "valor", header: "Valor" },
    {
        accessorKey: "buff",
        header: "Buff",
        cell: ({ row }) => {
            const { buff, element, attackType } = row.original
            const detailTranslationKey = buff === "elementalDmg" && element
                ? `elements.${element}`
                : buff === "typeDamage" && attackType
                    ? `battle.attackType.${attackType}`
                    : undefined
            return (
                <TranslatedBuffLabel
                    translationKey={`buffs.types.${buff}`}
                    detailTranslationKey={detailTranslationKey}
                />
            )
        },
    },
    {
        accessorKey: "origen",
        header: "Origen",
        cell: ({ row }) => <TranslatedBuffLabel translationKey={`buffs.origins.${row.original.origen}`} />,
    },
    {
        accessorKey: "objetivo",
        header: "Objetivo",
        cell: ({ row }) => {
            const { objetivo, targetSlot } = row.original
            return (
                <TranslatedBuffLabel
                    translationKey={`buffs.targets.${objetivo}`}
                    slot={objetivo === "targetCharacter" ? targetSlot : undefined}
                />
            )
        },
    },
    {
        accessorKey: "status", header: "Status",
        cell: ({ row }) => {
            const status = row.getValue("status") as boolean
            return <p className={status ? 'text-green-500' : 'text-red-500'}>{status ? 'Activo' : 'Inactivo'}</p>
        }
    },
    {
        id: "acciones",
        header: "Opciones",
        cell: ({ row, table }) => {
            const buff = row.original

            return (
                <div className="flex gap-2 w-fit">
                    <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        title="Cambiar status"
                        aria-label={`${buff.status ? "Desactivar" : "Activar"} buff ${buff.buff} (${buff.valor})`}
                        onClick={() => table.options.meta?.toggleRowStatus(buff.id)}
                    >
                        <PowerIcon />
                        {/* <span className="max-md:hidden">
                            {buff.status ? "Desactivar" : "Activar"}
                        </span> */}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        title="Editar"
                        aria-label={`Editar buff ${buff.buff} (${buff.valor})`}
                        onClick={() => (table.options.meta?.editRow(buff))}
                    >
                        <PenIcon />
                        {/* <span className="max-md:hidden">
                            Editar
                        </span> */}
                    </Button>
                    <Button
                        variant="destructive"
                        size="sm"
                        type="button"
                        title="Eliminar"
                        aria-label={`Eliminar buff ${buff.buff} (${buff.valor})`}
                        onClick={() => (table.options.meta?.removeRow(buff.id))}
                    >
                        <TrashIcon />
                        {/* <span className="max-md:hidden">
                            Eliminar
                        </span> */}
                    </Button>
                </div>
            )
        },
    },
]