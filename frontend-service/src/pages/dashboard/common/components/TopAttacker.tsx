import { ShieldAlert } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "./Card";

import type { AdminAttacker } from "@/common/interfaces/adminAnalytics";

export default function TopAttackers({
  data,
  loading,
}: {
  data: AdminAttacker[];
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
        <div className="flex items-center gap-2">
          <div
            className="
              rounded-xl
              bg-rose-500/10
              p-2
              text-rose-400
            "
          >
            <ShieldAlert size={17} />
          </div>

          <CardTitle>Top Attackers</CardTitle>
        </div>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-400
          "
        >
          IP addresses generating the most attacks.
        </p>
      </CardHeader>

      <CardContent>
        <div className="space-y-2">
          {data.map((item, index) => (
            <div
              key={item.source_ip}
              className="
                  flex
                  items-center
                  gap-3
                  rounded-xl
                  border
                  border-(--line)
                  bg-slate-50
                  p-3
                  dark:border-white/5
                  dark:bg-white/[0.025]
                "
            >
              <span
                className="
                    w-5
                    text-xs
                    text-slate-400
                    dark:text-slate-400
                  "
              >
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className="
                      truncate
                      text-sm
                      font-medium
                      text-slate-800
                      dark:text-slate-200
                    "
                >
                  {item.source_ip}
                </p>

                <p
                  className="
                      mt-0.5
                      text-xs
                      text-slate-400
                      dark:text-slate-400
                    "
                >
                  {item.blocked} blocked
                </p>
              </div>

              <span
                className="
                    font-mono
                    text-sm
                    font-semibold
                    text-rose-400
                  "
              >
                {item.attacks}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
