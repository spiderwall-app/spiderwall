import useTheme from "@/common/hooks/useTheme";
import type { LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  label: string;
  value: number | string;
  accent: string;
}

function MiniStat({ icon: Icon, label, value, accent }: Props) {
  const { isDark } = useTheme();
  return (
    <div
      className={`rounded-2xl border p-4 flex items-center gap-3 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-white/70"}`}
    >
      <div
        className="p-2 rounded-xl border border-white/10 shrink-0"
        style={{ background: accent + "22" }}
      >
        <Icon size={16} style={{ color: accent }} />
      </div>
      <div className="min-w-0">
        <p
          className={`text-[11px] font-medium uppercase tracking-wide truncate ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          {label}
        </p>
        <p
          className={`text-sm font-semibold mt-0.5 truncate ${isDark ? "text-white" : "text-slate-900"}`}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

export default MiniStat;
