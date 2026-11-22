import {
  Activity,
  Ban,
  Globe2,
  ShieldAlert,
  ShieldCheck,
  Timer,
  Zap,
} from "lucide-react";

import useAdminAnalytics from "./common/hooks/useAdminAnalytics";

import OverviewCard from "./common/components/OverviewCard";

import TrafficChart from "./common/components/TrafficChart";
import AttackTypesChart from "./common/components/AttackTypesChart";
import TopAttackers from "./common/components/TopAttacker";
import TopDomains from "./common/components/TopDomains";
import CountryAnalytics from "./common/components/CountryAnalytics";
import IncidentSummary from "./common/components/IncidentSummary";

export default function AdminAnalyticsPage() {
  const { data, isLoading } = useAdminAnalytics("24h");

  const overview = data?.overview;

  return (
    <div className="space-y-6">
      {/* Header */}

      <div>
        <h1
          className="
            text-2xl
            font-semibold
            tracking-tight
            text-slate-900
            dark:text-slate-100
          "
        >
          Spiderwall Analytics
        </h1>

        <p
          className="
            mt-1
            text-sm
            text-slate-400
            dark:text-slate-500
          "
        >
          Platform-wide security and traffic intelligence.
        </p>
      </div>

      {/* Overview */}

      <div
        className="
          grid
          gap-4
          sm:grid-cols-2
          lg:grid-cols-4
        "
      >
        <OverviewCard
          title="Total Requests"
          value={overview?.total_requests ?? 0}
          icon={Activity}
        />

        <OverviewCard
          title="Clean Requests"
          value={overview?.clean_requests ?? 0}
          icon={ShieldCheck}
        />

        <OverviewCard
          title="Attacks"
          value={overview?.attack_requests ?? 0}
          icon={ShieldAlert}
        />

        <OverviewCard
          title="Blocked"
          value={overview?.blocked_requests ?? 0}
          icon={Ban}
        />
      </div>

      {/* Secondary metrics */}

      <div
        className="
          grid
          gap-4
          sm:grid-cols-2
          lg:grid-cols-4
        "
      >
        <OverviewCard
          title="Challenges"
          value={overview?.challenge_requests ?? 0}
          icon={Zap}
        />

        <OverviewCard
          title="Threat Rate"
          value={`${overview?.threat_rate ?? 0}%`}
          icon={ShieldAlert}
        />

        <OverviewCard
          title="Avg Response"
          value={`${overview?.average_response_time ?? 0} ms`}
          icon={Timer}
        />

        <OverviewCard
          title="Bandwidth"
          value={overview?.bandwidth ?? 0}
          icon={Globe2}
        />
      </div>

      {/* Traffic */}

      <TrafficChart data={data?.traffic ?? []} loading={isLoading} />

      {/* Security analytics */}

      <div
        className="
          grid
          gap-4
          lg:grid-cols-2
        "
      >
        <AttackTypesChart data={data?.attack_types ?? []} loading={isLoading} />

        <CountryAnalytics data={data?.countries ?? []} loading={isLoading} />
      </div>

      {/* Rankings */}

      <div
        className="
          grid
          gap-4
          lg:grid-cols-2
        "
      >
        <TopAttackers data={data?.top_attackers ?? []} loading={isLoading} />

        <TopDomains data={data?.top_domains ?? []} loading={isLoading} />
      </div>

      {/* Incidents */}

      <IncidentSummary data={data?.incidents} loading={isLoading} />
    </div>
  );
}
