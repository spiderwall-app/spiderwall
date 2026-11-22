import type { SecurityHealth } from "@/common/interfaces/dashboard";

import {
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

import PrimaryButton from "@/components/PrimaryButton";

import { Card, CardContent, CardHeader, CardTitle } from "./Card";

export default function SecurityHealthCard({
  securityHealth,
  onClick,
}: {
  securityHealth: SecurityHealth;
  onClick: () => void;
}) {
  const score = Math.max(0, Math.min(100, securityHealth?.score ?? 0));

  const isGood = score >= 80;

  const isMedium = score >= 60 && score < 80;

  const scoreColor = isGood ? "#22c55e" : isMedium ? "#eab308" : "#f43f5e";

  const StatusIcon = isGood ? CheckCircle2 : AlertTriangle;

  return (
    <Card
      className="
        relative
        overflow-hidden
        rounded-2xl
        border-white/10
        bg-white/[0.03]
        p-0
        backdrop-blur-xl
      "
    >
      {/* Background glow */}

      <div
        className="
          absolute
          -right-12
          -top-12
          h-32
          w-32
          rounded-full
          opacity-20
          blur-3xl
        "
        style={{
          backgroundColor: scoreColor,
        }}
      />

      <CardHeader className="relative">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div
                className="rounded-xl p-2"
                style={{
                  backgroundColor: `${scoreColor}18`,
                  color: scoreColor,
                }}
              >
                <ShieldCheck size={18} />
              </div>

              <CardTitle>Security Health</CardTitle>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Overall protection status.
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative">
        {/* Score */}

        <div className="flex justify-center">
          <div
            className="
              relative
              flex
              h-40
              w-40
              items-center
              justify-center
              rounded-full
            "
            style={{
              background: `
                conic-gradient(
                  ${scoreColor} ${score * 3.6}deg,
                  rgba(255,255,255,0.08) ${score * 3.6}deg
                )
              `,
            }}
          >
            {/* Inner circle */}

            <div
              className="
                absolute
                inset-[10px]
                flex
                items-center
                justify-center
                rounded-full
                bg-slate-950
                dark:bg-slate-950
              "
            >
              <div className="text-center">
                <p
                  className="
                    text-4xl
                    font-semibold
                    tracking-tight
                    text-slate-100
                  "
                  style={{
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {score}
                </p>

                <p className="text-xs text-slate-500">/ 100</p>
              </div>
            </div>
          </div>
        </div>

        {/* Status */}

        <div className="mt-5 flex justify-center">
          <div
            className="
              inline-flex
              items-center
              gap-1.5
              rounded-full
              px-3
              py-1
              text-xs
              font-medium
            "
            style={{
              backgroundColor: `${scoreColor}18`,
              color: scoreColor,
            }}
          >
            <StatusIcon size={14} />

            {securityHealth?.level || "UNKNOWN"}
          </div>
        </div>

        {/* Incident stats */}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <HealthItem
            label="Open"
            value={securityHealth?.incidents?.open ?? 0}
            accent="#f97316"
          />

          <HealthItem
            label="Critical"
            value={securityHealth?.incidents?.critical ?? 0}
            accent="#f43f5e"
          />
        </div>

        {/* Action */}

        <PrimaryButton
          className="
            mt-5
            w-full!
            justify-center
            border
            border-white/10
            bg-white/[0.04]
            px-4!
            text-slate-200
            transition-all
            hover:bg-white/[0.08]
          "
          onClick={onClick}
          type="button"
        >
          View incidents
          <ArrowRight
            className="
              ml-2
              h-4
              w-4
              transition-transform
              group-hover:translate-x-1
            "
          />
        </PrimaryButton>
      </CardContent>
    </Card>
  );
}

function HealthItem({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div
      className="
        rounded-xl
        border
        border-white/5
        bg-white/[0.025]
        p-3
      "
    >
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">{label}</p>

        <div
          className="h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: accent,
          }}
        />
      </div>

      <p
        className="
          mt-2
          text-xl
          font-semibold
          text-slate-100
        "
        style={{
          fontFamily: "var(--font-mono)",
        }}
      >
        {value}
      </p>
    </div>
  );
}
