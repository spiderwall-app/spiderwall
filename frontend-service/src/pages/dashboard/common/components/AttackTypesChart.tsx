import { chartTooltip } from "@/pages/dashboard/common/chartTooltip";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "./Card";

import type { AdminAttackType } from "@/common/interfaces/adminAnalytics";

const COLORS = [
  "#f43f5e",
  "#f97316",
  "#eab308",
  "#a78bfa",
  "#38bdf8",
  "#22c55e",
];

export default function AttackTypesChart({
  data,
  loading,
}: {
  data: AdminAttackType[];
  loading?: boolean;
}) {
  return (
    <Card
      className="
        relative
        overflow-hidden
        rounded-2xl
        border-(--line)
        bg-(--surface)
        backdrop-blur-xl
        dark:border-white/10
      "
    >
      <CardHeader>
        <CardTitle>Attack Types</CardTitle>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-400
          "
        >
          Distribution of detected attacks.
        </p>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div
            className="
              h-[280px]
              animate-pulse
              rounded-xl
              bg-slate-100
              dark:bg-white/[0.04]
            "
          />
        ) : data.length === 0 ? (
          <div
            className="
              flex
              h-[280px]
              items-center
              justify-center
              text-sm
              text-slate-400
              dark:text-slate-400
            "
          >
            No attacks detected.
          </div>
        ) : (
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="attack_type"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {data.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>

                <Tooltip {...chartTooltip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
