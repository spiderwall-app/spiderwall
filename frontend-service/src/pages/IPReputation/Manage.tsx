import type { IPReputation } from "@/common/interfaces/IPReputation";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import { Eye, Filter, Download, ShieldAlert, Info } from "lucide-react";

import useTheme from "@/common/hooks/useTheme";

import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";

import { useInputCls } from "@/common/hooks/useInputCls";
import { exportCsv } from "@/common/utils/helpers";

import { useNavigate, useParams } from "react-router-dom";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();
  const { domainId } = useParams();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [blacklistFilter, updateBlacklistFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setBlacklistFilter = (value: string) => { updateBlacklistFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("reputation_score");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const listing = usePagedList<IPReputation>(["ip-reputations"], "api/v1/ip-reputations/", {
    domain: domainId || undefined, search, page, page_size: pageSize,
    sort: sortKey, direction: sortDir, blacklisted: blacklistFilter,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const getRisk = (score: number) => {
    if (score >= 80)
      return {
        label: "High",
        cls: "bg-red-100 text-red-700",
      };

    if (score >= 50)
      return {
        label: "Medium",
        cls: "bg-yellow-100 text-yellow-700",
      };

    return {
      label: "Low",
      cls: "bg-green-100 text-green-700",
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
              IP Reputation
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

          <div
            className="
flex
gap-2
"
          >
            <button
              onClick={() =>
                exportCsv(paginated, [
                  "ip_address",
                  "reputation_score",
                  "trust_score",
                  "attack_count",
                  "blocked_count",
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
            title="No IP reputation found"
            message="Try adjusting your search or filters."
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
                  key: "reputation_score",

                  title: "Reputation",

                  sortable: true,

                  render: (row: any) => {
                    const risk = getRisk(row.reputation_score);

                    return (
                      <span
                        className={`
px-2
py-1
rounded-full
text-xs
${risk.cls}
`}
                      >
                        {row.reputation_score}
                        &nbsp;
                        {risk.label}
                      </span>
                    );
                  },
                },

                {
                  key: "trust_score",

                  title: "Trust",

                  render: (row: any) => `${row.trust_score}%`,
                },

                {
                  key: "total_request",

                  title: "Requests",

                  render: (row: any) => row.total_request.toLocaleString(),
                },

                {
                  key: "attack_count",

                  title: "Attacks",

                  render: (row: any) => row.attack_count.toLocaleString(),
                },

                {
                  key: "blocked_count",

                  title: "Blocked",

                  render: (row: any) => row.blocked_count.toLocaleString(),
                },

                {
                  key: "blacklist",

                  title: "Blacklist",

                  render: (row: any) => (
                    <span
                      className={`
px-2
py-1
rounded-full
text-xs

${
  row.is_blacklisted ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
}

`}
                    >
                      {row.is_blacklisted ? "Yes" : "No"}
                    </span>
                  ),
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
                          className="
p-1.5
rounded-lg
opacity-0
group-hover:opacity-100
"
                        >
                          ...
                        </button>
                      )}
                    >
                      {(close) => (
                        <DropdownItem
                          icon={<Eye size={14} />}
                          label="Details"
                          onClick={() => {
                            navigate(`${domainId ? `/domains/${domainId}` : ""}/ip-reputation/details/${row.id}`);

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
        title="Filter IP Reputation"
        subtitle="Filter suspicious IP addresses."
        onClear={() => {
          setSearch("");

          setBlacklistFilter("all");
        }}
      >
        <Field label="IP Address">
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

        <Field label="Blacklist">
          <select
            className={`
w-full
rounded-xl
px-3
py-2.5
border
${inputCls}
`}
            value={blacklistFilter}
            onChange={(e) => setBlacklistFilter(e.target.value)}
          >
            <option value="all">All</option>

            <option value="true">Blacklisted</option>

            <option value="false">Safe</option>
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
