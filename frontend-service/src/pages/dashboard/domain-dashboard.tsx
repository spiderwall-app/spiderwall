import DomainModel from "@/pages/dashboard/common/components/DomainModel";
import { useQueryClient } from "react-query";

import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Ban,
  Bot,
  CheckCircle2,
  Clock3,
  Globe2,
  HardDriveDownload,
  Loader2,
  RefreshCw,
  Search,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  Wifi,
  XCircle,
  Zap,
} from "lucide-react";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useState } from "react";

import useTheme from "@/common/hooks/useTheme";
import { useAnalytics, type Period } from "./common/hooks/useAnalytics";
import { useParams } from "react-router-dom";

/* =========================================================
   TYPES
========================================================= */

type AnalyticsProps = {
  domainId: number | string;
};

function number(value: unknown): number {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 0;
  }

  return Number(value);
}

function formatNumber(value: unknown): string {
  return number(value).toLocaleString();
}

function formatBytes(bytes: unknown): string {
  const value = number(bytes);

  if (value === 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];

  const index = Math.floor(Math.log(value) / Math.log(1024));

  return `${(value / Math.pow(1024, index)).toFixed(
    index === 0 ? 0 : 1,
  )} ${units[index]}`;
}

function formatDuration(value: unknown): string {
  const ms = number(value);

  if (ms < 1000) {
    return `${ms.toFixed(0)} ms`;
  }

  return `${(ms / 1000).toFixed(2)} s`;
}

function shortenUrl(value: string, length = 38) {
  if (value.length <= length) {
    return value;
  }

  return `${value.substring(0, length)}...`;
}

/* =========================================================
   COLORS
========================================================= */

const CHART = {
  violet: "#a78bfa",
  indigo: "#818cf8",
  cyan: "#22d3ee",
  emerald: "#34d399",
  amber: "#fbbf24",
  rose: "#fb7185",
  red: "#ef4444",
  slate: "#94a3b8",
};

/* =========================================================
   QUERY HOOK
========================================================= */

/* =========================================================
   CARD
========================================================= */

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`
        rounded-2xl
        border
        backdrop-blur-xl
        p-5
        border-(--line) bg-(--surface)
        ${className}
      `}
    >
      {children}
    </div>
  );
}

/* =========================================================
   SECTION HEADER
========================================================= */

function SectionHeader({
  title,
  subtitle,
  isDark,
  action,
}: {
  title: string;
  subtitle?: string;
  isDark: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <div>
        <h2
          className={`
            text-sm
            font-semibold
            ${isDark ? "text-slate-100" : "text-slate-900"}
          `}
        >
          {title}
        </h2>

        {subtitle && (
          <p
            className={`
              text-xs
              mt-0.5
              ${isDark ? "text-slate-500" : "text-slate-400"}
            `}
          >
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

/* =========================================================
   STAT CARD
========================================================= */

function SecurityStat({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
  isDark,
  loading,
  danger = false,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  accent: string;
  isDark: boolean;
  loading?: boolean;
  danger?: boolean;
}) {
  return (
    <div
      className={`
        relative
        overflow-hidden
        rounded-2xl
        border
        backdrop-blur-xl
        p-5
        border-(--line) bg-(--surface)
      `}
    >
      <div
        className="absolute -right-8 -top-8 w-24 h-24 rounded-full blur-3xl opacity-20"
        style={{
          backgroundColor: accent,
        }}
      />

      <div className="flex items-start justify-between">
        <div>
          <p
            className={`
              text-xs
              ${isDark ? "text-slate-500" : "text-slate-400"}
            `}
          >
            {title}
          </p>

          {loading ? (
            <div
              className={`
                mt-2
                h-7
                w-24
                rounded-lg
                animate-pulse
                ${isDark ? "bg-white/10" : "bg-slate-200"}
              `}
            />
          ) : (
            <p
              className={`
                mt-1
                text-2xl
                font-semibold
                tracking-tight
                ${
                  danger
                    ? "text-rose-400"
                    : isDark
                      ? "text-slate-100"
                      : "text-slate-900"
                }
              `}
              style={{
                fontFamily: "var(--font-mono)",
              }}
            >
              {value}
            </p>
          )}

          <p
            className={`
              mt-1
              text-xs
              ${isDark ? "text-slate-500" : "text-slate-400"}
            `}
          >
            {subtitle}
          </p>
        </div>

        <div
          className="p-2.5 rounded-xl"
          style={{
            backgroundColor: `${accent}18`,
            color: accent,
          }}
        >
          <Icon size={18} />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   CUSTOM TOOLTIP
========================================================= */

function ChartTooltip({ active, payload, label, isDark }: any) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  return (
    <div
      className={`
        rounded-xl
        border
        px-3
        py-2
        shadow-xl
        border-(--line) bg-(--surface)
      `}
    >
      <p
        className={`
          text-xs
          mb-1.5
          ${isDark ? "text-slate-300" : "text-slate-600"}
        `}
      >
        {label}
      </p>

      {payload.map((item: any) => (
        <div key={item.dataKey} className="flex items-center gap-2 text-xs">
          <span
            className="w-2 h-2 rounded-full"
            style={{
              backgroundColor: item.color,
            }}
          />

          <span className={isDark ? "text-slate-400" : "text-slate-500"}>
            {item.name}
          </span>

          <span
            className={`
                ml-auto
                font-medium
                ${isDark ? "text-slate-100" : "text-slate-800"}
              `}
          >
            {formatNumber(item.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   MAIN DASHBOARD
========================================================= */

export default function AnalyticsDashboard() {
  const { domainId = "" } = useParams();
  const { isDark } = useTheme();

  const queryClient = useQueryClient();

  const [period, setPeriod] = useState<Period>("1h");

  const [refreshing, setRefreshing] = useState(false);

  const {
    overview,
    topUrls,
    urlDetails,
    countries,
    attackTypes,
    statusCodes,
    requestMethods,
    responseTime,
    bandwidth,
    trafficTimeline,
    topAttackers,
    challenges,
    incidents,
    ipReputation,

    isLoading,
    isFetching,
    hasError,
  } = useAnalytics(domainId, period);

  /* -------------------------------------------------------
     Refresh
  ------------------------------------------------------- */

  const refresh = async () => {
    setRefreshing(true);

    try {
      await queryClient.refetchQueries({
        queryKey: ["analytics", domainId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["analytics"],
      });
    } finally {
      setTimeout(() => setRefreshing(false), 400);
    }
  };

  /* -------------------------------------------------------
   Analytics data
------------------------------------------------------- */

  const trafficData = trafficTimeline?.results ?? [];

  /* -------------------------------------------------------
   Attack Types
------------------------------------------------------- */

  const attackData = attackTypes?.results ?? [];

  /* -------------------------------------------------------
   Countries
------------------------------------------------------- */

  const countryData = countries?.results ?? [];

  /* -------------------------------------------------------
   Status Codes
------------------------------------------------------- */

  const statusData = statusCodes?.results ?? [];

  /* -------------------------------------------------------
   Request Methods
------------------------------------------------------- */

  const methodData = requestMethods?.results ?? [];

  /* -------------------------------------------------------
   Response Timeline
------------------------------------------------------- */

  const responseTimeline = responseTime?.timeline ?? [];

  /* -------------------------------------------------------
   Bandwidth Timeline
------------------------------------------------------- */

  const bandwidthTimeline = bandwidth?.timeline ?? [];

  /* -------------------------------------------------------
   Challenge Timeline
------------------------------------------------------- */

  const challengeTimeline = challenges?.timeline ?? [];

  /* -------------------------------------------------------
   Incident Timeline
------------------------------------------------------- */

  const incidentTimeline = incidents?.timeline ?? [];

  /* -------------------------------------------------------
   Top URLs
------------------------------------------------------- */

  const urlData = topUrls?.results ?? [];

  /* -------------------------------------------------------
   Top Attackers
------------------------------------------------------- */

  const attackerData = topAttackers?.results ?? [];

  /* -------------------------------------------------------
   IP Reputation
------------------------------------------------------- */

  const reputationData = ipReputation?.results ?? [];

  /* -------------------------------------------------------
   Incident Summary
------------------------------------------------------- */

  const incidentSummary = incidents?.summary ?? {};

  /* -------------------------------------------------------
   Challenge Summary
------------------------------------------------------- */

  const challengeSummary = challenges?.summary ?? {};

  /* -------------------------------------------------------
   Overview fallback values
------------------------------------------------------- */

  const totalRequests = number(
    overview?.total_requests ?? overview?.totalRequests,
  );

  const attacks = number(overview?.attack_requests ?? overview?.attackRequests);

  const blocked = number(
    overview?.blocked_requests ?? overview?.blockedRequests,
  );

  const challenged = number(
    overview?.challenge_requests ?? overview?.challengeRequests,
  );

  const clean = number(overview?.clean_requests ?? overview?.cleanRequests);

  /* -------------------------------------------------------
   Rates
------------------------------------------------------- */

  const attackRate = totalRequests > 0 ? (attacks / totalRequests) * 100 : 0;

  const blockRate = totalRequests > 0 ? (blocked / totalRequests) * 100 : 0;

  const challengeRate =
    totalRequests > 0 ? (challenged / totalRequests) * 100 : 0;

  const cleanRate = totalRequests > 0 ? (clean / totalRequests) * 100 : 0;

  /* -------------------------------------------------------
   Action Distribution
------------------------------------------------------- */

  const actionDistribution = [
    {
      name: "Clean",
      value: clean,
      color: CHART.emerald,
    },

    {
      name: "Blocked",
      value: blocked,
      color: CHART.rose,
    },

    {
      name: "Challenge",
      value: challenged,
      color: CHART.amber,
    },
  ].filter((item) => item.value > 0);

  /* -------------------------------------------------------
   Incident Severity
------------------------------------------------------- */

  const severityData = incidents?.severity_distribution ?? [];

  /* -------------------------------------------------------
   Overall loading
------------------------------------------------------- */

  const isAnalyticsLoading = isLoading;

  /* -------------------------------------------------------
   Background fetching
------------------------------------------------------- */

  const isAnalyticsFetching = isFetching;

  /* -------------------------------------------------------
   Error
------------------------------------------------------- */

  const analyticsHasError = hasError;

  if (isLoading && !overview?.total_requests) {
    return (
      <div className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <div
              className={`
                h-7
                w-48
                rounded-lg
                animate-pulse
                ${isDark ? "bg-white/10" : "bg-slate-200"}
              `}
            />

            <div
              className={`
                mt-2
                h-4
                w-72
                rounded
                animate-pulse
                ${isDark ? "bg-white/5" : "bg-slate-100"}
              `}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({
            length: 4,
          }).map((_, index) => (
            <div
              key={index}
              className={`
                  h-32
                  rounded-2xl
                  animate-pulse
                  ${isDark ? "bg-white/[0.03]" : "bg-slate-100"}
                `}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div
            className={`
              h-80
              rounded-2xl
              animate-pulse
              lg:col-span-2
              ${isDark ? "bg-white/[0.03]" : "bg-slate-100"}
            `}
          />

          <div
            className={`
              h-80
              rounded-2xl
              animate-pulse
              ${isDark ? "bg-white/[0.03]" : "bg-slate-100"}
            `}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* =====================================================
          HEADER
      ===================================================== */}

      <div
        className="
          flex
          items-end
          justify-between
          flex-wrap
          gap-3
        "
      >
        <div>
          <div className="flex items-center gap-2">
            <div
              className="
                p-2
                rounded-xl
                bg-violet-500/10
                text-violet-400
              "
            >
              <Shield size={20} />
            </div>

            <h1
              className={`
                text-2xl
                font-semibold
                tracking-tight
                ${isDark ? "text-slate-100" : "text-slate-900"}
              `}
              style={{
                fontFamily: "var(--font-display)",
              }}
            >
              Security Analytics
            </h1>
          </div>

          <p
            className={`
              text-sm
              mt-1
              ${isDark ? "text-slate-400" : "text-slate-500"}
            `}
          >
            Monitor traffic, attacks, attackers and application performance.
          </p>
        </div>

        <div
          className="
            flex
            items-center
            gap-2
            flex-wrap
          "
        >
          {/* Period */}

          <div
            className={`
              flex
              items-center
              gap-1
              p-1
              rounded-xl
              border
              ${
                isDark
                  ? "bg-white/5 border-white/10"
                  : "bg-white border-slate-200"
              }
            `}
          >
            {(["minute", "1h", "day"] as Period[]).map((value) => (
              <button
                key={value}
                onClick={() => setPeriod(value)}
                className={`
                    px-3
                    py-1.5
                    rounded-lg
                    text-xs
                    font-medium
                    transition-colors
                    ${
                      period === value
                        ? isDark
                          ? "bg-violet-500/15 text-violet-300"
                          : "bg-violet-50 text-violet-700"
                        : isDark
                          ? "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                          : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                    }
                  `}
              >
                {value.charAt(0).toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>

          <button
            onClick={refresh}
            disabled={refreshing}
            className={`
              flex
              items-center
              gap-1.5
              px-3.5
              py-2
              rounded-xl
              text-sm
              font-medium
              border
              transition-colors
              ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }
            `}
          >
            {refreshing ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <RefreshCw size={15} />
            )}

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* =====================================================
          ERROR
      ===================================================== */}

      {hasError && (
        <div
          className={`
            flex
            items-start
            gap-3
            rounded-2xl
            border
            p-4
            ${
              isDark
                ? "border-rose-500/20 bg-rose-500/5"
                : "border-rose-200 bg-rose-50"
            }
          `}
        >
          <AlertTriangle size={18} className="text-rose-400 mt-0.5" />

          <div>
            <p
              className={`
                text-sm
                font-medium
                ${isDark ? "text-rose-200" : "text-rose-700"}
              `}
            >
              Some analytics data could not be loaded.
            </p>

            <p
              className={`
                text-xs
                mt-0.5
                ${isDark ? "text-rose-300/60" : "text-rose-600"}
              `}
            >
              The dashboard will continue displaying the data that is available.
            </p>
          </div>
        </div>
      )}

      {/* =====================================================
          SECURITY STAT CARDS
      ===================================================== */}

      <div
        className="
          grid
          grid-cols-1
          sm:grid-cols-2
          xl:grid-cols-4
          gap-4
        "
      >
        <SecurityStat
          title="Total requests"
          value={formatNumber(totalRequests)}
          subtitle={`${period} traffic`}
          icon={Activity}
          accent={CHART.violet}
          isDark={isDark}
          loading={isLoading}
        />

        <SecurityStat
          title="Blocked requests"
          value={formatNumber(blocked)}
          subtitle={`${blockRate.toFixed(1)}% of traffic`}
          icon={Ban}
          accent={CHART.rose}
          isDark={isDark}
          loading={isLoading}
          danger={blocked > 0}
        />

        <SecurityStat
          title="Attack requests"
          value={formatNumber(attacks)}
          subtitle={`${attackRate.toFixed(1)}% attack rate`}
          icon={ShieldAlert}
          accent={CHART.amber}
          isDark={isDark}
          loading={isLoading}
          danger={attackRate > 10}
        />

        <SecurityStat
          title="Clean traffic"
          value={formatNumber(clean)}
          subtitle="Requests classified clean"
          icon={ShieldCheck}
          accent={CHART.emerald}
          isDark={isDark}
          loading={isLoading}
        />
      </div>

      <DomainModel domainId={domainId} />

      {/* =====================================================
          MAIN TRAFFIC CHART
      ===================================================== */}

      <Card className="lg:col-span-2">
        <SectionHeader
          title="Traffic activity"
          subtitle={`Requests over the selected ${period}`}
          isDark={isDark}
          action={
            <div className="hidden sm:flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    background: CHART.violet,
                  }}
                />
                Total
              </span>

              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    background: CHART.rose,
                  }}
                />
                Attacks
              </span>
            </div>
          }
        />

        <div className="h-72 -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={trafficData}
              margin={{
                top: 5,
                right: 10,
                left: 0,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient id="trafficTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={CHART.violet}
                    stopOpacity={0.35}
                  />

                  <stop
                    offset="100%"
                    stopColor={CHART.violet}
                    stopOpacity={0}
                  />
                </linearGradient>

                <linearGradient id="trafficAttack" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART.rose} stopOpacity={0.3} />

                  <stop offset="100%" stopColor={CHART.rose} stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 6"
                stroke={
                  isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
                }
                vertical={false}
              />

              <XAxis
                dataKey="time"
                stroke={
                  isDark ? "rgba(148,163,184,0.6)" : "rgba(100,116,139,0.8)"
                }
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />

              <YAxis
                stroke={
                  isDark ? "rgba(148,163,184,0.6)" : "rgba(100,116,139,0.8)"
                }
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />

              <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

              <Area
                type="monotone"
                dataKey="total_requests"
                name="Total requests"
                stroke={CHART.violet}
                fill="url(#trafficTotal)"
                strokeWidth={2.5}
              />

              <Area
                type="monotone"
                dataKey="attack_requests"
                name="Attack requests"
                stroke={CHART.rose}
                fill="url(#trafficAttack)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* =====================================================
          ACTION DISTRIBUTION + INCIDENTS
      ===================================================== */}

      <div
        className="
          grid
          grid-cols-1
          lg:grid-cols-3
          gap-4
        "
      >
        <Card>
          <SectionHeader
            title="Request actions"
            subtitle="How the WAF handled traffic"
            isDark={isDark}
          />

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={actionDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {actionDistribution.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>

                <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            {actionDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    background: item.color,
                  }}
                />

                <span
                  className={`
                      text-xs
                      ${isDark ? "text-slate-400" : "text-slate-500"}
                    `}
                >
                  {item.name}
                </span>

                <span
                  className={`
                      ml-auto
                      text-xs
                      font-medium
                      ${isDark ? "text-slate-200" : "text-slate-700"}
                    `}
                >
                  {formatNumber(item.value)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <SectionHeader
            title="Security incidents"
            subtitle="Current incident status"
            isDark={isDark}
          />

          <div
            className="
              grid
              grid-cols-2
              sm:grid-cols-4
              gap-3
            "
          >
            {[
              {
                label: "Open",
                value: incidentSummary.open,
                icon: AlertTriangle,
                color: CHART.rose,
              },

              {
                label: "Investigating",
                value: incidentSummary.investigating,
                icon: Search,
                color: CHART.amber,
              },

              {
                label: "Critical",
                value: incidentSummary.critical,
                icon: ShieldAlert,
                color: CHART.red,
              },

              {
                label: "Resolved",
                value: incidentSummary.resolved,
                icon: CheckCircle2,
                color: CHART.emerald,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className={`
                      rounded-xl
                      border
                      p-3
                      ${
                        isDark
                          ? "border-white/10 bg-white/[0.02]"
                          : "border-slate-200 bg-slate-50/70"
                      }
                    `}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`
                          text-xs
                          ${isDark ? "text-slate-500" : "text-slate-400"}
                        `}
                    >
                      {item.label}
                    </span>

                    <Icon
                      size={14}
                      style={{
                        color: item.color,
                      }}
                    />
                  </div>

                  <p
                    className={`
                        mt-2
                        text-xl
                        font-semibold
                        ${isDark ? "text-slate-100" : "text-slate-900"}
                      `}
                    style={{
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {formatNumber(item.value)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="h-48 mt-5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={incidentTimeline}>
                <CartesianGrid
                  strokeDasharray="3 6"
                  stroke={
                    isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
                  }
                  vertical={false}
                />

                <XAxis
                  dataKey="time"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <YAxis
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

                <Area
                  type="monotone"
                  dataKey="incidents"
                  name="Incidents"
                  stroke={CHART.rose}
                  fill={`${CHART.rose}18`}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* =====================================================
          ATTACK TYPES + COUNTRIES
      ===================================================== */}

      <div
        className="
          grid
          grid-cols-1
          lg:grid-cols-2
          gap-4
        "
      >
        <Card>
          <SectionHeader
            title="Attack types"
            subtitle="Most frequently detected attacks"
            isDark={isDark}
          />

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={attackData}
                layout="vertical"
                margin={{
                  top: 5,
                  right: 20,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 6"
                  stroke={
                    isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.05)"
                  }
                  horizontal={false}
                />

                <XAxis
                  type="number"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <YAxis
                  type="category"
                  dataKey="attack_type"
                  fontSize={10}
                  width={110}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

                <Bar
                  dataKey="total"
                  name="Attacks"
                  fill={CHART.rose}
                  radius={[0, 5, 5, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Attack origins"
            subtitle="Countries generating the most requests"
            isDark={isDark}
          />

          <div className="space-y-3">
            {countryData.slice(0, 8).map((country: any, index: number) => {
              const total = number(
                country.total_requests ?? country.requests ?? country.attacks,
              );

              const max = Math.max(
                ...countryData.map((item: any) =>
                  number(item.total_requests ?? item.requests ?? item.attacks),
                ),
                1,
              );

              const width = (total / max) * 100;

              return (
                <div key={country.country ?? index}>
                  <div
                    className="
                          flex
                          items-center
                          justify-between
                          mb-1.5
                        "
                  >
                    <div className="flex items-center gap-2">
                      <Globe2
                        size={13}
                        className={isDark ? "text-slate-500" : "text-slate-400"}
                      />

                      <span
                        className={`
                              text-xs
                              ${isDark ? "text-slate-300" : "text-slate-600"}
                            `}
                      >
                        {country.country}
                      </span>
                    </div>

                    <span
                      className={`
                            text-xs
                            font-medium
                            ${isDark ? "text-slate-200" : "text-slate-700"}
                          `}
                    >
                      {formatNumber(total)}
                    </span>
                  </div>

                  <div
                    className={`
                          h-1.5
                          rounded-full
                          overflow-hidden
                          ${isDark ? "bg-white/5" : "bg-slate-100"}
                        `}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400"
                      style={{
                        width: `${width}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* =====================================================
          TOP URLS
      ===================================================== */}

      <Card className="overflow-hidden p-0">
        <div
          className={`
            px-5
            py-4
            border-b
            ${isDark ? "border-white/5" : "border-slate-200"}
          `}
        >
          <SectionHeader
            title="Top requested URLs"
            subtitle="Endpoints receiving the highest traffic"
            isDark={isDark}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr
                className={`
                  border-b
                  text-[10px]
                  uppercase
                  tracking-wider
                  ${
                    isDark
                      ? "border-white/5 text-slate-500"
                      : "border-slate-200 text-slate-400"
                  }
                `}
              >
                <th className="px-5 py-3 text-left">URL</th>

                <th className="px-3 py-3 text-right">Requests</th>

                <th className="px-3 py-3 text-right">Attacks</th>

                <th className="px-3 py-3 text-right">Blocked</th>

                <th className="px-5 py-3 text-right">Risk</th>
              </tr>
            </thead>

            <tbody>
              {urlData.slice(0, 10).map((item: any, index: number) => (
                <tr
                  key={item.url ?? index}
                  className={`
                        border-b
                        transition-colors
                        ${
                          isDark
                            ? "border-white/[0.04] hover:bg-white/[0.03]"
                            : "border-slate-100 hover:bg-slate-900/[0.02]"
                        }
                      `}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div
                        className={`
                              p-1.5
                              rounded-lg
                              ${
                                isDark
                                  ? "bg-white/5 text-slate-400"
                                  : "bg-slate-100 text-slate-500"
                              }
                            `}
                      >
                        <Server size={13} />
                      </div>

                      <span
                        className={`
                              font-mono
                              text-xs
                              ${isDark ? "text-slate-300" : "text-slate-700"}
                            `}
                        title={item.url}
                      >
                        {shortenUrl(item.url ?? "")}
                      </span>
                    </div>
                  </td>

                  <td
                    className={`
                          px-3
                          py-3
                          text-right
                          font-mono
                          text-xs
                          ${isDark ? "text-slate-300" : "text-slate-700"}
                        `}
                  >
                    {formatNumber(
                      item.total_requests ?? item.requests ?? item.total,
                    )}
                  </td>

                  <td
                    className="
                          px-3
                          py-3
                          text-right
                          font-mono
                          text-xs
                          text-rose-400
                        "
                  >
                    {formatNumber(item.attack_requests ?? item.attacks ?? 0)}
                  </td>

                  <td
                    className="
                          px-3
                          py-3
                          text-right
                          font-mono
                          text-xs
                          text-amber-400
                        "
                  >
                    {formatNumber(item.blocked_requests ?? item.blocked ?? 0)}
                  </td>

                  <td
                    className={`
                          px-5
                          py-3
                          text-right
                          font-mono
                          text-xs
                          ${
                            number(
                              item.average_risk_score ?? item.risk_score,
                            ) >= 80
                              ? "text-rose-400"
                              : number(
                                    item.average_risk_score ?? item.risk_score,
                                  ) >= 50
                                ? "text-amber-400"
                                : "text-emerald-400"
                          }
                        `}
                  >
                    {number(item.average_risk_score ?? item.risk_score).toFixed(
                      0,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* =====================================================
          TOP ATTACKERS
      ===================================================== */}

      <Card className="overflow-hidden p-0">
        <div
          className={`
            px-5
            py-4
            border-b
            ${isDark ? "border-white/5" : "border-slate-200"}
          `}
        >
          <SectionHeader
            title="Top attackers"
            subtitle="IPs generating the highest attack volume"
            isDark={isDark}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr
                className={`
                  border-b
                  text-[10px]
                  uppercase
                  tracking-wider
                  ${
                    isDark
                      ? "border-white/5 text-slate-500"
                      : "border-slate-200 text-slate-400"
                  }
                `}
              >
                <th className="px-5 py-3 text-left">IP address</th>

                <th className="px-3 py-3 text-left">Country</th>

                <th className="px-3 py-3 text-right">Attacks</th>

                <th className="px-3 py-3 text-right">Blocked</th>

                <th className="px-3 py-3 text-right">Reputation</th>

                <th className="px-5 py-3 text-right">Risk</th>
              </tr>
            </thead>

            <tbody>
              {attackerData.slice(0, 10).map((attacker: any, index: number) => {
                const risk = number(attacker.risk_score);

                return (
                  <tr
                    key={attacker.ip_address ?? index}
                    className={`
                          border-b
                          ${
                            isDark
                              ? "border-white/[0.04] hover:bg-white/[0.03]"
                              : "border-slate-100 hover:bg-slate-900/[0.02]"
                          }
                        `}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="
                                w-7
                                h-7
                                rounded-lg
                                bg-rose-500/10
                                text-rose-400
                                flex
                                items-center
                                justify-center
                              "
                        >
                          <Wifi size={13} />
                        </div>

                        <span
                          className={`
                                font-mono
                                text-xs
                                ${isDark ? "text-slate-200" : "text-slate-700"}
                              `}
                        >
                          {attacker.ip_address}
                        </span>
                      </div>
                    </td>

                    <td
                      className={`
                            px-3
                            py-3
                            text-xs
                            ${isDark ? "text-slate-400" : "text-slate-500"}
                          `}
                    >
                      {attacker.country ?? "Unknown"}
                    </td>

                    <td
                      className="
                            px-3
                            py-3
                            text-right
                            text-xs
                            font-mono
                            text-rose-400
                          "
                    >
                      {formatNumber(attacker.attack_requests)}
                    </td>

                    <td
                      className="
                            px-3
                            py-3
                            text-right
                            text-xs
                            font-mono
                            text-amber-400
                          "
                    >
                      {formatNumber(attacker.blocked_requests)}
                    </td>

                    <td
                      className="
                            px-3
                            py-3
                            text-right
                            text-xs
                            font-mono
                          "
                    >
                      {attacker.reputation_score ?? "—"}
                    </td>

                    <td
                      className={`
                            px-5
                            py-3
                            text-right
                            text-xs
                            font-mono
                            font-medium
                            ${
                              risk >= 80
                                ? "text-rose-400"
                                : risk >= 50
                                  ? "text-amber-400"
                                  : "text-emerald-400"
                            }
                          `}
                    >
                      {risk.toFixed(0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* =====================================================
          PERFORMANCE
      ===================================================== */}

      <div
        className="
          grid
          grid-cols-1
          lg:grid-cols-2
          gap-4
        "
      >
        <Card>
          <SectionHeader
            title="Response performance"
            subtitle="Origin response latency"
            isDark={isDark}
          />

          <div
            className="
              grid
              grid-cols-2
              gap-3
              mb-5
            "
          >
            {[
              {
                label: "Average",
                value: formatDuration(
                  responseTime?.summary?.average_response_time,
                ),
                icon: Clock3,
              },

              {
                label: "Maximum",
                value: formatDuration(
                  responseTime?.summary?.maximum_response_time,
                ),
                icon: Zap,
              },

              {
                label: "Minimum",
                value: formatDuration(
                  responseTime?.summary?.minimum_response_time,
                ),
                icon: ArrowDownRight,
              },

              {
                label: "Slow requests",
                value: formatNumber(responseTime?.summary?.slow_requests),
                icon: TrendingUp,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className={`
                      rounded-xl
                      border
                      p-3
                      ${
                        isDark
                          ? "border-white/10 bg-white/[0.02]"
                          : "border-slate-200 bg-slate-50/60"
                      }
                    `}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      size={13}
                      className={isDark ? "text-slate-500" : "text-slate-400"}
                    />

                    <span
                      className={`
                          text-xs
                          ${isDark ? "text-slate-500" : "text-slate-400"}
                        `}
                    >
                      {item.label}
                    </span>
                  </div>

                  <p
                    className={`
                        mt-2
                        text-lg
                        font-semibold
                        ${isDark ? "text-slate-100" : "text-slate-800"}
                      `}
                    style={{
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={responseTimeline}>
                <CartesianGrid
                  strokeDasharray="3 6"
                  stroke={
                    isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
                  }
                  vertical={false}
                />

                <XAxis
                  dataKey="time"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <YAxis
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

                <Line
                  type="monotone"
                  dataKey="average"
                  name="Average ms"
                  stroke={CHART.cyan}
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Bandwidth"
            subtitle="Incoming and outgoing traffic"
            isDark={isDark}
          />

          <div
            className="
              grid
              grid-cols-2
              gap-3
              mb-5
            "
          >
            <div
              className={`
                rounded-xl
                border
                p-3
                ${
                  isDark
                    ? "border-white/10 bg-white/[0.02]"
                    : "border-slate-200 bg-slate-50/60"
                }
              `}
            >
              <div className="flex items-center gap-2">
                <ArrowDownRight size={14} className="text-cyan-400" />

                <span
                  className={`
                    text-xs
                    ${isDark ? "text-slate-500" : "text-slate-400"}
                  `}
                >
                  Incoming
                </span>
              </div>

              <p
                className={`
                  mt-2
                  text-lg
                  font-semibold
                  ${isDark ? "text-slate-100" : "text-slate-800"}
                `}
              >
                {formatBytes(bandwidth?.summary?.total_request_bytes)}
              </p>
            </div>

            <div
              className={`
                rounded-xl
                border
                p-3
                ${
                  isDark
                    ? "border-white/10 bg-white/[0.02]"
                    : "border-slate-200 bg-slate-50/60"
                }
              `}
            >
              <div className="flex items-center gap-2">
                <ArrowUpRight size={14} className="text-violet-400" />

                <span
                  className={`
                    text-xs
                    ${isDark ? "text-slate-500" : "text-slate-400"}
                  `}
                >
                  Outgoing
                </span>
              </div>

              <p
                className={`
                  mt-2
                  text-lg
                  font-semibold
                  ${isDark ? "text-slate-100" : "text-slate-800"}
                `}
              >
                {formatBytes(bandwidth?.summary?.total_response_bytes)}
              </p>
            </div>
          </div>

          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bandwidthTimeline}>
                <defs>
                  <linearGradient
                    id="incomingBandwidth"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={CHART.cyan}
                      stopOpacity={0.3}
                    />

                    <stop
                      offset="100%"
                      stopColor={CHART.cyan}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 6"
                  stroke={
                    isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
                  }
                  vertical={false}
                />

                <XAxis
                  dataKey="time"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <YAxis
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

                <Area
                  type="monotone"
                  dataKey="incoming"
                  name="Incoming"
                  stroke={CHART.cyan}
                  fill="url(#incomingBandwidth)"
                  strokeWidth={2}
                />

                <Area
                  type="monotone"
                  dataKey="outgoing"
                  name="Outgoing"
                  stroke={CHART.violet}
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* =====================================================
          HTTP STATUS + METHODS
      ===================================================== */}

      <div
        className="
          grid
          grid-cols-1
          lg:grid-cols-2
          gap-4
        "
      >
        <Card>
          <SectionHeader
            title="HTTP status codes"
            subtitle="Application response distribution"
            isDark={isDark}
          />

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid
                  strokeDasharray="3 6"
                  stroke={
                    isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.05)"
                  }
                  vertical={false}
                />

                <XAxis
                  dataKey="status_code"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <YAxis
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

                <Bar
                  dataKey="total_requests"
                  name="Requests"
                  radius={[5, 5, 0, 0]}
                  fill={CHART.indigo}
                  barSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Request methods"
            subtitle="HTTP method distribution"
            isDark={isDark}
          />

          <div className="space-y-3">
            {methodData.slice(0, 8).map((method: any, index: number) => {
              const value = number(method.total_requests);

              const max = Math.max(
                ...methodData.map((x: any) => number(x.total_requests)),
                1,
              );

              return (
                <div key={method.method ?? index}>
                  <div
                    className="
                          flex
                          justify-between
                          mb-1.5
                        "
                  >
                    <span
                      className={`
                            text-xs
                            font-mono
                            ${isDark ? "text-slate-300" : "text-slate-600"}
                          `}
                    >
                      {method.method}
                    </span>

                    <span
                      className={`
                            text-xs
                            ${isDark ? "text-slate-500" : "text-slate-400"}
                          `}
                    >
                      {formatNumber(value)}
                    </span>
                  </div>

                  <div
                    className={`
                          h-2
                          rounded-full
                          ${isDark ? "bg-white/5" : "bg-slate-100"}
                        `}
                  >
                    <div
                      className="
                            h-full
                            rounded-full
                            bg-gradient-to-r
                            from-cyan-400
                            to-violet-500
                          "
                      style={{
                        width: `${(value / max) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* =====================================================
          CHALLENGE + REPUTATION
      ===================================================== */}

      <div
        className="
          grid
          grid-cols-1
          lg:grid-cols-2
          gap-4
        "
      >
        <Card>
          <SectionHeader
            title="Challenge protection"
            subtitle="Bot and suspicious-client challenges"
            isDark={isDark}
          />

          <div
            className="
              grid
              grid-cols-3
              gap-3
              mb-5
            "
          >
            <div>
              <p
                className={`
                  text-xs
                  ${isDark ? "text-slate-500" : "text-slate-400"}
                `}
              >
                Challenges
              </p>

              <p
                className={`
                  mt-1
                  text-xl
                  font-semibold
                  ${isDark ? "text-slate-100" : "text-slate-800"}
                `}
              >
                {formatNumber(challengeSummary.total_challenges)}
              </p>
            </div>

            <div>
              <p
                className="
                  text-xs
                  text-slate-500
                "
              >
                Passed
              </p>

              <p
                className="
                  mt-1
                  text-xl
                  font-semibold
                  text-emerald-400
                "
              >
                {formatNumber(challengeSummary.passed)}
              </p>
            </div>

            <div>
              <p
                className="
                  text-xs
                  text-slate-500
                "
              >
                Failed
              </p>

              <p
                className="
                  mt-1
                  text-xl
                  font-semibold
                  text-rose-400
                "
              >
                {formatNumber(challengeSummary.failed)}
              </p>
            </div>
          </div>

          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={challengeTimeline}>
                <CartesianGrid
                  strokeDasharray="3 6"
                  stroke={
                    isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
                  }
                  vertical={false}
                />

                <XAxis
                  dataKey="time"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <YAxis
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  stroke={isDark ? "#64748b" : "#94a3b8"}
                />

                <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

                <Line
                  type="monotone"
                  dataKey="challenges"
                  name="Challenges"
                  stroke={CHART.amber}
                  strokeWidth={2}
                  dot={false}
                />

                <Line
                  type="monotone"
                  dataKey="failed"
                  name="Failed"
                  stroke={CHART.rose}
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="IP reputation"
            subtitle="Highest-risk source addresses"
            isDark={isDark}
          />

          <div className="space-y-2.5">
            {reputationData.slice(0, 8).map((item: any, index: number) => {
              const score = number(item.reputation_score ?? item.risk_score);

              return (
                <div
                  key={item.ip_address ?? index}
                  className={`
                        flex
                        items-center
                        gap-3
                        rounded-xl
                        border
                        p-3
                        ${
                          isDark
                            ? "border-white/10 bg-white/[0.02]"
                            : "border-slate-200 bg-slate-50/60"
                        }
                      `}
                >
                  <div
                    className="
                          w-8
                          h-8
                          rounded-lg
                          bg-rose-500/10
                          text-rose-400
                          flex
                          items-center
                          justify-center
                        "
                  >
                    <Target size={14} />
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`
                            text-xs
                            font-mono
                            truncate
                            ${isDark ? "text-slate-200" : "text-slate-700"}
                          `}
                    >
                      {item.ip_address}
                    </p>

                    <p
                      className={`
                            text-[10px]
                            mt-0.5
                            ${isDark ? "text-slate-500" : "text-slate-400"}
                          `}
                    >
                      {formatNumber(item.attack_count)} attacks
                    </p>
                  </div>

                  <div className="ml-auto text-right">
                    <p
                      className={`
                            text-sm
                            font-semibold
                            ${
                              score >= 80
                                ? "text-rose-400"
                                : score >= 50
                                  ? "text-amber-400"
                                  : "text-emerald-400"
                            }
                          `}
                    >
                      {score.toFixed(0)}
                    </p>

                    <p
                      className={`
                            text-[10px]
                            ${isDark ? "text-slate-500" : "text-slate-400"}
                          `}
                    >
                      reputation
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* =====================================================
          INCIDENT SEVERITY
      ===================================================== */}

      <Card>
        <SectionHeader
          title="Incident severity"
          subtitle="Distribution of security incidents"
          isDark={isDark}
        />

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={severityData}>
              <CartesianGrid
                strokeDasharray="3 6"
                stroke={
                  isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.05)"
                }
                vertical={false}
              />

              <XAxis
                dataKey="severity"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                stroke={isDark ? "#64748b" : "#94a3b8"}
              />

              <YAxis
                fontSize={10}
                tickLine={false}
                axisLine={false}
                stroke={isDark ? "#64748b" : "#94a3b8"}
              />

              <Tooltip cursor={false} content={<ChartTooltip isDark={isDark} />} />

              <Bar
                dataKey="count"
                name="Incidents"
                radius={[6, 6, 0, 0]}
                fill={CHART.rose}
                barSize={45}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* =====================================================
          FOOTER STATUS
      ===================================================== */}

      <div
        className={`
          flex
          items-center
          justify-between
          gap-3
          px-1
          text-xs
          ${isDark ? "text-slate-500" : "text-slate-400"}
        `}
      >
        <div className="flex items-center gap-2">
          <span
            className="
              w-2
              h-2
              rounded-full
              bg-emerald-400
              animate-pulse
            "
          />
          Analytics service connected
        </div>

        <div className="flex items-center gap-1.5">
          <Activity size={12} />
          Auto-refresh can be added with React Query polling.
        </div>
      </div>
    </div>
  );
}
