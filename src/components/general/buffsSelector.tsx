import { Suspense, useState, lazy, type Dispatch, type SetStateAction } from "react"
import NewBuffModal from "./buffsTable/buffModal"
import ConfirmModal from "@/components/general/buffsTable/deleteBuff"
import type { BuffData, Origen } from "@/schemas/buffData"
import { useCharacter } from "@/contexts/teamContext"
import { addBuffFromForm, editBuffFromForm } from "@/lib/buffManager"

const BuffsDataTable = lazy(() =>
    import("@/components/general/buffsTable/buffsDataTable")
)

interface BuffsSelectorProps {
    className?: string
    title?: string
    buffs?: BuffData[]
    onBuffsChange?: Dispatch<SetStateAction<BuffData[]>>
    fixedOrigin?: Origen
    allowedOrigins?: readonly Origen[]
}

export default function BuffsSelector({
    className,
    title = "Buffs del personaje",
    buffs: controlledBuffs,
    onBuffsChange,
    fixedOrigin,
    allowedOrigins,
}: BuffsSelectorProps) {
    const context = useCharacter()
    const isControlled = onBuffsChange !== undefined
    const buffs = isControlled ? controlledBuffs ?? [] : context.buffs
    const setBuffs = onBuffsChange ?? context.setBuffs
    const [openConfirmModal, setConfirmModal] = useState(false)
    const [buffToDeleteId, setBuffToDeleteId] = useState("")
    const [error, setError] = useState("")
    const [openModal, setOpenModal] = useState(false)
    const [buffToEdit, setBuffToEdit] = useState<BuffData | undefined>(undefined)

    const handleDeleteModal = (buffId: string) => {
        setBuffToDeleteId(buffId)
        setConfirmModal(true)
    }

    const handleEditModal = (buff: BuffData) => {
        setError("")
        setBuffToEdit(buff)
        setOpenModal(true)
    }

    const deleteBuff = (buffId: string) => {
        setBuffs((currentBuffs) => currentBuffs.filter((buff) => buff.id !== buffId))
    }

    const toggleBuffStatus = (buffId: string) => {
        setBuffs((currentBuffs) =>
            currentBuffs.map((buff) =>
                buff.id === buffId ? { ...buff, status: !buff.status } : buff
            )
        )
    }

    const handleBuff = (e: React.SubmitEvent<HTMLFormElement>, type: "add" | "edit" = "add") => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        const options = fixedOrigin
            ? { fixedOrigin }
            : allowedOrigins
                ? { allowedOrigins }
                : undefined
        const result = type === "edit"
            ? editBuffFromForm(buffs, formData, buffToEdit?.id, options)
            : addBuffFromForm(buffs, formData, options)

        if (!result.nextBuffs) {
            setError(result.error ?? "No se pudo guardar el buff.")
            return
        }

        setBuffs(result.nextBuffs)
        setError("")
        setOpenModal(false)
        setBuffToEdit(undefined)
    }

    return (
        <section className={`w-full mx-auto ${className ?? ""}`}>
            <header className="flex justify-between flex-col md:flex-row md:items-center mb-4 gap-2">
                <h1 className="text-xl font-semibold text-primary">{title}</h1>
                <NewBuffModal
                    onSubmit={handleBuff}
                    error={error}
                    openModal={openModal}
                    setOpenModal={(open) => {
                        setOpenModal(open)
                        if (open) setError("")
                    }}
                    buffToEdit={buffToEdit}
                    setBuffToEdit={setBuffToEdit}
                    fixedOrigin={fixedOrigin}
                    allowedOrigins={allowedOrigins}
                />
            </header>

            <ConfirmModal
                openModal={openConfirmModal}
                setOpenModal={setConfirmModal}
                onSubmit={() => deleteBuff(buffToDeleteId)}
            />

            <Suspense fallback={<div>Cargando buffs...</div>}>
                <BuffsDataTable
                    data={buffs}
                    onDelete={handleDeleteModal}
                    onEdit={handleEditModal}
                    onToggleStatus={toggleBuffStatus}
                />
            </Suspense>
        </section>
    )
}
