import type { Alert } from "@/common/interfaces/Alert";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import {
  AlertTriangle,
  Download,
  Filter,
  Eye,
  MoreVertical,
  Clock,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";

import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";

import { exportCsv } from "@/common/utils/helpers";
import { useInputCls } from "@/common/hooks/useInputCls";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [severity, updateSeverity] = useState("all");

  const [status, updateStatus] = useState("all");

  const [filterOpen, setFilterOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setStatus = (value: string) => { updateStatus(value); setPage(1); };
  const setSeverity = (value: string) => { updateSeverity(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("created_at");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const listing = usePagedList<Alert>(["alerts"], "api/v1/alerts", {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, severity, status,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const severityBadge = (value: string) => {
    const map: any = {
      LOW: "bg-green-100 text-green-700",

      MEDIUM: "bg-yellow-100 text-yellow-700",

      HIGH: "bg-orange-100 text-orange-700",

      CRITICAL: "bg-red-100 text-red-700",
    };

    return map[value] ?? "bg-slate-100 text-slate-700";
  };

  const statusBadge = (value: string) => {
    const map: any = {
      OPEN: "bg-red-100 text-red-700",

      INVESTIGATING: "bg-blue-100 text-blue-700",

      RESOLVED: "bg-green-100 text-green-700",
    };

    return map[value] ?? "bg-slate-100 text-slate-700";
  };

  if (listing.isLoading) return <p role="status">Loading records…</p>;
  if (listing.isError) return <p role="alert">Could not load records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;

  return (
    <>
      <div
        className={`
rounded-2xl
border
backdrop-blur-xl
overflow-hidden
${cardCls}
`}
      >
        <div
          className={`
flex
items-center
justify-between
px-5
py-4
border-b

${isDark ? "border-white/5" : "border-slate-200"}

`}
        >
          <div>
            <h2
              className={`
text-sm
font-semibold

${isDark ? "text-slate-100" : "text-slate-900"}

`}
            >
              Security Alerts
            </h2>

            <p
              className="
text-xs
text-slate-500
mt-1
"
            >
              {total} matching records
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() =>
                exportCsv(paginated, [
                  "title",
                  "severity",
                  "status",
                  "source_ip",
                  "attack_type",
                  "risk_score",
                ])
              }
              className="
flex
items-center
gap-1.5
px-3
py-1.5
rounded-lg
text-xs
border
"
            >
              <Download size={14} />
              Export page
            </button>

            <button
              onClick={() => setFilterOpen(true)}
              className="
flex
items-center
gap-1.5
px-3
py-1.5
rounded-lg
text-xs
border
"
            >
              <Filter size={14} />
              Filters
            </button>
          </div>
        </div>

        {total === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No alerts found"
            message="No security alerts match your filters."
          />
        ) : (
          <>
            <Table
              serverSorted
              data={paginated}
              getRowId={(row: any) => row.id}
              onSortChange={(key, dir) => {
                setSortKey(key);

                setSortDir(dir);
                setPage(1);
              }}
              columns={[
                {
                  key: "title",

                  title: "Title",

                  sortable: true,

                  render: (row: any) => (
                    <div>
                      <p className="font-medium">{row.title}</p>

                      <p
                        className="
text-xs
text-slate-500
"
                      >
                        {row.attack_type}
                      </p>
                    </div>
                  ),
                },

                {
                  key: "severity",

                  title: "Severity",

                  render: (row: any) => (
                    <span
                      className={`
px-2
py-1
rounded-full
text-xs
font-medium
${severityBadge(row.severity)}
`}
                    >
                      {row.severity}
                    </span>
                  ),
                },

                {
                  key: "status",

                  title: "Status",

                  render: (row: any) => (
                    <span
                      className={`
px-2
py-1
rounded-full
text-xs
font-medium
${statusBadge(row.status)}
`}
                    >
                      {row.status}
                    </span>
                  ),
                },

                {
                  key: "source_ip",

                  title: "Source IP",

                  render: (row: any) => (
                    <span
                      className="
font-mono
text-xs
"
                    >
                      {row.source_ip}
                    </span>
                  ),
                },

                {
                  key: "risk_score",

                  title: "Risk",

                  sortable: true,

                  render: (row: any) => (
                    <span
                      className={`
font-semibold

${
  row.risk_score >= 90
    ? "text-red-600"
    : row.risk_score >= 70
      ? "text-orange-600"
      : "text-green-600"
}

`}
                    >
                      {row.risk_score}
                    </span>
                  ),
                },

                {
                  key: "created_at",

                  title: "Created",

                  sortable: true,

                  render: (row: any) =>
                    new Date(row.created_at).toLocaleDateString(),
                },

                {
                  key: "actions",

                  title: "",

                  align: "right",

                  render: (row: any) => (
                    <Dropdown
                      width="w-44"
                      trigger={() => (
                        <button
                          className={`
                          p-1.5
                          rounded-lg
                          opacity-0
                          group-hover:opacity-100

                          ${
                            isDark
                              ? "text-slate-400 hover:bg-white/5"
                              : "text-slate-500 hover:bg-slate-100"
                          }

                          `}
                        >
                          <MoreVertical size={16} />
                        </button>
                      )}
                    >
                      {(close) => (
                        <>
                          <DropdownItem
                            icon={<Eye size={14} />}
                            label="Details"
                            onClick={() => {
                              navigate(`/alerts/details/${row.id}`);

                              close();
                            }}
                          />

                          <DropdownItem
                            icon={<Clock size={14} />}
                            label="History"
                            onClick={() => {
                              navigate(`/alerts/details/${row.id}#history`);

                              close();
                            }}
                          />
                        </>
                      )}
                    </Dropdown>
                  ),
                },
              ]}
              sortKey={sortKey}
              sortDir={sortDir}
            />

            <div
              className="
              border-t
              border-slate-200
              "
            >
              <Pagination
                page={page}
                pageCount={pageCount}
                onChange={setPage}
                totalItems={total}
                pageSize={pageSize}
                onPageSizeChange={(value) => { setPageSize(value); setPage(1); }}
                pageSizeOptions={[10, 20, 50]}
              />
            </div>
          </>
        )}
      </div>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter Alerts"
        subtitle="Filter security alerts by severity and status."
        onClear={() => {
          setSearch("");

          setSeverity("all");

          setStatus("all");
        }}
      >
        <Field label="Search">
          <input
            className={`
w-full
rounded-xl
px-3.5
py-2.5
text-sm
border
${inputCls}
`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>

        <Field label="Severity">
          <select
            className={`
w-full
rounded-xl
px-3
py-2.5
border
${inputCls}
`}
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
          >
            <option value="all">All</option>

            <option value="LOW">Low</option>

            <option value="MEDIUM">Medium</option>

            <option value="HIGH">High</option>

            <option value="CRITICAL">Critical</option>
          </select>
        </Field>

        <Field label="Status">
          <select
            className={`
w-full
rounded-xl
px-3
py-2.5
border
${inputCls}
`}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All</option>

            <option value="OPEN">Open</option>

            <option value="INVESTIGATING">Investigating</option>

            <option value="RESOLVED">Resolved</option>
          </select>
        </Field>
      </FilterDrawer>
    </>
  );
}
