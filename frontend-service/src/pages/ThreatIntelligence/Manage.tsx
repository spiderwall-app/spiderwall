import { useState } from "react";
import Pagination from "@/components/Pagination";
import usePagedList from "@/common/hooks/usePagedList";
import { threatIntelligenceKeys } from "./common/threatIntelligenceKeys";
import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Eye,
  Globe2,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

import useTheme from "@/common/hooks/useTheme";
import Dropdown from "@/components/DropDown";

import { useThreatIntelligenceDetail } from "./common/useThreatInelligence";
import { useThreatIntelligenceStatus } from "./common/useThreatIntelligenceStatus";

import type {
  ThreatIntelligence,
} from "@/common/interfaces/ThreatIntelligence";
const ThreatIntelligencePage = () => {
  const { isDark } = useTheme();

  const [search, updateSearch] = useState("");
  const [category, updateCategory] = useState("");
  const [source, updateSource] = useState("");
  const [active, updateActive] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, isError, isFetching, refetch } =
    usePagedList<ThreatIntelligence, {
      active: number; high_risk: number; botnets: number;
      categories: string[] | null; sources: string[] | null;
    }>([...threatIntelligenceKeys.lists()], "api/v1/threat-intelligence/", {
      ip: search || undefined, category: category || undefined, source: source || undefined,
      active: active || undefined, page, page_size: pageSize,
    });
  const { data: detailData, isLoading: detailLoading } =
    useThreatIntelligenceDetail(selectedId ?? undefined);
  const statusMutation = useThreatIntelligenceStatus();
  const threats = data?.data ?? [];
  const selectedThreat = detailData;
  const stats = {
    total: data?.total ?? 0, active: data?.meta?.active ?? 0,
    highRisk: data?.meta?.high_risk ?? 0, botnets: data?.meta?.botnets ?? 0,
  };
  const categories = data?.meta?.categories ?? [];
  const sources = data?.meta?.sources ?? [];

  /* ------------------------------------------------------------------ */
  /* Risk helpers                                                       */
  /* ------------------------------------------------------------------ */

  const getRiskLabel = (score: number) => {
    if (score >= 80) return "Critical";
    if (score >= 60) return "High";
    if (score >= 40) return "Medium";

    return "Low";
  };

  const getRiskClass = (score: number) => {
    if (score >= 80) {
      return isDark
        ? "text-red-400 bg-red-500/10 border-red-500/20"
        : "text-red-600 bg-red-50 border-red-200";
    }

    if (score >= 60) {
      return isDark
        ? "text-orange-400 bg-orange-500/10 border-orange-500/20"
        : "text-orange-600 bg-orange-50 border-orange-200";
    }

    if (score >= 40) {
      return isDark
        ? "text-yellow-400 bg-yellow-500/10 border-yellow-500/20"
        : "text-yellow-600 bg-yellow-50 border-yellow-200";
    }

    return isDark
      ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
      : "text-emerald-600 bg-emerald-50 border-emerald-200";
  };

  const getRiskTextClass = (score: number) => {
    if (score >= 80) {
      return "text-red-500";
    }

    if (score >= 60) {
      return "text-orange-500";
    }

    if (score >= 40) {
      return "text-yellow-500";
    }

    return "text-emerald-500";
  };

  /* ------------------------------------------------------------------ */
  /* Status                                                             */
  /* ------------------------------------------------------------------ */

  const handleStatusChange = (threat: ThreatIntelligence) => {
    statusMutation.mutate({
      id: threat.id,
      active: !threat.active,
    });
  };

  /* ------------------------------------------------------------------ */
  /* Stat Card                                                          */
  /* ------------------------------------------------------------------ */

  const StatCard = ({
    title,
    value,
    description,
    icon,
  }: {
    title: string;
    value: number;
    description: string;
    icon: React.ReactNode;
  }) => {
    return (
      <div
        className="rounded-xl border border-(--line) bg-(--surface) p-4"
      >
        <div className="flex items-start justify-between">
          <div>
            <p
              className="text-xs font-medium text-(--muted)"
            >
              {title}
            </p>

            <p
              className="mt-2 text-2xl font-semibold text-(--ink)"
            >
              {value.toLocaleString()}
            </p>

            <p
              className={
                isDark
                  ? "mt-1 text-[11px] text-slate-500"
                  : "mt-1 text-[11px] text-slate-400"
              }
            >
              {description}
            </p>
          </div>

          <div
            className="rounded-lg bg-(--canvas) p-2.5 text-(--muted)"
          >
            {icon}
          </div>
        </div>
      </div>
    );
  };

  /* ------------------------------------------------------------------ */
  /* Render                                                             */
  /* ------------------------------------------------------------------ */

  return (
    <div className="space-y-6">
      {/* Header */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert
              size={22}
              className="text-(--accent)"
            />

            <h1
              className="text-xl font-semibold text-(--ink)"
            >
              Threat Intelligence
            </h1>
          </div>

          <p
            className="mt-1 text-sm text-(--muted)"
          >
            Monitor and investigate known malicious infrastructure.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className={
            isDark
              ? "inline-flex items-center justify-center gap-2 rounded-lg border border-(--line) px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              : "inline-flex items-center justify-center gap-2 rounded-lg border border-(--line) px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-(--active) hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          }
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Statistics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Intelligence"
          value={stats.total}
          description="Known threat indicators"
          icon={<Globe2 size={18} />}
        />

        <StatCard
          title="Active Threats"
          value={stats.active}
          description="Currently active indicators"
          icon={<Activity size={18} />}
        />

        <StatCard
          title="High Risk"
          value={stats.highRisk}
          description="Risk score of 80 or higher"
          icon={<AlertTriangle size={18} />}
        />

        <StatCard
          title="Botnets"
          value={stats.botnets}
          description="Known botnet indicators"
          icon={<ShieldAlert size={18} />}
        />
      </div>

      {/* Filters */}

      <div
        className="rounded-xl border border-(--line) bg-(--surface) p-4"
      >
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          {/* Search */}

          <div className="relative flex-1">
            <Search
              size={16}
              className={
                isDark
                  ? "absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  : "absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              }
            />

            <input
              type="text"
              value={search}
              onChange={(event) => { updateSearch(event.target.value); setPage(1); }}
              placeholder="Search IP address..."
              className={
                isDark
                  ? "w-full rounded-lg border border-(--line) bg-(--canvas) py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-(--accent)"
                  : "w-full rounded-lg border border-(--line) bg-(--surface) py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-(--accent)"
              }
            />
          </div>

          {/* Category */}

          <select
            value={category}
            onChange={(event) => { updateCategory(event.target.value); setPage(1); }}
            className={
              isDark
                ? "rounded-lg border border-(--line) bg-(--canvas) px-3 py-2.5 text-sm text-slate-300 outline-none"
                : "rounded-lg border border-(--line) bg-(--surface) px-3 py-2.5 text-sm text-slate-600 outline-none"
            }
          >
            <option value="">All Categories</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {/* Source */}

          <select
            value={source}
            onChange={(event) => { updateSource(event.target.value); setPage(1); }}
            className={
              isDark
                ? "rounded-lg border border-(--line) bg-(--canvas) px-3 py-2.5 text-sm text-slate-300 outline-none"
                : "rounded-lg border border-(--line) bg-(--surface) px-3 py-2.5 text-sm text-slate-600 outline-none"
            }
          >
            <option value="">All Sources</option>

            {sources.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {/* Status */}

          <select
            value={active}
            onChange={(event) => { updateActive(event.target.value); setPage(1); }}
            className={
              isDark
                ? "rounded-lg border border-(--line) bg-(--canvas) px-3 py-2.5 text-sm text-slate-300 outline-none"
                : "rounded-lg border border-(--line) bg-(--surface) px-3 py-2.5 text-sm text-slate-600 outline-none"
            }
          >
            <option value="">All Status</option>

            <option value="true">Active</option>

            <option value="false">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table */}

      <div
        className="overflow-hidden rounded-xl border border-(--line) bg-(--surface)"
      >
        <div
          className="flex items-center justify-between border-b border-(--line) px-5 py-4 text-start!"
        >
          <div>
            <h2
              className={
                isDark
                  ? "text-sm font-semibold text-slate-200"
                  : "text-sm font-semibold text-slate-800"
              }
            >
              Threat Indicators
            </h2>

            <p
              className={
                isDark
                  ? "mt-0.5 text-xs text-slate-500"
                  : "mt-0.5 text-xs text-slate-400"
              }
            >
              {stats.total} indicators found
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw size={20} className="animate-spin text-slate-400" />
          </div>
        ) : isError ? (
          <p role="alert" className="p-5 text-(--accent)">Could not load threat intelligence. Use Refresh to try again.</p>
        ) : stats.total === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <ShieldCheck
              size={32}
              className={isDark ? "text-slate-600" : "text-slate-300"}
            />

            <p
              className="mt-3 text-sm text-(--muted)"
            >
              No threat intelligence found.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr
                  className={
                    isDark
                      ? "border-b border-(--line) text-left text-[11px] uppercase tracking-wider text-slate-500"
                      : "border-b border-(--line) text-left text-[11px] uppercase tracking-wider text-slate-400"
                  }
                >
                  <th className="px-5 py-3 font-medium">IP Address</th>

                  <th className="px-5 py-3 font-medium">Source</th>

                  <th className="px-5 py-3 font-medium">Category</th>

                  <th className="px-5 py-3 font-medium">Risk</th>

                  <th className="px-5 py-3 font-medium">Status</th>

                  <th className="px-5 py-3 font-medium">Updated</th>

                  <th className="w-10 px-3 py-3" />
                </tr>
              </thead>

              <tbody>
                {threats.map((threat) => (
                  <tr
                    key={threat.id}
                    className="group border-b border-(--line) transition-colors hover:bg-(--active)"
                  >
                    {/* IP */}

                    <td className="px-5 py-4 text-start!">
                      <button
                        type="button"
                        onClick={() => setSelectedId(threat.id)}
                        className="font-mono text-sm font-medium text-(--accent) hover:underline"
                      >
                        {threat.ip_address}
                      </button>
                    </td>

                    {/* Source */}

                    <td className="px-5 py-4 text-start!">
                      <span
                        className="text-sm text-(--muted)"
                      >
                        {threat.source}
                      </span>
                    </td>

                    {/* Category */}

                    <td className="px-5 py-4 text-start! text-start!">
                      <span
                        className={
                          isDark
                            ? "inline-flex rounded-md border border-(--line) bg-white/[0.03] px-2 py-1 text-[11px] font-medium text-slate-300"
                            : "inline-flex rounded-md border border-(--line) bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600"
                        }
                      >
                        {threat.category}
                      </span>
                    </td>

                    {/* Risk */}

                    <td className="px-5 py-4 text-start!">
                      <div className="flex items-center gap-2">
                        <div className="w-16">
                          <div
                            className={
                              isDark
                                ? "h-1.5 overflow-hidden rounded-full bg-white/[0.06]"
                                : "h-1.5 overflow-hidden rounded-full bg-slate-100"
                            }
                          >
                            <div
                              className={`h-full rounded-full ${getRiskTextClass(
                                threat.risk_score,
                              )}`}
                              style={{
                                width: `${Math.min(
                                  Math.max(threat.risk_score, 0),
                                  100,
                                )}%`,
                              }}
                            />
                          </div>
                        </div>

                        <span
                          className={`text-xs font-semibold ${getRiskTextClass(
                            threat.risk_score,
                          )}`}
                        >
                          {threat.risk_score}
                        </span>
                      </div>

                      <span
                        className={
                          isDark
                            ? "mt-1 block text-[10px] text-slate-600"
                            : "mt-1 block text-[10px] text-slate-400"
                        }
                      >
                        {getRiskLabel(threat.risk_score)}
                      </span>
                    </td>

                    {/* Status */}

                    <td className="px-5 py-4 text-start!">
                      {threat.active ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      ) : (
                        <span
                          className={
                            isDark
                              ? "inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-400"
                              : "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500"
                          }
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                          Inactive
                        </span>
                      )}
                    </td>

                    {/* Updated */}

                    <td className="px-5 py-4 text-start!">
                      <span
                        className={
                          isDark
                            ? "text-xs text-slate-500"
                            : "text-xs text-slate-400"
                        }
                      >
                        {new Date(threat.last_updated).toLocaleDateString()}
                      </span>
                    </td>

                    {/* Actions */}

                    <td className="px-3 py-4 text-start!">
                      <Dropdown
                        width="w-44"
                        trigger={() => (
                          <button
                            type="button"
                            className={
                              isDark
                                ? "rounded-lg p-1.5 text-slate-500 opacity-0 transition-colors group-hover:opacity-100 hover:bg-white/5 hover:text-slate-200"
                                : "rounded-lg p-1.5 text-slate-400 opacity-0 transition-colors group-hover:opacity-100 hover:bg-slate-900/[0.05] hover:text-slate-700"
                            }
                          >
                            <MoreHorizontal size={17} />
                          </button>
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(threat.id)}
                          className={
                            isDark
                              ? "flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
                              : "flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-(--active)"
                          }
                        >
                          <Eye size={15} />
                          View details
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStatusChange(threat)}
                          disabled={statusMutation.isLoading}
                          className={
                            isDark
                              ? "flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-white/5 disabled:opacity-50"
                              : "flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-(--active) disabled:opacity-50"
                          }
                        >
                          {threat.active ? (
                            <>
                              <Ban size={15} />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={15} />
                              Activate
                            </>
                          )}
                        </button>
                      </Dropdown>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {stats.total > 0 && !isError && (
          <Pagination
            page={page} pageCount={Math.ceil(stats.total / pageSize)}
            onChange={setPage} totalItems={stats.total} pageSize={pageSize}
            onPageSizeChange={(value) => { setPageSize(value); setPage(1); }}
            pageSizeOptions={[10, 25, 50]}
          />
        )}
      </div>

      {/* Details Modal */}

      {selectedId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}

          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedId(null)}
          />

          {/* Modal */}

          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-(--line) bg-(--surface) shadow-2xl"
          >
            {/* Modal Header */}

            <div
              className="flex items-center justify-between border-b border-(--line) px-6 py-4 text-start!"
            >
              <div>
                <p
                  className={
                    isDark ? "text-xs text-slate-500" : "text-xs text-slate-400"
                  }
                >
                  Threat Intelligence
                </p>

                <h3
                  className="mt-1 font-mono text-lg font-semibold text-(--ink)"
                >
                  {selectedThreat?.ip_address ?? "..."}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className={
                  isDark
                    ? "rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-slate-200"
                    : "rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                }
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}

            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <RefreshCw size={20} className="animate-spin text-slate-400" />
              </div>
            ) : selectedThreat ? (
              <div className="space-y-6 p-6">
                {/* Risk */}

                <div
                  className={
                    isDark
                      ? "rounded-xl border border-(--line) bg-white/[0.025] p-5"
                      : "rounded-xl border border-(--line) bg-slate-50 p-5"
                  }
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p
                        className={
                          isDark
                            ? "text-xs text-slate-500"
                            : "text-xs text-slate-400"
                        }
                      >
                        Risk Score
                      </p>

                      <div className="mt-1 flex items-baseline gap-2">
                        <span
                          className={`text-3xl font-bold ${getRiskTextClass(
                            selectedThreat.risk_score,
                          )}`}
                        >
                          {selectedThreat.risk_score}
                        </span>

                        <span
                          className={
                            isDark
                              ? "text-xs text-slate-500"
                              : "text-xs text-slate-400"
                          }
                        >
                          / 100
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${getRiskClass(
                        selectedThreat.risk_score,
                      )}`}
                    >
                      {getRiskLabel(selectedThreat.risk_score)}
                    </span>
                  </div>

                  <div
                    className={
                      isDark
                        ? "mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]"
                        : "mt-4 h-2 overflow-hidden rounded-full bg-slate-200"
                    }
                  >
                    <div
                      className={`h-full rounded-full ${getRiskTextClass(
                        selectedThreat.risk_score,
                      )}`}
                      style={{
                        width: `${Math.min(
                          Math.max(selectedThreat.risk_score, 0),
                          100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Details */}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    ["Source", selectedThreat.source],
                    ["Category", selectedThreat.category],
                    ["Status", selectedThreat.active ? "Active" : "Inactive"],
                    [
                      "First Seen",
                      new Date(selectedThreat.first_seen).toLocaleString(),
                    ],
                    [
                      "Last Updated",
                      new Date(selectedThreat.last_updated).toLocaleString(),
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-lg border border-(--line) p-4"
                    >
                      <p
                        className={
                          isDark
                            ? "text-[11px] uppercase tracking-wider text-slate-600"
                            : "text-[11px] uppercase tracking-wider text-slate-400"
                        }
                      >
                        {label}
                      </p>

                      <p
                        className={
                          isDark
                            ? "mt-1 text-sm font-medium text-slate-300"
                            : "mt-1 text-sm font-medium text-slate-700"
                        }
                      >
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Description */}

                {selectedThreat.description && (
                  <div>
                    <p
                      className="text-xs font-medium text-(--muted)"
                    >
                      Description
                    </p>

                    <p
                      className="mt-2 text-sm leading-6 text-(--muted)"
                    >
                      {selectedThreat.description}
                    </p>
                  </div>
                )}

                {/* Action */}

                <div
                  className="flex justify-end border-t border-(--line) pt-5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      handleStatusChange(selectedThreat);

                      setSelectedId(null);
                    }}
                    disabled={statusMutation.isLoading}
                    className={
                      selectedThreat.active
                        ? "inline-flex items-center gap-2 rounded-lg bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-500 transition hover:bg-red-500/15 disabled:opacity-50"
                        : "inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600 disabled:opacity-50"
                    }
                  >
                    {selectedThreat.active ? (
                      <>
                        <Ban size={15} />
                        Deactivate Threat
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={15} />
                        Activate Threat
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-20">
                <p
                  className={
                    isDark ? "text-sm text-slate-500" : "text-sm text-slate-400"
                  }
                >
                  {}
                  Threat intelligence not found.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThreatIntelligencePage;
