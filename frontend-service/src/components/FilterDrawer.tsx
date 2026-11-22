import useTheme from "@/common/hooks/useTheme";
import { X } from "lucide-react";
import { useEffect, type ReactElement } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onApply?: () => void;
  onClear: () => void;
  title: string;
  subtitle: string;
  children: ReactElement | ReactElement[];
}

function FilterDrawer({
  open,
  onClose,
  onApply,
  onClear,
  title = "Filters",
  subtitle,
  children,
}: Props) {
  const { isDark } = useTheme();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-[95] ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 backdrop-blur-sm transition-opacity duration-300 ${isDark ? "bg-slate-950/70" : "bg-slate-500/30"} ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />
      <div
        className={`absolute top-0 right-0 h-full w-full max-w-sm border-l backdrop-blur-2xl shadow-2xl flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        } ${isDark ? "border-white/10 bg-slate-900/95 shadow-black/60" : "border-slate-200 bg-white/97 shadow-slate-400/30"}`}
      >
        <div
          className={`flex items-start justify-between px-6 pt-6 pb-4 border-b shrink-0 ${isDark ? "border-white/5" : "border-slate-200"}`}
        >
          <div>
            <h3
              className={`text-lg font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                className={`text-sm mt-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className={`p-1 -mr-1 transition-colors ${isDark ? "text-slate-500 hover:text-white" : "text-slate-400 hover:text-slate-900"}`}
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {children}
        </div>
        <div
          className={`flex items-center gap-2 px-6 py-4 border-t shrink-0 ${isDark ? "border-white/5" : "border-slate-200"}`}
        >
          <button
            onClick={onClear}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
              isDark
                ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Clear all
          </button>
          <button
            onClick={() => {
              onClose();
              onApply();
            }}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-(--brand-primary) hover:bg-(--brand-primary-hover) text-white transition-all"
          >
            Apply filters
          </button>
        </div>
      </div>
    </div>
  );
}

export default FilterDrawer;
