import { AlertTriangle, ShieldAlert } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "./Card";

import type { AdminIncidents } from "@/common/interfaces/adminAnalytics";

export default function IncidentSummary({
  data,
}: {
  data?: AdminIncidents;
  loading?: boolean;
}) {
  const items = [
    {
      label: "Critical",
      value: data?.critical ?? 0,
      accent: "#f43f5e",
    },
    {
      label: "High",
      value: data?.high ?? 0,
      accent: "#f97316",
    },
    {
      label: "Medium",
      value: data?.medium ?? 0,
      accent: "#eab308",
    },
    {
      label: "Low",
      value: data?.low ?? 0,
      accent: "#38bdf8",
    },
  ];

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
        <div className="flex items-center gap-2">
          <div
            className="
              rounded-xl
              bg-orange-500/10
              p-2
              text-orange-400
            "
          >
            <AlertTriangle size={17} />
          </div>

          <CardTitle>Security Incidents</CardTitle>
        </div>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-400
          "
        >
          Platform-wide incident distribution.
        </p>
      </CardHeader>

      <CardContent>
        <div
          className="
            grid
            grid-cols-2
            gap-3
            lg:grid-cols-4
          "
        >
          {items.map((item) => (
            <div
              key={item.label}
              className="
                  rounded-xl
                  border
                  border-(--line)
                  bg-slate-50
                  p-4
                  dark:border-white/5
                  dark:bg-white/[0.025]
                "
            >
              <div className="flex items-center justify-between">
                <p
                  className="
                      text-xs
                      text-slate-400
                      dark:text-slate-400
                    "
                >
                  {item.label}
                </p>

                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: item.accent,
                  }}
                />
              </div>

              <p
                className="
                    mt-2
                    text-xl
                    font-semibold
                    text-slate-900
                    dark:text-slate-100
                  "
                style={{
                  fontFamily: "var(--font-mono)",
                }}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
