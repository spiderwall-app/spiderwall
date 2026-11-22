import {
  AlertTriangle,
  ArrowRight,
  Plus,
  Shield,
  ShieldCheck,
} from "lucide-react";

export default function QuickActions({
  onAddDomain,
  onIncidents,
  onIpReputation,
  onRules,
}: {
  onAddDomain: () => void;
  onIncidents: () => void;
  onIpReputation: () => void;
  onRules: () => void;
}) {
  const actions = [
    {
      title: "Add Domain",
      description: "Protect a new website",
      icon: Plus,
      accent: "#38bdf8",
      onClick: onAddDomain,
    },
    {
      title: "Incidents",
      description: "Review security incidents",
      icon: AlertTriangle,
      accent: "#f97316",
      onClick: onIncidents,
    },
    {
      title: "IP Reputation",
      description: "Investigate an IP address",
      icon: Shield,
      accent: "#a78bfa",
      onClick: onIpReputation,
    },
    {
      title: "Security Rules",
      description: "Manage WAF rules",
      icon: ShieldCheck,
      accent: "#22c55e",
      onClick: onRules,
    },
  ];

  return (
    <div>
      {/* Section header */}

      <div className="mb-4">
        <h2
          className="
            text-lg
            font-semibold
            text-slate-900
            dark:text-slate-100
          "
        >
          Quick Actions
        </h2>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-400
          "
        >
          Common security management tasks.
        </p>
      </div>

      {/* Actions */}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.title}
              type="button"
              onClick={action.onClick}
              className="
                group
                relative
                overflow-hidden
                rounded-2xl
                border
                border-(--line)
                bg-(--surface)
                p-5
                text-left
                backdrop-blur-xl

                transition-all
                duration-200

                hover:-translate-y-0.5
                hover:shadow-lg

                dark:border-white/10
                dark:hover:bg-[#080d15]
              "
            >
              {/* Accent glow */}

              <div
                className="
                  pointer-events-none
                  absolute
                  -right-8
                  -top-8
                  h-24
                  w-24
                  rounded-full
                  opacity-15
                  blur-3xl
                  transition-opacity
                  duration-200
                  group-hover:opacity-30
                "
                style={{
                  backgroundColor: action.accent,
                }}
              />

              {/* Top row */}

              <div
                className="
                  relative
                  flex
                  items-center
                  justify-between
                "
              >
                {/* Icon */}

                <div
                  className="
                    rounded-xl
                    p-2.5
                    transition-transform
                    duration-200
                    group-hover:scale-105
                  "
                  style={{
                    backgroundColor: `${action.accent}18`,
                    color: action.accent,
                  }}
                >
                  <Icon size={18} />
                </div>

                {/* Arrow */}

                <ArrowRight
                  size={17}
                  className="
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

              {/* Text */}

              <div className="relative">
                <p
                  className="
                    mt-4
                    font-medium
                    text-slate-900
                    dark:text-slate-100
                  "
                >
                  {action.title}
                </p>

                <p
                  className="
                    mt-1
                    text-xs
                    text-slate-400
                    dark:text-slate-400
                  "
                >
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
