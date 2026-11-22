import useTheme from "@/common/hooks/useTheme";
import { ChevronDown } from "lucide-react";
import React, { useMemo, useState } from "react";

type SortDirection = "asc" | "desc";

type TableColumn<T> = {
  key: string;
  title: React.ReactNode;
  sortable?: boolean;
  align?: "left" | "right";
  className?: string;
  render: (item: T) => React.ReactNode;
};

type TableProps<T> = {
  data: T[];
  columns: Array<TableColumn<T>>;
  getRowId: (item: T) => string | number;
  selectable?: boolean;
  initialSelected?: Array<string | number>;
  onSelectionChange?: (selectedIds: Array<string | number>) => void;
  serverSorted?: boolean;
  sortKey?: string;
  sortDir?: SortDirection;
  onSortChange?: (key: string, dir: SortDirection) => void;
  defaultSortKey?: string;
  defaultSortDir?: SortDirection;
  // toggleSelectOne: () => void;
  // toggleSelectAll: () => void;
  // toggleSort: () => void;
};

export default function Table<T extends Record<string, unknown>>({
  data,
  columns,
  getRowId,
  selectable = false,
  initialSelected = [],
  onSelectionChange,
  serverSorted = false,
  sortKey,
  sortDir,
  onSortChange,
  defaultSortKey,
  defaultSortDir = "asc",
}: TableProps<T>) {
  const { isDark } = useTheme();
  const [internalSortKey, setInternalSortKey] = useState<string>(
    sortKey ?? defaultSortKey ?? columns[0]?.key ?? "",
  );
  const [internalSortDir, setInternalSortDir] = useState<SortDirection>(
    sortDir ?? defaultSortDir,
  );
  const [selected, setSelected] =
    useState<Array<string | number>>(initialSelected);

  const activeSortKey = sortKey ?? internalSortKey;
  const activeSortDir = sortDir ?? internalSortDir;

  const updateSort = (key: string, dir: SortDirection) => {
    onSortChange?.(key, dir);
    if (!sortKey) setInternalSortKey(key);
    if (!sortDir) setInternalSortDir(dir);
  };

  const toggleSort = (key: string) => {
    if (!key) return;
    if (activeSortKey === key) {
      updateSort(key, activeSortDir === "asc" ? "desc" : "asc");
    } else {
      Table;
      updateSort(key, "desc");
    }
  };

  const toggleSelectOne = (id: string | number) => {
    setSelected((current) => {
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      onSelectionChange?.(next);
      return next;
    });
  };

  const visibleIds = new Set(data.map(getRowId));
  const allVisibleSelected =
    visibleIds.size > 0 && [...visibleIds].every((id) => selected.includes(id));

  const toggleSelectAll = () => {
    setSelected((current) => {
      const next = allVisibleSelected
        ? current.filter((id) => !visibleIds.has(id))
        : [...new Set([...current, ...visibleIds])];
      onSelectionChange?.(next);
      return next;
    });
  };

  const sortedData = useMemo(() => {
    if (serverSorted || !activeSortKey) return data;

    return [...data].sort((a, b) => {
      const aValue = (a as any)[activeSortKey];
      const bValue = (b as any)[activeSortKey];

      if (aValue === bValue) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      if (typeof aValue === "number" && typeof bValue === "number") {
        return activeSortDir === "asc" ? aValue - bValue : bValue - aValue;
      }

      const compare = String(aValue).localeCompare(String(bValue), undefined, {
        numeric: true,
      });

      return activeSortDir === "asc" ? compare : -compare;
    });
  }, [data, activeSortDir, activeSortKey, serverSorted]);

  return (
    <table className="w-full text-sm">
      <thead>
        <tr
          className={`border-b text-xs uppercase tracking-wider ${isDark ? "border-white/5 text-slate-500" : "border-slate-200 text-slate-400"}`}
        >
          {selectable && (
            <th className="px-5 py-3 text-left w-10">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAll}
                className="accent-violet-500 w-4 h-4 rounded cursor-pointer"
              />
            </th>
          )}
          {columns.map((column) => (
            <th
              key={column.key}
              className={`px-3 py-3 ${column.align === "right" ? "text-right" : "text-left"} ${column.sortable ? "cursor-pointer select-none" : ""} ${column.className ?? ""}`}
              onClick={
                column.sortable ? () => toggleSort(column.key) : undefined
              }
            >
              <span
                className={`flex items-center gap-1 ${column.align === "right" ? "justify-end" : "justify-start"}`}
              >
                {column.title}
                {column.sortable && activeSortKey === column.key && (
                  <ChevronDown
                    size={12}
                    className={activeSortDir === "asc" ? "rotate-180" : ""}
                  />
                )}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sortedData.map((item) => {
          const id = getRowId(item);
          return (
            <tr
              key={id}
              className={`border-b transition-colors group ${isDark ? "border-white/4 hover:bg-white/3" : "border-slate-100 hover:bg-slate-900/2"}`}
            >
              {selectable && (
                <td className="px-5 py-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(id)}
                    onChange={() => toggleSelectOne(id)}
                    className="accent-violet-500 w-4 h-4 rounded cursor-pointer"
                  />
                </td>
              )}
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-3 py-3 ${column.align === "right" ? "text-right" : "text-left"} ${isDark ? "text-slate-200" : "text-slate-800"}`}
                >
                  {column.render(item)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
