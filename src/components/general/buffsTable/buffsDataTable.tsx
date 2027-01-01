import DataTable from "./data-table";
import { columns } from "./columns";
import type { BuffData } from "@/schemas/buffData";

interface BuffsDataTableProps {
    data: BuffData[];
    onDelete: (buffId: string) => void;
    onEdit: (buff: BuffData) => void;
    onToggleStatus: (buffId: string) => void;
}

export default function BuffsDataTable({
    data,
    onDelete,
    onEdit,
    onToggleStatus,
}: BuffsDataTableProps) {
    return (
        <DataTable
            columns={columns}
            data={data}
            onDelete={onDelete}
            onEdit={onEdit}
            onToggleStatus={onToggleStatus}
        />
    );
}