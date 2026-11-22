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
import { Edit3, Filter, Download, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { exportCsv } from "@/common/utils/helpers";
import useDeleteRuleGroup from "../common/hooks/rule-group/useDeleteRuleGroup";
import type { RuleGroup } from "@/common/interfaces/rule-group";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();


  const { deleteRuleGroup } = useDeleteRuleGroup();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [statusFilter, updateStatusFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [selected, setSelected] = useState<Array<string | number>>([]);

  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState("name");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const listing = usePagedList<RuleGroup>(["ruleGroups"], `api/v1/rule/group`, {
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



  const removeRuleGroup = (id: string | number | null) => {
    deleteRuleGroup(id as string);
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
      <div className="mb-4 flex w-full justify-end">
        <PrimaryButton
          type="button"
          onClick={() => navigate("/rule-groups/create")}
          className="w-fit! px-4!"
        >
          Add Rule Group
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
              Rule Groups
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
              onClick={() =>
                exportCsv(paginated, [
                  "name",
                  "description",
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

${
  isDark
    ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
}

`}
            >
              <Filter size={14} />
              Filters
              {(search || statusFilter !== "all") && (
                <span
                  className="
absolute
-top-1
-right-1
w-2
h-2
rounded-full
bg-violet-400
"
                />
              )}
            </button>
          </div>
        </div>

        {total === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No Rule Groups found"
            message="Try adjusting your filters or search term."
            action={
              <button
                onClick={() => {
                  setSearch("");

                  setStatusFilter("all");
                }}
                className="
text-xs
font-medium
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
                  key: "description",

                  title: "Description",

                  render: (row) => <span>{row.description || "-"}</span>,
                },

                {
                  key: "rules_count",

                  title: "Rules",

                  render: (row) => <span>{row.rules_count ?? 0}</span>,
                },

                {
                  key: "status",

                  title: "Status",

                  render: (row) => {
                    return (
                      <span
                        className={`
px-2
py-1
rounded-full
text-xs
font-medium

${row.enabled ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}

`}
                      >
                        {row.enabled ? "Active" : "Disabled"}
                      </span>
                    );
                  },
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
                              navigate(`/rule-groups/edit/${row.id}`);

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

      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter Rule Groups"
        subtitle="Filter rule groups by name and status."
        onClear={() => {
          setSearch("");

          setStatusFilter("all");
        }}
      >
        <Field label="Name">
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
      </FilterDrawer>

      <ConfirmDialog
        open={!!confirmRemoveId}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          removeRuleGroup(confirmRemoveId);

          setConfirmRemoveId(null);
        }}
        title="Remove this rule group?"
        message="All rules inside this group may become unavailable."
        confirmLabel="Remove rule group"
      />
    </>
  );
}
