import useTheme from "@/common/hooks/useTheme";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Select from "./Select";
import type { Dispatch, SetStateAction } from "react";

interface Props {
  page: number;
  pageCount: number;
  onChange: (val: number) => void;
  totalItems: number;
  pageSize: number;
  onPageSizeChange: Dispatch<SetStateAction<number>>;
  pageSizeOptions: Array<number>;
}

function Pagination({
  page,
  pageCount,
  onChange,
  totalItems,
  pageSize,
  onPageSizeChange,
  pageSizeOptions,
}: Props) {
  const { isDark } = useTheme();
  const btnBase = `w-8 h-8 flex items-center justify-center rounded-lg text-xs font-medium transition-colors`;
  const inactive = isDark
    ? "text-slate-400 hover:bg-white/5 hover:text-slate-200"
    : "text-slate-500 hover:bg-slate-900/[0.05] hover:text-slate-800";
  const active =
    "bg-(--brand-primary) hover:bg-(--brand-primary-hover) text-white";

  const current = Math.min(Math.max(page, 1), Math.max(pageCount, 1));
  const firstVisible = Math.max(1, current - 5);
  const lastVisible = Math.min(pageCount, current + 5);
  const pages = Array.from(
    { length: Math.max(0, lastVisible - firstVisible + 1) },
    (_, index) => firstVisible + index,
  );
  const start = totalItems === 0 ? 0 : (current - 1) * pageSize + 1;
  const end = Math.min(current * pageSize, totalItems);

  return (
    <div className="flex items-center justify-between px-5 py-3.5 flex-wrap gap-3">
      <div className="flex items-center gap-3">
        <p
          className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          Showing{" "}
          <span
            className={
              isDark
                ? "text-slate-300 font-medium"
                : "text-slate-700 font-medium"
            }
          >
            {start}–{end}
          </span>{" "}
          of {totalItems}
        </p>
        {onPageSizeChange && (
          <div className="hidden sm:flex items-center gap-1.5">
            <span
              className={`text-xs ${isDark ? "text-slate-500!" : "text-slate-400!"}`}
            >
              Rows
            </span>
            <div className="w-fit">
              <Select
                value={pageSize}
                onChange={(value) => onPageSizeChange(Number(value))}
                searchable={false}
                options={pageSizeOptions.map((n) => ({
                  value: String(n),
                  label: String(n),
                }))}
              />
            </div>
          </div>
        )}
      </div>
      {pageCount > 1 && (
        <nav
          aria-label="Pagination"
          className="ml-auto flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={current === 1}
            onClick={() => onChange(current - 1)}
            className={`${btnBase} ${inactive} disabled:opacity-30`}
          >
            <ChevronLeft size={14} />
          </button>
          {firstVisible > 1 && (
            <span aria-hidden="true" className="px-1 text-(--muted)">
              …
            </span>
          )}
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              aria-label={`Page ${p}`}
              aria-current={p === current ? "page" : undefined}
              onClick={() => onChange(p)}
              className={`${btnBase} ${p === current ? active : inactive}`}
            >
              {p}
            </button>
          ))}
          {lastVisible < pageCount && (
            <span aria-hidden="true" className="px-1 text-(--muted)">
              …
            </span>
          )}
          <button
            type="button"
            aria-label="Next page"
            disabled={current === pageCount}
            onClick={() => onChange(current + 1)}
            className={`${btnBase} ${inactive} disabled:opacity-30`}
          >
            <ChevronRight size={14} />
          </button>
        </nav>
      )}
    </div>
  );
}

export default Pagination;
