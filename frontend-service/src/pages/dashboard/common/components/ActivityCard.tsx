import type { DashboardActivity } from "@/common/interfaces/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "./Card";

import { formatTime } from "@/common/utils/helpers";

import { Activity } from "lucide-react";

export default function ActivityCard({
  activity,
}: {
  activity: DashboardActivity[];
}) {
  return (
    <Card
      className="
        relative
        overflow-hidden
        rounded-2xl
        border
        border-(--line)
        bg-(--surface)
        p-0

        dark:border-white/10
      "
    >
      {/* Subtle glow */}

      <div
        className="
          pointer-events-none
          absolute
          -right-10
          -top-10
          h-28
          w-28
          rounded-full
          bg-primary/10
          opacity-40
          blur-3xl
        "
      />

      {/* Header */}

      <CardHeader className="relative p-5">
        <CardTitle
          className="
            text-slate-900
            dark:text-slate-100
          "
        >
          Recent Activity
        </CardTitle>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-400
          "
        >
          Latest activity across your account.
        </p>
      </CardHeader>

      {/* Content */}

      <CardContent className="relative p-5 pt-0">
        {activity.length === 0 ? (
          /* Empty state */

          <div className="py-10 text-center">
            <div
              className="
                mx-auto
                flex
                h-10
                w-10
                items-center
                justify-center
                rounded-xl
                bg-slate-100
                text-slate-400

                dark:bg-white/[0.025]
                dark:text-slate-400
              "
            >
              <Activity className="h-5 w-5" />
            </div>

            <p
              className="
                mt-3
                text-sm
                text-slate-400
                dark:text-slate-400
              "
            >
              No recent activity.
            </p>
          </div>
        ) : (
          /* Activity list */

          <div className="space-y-1">
            {activity.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="
                    group
                    relative
                    flex
                    gap-3
                    rounded-xl
                    px-3
                    py-3

                    transition-colors
                    duration-200

                    hover:bg-slate-50

                    dark:hover:bg-white/[0.025]
                  "
              >
                {/* Timeline */}

                <div
                  className="
                      relative
                      mt-1.5
                      flex
                      shrink-0
                      justify-center
                    "
                >
                  {/* Dot */}

                  <div
                    className="
                        h-2
                        w-2
                        rounded-full
                        bg-primary
                        shadow-[0_0_8px_rgba(56,189,248,0.35)]
                      "
                  />
                </div>

                {/* Activity information */}

                <div className="min-w-0 flex-1">
                  <div
                    className="
                        flex
                        items-center
                        justify-between
                        gap-3
                      "
                  >
                    <p
                      className="
                          truncate
                          text-sm
                          font-medium
                          capitalize
                          text-slate-900

                          dark:text-slate-100
                        "
                    >
                      {item.action}
                    </p>

                    <span
                      className="
                          shrink-0
                          text-xs
                          text-slate-400

                          dark:text-slate-400
                        "
                    >
                      {formatTime(item.created_at)}
                    </span>
                  </div>

                  <p
                    className="
                        mt-1
                        truncate
                        text-xs
                        text-slate-400

                        dark:text-slate-400
                      "
                  >
                    {item.domain || "Unknown domain"}

                    {item.ip && (
                      <>
                        {" · "}
                        {item.ip}
                      </>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
