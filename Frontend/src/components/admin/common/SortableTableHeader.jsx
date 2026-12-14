import { ChevronsUpDown } from "lucide-react";

/**
 * Data-driven sortable <th> list shared across Admin enrollment tables.
 */
export function SortableHeaderCell({
  label,
  sortKey,
  onSort,
  className = "py-3.5 px-4 cursor-pointer hover:bg-slate-100/70 transition-colors select-none whitespace-nowrap",
  icon = <ChevronsUpDown size={12} className="text-slate-400 shrink-0" />,
}) {
  return (
    <th onClick={() => onSort?.(sortKey)} className={className}>
      <div className="flex items-center gap-1.5 whitespace-nowrap">
        <span>{label}</span>
        {icon}
      </div>
    </th>
  );
}
