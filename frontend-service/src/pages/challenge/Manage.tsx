import type { ChallengeSession } from "@/common/interfaces/ChallengeSession";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import {
  Download,
  Eye,
  Filter,
  Info,
  MoreVertical,
  ShieldCheck,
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

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const inputCls = useInputCls();

  const { domainId = "" } = useParams();
  const [search, updateSearch] = useState("");

  const [statusFilter, updateStatusFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("created_at");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const listing = usePagedList<ChallengeSession>(["challenges"], "api/v1/challenges", {
    domain: domainId || undefined, search, page, page_size: pageSize,
    sort: sortKey, direction: sortDir, passed: statusFilter,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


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
              Challenge Sessions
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
                  "ip_address",
                  "domain_name",
                  "passed",
                  "expires_at",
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
            icon={ShieldCheck}
            title="No challenge sessions found"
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
                  key: "ip_address",

                  title: "IP Address",

                  sortable: true,

                  render: (row: any) => (
                    <span className="font-medium">{row.ip_address}</span>
                  ),
                },

                {
                  key: "domain_name",

                  title: "Domain",

                  render: (row: any) => row.domain_name ?? "-",
                },

                {
                  key: "passed",

                  title: "Status",

                  render: (row: any) => (
                    <span
                      className={`
                      px-2
                      py-1
                      rounded-full
                      text-xs

                      ${row.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}

                      `}
                    >
                      {row.passed ? "Passed" : "Failed"}
                    </span>
                  ),
                },

                {
                  key: "attempts_count",

                  title: "Attempts",

                  render: (row: any) => row.attempts?.length ?? 0,
                },

                {
                  key: "expires_at",

                  title: "Expires",

                  render: (row: any) =>
                    new Date(row.expires_at).toLocaleString(),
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
                      width="w-40"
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
                        <DropdownItem
                          icon={<Eye size={14} />}
                          label="Details"
                          onClick={() => {
                            navigate(
                              `/domains/${domainId}/challenges/${row.id}`,
                            );

                            close();
                          }}
                        />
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
        title="Filter Challenges"
        subtitle="Filter challenge sessions."
        onClear={() => {
          setSearch("");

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

            <option value="true">Passed</option>

            <option value="false">Failed</option>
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
