import { useEffect, useRef, useState } from "react";
import { Search, ChevronDown, Check, Loader } from "lucide-react";
import ReactDOM from "react-dom";
import useTheme from "@/common/hooks/useTheme";

function AsyncSelect({
  value,
  onChange,
  loadOptions,
  placeholder = "Search...",
}) {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [style, setStyle] = useState({});
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const debounceRef = useRef(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = (triggerRef.current as HTMLElement).getBoundingClientRect();
    setStyle({
      position: "fixed",
      top: rect.bottom + 8,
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
    const onClick = (e) => {
      const inTrigger =
        triggerRef.current &&
        (triggerRef.current as HTMLElement).contains(e.target);
      const inPanel =
        panelRef.current &&
        (panelRef.current as HTMLElement).contains(e.target);
      if (!inTrigger && !inPanel) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      loadOptions(query).then((res) => {
        setOptions(res);
        setLoading(false);
      });
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query, open, loadOptions]);

  const initials = (name) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-sm transition-all ${
          isDark
            ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10"
            : "bg-slate-900/[0.03] border-slate-200 text-slate-700 hover:bg-slate-900/[0.05]"
        } ${open ? "ring-2 ring-violet-500/40 border-violet-400/40" : ""}`}
      >
        {value ? (
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-500/50 to-cyan-400/40 flex items-center justify-center text-[10px] font-semibold shrink-0">
              {initials(value.label)}
            </span>
            <span className="truncate">{value.label}</span>
          </span>
        ) : (
          <span className={isDark ? "text-slate-500" : "text-slate-400"}>
            {placeholder}
          </span>
        )}
        <ChevronDown
          size={15}
          className={`transition-transform duration-200 shrink-0 ${open ? "rotate-180" : ""} text-slate-400`}
        />
      </button>
      {open &&
        style &&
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
                  placeholder="Type a name..."
                  className={`w-full pl-7 pr-2 py-1.5 rounded-lg text-xs bg-transparent focus:outline-none ${isDark ? "text-slate-200 placeholder:text-slate-500" : "text-slate-700 placeholder:text-slate-400"}`}
                />
              </div>
            </div>
            <div className="overflow-y-auto">
              {loading ? (
                <div className="flex items-center gap-2 px-3.5 py-3 text-xs text-slate-500">
                  <Loader size={14} className="text-violet-400" />
                  Searching directory...
                </div>
              ) : options.length === 0 ? (
                <p className="px-3.5 py-3 text-xs text-slate-500">
                  No matches found.
                </p>
              ) : (
                options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left transition-colors ${
                      isDark
                        ? "text-slate-300 hover:bg-white/5 hover:text-white"
                        : "text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-900"
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500/40 to-cyan-400/30 flex items-center justify-center text-[10px] font-semibold shrink-0">
                      {initials(opt.label)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sub && (
                        <span className="block text-[11px] text-slate-500 truncate">
                          {opt.sub}
                        </span>
                      )}
                    </span>
                    {value && value.value === opt.value && (
                      <Check size={14} className="text-violet-400 shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default AsyncSelect;
