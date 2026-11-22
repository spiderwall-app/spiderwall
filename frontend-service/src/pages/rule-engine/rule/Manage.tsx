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

import { Download, Edit3, Filter, ShieldAlert, Trash2 } from "lucide-react";

import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { exportCsv } from "@/common/utils/helpers";

import useDeleteRule from "../common/hooks/rule/useDeleteRule";

import type { Rule } from "@/common/interfaces/rule";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();


  const { deleteRule } = useDeleteRule();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [statusFilter, updateStatusFilter] = useState("all");

  const [severityFilter, setSeverityFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [selected, setSelected] = useState<Array<string | number>>([]);

  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState("name");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const listing = usePagedList<Rule>(["rules"], `api/v1/rule`, {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, active: String(statusFilter),
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const changeSort = (key: string, dir: "asc" | "desc") => {
    setSortKey(key);

    setSortDir(dir);
    setPage(1);
  };



  const removeRule = (id: string | number | null) => {
    deleteRule(id as string);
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
      <div className="mb-4 flex justify-end w-full">
        <PrimaryButton
          type="button"
          onClick={() => navigate("/rules/create")}
          className="w-fit! px-4!"
        >
          Add Rule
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
              Rules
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

          <div className="flex gap-2">
            <button
              onClick={() => exportCsv(paginated, ["name", "enabled"])}
              className={`
                  flex
                  items-center
                  gap-1.5
                  px-3
                  py-1.5
                  rounded-lg
                  text-xs
                  border

                  ${
                    isDark
                      ? "bg-white/5 border-white/10 text-slate-300"
                      : "bg-white border-slate-200 text-slate-600"
                  }

                  `}
            >
              <Download size={14} />
              Export page
            </button>

            <button
              onClick={() => setFilterDrawerOpen(true)}
              className={`
flex
items-center
gap-1.5
px-3
py-1.5
rounded-lg
text-xs
border

${
  isDark
    ? "bg-white/5 border-white/10 text-slate-300"
    : "bg-white border-slate-200 text-slate-600"
}

`}
            >
              <Filter size={14} />
              Filters
            </button>
          </div>
        </div>

        {total === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No Rules found"
            message="Try adjusting your filters or search term."
            action={
              <button
                onClick={() => {
                  setSearch("");

                  setStatusFilter("all");

                  setSeverityFilter("all");
                }}
                className="
text-xs
px-3
py-1.5
rounded-lg
border
"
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
                  key: "name",

                  title: "Name",

                  sortable: true,

                  render: (row) => <span>{row.name}</span>,
                },

                {
                  key: "group",

                  title: "Rule Group",

                  render: (row) => <span>{row.group_name || "-"}</span>,
                },

                {
                  key: "status",

                  title: "Status",

                  render: (row) => (
                    <span
                      className={`  px-2 py-1   rounded-full  text-xs font-medium

                          ${row.enabled ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}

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
                          className="
p-1.5
rounded-lg
opacity-0
group-hover:opacity-100
"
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
                              navigate(`/rules/edit/${row.id}`);

                              close();
                            }}
                          />

                          <div className="my-1 border-t" />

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

      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter Rules"
        subtitle="Filter rules by status, severity, or group."
        onClear={() => {
          setSearch("");

          setStatusFilter("all");

          setSeverityFilter("all");
        }}
      >
        <Field label="Name">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`
w-full
rounded-xl
px-3.5
py-2.5
text-sm
border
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

        <Field label="Severity">
          <Select
            value={severityFilter}
            onChange={setSeverityFilter}
            searchable={false}
            options={[
              {
                value: "all",
                label: "Any severity",
              },

              {
                value: "high",
                label: "High",
              },

              {
                value: "medium",
                label: "Medium",
              },

              {
                value: "low",
                label: "Low",
              },
            ]}
          />
        </Field>
      </FilterDrawer>

      <ConfirmDialog
        open={!!confirmRemoveId}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          removeRule(confirmRemoveId);

          setConfirmRemoveId(null);
        }}
        title="Remove this rule?"
        message="This rule will no longer protect your applications."
        confirmLabel="Remove rule"
      />
    </>
  );
}
