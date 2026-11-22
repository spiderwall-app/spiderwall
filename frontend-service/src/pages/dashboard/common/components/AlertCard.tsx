import type { DashboardAlert } from "@/common/interfaces/dashboard";

import { ArrowRight, ShieldCheck } from "lucide-react";

import PrimaryButton from "@/components/PrimaryButton";

import { formatTime, getSeverityClass } from "@/common/utils/helpers";

import { Card, CardContent, CardHeader, CardTitle } from "./Card";

export default function AlertsCard({
  alerts,
  onViewAll,
}: {
  alerts: DashboardAlert[];
  onViewAll: () => void;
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
      {/* Subtle accent glow */}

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
        <div
          className="
            flex
            items-start
            justify-between
            gap-4
          "
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div
                className="
                  rounded-xl
                  bg-slate-100
                  p-2
                  text-slate-500

                  dark:bg-white/[0.025]
                  dark:text-slate-400
                "
              >
                <ShieldCheck className="h-4 w-4" />
              </div>

              <CardTitle
                className="
                  text-slate-900
                  dark:text-slate-100
                "
              >
                Security Alerts
              </CardTitle>
            </div>

            <p
              className="
                mt-2
                text-sm
                text-slate-400
                dark:text-slate-400
              "
            >
              Recent events that may require attention.
            </p>
          </div>

          {/* View all */}

          <PrimaryButton
            className="
              w-fit!
              shrink-0
              border
              border-(--line)
              bg-slate-50
              px-4!
              text-slate-700

              hover:bg-slate-100

              dark:border-white/10
              dark:text-slate-200
              dark:hover:bg-white/[0.06]
            "
            onClick={onViewAll}
            type="button"
          >
            View all
            <ArrowRight className="ml-2 h-4 w-4" />
          </PrimaryButton>
        </div>
      </CardHeader>

      {/* Content */}

      <CardContent className="relative p-5 pt-0">
        {alerts.length === 0 ? (
          /* Empty state */

          <div
            className="
              flex
              flex-col
              items-center
              justify-center
              py-10
              text-center
            "
          >
            <div
              className="
                flex
                h-11
                w-11
                items-center
                justify-center
                rounded-xl
                bg-emerald-500/10
                text-emerald-500
              "
            >
              <ShieldCheck className="h-5 w-5" />
            </div>

            <p
              className="
                mt-3
                font-medium
                text-slate-900
                dark:text-slate-100
              "
            >
              No security alerts
            </p>

            <p
              className="
                mt-1
                text-sm
                text-slate-400
                dark:text-slate-400
              "
            >
              Everything looks good.
            </p>
          </div>
        ) : (
          /* Alerts */

          <div className="space-y-1">
            {alerts.slice(0, 5).map((alert) => (
              <div
                key={alert.id}
                className="
                    group
                    flex
                    items-center
                    gap-3
                    rounded-xl
                    p-3

                    transition-colors
                    duration-200

                    hover:bg-slate-50

                    dark:hover:bg-white/[0.025]
                  "
              >
                {/* Severity */}

                <div
                  className={[
                    "shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold",
                    getSeverityClass(alert.severity),
                  ].join(" ")}
                >
                  {alert.severity}
                </div>

                {/* Information */}

                <div className="min-w-0 flex-1">
                  <p
                    className="
                        truncate
                        text-sm
                        font-medium
                        text-slate-900

                        dark:text-slate-100
                      "
                  >
                    Security incident detected
                  </p>

                  <p
                    className="
                        mt-1
                        truncate
                        text-xs
                        text-slate-400

                        dark:text-slate-400
                      "
                  >
                    {alert.domain || "Unknown domain"}

                    {" · "}

                    {alert.source_ip || "Unknown IP"}
                  </p>
                </div>

                {/* Time */}

                <span
                  className="
                      hidden
                      shrink-0
                      text-xs
                      text-slate-400

                      dark:text-slate-400

                      sm:block
                    "
                >
                  {formatTime(alert.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
