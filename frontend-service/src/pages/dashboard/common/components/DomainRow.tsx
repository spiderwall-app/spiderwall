import type { DashboardDomain } from "@/common/interfaces/dashboard";
import { formatNumber, getDomainStatus } from "@/common/utils/helpers";

import { ArrowRight, Globe2 } from "lucide-react";

export default function DomainRow({
  domain,
  onClick,
}: {
  domain: DashboardDomain;
  onClick: () => void;
}) {
  const status = getDomainStatus(domain);

  const StatusIcon = status.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group
        relative
        flex
        w-full
        items-center
        justify-between
        overflow-hidden
        rounded-2xl
        border
        border-(--line)
        bg-transparent
        p-4
        text-left

        transition-all
        duration-200

        hover:-translate-y-0.5

        dark:border-white/10
        dark:bg-transparent
        dark:hover:bg-white/[0.015]
      "
    >
      {/* Subtle glow */}

      <div
        className="
          pointer-events-none
          absolute
          -left-8
          -top-8
          h-20
          w-20
          rounded-full
          bg-primary/10
          opacity-0
          blur-3xl
          transition-opacity
          duration-200
          group-hover:opacity-100
        "
      />

      {/* Domain */}

      <div className="relative flex min-w-0 items-center gap-3">
        {/* Icon */}

        <div
          className="
            shrink-0
            rounded-xl
            bg-slate-100
            p-2.5
            text-slate-500

            dark:bg-white/[0.025]
            dark:text-slate-400
          "
        >
          <Globe2 className="h-4 w-4" />
        </div>

        {/* Information */}

        <div className="min-w-0">
          <p
            className="
              truncate
              font-medium
              text-slate-900
              dark:text-slate-100
            "
          >
            {domain.name}
          </p>

          <p
            className="
              mt-1
              text-xs
              text-slate-400
              dark:text-slate-400
            "
          >
            {formatNumber(domain.requests)} requests
          </p>
        </div>
      </div>

      {/* Right side */}

      <div
        className="
          relative
          flex
          shrink-0
          items-center
          gap-4
        "
      >
        {/* Incidents */}

        {domain.open_incidents > 0 && (
          <span
            className="
              hidden
              text-xs
              text-slate-400
              dark:text-slate-400
              sm:block
            "
          >
            {domain.open_incidents} open incident
            {domain.open_incidents !== 1 ? "s" : ""}
          </span>
        )}

        {/* Status */}

        <span
          className={[
            "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
            status.className,
          ].join(" ")}
        >
          <StatusIcon className="h-3.5 w-3.5" />

          {status.label}
        </span>

        {/* Arrow */}

        <ArrowRight
          className="
            h-4
            w-4
            text-slate-400
            transition-all
            duration-200

            group-hover:translate-x-1
            group-hover:text-slate-600

            dark:text-slate-400
            dark:group-hover:text-slate-300
          "
        />
      </div>
    </button>
  );
}
