import usePagedList from "@/common/hooks/usePagedList";
import useTheme from "@/common/hooks/useTheme";
import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Select from "@/components/Select";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import ConfirmDialog from "@/components/ConfirmDialog";
import PrimaryButton from "@/components/PrimaryButton";

import { useInputCls } from "@/common/hooks/useInputCls";

import { Download, Edit3, Filter, Gauge, Trash2 } from "lucide-react";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { exportCsv } from "@/common/utils/helpers";

import useDeleteRateLimit from "../common/hooks/rate-limit/useDeleteRateLimit";
import type { RateLimit } from "@/common/interfaces/rateLimit";

export default function Manage() {
  const { isDark } = useTheme();
  const { domainId = "" } = useParams();

  const navigate = useNavigate();

  const inputCls = useInputCls();


  const { deleteRateLimit } = useDeleteRateLimit();

  const [search, updateSearch] = useState("");

  const [statusFilter, updateStatusFilter] = useState("all");

  const [unitFilter, updateUnitFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setUnitFilter = (value: string) => { updateUnitFilter(value); setPage(1); };
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [selected, setSelected] = useState<Array<string | number>>([]);

  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState("route");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const listing = usePagedList<RateLimit>(["rate-limits"], `api/v1/rate-limit`, {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, domain: domainId, active: String(statusFilter), unit: unitFilter,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const changeSort = (key: string, dir: "asc" | "desc") => {
    setSortKey(key);
    setSortDir(dir);
    setPage(1);
  };



  const removeRateLimit = (id: string | number | null) => {
    deleteRateLimit(id as string);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (listing.isError) return <p role="alert">Could not load records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;
  if (listing.isLoading) {
    return null;
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <PrimaryButton
          type="button"
          onClick={() => navigate(`/domains/${domainId}/rate-limit/create`)}
          className="w-fit! px-4!"
        >
          Add Rate Limit
        </PrimaryButton>
      </div>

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
              Rate Limits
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
                exportCsv(paginated, [
                  "domain",
                  "route",
                  "time",
                  "time_unit",
                  "request",
                  "enabled",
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
              {(search !== "" ||
                statusFilter !== "all" ||
                unitFilter !== "all") && (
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
            icon={Gauge}
            title="No Rate Limits found"
            message="Try adjusting your filters or search term."
            action={
              <button
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setUnitFilter("all");
                }}
                className={`
                  text-xs
                  font-medium
                  px-3
                  py-1.5
                  rounded-lg
                  border
                  transition-colors
                  ${
                    isDark
                      ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }
                `}
              >
                Clear filters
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
              onSelectionChange={setSelected}
              columns={[
                {
                  key: "domain",
                  title: "Domain",
                  render: (row) => (
                    <span>{row.domain_name || row.domain || "-"}</span>
                  ),
                },

                {
                  key: "route",
                  title: "Route",
                  sortable: true,
                  render: (row) => <span>{row.route || "*"}</span>,
                },

                {
                  key: "limit",
                  title: "Limit",
                  render: (row) => <span>{row.request}</span>,
                },

                {
                  key: "window",
                  title: "Window",
                  render: (row) => (
                    <span>
                      {row.time} {row.time_unit?.toLowerCase()}
                    </span>
                  ),
                },

                {
                  key: "per_second",
                  title: "Per Second",
                  render: (row) => <span>{row.second}</span>,
                },

                {
                  key: "status",
                  title: "Status",
                  render: (row) => (
                    <span
                      className={`
                        px-2
                        py-1
                        rounded-full
                        text-xs
                        font-medium
                        ${
                          row.enabled
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }
                      `}
                    >
                      {row.enabled ? "Active" : "Disabled"}
                    </span>
                  ),
                },

                {
                  key: "actions",
                  title: "",
                  align: "right",

                  render: (row) => (
                    <Dropdown
                      width="w-40"
                      trigger={() => (
                        <button
                          className={`
                            p-1.5
                            rounded-lg
                            transition-colors
                            opacity-0
                            group-hover:opacity-100
                            ${
                              isDark
                                ? "text-slate-500 hover:text-slate-200 hover:bg-white/5"
                                : "text-slate-400 hover:text-slate-700 hover:bg-slate-900/[0.05]"
                            }
                          `}
                        >
                          ⋮
                        </button>
                      )}
                    >
                      {(close) => (
                        <>
                          <DropdownItem
                            icon={<Edit3 size={14} />}
                            label="Edit"
                            onClick={() => {
                              navigate(
                                `/domains/${domainId}/rate-limit/edit/${row.id}`,
                              );
                              close();
                            }}
                          />

                          <div
                            className={`
                              my-1
                              border-t
                              ${isDark ? "border-white/5" : "border-slate-100"}
                            `}
                          />

                          <DropdownItem
                            icon={<Trash2 size={14} />}
                            label="Remove"
                            danger
                            onClick={() => {
                              setConfirmRemoveId(String(row.id));
                              close();
                            }}
                          />
                        </>
                      )}
                    </Dropdown>
                  ),
                },
              ]}
              selectable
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
        title="Filter Rate Limits"
        subtitle="Filter rate limits by route, status, or time unit."
        onClear={() => {
          setSearch("");
          setStatusFilter("all");
          setUnitFilter("all");
        }}
      >
        <Field label="Route">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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

        <Field label="Status">
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            searchable={false}
            options={[
              {
                value: "all",
                label: "Any status",
              },
              {
                value: true,
                label: "Active",
              },
              {
                value: false,
                label: "Disabled",
              },
            ]}
          />
        </Field>

        <Field label="Time Unit">
          <Select
            value={unitFilter}
            onChange={setUnitFilter}
            searchable={false}
            options={[
              {
                value: "all",
                label: "Any unit",
              },
              {
                value: "SECOND",
                label: "Second",
              },
              {
                value: "MINUTE",
                label: "Minute",
              },
              {
                value: "HOUR",
                label: "Hour",
              },
              {
                value: "DAY",
                label: "Day",
              },
            ]}
          />
        </Field>
      </FilterDrawer>

      {/* Delete confirmation */}

      <ConfirmDialog
        open={!!confirmRemoveId}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          removeRateLimit(confirmRemoveId);
          setConfirmRemoveId(null);
        }}
        title="Remove this rate limit?"
        message="This rate limit will no longer protect the selected route."
        confirmLabel="Remove rate limit"
      />
    </>
  );
}
