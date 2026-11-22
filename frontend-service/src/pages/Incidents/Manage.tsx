import type { Incident } from "@/common/interfaces/Incident";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import {
  Download,
  Eye,
  Filter,
  Info,
  MoreVertical,
  ShieldAlert,
  CircleDot,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";

import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";

import { exportCsv } from "@/common/utils/helpers";
import { useInputCls } from "@/common/hooks/useInputCls";
import useUpdateIncidentStatus from "./common/useUpdateIncidentStatus";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();
  const { domainId = "" } = useParams();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [severityFilter, updateSeverityFilter] = useState("all");

  const [statusFilter, updateStatusFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSeverityFilter = (value: string) => { updateSeverityFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("created_at");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const listing = usePagedList<Incident>(["incidents"], "api/v1/incidents", {
    domain: domainId || undefined, search, page, page_size: pageSize,
    sort: sortKey, direction: sortDir, severity: severityFilter, status: statusFilter,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);
  const { updateStatus, isLoading: isUpdatingStatus } =
    useUpdateIncidentStatus();


  const getSeverity = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return {
          label: "Critical",
          className: "bg-red-100 text-red-700",
        };

      case "HIGH":
        return {
          label: "High",
          className: "bg-orange-100 text-orange-700",
        };

      case "MEDIUM":
        return {
          label: "Medium",
          className: "bg-yellow-100 text-yellow-700",
        };

      default:
        return {
          label: "Low",
          className: "bg-green-100 text-green-700",
        };
    }
  };

  const getStatus = (status: string) => {
    switch (status) {
      case "OPEN":
        return {
          label: "Open",
          className: "bg-red-100 text-red-700",
        };

      case "INVESTIGATING":
        return {
          label: "Investigating",
          className: "bg-blue-100 text-blue-700",
        };

      default:
        return {
          label: "Resolved",
          className: "bg-green-100 text-green-700",
        };
    }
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
              Incidents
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
                  "created_at",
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
              onClick={() => setFilterDrawerOpen(true)}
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
            icon={ShieldAlert}
            title="No incidents found"
            message="Try adjusting your filters."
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
                    <span className="font-medium">{row.title}</span>
                  ),
                },

                {
                  key: "severity",

                  title: "Severity",

                  render: (row: any) => {
                    const badge = getSeverity(row.severity);

                    return (
                      <span
                        className={`
                        px-2
                        py-1
                        rounded-full
                        text-xs
                        ${badge.className}
                        `}
                      >
                        {badge.label}
                      </span>
                    );
                  },
                },

                {
                  key: "status",

                  title: "Status",

                  render: (row: any) => {
                    const badge = getStatus(row.status);

                    return (
                      <span
                        className={`
px-2
py-1
rounded-full
text-xs
${badge.className}
`}
                      >
                        {badge.label}
                      </span>
                    );
                  },
                },

                {
                  key: "source_ip",

                  title: "Source IP",

                  render: (row: any) => row.source_ip,
                },

                {
                  key: "created_at",

                  title: "Created",

                  sortable: true,

                  render: (row: any) =>
                    new Date(row.created_at).toLocaleString(),
                },

                {
                  key: "actions",

                  title: "",

                  align: "right",

                  render: (row: any) => (
                    <Dropdown
                      width="w-48"
                      trigger={() => (
                        <button
                          className={`
        p-1.5
        rounded-lg
        opacity-0
        group-hover:opacity-100
        transition-colors
        ${
          isDark
            ? "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
        }
      `}
                          disabled={isUpdatingStatus}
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
                              navigate(
                                `${domainId ? `/domains/${domainId}` : ""}/incidents/${row.id}`,
                              );
                              close();
                            }}
                          />

                          {row.status !== "INVESTIGATING" && (
                            <DropdownItem
                              icon={<CircleDot size={14} />}
                              label="Investigate"
                              onClick={async () => {
                                await updateStatus({
                                  id: row.id,
                                  status: "INVESTIGATING",
                                });

                                close();
                              }}
                            />
                          )}

                          {row.status !== "RESOLVED" && (
                            <DropdownItem
                              icon={<CircleDot size={14} />}
                              label="Resolve"
                              onClick={async () => {
                                await updateStatus({
                                  id: row.id,
                                  status: "RESOLVED",
                                });

                                close();
                              }}
                            />
                          )}

                          {row.status !== "OPEN" && (
                            <DropdownItem
                              icon={<CircleDot size={14} />}
                              label="Reopen"
                              onClick={async () => {
                                await updateStatus({
                                  id: row.id,
                                  status: "OPEN",
                                });

                                close();
                              }}
                            />
                          )}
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
              className={`
              border-t

              ${isDark ? "border-white/5" : "border-slate-200"}

              `}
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
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter Incidents"
        subtitle="Filter security incidents."
        onClear={() => {
          setSearch("");

          setSeverityFilter("all");

          setStatusFilter("all");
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
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All</option>

            <option value="OPEN">Open</option>

            <option value="INVESTIGATING">Investigating</option>

            <option value="RESOLVED">Resolved</option>
          </select>
        </Field>

        <div
          className="
            flex
            gap-2
            text-xs
            text-slate-500
            "
        >
          <Info size={14} />
          Filters apply instantly.
        </div>
      </FilterDrawer>
    </>
  );
}
