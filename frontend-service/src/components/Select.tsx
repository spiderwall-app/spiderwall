import useTheme from "@/common/hooks/useTheme";
import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";

interface Props {
  options: Array<{
    value: string | boolean;
    label: string;
  }>;
  value: string | number;
  onChange: (val: string) => void;
  placeholder?: string;
  searchable?: boolean;
}
function Select({
  options,
  value,
  onChange,
  placeholder = "Select...",
  searchable = true,
}: Props) {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState<{}>();
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const updatePosition = () => {
    if (!triggerRef.current || !panelRef.current) return;
    const rect = (triggerRef.current as HTMLElement).getBoundingClientRect();
    let top = rect.top;
    const windowHeight = window.innerHeight;
    const objectHeight = (triggerRef?.current as HTMLElement)?.clientHeight;
    const contenntSize = (panelRef?.current as HTMLElement)?.clientHeight;
    const space = windowHeight - (top + objectHeight);

    if (space < contenntSize) {
      top -= contenntSize + 20;
    } else {
      top += 50;
    }

    setStyle({
      position: "fixed",
      top: top,
      left: rect.left,
      width: rect.width,
      zIndex: 9999,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onReposition = () => updatePosition();
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const onClick = (e: Event) => {
      const inTrigger =
        triggerRef.current &&
        (triggerRef.current as HTMLElement).contains(e?.target as HTMLElement);
      const inPanel =
        panelRef.current &&
        (panelRef.current as HTMLElement).contains(e?.target as HTMLElement);
      if (!inTrigger && !inPanel) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const selected = options?.find((o) => o.value === value);
  const filtered =
    searchable && query
      ? options.filter((o) =>
          o.label.toLowerCase().includes(query.toLowerCase()),
        )
      : options;

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-all ${
          isDark
            ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10"
            : "bg-slate-900/[0.03] border-slate-200 text-slate-700 hover:bg-slate-900/[0.05]"
        } ${open ? "ring-2 ring-violet-500/40 border-violet-400/40" : ""}`}
      >
        <span
          className={
            selected ? "" : isDark ? "text-slate-500" : "text-slate-400"
          }
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-200 shrink-0 ${open ? "rotate-180" : ""} ${isDark ? "text-slate-400" : "text-slate-400"}`}
        />
      </button>
      {open &&
        ReactDOM.createPortal(
          <div
            ref={panelRef}
            style={style}
            className={`rounded-xl border backdrop-blur-xl shadow-2xl py-1.5 max-h-64 overflow-hidden flex flex-col animate-[dropIn_0.15s_ease] ${
              isDark
                ? "border-white/10 bg-slate-900/95 shadow-black/50"
                : "border-slate-200 bg-white/98 shadow-slate-400/20"
            }`}
          >
            {searchable && (
              <div
                className={`px-2 pb-1.5 mb-1 border-b ${isDark ? "border-white/5" : "border-slate-100"}`}
              >
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search..."
                    className={`w-full pl-7 pr-2 py-1.5 rounded-lg text-xs bg-transparent focus:outline-none ${isDark ? "text-slate-200 placeholder:text-slate-500" : "text-slate-700 placeholder:text-slate-400"}`}
                  />
                </div>
              </div>
            )}
            <div className="overflow-y-auto">
              {filtered.length === 0 && (
                <p className="px-3.5 py-2 text-xs text-slate-500">
                  No options found.
                </p>
              )}
              {filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt?.value);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-sm text-left transition-colors ${
                    isDark
                      ? "text-slate-300 hover:bg-white/5 hover:text-white"
                      : "text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-900"
                  } ${opt.value === value ? (isDark ? "text-violet-300" : "text-violet-600") : ""}`}
                >
                  {opt.label}
                  {opt.value === value && (
                    <Check size={14} className="text-violet-400 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default Select;
