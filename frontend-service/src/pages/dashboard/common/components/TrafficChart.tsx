import { chartTooltip } from "@/pages/dashboard/common/chartTooltip";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "./Card";

import type { AdminTrafficPoint } from "@/common/interfaces/adminAnalytics";

export default function TrafficChart({
  data,
  loading,
}: {
  data: AdminTrafficPoint[];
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
      <div
        className="
          absolute
          -right-12
          -top-12
          h-32
          w-32
          rounded-full
          bg-cyan-400/20
          blur-3xl
        "
      />

      <CardHeader className="relative">
        <CardTitle>Global Traffic</CardTitle>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-400
          "
        >
          Requests and security activity across Spiderwall.
        </p>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div
            className="
              h-[320px]
              animate-pulse
              rounded-xl
              bg-slate-100
              dark:bg-white/[0.04]
            "
          />
        ) : (
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="trafficTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />

                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.08)"
                />

                <XAxis
                  dataKey="time"
                  tick={{
                    fontSize: 11,
                  }}
                  stroke="var(--muted)"
                />

                <YAxis
                  tick={{
                    fontSize: 11,
                  }}
                  stroke="var(--muted)"
                />

                <Tooltip {...chartTooltip} />

                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#38bdf8"
                  fill="url(#trafficTotal)"
                  strokeWidth={2}
                />

                <Area
                  type="monotone"
                  dataKey="attacks"
                  stroke="#f43f5e"
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
