import type { LogListItem } from "@/common/interfaces/Log";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import {
  Download,
  Eye,
  Filter,
  Info,
  MoreVertical,
  FileText,
  ShieldOff,
  ShieldAlert,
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
import useUpdateLogAttack from "./common/useChangeStatus";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();
  const { domainId = "" } = useParams();

  const inputCls = useInputCls();
  const { updateLogAttack } = useUpdateLogAttack();

  const [search, updateSearch] = useState("");

  const [attackFilter, updateAttackFilter] = useState("all");

  const [actionFilter, updateActionFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setActionFilter = (value: string) => { updateActionFilter(value); setPage(1); };
  const setAttackFilter = (value: string) => { updateAttackFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("created_at");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const listing = usePagedList<LogListItem>(["logs"], "api/v1/logs", {
    domain: domainId || undefined, search, page, page_size: pageSize,
    sort: sortKey, direction: sortDir, attack: attackFilter, action: actionFilter,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const getRisk = (score: number) => {
    if (score >= 80)
      return {
        label: "Critical",
        className: "bg-red-100 text-red-700",
      };

    if (score >= 50)
      return {
        label: "Medium",
        className: "bg-yellow-100 text-yellow-700",
      };

    return {
      label: "Low",

      className: "bg-green-100 text-green-700",
    };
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
              Request Logs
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
                  "ip",
                  "country",
                  "method",
                  "url",
                  "status_code",
                  "risk_score",
                  "attack",
                  "attack_type",
                  "action",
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
            icon={FileText}
            title="No request logs found"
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
                  key: "ip",

                  title: "IP Address",

                  sortable: true,

                  render: (row: any) => (
                    <span className="font-medium">{row.ip}</span>
                  ),
                },

                {
                  key: "country",
                  title: "Country",
                  render: (row) => row.country?.trim() || "Unknown",
                },

                {
                  key: "method",

                  title: "Method",

                  render: (row: any) => (
                    <span
                      className="
px-2
py-1
rounded-full
text-xs
bg-blue-100
text-blue-700
"
                    >
                      {row.method}
                    </span>
                  ),
                },

                {
                  key: "url",

                  title: "URL",

                  render: (row: any) => (
                    <span
                      className="
max-w-xs
truncate
block
"
                    >
                      {row.url}
                    </span>
                  ),
                },

                {
                  key: "status_code",

                  title: "Status",

                  sortable: true,

                  render: (row: any) => row.status_code,
                },

                {
                  key: "risk_score",

                  title: "Risk",

                  sortable: true,

                  render: (row: any) => {
                    const risk = getRisk(row.risk_score);

                    return (
                      <span
                        className={`
px-2
py-1
rounded-full
text-xs
${risk.className}
`}
                      >
                        {row.risk_score}
                      </span>
                    );
                  },
                },

                {
                  key: "attack",

                  title: "Attack",

                  render: (row: any) => (
                    <span
                      className={`
px-2
py-1
rounded-full
text-xs

${row.attack ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}

`}
                    >
                      {row.attack ? "Detected" : "Clean"}
                    </span>
                  ),
                },

                {
                  key: "action",

                  title: "Action",

                  render: (row: any) => row.action ?? "-",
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
                        <>
                          <DropdownItem
                            icon={<Eye size={14} />}
                            label="Details"
                            onClick={() => {
                              navigate(`/domains/${domainId}/logs/${row.id}`);

                              close();
                            }}
                          />

                          {row.attack ? (
                            <DropdownItem
                              icon={<ShieldOff size={14} />}
                              label="Mark as Clean"
                              onClick={() => {
                                updateLogAttack({
                                  logId: String(row.id),
                                  attack: false,
                                });

                                close();
                              }}
                            />
                          ) : (
                            <DropdownItem
                              icon={<ShieldAlert size={14} />}
                              label="Mark as Attack"
                              onClick={() => {
                                updateLogAttack({
                                  logId: String(row.id),
                                  attack: true,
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
        title="Filter Request Logs"
        subtitle="Filter incoming WAF requests."
        onClear={() => {
          setSearch("");

          setAttackFilter("all");

          setActionFilter("all");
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

        <Field label="Attack">
          <select
            className={`
w-full
rounded-xl
px-3
py-2.5
border
${inputCls}
`}
            value={attackFilter}
            onChange={(e) => setAttackFilter(e.target.value)}
          >
            <option value="all">All</option>

            <option value="true">Detected</option>

            <option value="false">Clean</option>
          </select>
        </Field>

        <Field label="Action">
          <select
            className={`
w-full
rounded-xl
px-3
py-2.5
border
${inputCls}
`}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="all">All</option>

            <option value="BLOCK">Block</option>

            <option value="ALLOW">Allow</option>

            <option value="CHALLENGE">Challenge</option>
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
