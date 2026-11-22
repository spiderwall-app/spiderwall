import { chartTooltip } from "@/pages/dashboard/common/chartTooltip";
import Alert from "@/components/Alert";
import Avatar from "@/components/Avatar";
import AvatarGroup from "@/components/AvatarGroup";
import Badge from "@/components/Badge";
import ConfirmDialog from "@/components/ConfirmDialog";
import DonutChart from "@/components/DonutChart";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import EmptyState from "@/components/EmptyState";
import Field from "@/components/Field";
import FilterDrawer from "@/components/FilterDrawer";
import MemberDetailPanel from "@/components/MemberDetailPanel";
import Modal from "@/components/Modal";
import Pagination from "@/components/Pagination";
import SectionLoader from "@/components/SectionLoader";
import Select from "@/components/Select";
import Skeleton from "@/components/Skeleton";
import StatCard from "@/components/StatCard";
import Tabs from "@/components/Tabs";
import Timeline from "@/components/Timeline";
import TopProgressBar from "@/components/TopProgress";
import {
  chartData,
  initialUsers,
  signupsData,
} from "@/common/constant/constant";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { exportCsv } from "@/common/utils/helpers";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CreditCard,
  Download,
  Edit3,
  EyeClosed,
  FileText,
  Filter,
  Info,
  Loader,
  Mail,
  MoreVertical,
  Package,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Props = {};

export default function Dashboard({}: Props) {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [bannerVisible, setBannerVisible] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [chartView, setChartView] = useState("revenue");
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>();
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [sortDir, setSortDir] = useState("desc");
  const [selected, setSelected] = useState<Array<number>>([]);
  const [detailUserId, setDetailUserId] = useState<null | number>(null);
  const [sortKey, setSortKey] = useState("revenue");
  const [form, setForm] = useState({ name: "", email: "", role: "Viewer" });
  const toggleSelectAll = () => {
    setSelected(
      selected.length === filtered.length
        ? ([] as number[])
        : (filtered.map((u) => u.id) as number[]),
    );
  };

  const toggleSelectOne = (id: number) => {
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      addToast("success", "Data refreshed", "Your dashboard is up to date.");
    }, 1100);
  };

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  };
  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const filtered = useMemo(() => {
    let rows = users.filter(
      (u) =>
        (u.name.toLowerCase().includes(search.toLowerCase()) ||
          u.email.toLowerCase().includes(search.toLowerCase())) &&
        (roleFilter === "all" || u.role === roleFilter) &&
        (statusFilter === "all" || u.status === statusFilter),
    );
    rows.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (typeof a[sortKey] === "string")
        return a[sortKey].localeCompare(b[sortKey]) * dir;
      return (a[sortKey] - b[sortKey]) * dir;
    });
    return rows;
  }, [users, search, sortKey, sortDir, roleFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [pageCount, page]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter, pageSize]);

  const removeUser = (id: number) => {
    const u = users.find((x) => x.id === id);
    setUsers((us) => us.filter((x) => x.id !== id));
    setSelected((s) => s.filter((x) => x !== id));
    addToast(
      "info",
      "Member removed",
      `${u?.name} was removed from the workspace.`,
    );
  };

  const inputCls = isDark
    ? "bg-white/5 border-white/10 placeholder:text-slate-500 text-slate-200"
    : "bg-slate-900/[0.03] border-slate-200 placeholder:text-slate-400 text-slate-700";

  const detailUser = users.find((u) => u.id === detailUserId) || null;

  const submitForm = (e) => {
    e.preventDefault();
    if (!form.name || !form.email) {
      addToast(
        "error",
        "Missing information",
        "Please fill in name and email before continuing.",
      );
      return;
    }
    const newUser = {
      id: Date.now(),
      name: form.name,
      email: form.email,
      role: form.role,
      status: "Invited",
      revenue: 0,
    };
    setUsers((u) => [newUser, ...u]);
    setForm({ name: "", email: "", role: "Viewer" });
    setModalOpen(false);
    addToast(
      "success",
      "Invitation sent",
      `${form.name} has been invited as ${form.role}.`,
    );
  };

  return (
    <>
      <TopProgressBar active={refreshing} />
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1
            className={`text-2xl font-semibold tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            Overview
          </h1>
          <p
            className={`text-sm mt-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            Here's what's happening across your workspace today.
          </p>
          <div className="flex items-center gap-2 mt-3">
            <AvatarGroup
              size={7}
              people={users
                .filter((u) => u.status === "Active")
                .map((u, i) => ({ name: u.name, online: i < 2 }))}
            />
            <span
              className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              {users.filter((u) => u.status === "Active").length} active members
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors ${
              isDark
                ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            } ${refreshing ? "opacity-60 pointer-events-none" : ""}`}
          >
            {refreshing ? <Loader size={15} /> : <RefreshCw size={15} />}
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="sm:hidden flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-(--brand-primary) hover:bg-(--brand-primary-hover) text-white"
          >
            <Plus size={16} /> Invite
          </button>
        </div>
      </div>
      {bannerVisible && (
        <Alert
          tone="violet"
          title="You have 3 pending invitations"
          message="A few teammates are still waiting on approval to join this workspace."
          onClose={() => setBannerVisible(false)}
          action={
            <button
              onClick={() => setModalOpen(true)}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                isDark
                  ? "bg-violet-500/15 text-violet-300 border-violet-500/20 hover:bg-violet-500/25"
                  : "bg-violet-100 text-violet-700 border-violet-200 hover:bg-violet-200"
              }`}
            >
              Review invites
            </button>
          }
        />
      )}

      {/* Stat cards */}
      <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {refreshing ? (
          <>
            <Skeleton className="h-[124px]" />
            <Skeleton className="h-[124px]" />
            <Skeleton className="h-[124px]" />
            <Skeleton className="h-[124px]" />
          </>
        ) : (
          <>
            <StatCard
              label="Total revenue"
              value="$31,204"
              delta="+18.2%"
              positive
              icon={ArrowUpRight}
              accent="#a78bfa"
              trend={[18, 21, 19, 24, 27, 25, 31]}
            />
            <StatCard
              label="Active members"
              value="2,481"
              delta="+4.6%"
              positive
              icon={Users}
              accent="#22d3ee"
              trend={[2100, 2180, 2240, 2260, 2310, 2400, 2481]}
            />
            <StatCard
              label="Conversion rate"
              value="6.42%"
              delta="-0.8%"
              positive={false}
              icon={TrendingUp}
              accent="#34d399"
              trend={[7.1, 6.9, 7.3, 6.8, 6.6, 6.5, 6.42]}
            />
            <StatCard
              label="Avg. order value"
              value="$128.50"
              delta="+2.1%"
              positive
              icon={Package}
              accent="#fbbf24"
              trend={[118, 121, 119, 124, 122, 126, 128.5]}
            />
          </>
        )}
      </div>

      {/* Chart + side widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          className={`relative rounded-2xl border backdrop-blur-xl p-5 lg:col-span-2 ${cardCls}`}
        >
          {refreshing && <SectionLoader label="Syncing latest data" />}
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <div>
              <h2
                className={`text-sm font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
              >
                {chartView === "revenue"
                  ? "Revenue vs. target"
                  : "Signups vs. target"}
              </h2>
              <p
                className={`text-xs mt-0.5 ${isDark ? "text-slate-500" : "text-slate-400"}`}
              >
                Last 7 months
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Tabs
                tabs={[
                  { value: "revenue", label: "Revenue" },
                  { value: "signups", label: "Signups" },
                ]}
                active={chartView}
                onChange={setChartView}
              />
              <div
                className={`hidden md:flex items-center gap-4 text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-400" />{" "}
                  {chartView === "revenue" ? "Revenue" : "Signups"}
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${isDark ? "bg-slate-600" : "bg-slate-300"}`}
                  />{" "}
                  Target
                </span>
              </div>
            </div>
          </div>
          <div className="h-64 -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartView === "revenue" ? chartData : signupsData}
                margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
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
                  dataKey="month"
                  stroke={
                    isDark ? "rgba(148,163,184,0.6)" : "rgba(100,116,139,0.8)"
                  }
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={
                    isDark ? "rgba(148,163,184,0.6)" : "rgba(100,116,139,0.8)"
                  }
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) =>
                    chartView === "revenue" ? `$${v / 1000}k` : v
                  }
                />
                <Tooltip {...chartTooltip} />
                <Area
                  type="monotone"
                  dataKey="target"
                  stroke={
                    isDark ? "rgba(148,163,184,0.5)" : "rgba(100,116,139,0.6)"
                  }
                  fill="transparent"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  fill="url(#rev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Side widgets */}
        <div className="flex flex-col gap-4">
          <DonutChart
            title="Member status"
            subtitle="Breakdown by current status"
            centerLabel="Members"
            data={[
              {
                name: "Active",
                value: users.filter((u) => u.status === "Active").length,
                color: "#34d399",
              },
              {
                name: "Invited",
                value: users.filter((u) => u.status === "Invited").length,
                color: "#fbbf24",
              },
              {
                name: "Suspended",
                value: users.filter((u) => u.status === "Suspended").length,
                color: "#fb7185",
              },
            ]}
          />
          <div className={`rounded-2xl border backdrop-blur-xl p-5 ${cardCls}`}>
            <h2
              className={`text-sm font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
            >
              Recent activity
            </h2>
            <p
              className={`text-xs mt-0.5 mb-4 ${isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              Latest events in your workspace
            </p>
            <Timeline
              items={[
                {
                  title: "Priya Nair was suspended",
                  time: "12m ago",
                  icon: ShieldAlert,
                  color: "text-rose-400",
                },
                {
                  title: "Invoice #1042 was paid",
                  time: "2h ago",
                  icon: CreditCard,
                  color: "text-emerald-400",
                },
                {
                  title: "Sofia Rossi accepted invite",
                  time: "6h ago",
                  icon: UserPlus,
                  color: "text-cyan-400",
                },
                {
                  title: "Weekly report generated",
                  time: "1d ago",
                  icon: FileText,
                  color: "text-violet-400",
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        className={`rounded-2xl border backdrop-blur-xl overflow-hidden ${cardCls}`}
      >
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${isDark ? "border-white/5" : "border-slate-200"}`}
        >
          <div>
            <h2
              className={`text-sm font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
            >
              Team members
            </h2>
            <p
              className={`text-xs mt-0.5 ${isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              {filtered.length} of {users.length} shown
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selected.length > 0 && (
              <button
                onClick={() => setConfirmBulkOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 size={13} /> Remove {selected.length}
              </button>
            )}
            <button
              onClick={() => exportCsv(filtered, [])}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Download size={13} /> Export
            </button>
            <button
              onClick={() => setFilterDrawerOpen(true)}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Filter size={13} /> Filters
              {(roleFilter !== "all" || statusFilter !== "all") && (
                <span
                  className={`absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-400 ring-2 ${isDark ? "ring-slate-950" : "ring-white"}`}
                />
              )}
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No members match your search"
            message="Try adjusting your filters or search term."
            action={
              <button
                onClick={() => {
                  setSearch("");
                  setRoleFilter("all");
                  setStatusFilter("all");
                }}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                  isDark
                    ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr
                    className={`border-b text-xs uppercase tracking-wider ${isDark ? "border-white/5 text-slate-500" : "border-slate-200 text-slate-400"}`}
                  >
                    <th className="px-5 py-3 text-left w-10">
                      <input
                        type="checkbox"
                        checked={
                          selected.length === filtered.length &&
                          filtered.length > 0
                        }
                        onChange={toggleSelectAll}
                        className="accent-violet-500 w-4 h-4 rounded cursor-pointer"
                      />
                    </th>
                    <th
                      className="px-3 py-3 text-left cursor-pointer select-none"
                      onClick={() => toggleSort("name")}
                    >
                      <span className="flex items-center gap-1">
                        Member{" "}
                        {sortKey === "name" && (
                          <ChevronDown
                            size={12}
                            className={sortDir === "asc" ? "rotate-180" : ""}
                          />
                        )}
                      </span>
                    </th>
                    <th className="px-3 py-3 text-left">Role</th>
                    <th className="px-3 py-3 text-left">Status</th>
                    <th
                      className="px-3 py-3 text-right cursor-pointer select-none"
                      onClick={() => toggleSort("revenue")}
                    >
                      <span className="flex items-center justify-end gap-1">
                        Revenue{" "}
                        {sortKey === "revenue" && (
                          <ChevronDown
                            size={12}
                            className={sortDir === "asc" ? "rotate-180" : ""}
                          />
                        )}
                      </span>
                    </th>
                    <th className="px-5 py-3 text-right w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((u) => (
                    <tr
                      key={u.id}
                      className={`border-b transition-colors group ${isDark ? "border-white/[0.04] hover:bg-white/[0.03]" : "border-slate-100 hover:bg-slate-900/[0.02]"}`}
                    >
                      <td className="px-5 py-3">
                        <input
                          type="checkbox"
                          checked={selected.includes(u.id)}
                          onChange={() => toggleSelectOne(u.id)}
                          className="accent-violet-500 w-4 h-4 rounded cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <button
                          onClick={() => setDetailUserId(u.id)}
                          className="flex items-center gap-2.5 text-left group/name"
                        >
                          <Avatar
                            name={u.name}
                            size={8}
                            online={u.status === "Active"}
                          />
                          <div className="min-w-0">
                            <p
                              className={`font-medium truncate group-hover/name:text-violet-400 transition-colors ${isDark ? "text-slate-200" : "text-slate-800"}`}
                            >
                              {u.name}
                            </p>
                            <p
                              className={`text-xs truncate ${isDark ? "text-slate-500" : "text-slate-400"}`}
                            >
                              {u.email}
                            </p>
                          </div>
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone="neutral">{u.role}</Badge>
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          tone={
                            u.status === "Active"
                              ? "emerald"
                              : u.status === "Invited"
                                ? "amber"
                                : "rose"
                          }
                          dot
                        >
                          {u.status}
                        </Badge>
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-medium ${isDark ? "text-slate-200" : "text-slate-800"}`}
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {u.revenue > 0 ? `$${u.revenue.toLocaleString()}` : "—"}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Dropdown
                          width="w-40"
                          trigger={() => (
                            <button
                              className={`p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100 ${isDark ? "text-slate-500 hover:text-slate-200 hover:bg-white/5" : "text-slate-400 hover:text-slate-700 hover:bg-slate-900/[0.05]"}`}
                            >
                              <MoreVertical size={16} />
                            </button>
                          )}
                        >
                          {(close) => (
                            <>
                              <DropdownItem
                                icon={<EyeClosed size={14} />}
                                label="View profile"
                                onClick={() => {
                                  setDetailUserId(u.id);
                                  close();
                                }}
                              />
                              <DropdownItem
                                icon={<Edit3 size={14} />}
                                label="Edit"
                                onClick={close}
                              />
                              <DropdownItem
                                icon={<Mail size={14} />}
                                label="Message"
                                onClick={close}
                              />
                              <div
                                className={`my-1 border-t ${isDark ? "border-white/5" : "border-slate-100"}`}
                              />
                              <DropdownItem
                                icon={<Trash2 size={14} />}
                                label="Remove"
                                danger
                                onClick={() => {
                                  setConfirmRemoveId(u?.id);
                                  close();
                                }}
                              />
                            </>
                          )}
                        </Dropdown>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              className={`border-t ${isDark ? "border-white/5" : "border-slate-200"}`}
            >
              <Pagination
                page={page}
                pageCount={pageCount}
                onChange={setPage}
                totalItems={filtered.length}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[4, 8, 12]}
              />
            </div>
          </>
        )}
      </div>

      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter members"
        subtitle="Narrow down the team list by role, status, or date joined."
        onClear={() => {
          setRoleFilter("all");
          setStatusFilter("all");
        }}
      >
        <Field label="Role">
          <Select
            value={roleFilter}
            onChange={setRoleFilter}
            searchable={false}
            options={[
              { value: "all", label: "Any role" },
              { value: "Admin", label: "Admin" },
              { value: "Editor", label: "Editor" },
              { value: "Viewer", label: "Viewer" },
            ]}
          />
        </Field>
        <Field label="Status">
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            searchable={false}
            options={[
              { value: "all", label: "Any status" },
              { value: "Active", label: "Active" },
              { value: "Invited", label: "Invited" },
              { value: "Suspended", label: "Suspended" },
            ]}
          />
        </Field>
        <Field
          label="Joined after"
          hint="Optional — only show members who joined after this date."
        >
          <input
            type="date"
            className={`w-full rounded-xl px-3.5 py-2.5 text-sm border focus:outline-none focus:ring-2 focus:ring-violet-500/40 ${inputCls}`}
          />
        </Field>
        <div
          className={`rounded-xl border p-3 flex items-start gap-2.5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
        >
          <Info
            size={14}
            className={`mt-0.5 shrink-0 ${isDark ? "text-slate-500" : "text-slate-400"}`}
          />
          <p
            className={`text-xs leading-relaxed ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            Filters apply instantly to the team table — use Clear all to reset.
          </p>
        </div>
      </FilterDrawer>

      <ConfirmDialog
        open={!!confirmRemoveId}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          removeUser(confirmRemoveId);
          setConfirmRemoveId(null);
        }}
        title="Remove this member?"
        message="They'll lose access to this workspace immediately. This action can't be undone."
        confirmLabel="Remove member"
      />

      {/* Confirm — bulk remove */}
      <ConfirmDialog
        open={confirmBulkOpen}
        onClose={() => setConfirmBulkOpen(false)}
        onConfirm={() => {
          setUsers((us) => us.filter((u) => !selected.includes(u.id)));
          addToast("info", `${selected.length} members removed`);
          setSelected([]);
        }}
        title={`Remove ${selected.length} member${selected.length === 1 ? "" : "s"}?`}
        message="They'll lose access to this workspace immediately. This action can't be undone."
        confirmLabel="Remove members"
      />

      <MemberDetailPanel
        user={detailUser}
        open={!!detailUser}
        onClose={() => setDetailUserId(null)}
        onRemove={(id) => {
          setDetailUserId(null);
          setConfirmRemoveId(id);
        }}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Invite member"
        subtitle="They'll receive an email invitation to join this workspace."
      >
        <form onSubmit={submitForm} className="space-y-4">
          <div>
            <label
              className={`text-xs font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
            >
              Full name
            </label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Jordan Blake"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400/40 transition-all ${inputCls}`}
            />
          </div>
          <div>
            <label
              className={`text-xs font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
            >
              Email address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((f) => ({ ...f, email: e.target.value }))
              }
              placeholder="jordan@company.com"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400/40 transition-all ${inputCls}`}
            />
          </div>
          <div>
            <label
              className={`text-xs font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
            >
              Role
            </label>
            <div className="grid grid-cols-3 gap-2">
              {["Admin", "Editor", "Viewer"].map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setForm((f) => ({ ...f, role: r }))}
                  className={`py-2 rounded-xl text-sm font-medium border transition-all ${
                    form.role === r
                      ? isDark
                        ? "bg-violet-500/15 border-violet-400/40 text-violet-200"
                        : "bg-violet-50 border-violet-300 text-violet-700"
                      : isDark
                        ? "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-(--brand-primary) hover:bg-(--brand-primary-hover) text-white transition-all flex items-center justify-center gap-1.5"
            >
              <Check size={15} /> Send invite
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
