import useTheme from "@/common/hooks/useTheme";

interface Props {
  value: number;
  max?: number;
  tone: string;
}

function ProgressBar({ value, max = 100, tone = "violet" }: Props) {
  const { isDark } = useTheme();
  const pct = Math.min(100, Math.round((value / max) * 100));
  const fill = {
    violet: "from-violet-500 to-indigo-500",
    cyan: "from-cyan-400 to-sky-500",
    emerald: "from-emerald-400 to-teal-500",
    amber: "from-amber-400 to-orange-500",
    rose: "from-rose-400 to-pink-500",
  }[tone];
  return (
    <div
      className={`w-full h-2 rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-slate-200"}`}
    >
      <div
        className={`h-full rounded-full bg-gradient-to-r ${fill} transition-all duration-500 ease-out`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default ProgressBar;
