import useTheme from "@/common/hooks/useTheme";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";

interface Props {
  title: string;
  subtitle: string;
  data: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  centerLabel: string;
}

function DonutChart({ title, subtitle, data, centerLabel }: Props) {
  const { isDark } = useTheme();
  const total = data.reduce((s: number, d) => s + d.value, 0);
  return (
    <div
      className={`relative rounded-2xl border backdrop-blur-xl p-5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-white/70"}`}
    >
      <h2
        className={`text-sm font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={`text-xs mt-0.5 ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          {subtitle}
        </p>
      )}
      <div className="relative h-44 mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={72}
              paddingAngle={4}
              strokeWidth={0}
            >
              {data.map((d, i: number) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: isDark
                  ? "rgba(15,23,42,0.95)"
                  : "rgba(255,255,255,0.97)",
                border: isDark
                  ? "1px solid rgba(255,255,255,0.1)"
                  : "1px solid rgba(15,23,42,0.08)",
                borderRadius: 12,
                fontSize: 12,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p
            className={`text-xl font-semibold ${isDark ? "text-white" : "text-slate-900"}`}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {total}
          </p>
          <p
            className={`text-[11px] ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            {centerLabel}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2">
        {data.map((d, i: number) => (
          <span
            key={i}
            className={`flex items-center gap-1.5 text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: d.color }}
            />
            {d.name}
            <span className={isDark ? "text-slate-300" : "text-slate-700"}>
              {d.value}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default DonutChart;
