import useTheme from "@/common/hooks/useTheme";
import EmptyState from "@/components/EmptyState";
import { useState } from "react";
import { Download, Globe, Trash2 } from "lucide-react";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import { exportCsv } from "@/common/utils/helpers";
import { LoadingScreen } from "@/components/LoadingScreen";
import PrimaryButton from "@/components/PrimaryButton";
import { useNavigate } from "react-router-dom";
import usePagedList from "@/common/hooks/usePagedList";
import type { Audit } from "@/common/interfaces/Audit";

export default function Manage() {
  const { isDark } = useTheme();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const navigate = useNavigate();
  // page logic

  const [selected, setSelected] = useState<Array<string | number>>([]);
  const [sortKey, setSortKey] = useState("id");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const listing = usePagedList<Audit>(["audits"], "api/v1/audits", {
    page, page_size: pageSize, sort: sortKey, direction: sortDir, search, action: statusFilter,
  });
  const total = listing.data?.total ?? 0;
  const paginated = listing.data?.data ?? [];
  const pageCount = Math.ceil(total / pageSize);

  const changeSort = (key: string, dir: "asc" | "desc") => {
    setSortKey(key);
    setSortDir(dir);
    setPage(1);
  };

  const onSelectionChange = (data: Array<string | number>) => {
    setSelected(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (listing.isError) return <p role="alert">Could not load audit records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;
  if (listing.isLoading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <div className="w-full flex justify-end">
        <PrimaryButton
          type="button"
          onClick={() => navigate("/domain/create")}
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
              Audits
            </h2>
            <p
              className={`text-xs mt-0.5 ${isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              {total} audit records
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
                exportCsv(paginated, [
                  "ip_address",
                  "domain",
                  "message",
                  "details",
                  "object_type",
                  "updated_by",
                  "created_by",
                  "action",
                ])
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Download size={13} /> Export page
            </button>
          </div>
        </div>
        {total === 0 ? (
          <EmptyState
            icon={Globe}
            title="No audit records"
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
                data={paginated as Audit[]}
                getRowId={(d) => d.id}
                onSortChange={changeSort}
                onSelectionChange={onSelectionChange}
                columns={[
                  {
                    key: "ip",
                    title: "IP",
                    sortable: true,
                    render: (row) => (
                      <span className="font-medium">{row.ip_address}</span>
                    ),
                  },
                  {
                    key: "object_type",
                    title: "Object Type",
                    render: (row) => (
                      <span className="text-sm text-slate-400">
                        {row.object_type}
                      </span>
                    ),
                  },
                  {
                    key: "message",
                    title: "Message",
                    render: (row) => (
                      <span className="text-sm text-slate-400">
                        {row.message}
                      </span>
                    ),
                  },
                  {
                    key: "domain",
                    title: "Domain",
                    render: (row) => (
                      <span className="text-sm text-slate-400">
                        {row.domain}
                      </span>
                    ),
                  },
                  {
                    key: "date",
                    title: "Date",
                    render: (row) => (
                      <span className="text-sm text-slate-400">
                        {row.created_at}
                      </span>
                    ),
                  },
                ]}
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
    </>
  );
}
