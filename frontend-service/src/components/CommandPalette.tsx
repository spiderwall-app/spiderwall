import useTheme from "@/common/hooks/useTheme";
import { useEffect, useRef, useState } from "react";
import EmptyState from "./EmptyState";
import { CornerDownLeft, Search, type LucideIcon } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  commands: Array<{
    label: string;
    group: string;
    action: () => void;
    icon: LucideIcon;
  }>;
}

function CommandPalette({ open, onClose, commands }: Props) {
  const { isDark } = useTheme();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const filtered = query
    ? commands.filter(
        (c) =>
          c.label.toLowerCase().includes(query.toLowerCase()) ||
          c.group.toLowerCase().includes(query.toLowerCase()),
      )
    : commands;

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(
        () => inputRef.current && (inputRef.current as HTMLElement).focus(),
        10,
      );
    }
  }, [open]);

  useEffect(() => setActiveIndex(0), [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      }
      if (e.key === "Enter" && filtered[activeIndex]) {
        filtered[activeIndex].action();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  let lastGroup: null | string = null;

  return (
    <div className="fixed inset-0 z-[95] flex items-start justify-center pt-24 p-4">
      <div
        className={`absolute inset-0 backdrop-blur-sm animate-[fadeIn_0.15s_ease] ${isDark ? "bg-slate-950/70" : "bg-slate-500/30"}`}
        onClick={onClose}
      />
      <div
        className={`relative w-full max-w-lg rounded-2xl border backdrop-blur-2xl shadow-2xl overflow-hidden animate-[modalIn_0.2s_cubic-bezier(0.16,1,0.3,1)] ${
          isDark
            ? "border-white/10 bg-slate-900/95 shadow-black/60"
            : "border-slate-200 bg-white/97 shadow-slate-400/30"
        }`}
      >
        <div
          className={`flex items-center gap-2.5 px-4 py-3.5 border-b ${isDark ? "border-white/5" : "border-slate-100"}`}
        >
          <Search
            size={16}
            className={isDark ? "text-slate-500" : "text-slate-400"}
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search..."
            className={`flex-1 bg-transparent text-sm focus:outline-none ${isDark ? "text-slate-200 placeholder:text-slate-500" : "text-slate-700 placeholder:text-slate-400"}`}
          />
          <kbd
            className={`text-[10px] px-1.5 py-0.5 rounded border ${isDark ? "border-white/10 text-slate-500" : "border-slate-200 text-slate-400"}`}
          >
            ESC
          </kbd>
        </div>
        <div className="max-h-80 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No commands found"
              message="Try a different search term."
            />
          ) : (
            filtered.map((cmd, i) => {
              const showGroup = cmd.group !== lastGroup;
              lastGroup = cmd.group;
              const Icon = cmd.icon;
              return (
                <div key={cmd.label}>
                  {showGroup && (
                    <p
                      className={`px-4 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider ${isDark ? "text-slate-600" : "text-slate-400"}`}
                    >
                      {cmd.group}
                    </p>
                  )}
                  <button
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => {
                      cmd.action();
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors ${
                      i === activeIndex
                        ? isDark
                          ? "bg-white/10 text-white"
                          : "bg-slate-900/[0.06] text-slate-900"
                        : isDark
                          ? "text-slate-300"
                          : "text-slate-600"
                    }`}
                  >
                    <Icon size={15} className="shrink-0" />
                    <span className="flex-1">{cmd.label}</span>
                    {i === activeIndex && (
                      <CornerDownLeft size={13} className="opacity-50" />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
export default CommandPalette;
