import useTheme from "@/common/hooks/useTheme";
import { TrendingDown, TrendingUp } from "lucide-react";
import Sparkline from "./SparkLine";

function StatCard({
  label,
  value,
  delta,
  positive,
  icon: Icon,
  accent,
  trend,
}) {
  const { isDark } = useTheme();
  return (
    <div
      className={`relative rounded-2xl border backdrop-blur-xl p-5 overflow-hidden group transition-colors ${
        isDark
          ? "border-white/10 bg-white/[0.03] hover:border-white/20"
          : "border-slate-200 bg-white/70 hover:border-slate-300"
      }`}
    >
      <div
        className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl opacity-20 group-hover:opacity-30 transition-opacity"
        style={{ background: accent }}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p
            className={`text-xs font-medium uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            {label}
          </p>
          <p
            className={`text-2xl font-semibold mt-2 ${isDark ? "text-white" : "text-slate-900"}`}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {value}
          </p>
        </div>
        <div
          className="p-2.5 rounded-xl border border-white/10"
          style={{ background: accent + "22" }}
        >
          <Icon size={18} style={{ color: accent }} />
        </div>
      </div>
      <div className="relative flex items-center justify-between gap-2 mt-4">
        <div className="flex items-center gap-1 text-xs font-medium">
          {positive ? (
            <TrendingUp size={14} className="text-emerald-500" />
          ) : (
            <TrendingDown size={14} className="text-rose-500" />
          )}
          <span className={positive ? "text-emerald-500" : "text-rose-500"}>
            {delta}
          </span>
          <span className={isDark ? "text-slate-500" : "text-slate-400"}>
            vs last month
          </span>
        </div>
        {trend && <Sparkline data={trend} color={accent} />}
      </div>
    </div>
  );
}
export default StatCard;
