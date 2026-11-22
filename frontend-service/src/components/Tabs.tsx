import useTheme from "@/common/hooks/useTheme";

interface Props {
  tabs: Array<{ value: string; label: string }>;
  active: string;
  onChange: (value: string) => void;
}

function Tabs({ tabs, active, onChange }: Props) {
  const { isDark } = useTheme();
  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-xl border ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.03]"}`}
    >
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            active === t.value
              ? isDark
                ? "bg-white/10 text-white shadow-sm"
                : "bg-white text-slate-900 shadow-sm"
              : isDark
                ? "text-slate-400 hover:text-slate-200"
                : "text-slate-500 hover:text-slate-800"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export default Tabs;
