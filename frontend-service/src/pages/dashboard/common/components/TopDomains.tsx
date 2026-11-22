import { Globe2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "./Card";

import type { AdminDomain } from "@/common/interfaces/adminAnalytics";

export default function TopDomains({
  data,
}: {
  data: AdminDomain[];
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
              bg-cyan-400/10
              p-2
              text-cyan-400
            "
          >
            <Globe2 size={17} />
          </div>

          <CardTitle>Top Domains</CardTitle>
        </div>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-400
          "
        >
          Highest traffic domains across Spiderwall.
        </p>
      </CardHeader>

      <CardContent>
        <div className="space-y-2">
          {data.map((domain, index) => (
            <div
              key={domain.domain_id}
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
                  {domain.domain__name}
                </p>

                <p
                  className="
                      mt-0.5
                      text-xs
                      text-slate-400
                      dark:text-slate-400
                    "
                >
                  {domain.attacks} attacks
                </p>
              </div>

              <span
                className="
                    font-mono
                    text-sm
                    font-semibold
                    text-slate-700
                    dark:text-slate-200
                  "
              >
                {domain.requests}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
