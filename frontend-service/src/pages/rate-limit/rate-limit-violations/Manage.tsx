import usePagedList from "@/common/hooks/usePagedList";
import useTheme from "@/common/hooks/useTheme";
import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";

import { useInputCls } from "@/common/hooks/useInputCls";

import { Download, Filter, ShieldAlert } from "lucide-react";

import { useState } from "react";
import { useParams } from "react-router-dom";

import { exportCsv } from "@/common/utils/helpers";

import type { RateLimitViolation } from "@/common/interfaces/rate-limit-violation";

export default function Manage() {
  const { domainId } = useParams();
  const { isDark } = useTheme();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("created_at");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const changeSort = (key: string, dir: "asc" | "desc") => {
    setSortKey(key);
    setSortDir(dir);
                setPage(1);
  };

  const listing = usePagedList<RateLimitViolation>(["violations"], "api/v1/rate-limit/violation", {
    domain: domainId || undefined, search, page, page_size: pageSize,
    sort: sortKey, direction: sortDir,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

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
        {/* Header */}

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
              Rate Limit Violations
            </h2>

            <p
              className={`
                text-xs
                mt-0.5
                ${isDark ? "text-slate-500" : "text-slate-400"}
              `}
            >
              {total} matching records
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                exportCsv(paginated as RateLimitViolation[], [
                  "domain",
                  "ip_address",
                  "route",
                  "request_count",
                  "created_at",
                ])
              }
              className={`
                flex
                items-center
                gap-1.5
                px-3
                py-1.5
                rounded-lg
                text-xs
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
              <Download size={14} />
              Export page
            </button>

            <button
              onClick={() => setFilterDrawerOpen(true)}
              className={`
                relative
                flex
                items-center
                gap-1.5
                px-3
                py-1.5
                rounded-lg
                text-xs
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
              <Filter size={14} />
              Filters
              {search !== "" && (
                <span
                  className={`
                    absolute
                    -top-1
                    -right-1
                    w-2
                    h-2
                    rounded-full
                    bg-violet-400
                    ring-2
                    ${isDark ? "ring-slate-950" : "ring-white"}
                  `}
                />
              )}
            </button>
          </div>
        </div>

        {/* Table */}

        {total === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No rate limit violations found"
            message="No violations match your current search."
            action={
              <button
                onClick={() => setSearch("")}
                className={`
                  text-xs
                  font-medium
                  px-3
                  py-1.5
                  rounded-lg
                  border
                  ${
                    isDark
                      ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }
                `}
              >
                Clear search
              </button>
            }
          />
        ) : (
          <>
            <Table
              serverSorted
              data={paginated}
              getRowId={(row) => row.id}
              onSortChange={changeSort}
              columns={[
                {
                  key: "domain",
                  title: "Domain",
                  render: (row) => (
                    <span>{row.domain_name || row.domain || "-"}</span>
                  ),
                },

                {
                  key: "ip_address",
                  title: "IP Address",
                  sortable: true,
                  render: (row) => <span>{row.ip_address || "-"}</span>,
                },

                {
                  key: "route",
                  title: "Route",
                  render: (row) => <span>{row.route || "*"}</span>,
                },

                {
                  key: "request_count",
                  title: "Requests",
                  sortable: true,
                  render: (row) => (
                    <span
                      className={`
                        px-2
                        py-1
                        rounded-lg
                        text-xs
                        font-medium
                        ${
                          isDark
                            ? "bg-red-500/10 text-red-400"
                            : "bg-red-50 text-red-700"
                        }
                      `}
                    >
                      {row.request_count}
                    </span>
                  ),
                },

                {
                  key: "created_at",
                  title: "Time",
                  sortable: true,
                  render: (row) => (
                    <span
                      className={`
                        text-xs
                        ${isDark ? "text-slate-400" : "text-slate-500"}
                      `}
                    >
                      {new Date(row.created_at).toLocaleString()}
                    </span>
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
                pageSizeOptions={[4, 8, 12]}
              />
            </div>
          </>
        )}
      </div>

      {/* Filters */}

      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter Violations"
        subtitle="Search violations by IP address, route, or domain."
        onClear={() => setSearch("")}
      >
        <Field label="Search">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="IP, route, or domain"
            className={`
              w-full
              rounded-xl
              px-3.5
              py-2.5
              text-sm
              border
              focus:outline-none
              focus:ring-2
              focus:ring-violet-500/40
              ${inputCls}
            `}
          />
        </Field>
      </FilterDrawer>
    </>
  );
}
