import { Globe2, ShieldAlert, ShieldCheck } from "lucide-react";
import { formatNumber } from "@/common/utils/helpers";
import { Card, CardContent, CardHeader, CardTitle } from "./Card";

export default function CountryAnalytics({
  countries = [],
}: {
  countries: Array<any>;
}) {
  const totalRequests = countries?.reduce(
    (sum, country) => sum + (country.total_requests ?? 0),
    0,
  );

  const totalAttacks = countries.reduce(
    (sum, country) => sum + (country.attacks ?? 0),
    0,
  );

  const totalClean = countries.reduce(
    (sum, country) => sum + (country.clean ?? 0),
    0,
  );

  const sortedCountries = [...countries]
    .sort((a, b) => (b.total_requests ?? 0) - (a.total_requests ?? 0))
    .slice(0, 8);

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
        backdrop-blur-xl
        dark:border-white/10
      "
    >
      {/* Background glow */}

      <div
        className="
          pointer-events-none
          absolute
          -right-16
          -top-16
          h-40
          w-40
          rounded-full
          bg-sky-500/20
          opacity-60
          blur-3xl
          dark:bg-sky-500/20
        "
      />

      <CardHeader className="relative">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div
                className="
                  rounded-xl
                  bg-sky-500/10
                  p-2
                  text-sky-500
                  dark:bg-sky-400/10
                  dark:text-sky-400
                "
              >
                <Globe2 size={18} />
              </div>

              <CardTitle className="text-slate-900 dark:text-slate-100">
                Country Analytics
              </CardTitle>
            </div>

            <p className="mt-2 text-sm text-slate-400 dark:text-slate-400">
              Global request and attack distribution.
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative">
        {/* Summary */}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <AnalyticsStat
            label="Total Requests"
            value={totalRequests}
            icon={Globe2}
            accent="#38bdf8"
          />

          <AnalyticsStat
            label="Clean Requests"
            value={totalClean}
            icon={ShieldCheck}
            accent="#22c55e"
          />

          <AnalyticsStat
            label="Attacks"
            value={totalAttacks}
            icon={ShieldAlert}
            accent="#f43f5e"
          />
        </div>

        {/* Countries */}

        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Top Countries
            </p>

            <p className="text-xs text-slate-400 dark:text-slate-400">
              Requests
            </p>
          </div>

          {sortedCountries.length === 0 ? (
            <div className="py-10 text-center">
              <Globe2 className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-700" />

              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                No country analytics available.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedCountries.map((country) => {
                const requests = country.total_requests ?? 0;

                const percentage =
                  totalRequests > 0 ? (requests / totalRequests) * 100 : 0;

                const attacks = country.attacks ?? 0;

                return (
                  <div
                    key={country.country_code}
                    className="
                      group
                      rounded-xl
                      border
                      border-(--line)
                      bg-slate-50/60
                      p-3
                      transition-all
                      hover:border-slate-300
                      hover:bg-slate-100/70
                      dark:border-white/5
                      dark:bg-white/[0.02]
                      dark:hover:border-white/10
                      dark:hover:bg-white/[0.04]
                    "
                  >
                    <div className="flex items-center gap-3">
                      {/* Country */}

                      <div
                        className="
                          flex
                          h-9
                          w-9
                          shrink-0
                          items-center
                          justify-center
                          rounded-lg
                          bg-slate-200
                          text-xs
                          font-semibold
                          text-slate-600
                          dark:bg-white/[0.06]
                          dark:text-slate-300
                        "
                      >
                        {country.country_code}
                      </div>

                      {/* Information */}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                            {country.country_name}
                          </p>

                          <p
                            className="
                              shrink-0
                              text-xs
                              font-semibold
                              text-slate-700
                              dark:text-slate-300
                            "
                            style={{
                              fontFamily: "var(--font-mono)",
                            }}
                          >
                            {formatNumber(requests)}
                          </p>
                        </div>

                        {/* Request bar */}

                        <div
                          className="
                            mt-2
                            h-1.5
                            overflow-hidden
                            rounded-full
                            bg-slate-200
                            dark:bg-white/[0.06]
                          "
                        >
                          <div
                            className="
                              h-full
                              rounded-full
                              bg-sky-500
                              transition-all
                              duration-500
                            "
                            style={{
                              width: `${Math.max(percentage, 1)}%`,
                            }}
                          />
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-[11px] text-slate-400 dark:text-slate-400">
                            {percentage.toFixed(1)}% of traffic
                          </span>

                          <span
                            className={`
                              text-[11px]
                              font-medium
                              ${
                                attacks > 0
                                  ? "text-rose-500 dark:text-rose-400"
                                  : "text-emerald-500 dark:text-emerald-400"
                              }
                            `}
                          >
                            {formatNumber(attacks)} attacks
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AnalyticsStat({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  accent: string;
}) {
  return (
    <div
      className="
        relative
        overflow-hidden
        rounded-xl
        border
        border-(--line)
        bg-(--surface)
        p-3
        dark:border-white/5
        dark:bg-white/[0.02]
      "
    >
      <div
        className="
          absolute
          -right-5
          -top-5
          h-12
          w-12
          rounded-full
          opacity-20
          blur-2xl
        "
        style={{
          backgroundColor: accent,
        }}
      />

      <div className="relative flex items-center gap-2.5">
        <div
          className="rounded-lg p-2"
          style={{
            backgroundColor: `${accent}18`,
            color: accent,
          }}
        >
          <Icon size={15} />
        </div>

        <div className="min-w-0">
          <p className="text-[11px] text-slate-400 dark:text-slate-400">
            {label}
          </p>

          <p
            className="
              mt-0.5
              text-lg
              font-semibold
              tracking-tight
              text-slate-900
              dark:text-slate-100
            "
            style={{
              fontFamily: "var(--font-mono)",
            }}
          >
            {formatNumber(value)}
          </p>
        </div>
      </div>
    </div>
  );
}
