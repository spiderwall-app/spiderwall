import { chartTooltip } from "@/pages/dashboard/common/chartTooltip";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CircleAlert,
  Globe2,
  Shield,
  ShieldCheck,
  ShieldX,
  Plus,
} from "lucide-react";

import useDashboard from "./common/hooks/useDashboard";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "./common/components/Card";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useNavigate } from "react-router-dom";

import AlertsCard from "./common/components/AlertCard";
import ActivityCard from "./common/components/ActivityCard";
import QuickActions from "./common/components/QuickActions";
import DomainRow from "./common/components/DomainRow";
import EmptyDomains from "./common/components/EmptyDomains";
import SecurityHealthCard from "./common/components/SecurityHealthCard";
import OverviewCard from "./common/components/OverviewCard";
import DashboardSkeleton from "./common/components/DashboardSkeleton";
import PrimaryButton from "@/components/PrimaryButton";
import type { DashboardDomain } from "@/common/interfaces/dashboard";

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1000000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function Dashboard() {
  const navigate = useNavigate();

  const { dashboard, isLoading, error } = useDashboard();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error || !dashboard) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <CircleAlert className="mx-auto mb-3 h-10 w-10 text-destructive" />

          <h2 className="text-lg font-semibold">Unable to load dashboard</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Please try again later.
          </p>
        </div>
      </div>
    );
  }

  const { overview, security_health, domains, alerts, activity, traffic } =
    dashboard;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />

            <h1 className="text-2xl! font-semibold tracking-tight dark:text-white!">
              Security Overview
            </h1>
          </div>

          <p className="mt-1 text-sm! text-muted-foreground">
            Monitor the security of all your protected domains.
          </p>
        </div>

        <PrimaryButton
          onClick={() => navigate("/domains/create")}
          type="button"
          className="w-fit! px-4!"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Domain
        </PrimaryButton>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <OverviewCard
          title="Protected Domains"
          value={overview.domains}
          icon={Globe2}
        />

        <OverviewCard
          title="Total Requests"
          value={formatNumber(overview.total_requests)}
          icon={Activity}
        />

        <OverviewCard
          title="Blocked Requests"
          value={formatNumber(overview.blocked_requests)}
          icon={ShieldX}
        />

        <OverviewCard
          title="Attacks"
          value={formatNumber(overview.attack_requests)}
          icon={AlertTriangle}
        />

        <OverviewCard
          title="Challenges"
          value={formatNumber(overview.challenge_requests)}
          icon={Shield}
        />

        <OverviewCard
          title="Incidents"
          value={overview.incidents}
          icon={CircleAlert}
        />
      </div>

      {/* ================================================= */}
      {/* TRAFFIC + SECURITY HEALTH */}
      {/* ================================================= */}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Account Traffic</CardTitle>

                <p className="mt-1 text-sm text-muted-foreground">
                  Traffic across all protected domains.
                </p>
              </div>

              <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium">
                Last 7 days
              </span>
            </div>
          </CardHeader>

          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={traffic}>
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatDate}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatNumber}
                  />

                  <Tooltip {...chartTooltip} />

                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="currentColor"
                    fill="currentColor"
                    fillOpacity={0.08}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* SECURITY HEALTH */}

        <SecurityHealthCard
          securityHealth={security_health}
          onClick={() => navigate("/incidents")}
        />
      </div>

      {/* ================================================= */}
      {/* DOMAINS */}
      {/* ================================================= */}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Your Domains</CardTitle>

              <p className="mt-1 text-sm text-muted-foreground">
                Security status across your domains.
              </p>
            </div>

            <PrimaryButton
              className="w-fit! px-4!"
              onClick={() => navigate("/domains")}
              type="button"
            >
              View all
              <ArrowRight className="ml-2 h-4 w-4" />
            </PrimaryButton>
          </div>
        </CardHeader>

        <CardContent>
          {domains.length === 0 ? (
            <EmptyDomains onAdd={() => navigate("/domains/create")} />
          ) : (
            <div className="divide-y">
              {domains.slice(0, 5).map((domain: DashboardDomain) => (
                <DomainRow
                  key={domain.id}
                  domain={domain}
                  onClick={() => navigate(`/domains/${domain.id}`)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================= */}
      {/* ALERTS + ACTIVITY */}
      {/* ================================================= */}

      <div className="grid gap-6 lg:grid-cols-2">
        <AlertsCard
          alerts={alerts.items}
          onViewAll={() => navigate("/incidents")}
        />

        <ActivityCard activity={activity} />
      </div>

      {/* ================================================= */}
      {/* QUICK ACTIONS */}
      {/* ================================================= */}

      <QuickActions
        onAddDomain={() => navigate("/domains/create")}
        onIncidents={() => navigate("/incidents")}
        onIpReputation={() => navigate("/security/ip-reputation")}
        onRules={() => navigate("/security/rules")}
      />
    </div>
  );
}
