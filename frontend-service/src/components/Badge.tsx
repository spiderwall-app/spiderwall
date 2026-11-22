import useTheme from "@/common/hooks/useTheme";
import type { ReactElement } from "react";

const badgeTonesDark = {
  neutral: "bg-white/10 text-slate-300 border-white/10",
  violet: "bg-violet-500/15 text-violet-300 border-violet-500/20",
  emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
  amber: "bg-amber-500/15 text-amber-300 border-amber-500/20",
  rose: "bg-rose-500/15 text-rose-300 border-rose-500/20",
  cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-500/20",
};
const badgeTonesLight = {
  neutral: "bg-slate-100 text-slate-600 border-slate-200",
  violet: "bg-violet-50 text-violet-600 border-violet-200",
  emerald: "bg-emerald-50 text-emerald-600 border-emerald-200",
  amber: "bg-amber-50 text-amber-600 border-amber-200",
  rose: "bg-rose-50 text-rose-600 border-rose-200",
  cyan: "bg-cyan-50 text-cyan-600 border-cyan-200",
};

interface Props {
  tone: "neutral" | "violet" | "emerald" | "amber" | "rose" | "cyan";
  children: ReactElement | ReactElement[] | string;
  dot?: boolean;
}

function Badge({ tone = "neutral", children, dot = false }: Props) {
  const { isDark } = useTheme();
  const tones = isDark ? badgeTonesDark : badgeTonesLight;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md border ${tones[tone]}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export default Badge;
