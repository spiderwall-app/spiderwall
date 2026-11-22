import { Card, CardContent } from "./Card";

export default function OverviewCard({
  title,
  value,
  icon: Icon,
  accent = "#38bdf8",
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  accent?: string;
}) {
  return (
    <Card
      className="
        group
        relative
        overflow-hidden
        rounded-2xl
        border
        border-(--line)
        bg-(--surface)
        p-0
        backdrop-blur-xl

        dark:border-white/10
        transition-all
        duration-200
      "
    >
      {/* Glow */}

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
          backgroundColor: accent,
        }}
      />

      <CardContent className="relative p-5">
        <div className="flex items-start justify-between">
          {/* Information */}

          <div className="min-w-0">
            <p
              className="
                text-xs
                text-slate-400
                dark:text-slate-400
              "
            >
              {title}
            </p>

            <p
              className="
                mt-1
                text-2xl
                font-semibold
                tracking-tight
                text-slate-900
                dark:text-slate-100
              "
              style={{
                fontFamily: "var(--font-mono)",
              }}
            >
              {value}
            </p>
          </div>

          {/* Icon */}

          <div
            className="
              shrink-0
              rounded-xl
              p-2.5
              transition-transform
              duration-200
              group-hover:scale-105
            "
            style={{
              backgroundColor: `${accent}18`,
              color: accent,
            }}
          >
            <Icon size={18} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
