import usePagedList from "@/common/hooks/usePagedList";
import useTheme from "@/common/hooks/useTheme";
import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Select from "@/components/Select";
import { useState } from "react";
import {
  CheckCircle2,
  Download,
  Edit3,
  Filter,
  Globe,
  Info,
  MoreVertical,
  Trash2,
} from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useInputCls } from "@/common/hooks/useInputCls";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import { exportCsv } from "@/common/utils/helpers";
import { LoadingScreen } from "@/components/LoadingScreen";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import type { Domain } from "@/common/interfaces/domain";
import PrimaryButton from "@/components/PrimaryButton";
import { useNavigate } from "react-router-dom";
import useDeleteDomain from "./common/hooks/useDeleteDomain";

export default function Manage() {
  const { isDark } = useTheme();
  const [search, updateSearch] = useState("");
  const [statusFilter, updateStatusFilter] = useState("all");
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };
  const inputCls = useInputCls();
  const navigate = useNavigate();
  const { deleteDomain } = useDeleteDomain();

  // page logic


  const [selected, setSelected] = useState<Array<string | number>>([]);

  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const listing = usePagedList<Domain>(["domains"], `api/v1/domains`, {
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

  const onSelectionChange = (data: Array<string | number>) => {
    setSelected(data);
  };

  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const removeDomain = (id: string | number | null) => {
    deleteDomain(id as string);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (listing.isError) return <p role="alert">Could not load records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;
  if (listing.isLoading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <div className="w-full flex justify-end">
        <PrimaryButton
          type="button"
          onClick={() => navigate("/domains/create")}
          className="w-fit! px-4!"
        >
          Add Domain
        </PrimaryButton>
      </div>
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
              Domains
            </h2>
            <p
              className={`text-xs mt-0.5 ${isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              {total} matching records
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selected.length > 0 && (
              <button
                // onClick={() => setConfirmBulkOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 size={13} /> Remove {selected.length}
              </button>
            )}
            <button
              onClick={() =>
                exportCsv(paginated, ["name", "origin", "is_active"])
              }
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
              {(search !== "" || statusFilter !== "all") && (
                <span
                  className={`absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-400 ring-2 ${isDark ? "ring-slate-950" : "ring-white"}`}
                />
              )}
            </button>
          </div>
        </div>
        {total === 0 ? (
          <EmptyState
            icon={Globe}
            title="No Domains match your search"
            message="Try adjusting your filters or search term."
            action={
              <button
                onClick={() => {
                  setSearch("");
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
              <Table
                serverSorted
                data={paginated as Domain[]}
                getRowId={(d) => d.id}
                onSortChange={changeSort}
                onSelectionChange={onSelectionChange}
                columns={[
                  {
                    key: "name",
                    title: "Name",
                    sortable: true,
                    render: (row) => (
                      <span className="font-medium">{row.name}</span>
                    ),
                  },
                  {
                    key: "origin",
                    title: "Origin",
                    render: (row) => (
                      <span className="text-sm text-slate-400">
                        {row.origin}
                      </span>
                    ),
                  },
                  {
                    key: "status",
                    title: "Status",
                    render: (row) => {
                      const status = (row.is_active || "").toString();
                      const isActive = Boolean(status) === true;
                      return (
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {isActive === true ? "Active" : "Deactive"}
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
                            className={`p-1.5 rounded-lg transition-colors opacity-100 ${
                              isDark
                                ? "text-slate-500 hover:text-slate-200 hover:bg-white/5"
                                : "text-slate-400 hover:text-slate-700 hover:bg-slate-900/[0.05]"
                            }`}
                          >
                            <MoreVertical size={16} />
                          </button>
                        )}
                      >
                        {(close) => (
                          <>
                            <DropdownItem
                              icon={<CheckCircle2 size={14} />}
                              label="Open dashboard"
                              onClick={() => {
                                navigate(`/domains/${row.id}/dashboard`);
                                close();
                              }}
                            />
                            <DropdownItem
                              icon={<Edit3 size={14} />}
                              label="Origin settings"
                              onClick={() => {
                                navigate(`/domains/edit/${row.id}`);
                                close();
                              }}
                            />

                            <div
                              className={`my-1 border-t ${
                                isDark ? "border-white/5" : "border-slate-100"
                              }`}
                            />

                            <DropdownItem
                              icon={<Trash2 size={14} />}
                              label="Remove"
                              danger
                              onClick={() => {
                                setConfirmRemoveId(row.id);
                                close();
                              }}
                            />
                          </>
                        )}
                      </Dropdown>
                    ),
                  },
                ]}
                // selectable
                sortKey={sortKey}
                sortDir={sortDir}
              />
            </div>
            <div
              className={`border-t ${isDark ? "border-white/5" : "border-slate-200"}`}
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
        title="Filter members"
        subtitle="Narrow down the team list by role, status, or date joined."
        onClear={() => {
          setStatusFilter("all");
          setSearch("");
        }}
      >
        <Field label="Name">
          <input
            type="text"
            className={`w-full rounded-xl px-3.5 py-2.5 text-sm border focus:outline-none focus:ring-2 focus:ring-violet-500/40 ${inputCls}`}
            onChange={(e) => setSearch(e.target.value)}
            value={search}
          />
        </Field>
        <Field label="Status">
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            searchable={false}
            options={[
              { value: "all", label: "Any status" },
              { value: true, label: "Active" },
              { value: false, label: "Deactivated" },
            ]}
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
            Filters apply instantly to the Domain table — use Clear all to
            reset.
          </p>
        </div>
      </FilterDrawer>

      <ConfirmDialog
        open={!!confirmRemoveId}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          removeDomain(confirmRemoveId);
          setConfirmRemoveId(null);
        }}
        title="Remove this domain?"
        message="They'll lose access to this domain immediately. This action can't be undone."
        confirmLabel="Remove domain"
      />
    </>
  );
}
