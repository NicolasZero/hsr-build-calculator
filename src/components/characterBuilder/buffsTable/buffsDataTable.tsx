import DataTable from "./data-table";
import { columns } from "./columns";
import type { BuffData } from "@/schema/buffData";

interface BuffsDataTableProps {
    data: BuffData[];
    onDelete: (buffId: string) => void;
    onEdit: (buff: BuffData) => void;
}

export default function BuffsDataTable({
    data,
    onDelete,
    onEdit,
}: BuffsDataTableProps) {
    return (
        <DataTable
            columns={columns}
            data={data}
            onDelete={onDelete}
            onEdit={onEdit}
        />
    );
}