import type { Notification } from "@/common/interfaces/Notification";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import {
  Bell,
  Check,
  Eye,
  Filter,
  MoreVertical,
  Trash2,
  Download,
} from "lucide-react";

import useTheme from "@/common/hooks/useTheme";

import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";

import { exportCsv } from "@/common/utils/helpers";
import { useInputCls } from "@/common/hooks/useInputCls";

export default function Manage() {
  const { isDark } = useTheme();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [type, updateType] = useState("all");

  const [read, updateRead] = useState("all");

  const [filterOpen, setFilterOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setRead = (value: string) => { updateRead(value); setPage(1); };
  const setType = (value: string) => { updateType(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("created_at");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const listing = usePagedList<Notification>(["notifications"], "api/v1/notifications", {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, type, read,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const typeBadge = (value: string) => {
    const styles: any = {
      INFO: "bg-blue-100 text-blue-700",

      WARNING: "bg-yellow-100 text-yellow-700",

      SUCCESS: "bg-green-100 text-green-700",

      ERROR: "bg-red-100 text-red-700",
    };

    return styles[value] ?? "bg-slate-100 text-slate-600";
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
              Notifications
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
                  "notification_type",
                  "is_read",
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
              onClick={() => setFilterOpen(true)}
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
            icon={Bell}
            title="No notifications"
            message="You don't have any notifications yet."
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
                    <div>
                      <p className="font-medium">{row.title}</p>

                      <p
                        className="
text-xs
text-slate-500
truncate
max-w-xs
"
                      >
                        {row.message}
                      </p>
                    </div>
                  ),
                },

                {
                  key: "notification_type",

                  title: "Type",

                  render: (row: any) => (
                    <span
                      className={`
px-2
py-1
rounded-full
text-xs
font-medium
${typeBadge(row.notification_type)}
`}
                    >
                      {row.notification_type}
                    </span>
                  ),
                },

                {
                  key: "status",

                  title: "Status",

                  render: (row: any) => (
                    <span
                      className={`
px-2
py-1
rounded-full
text-xs

${row.is_read ? "bg-slate-100 text-slate-600" : "bg-blue-100 text-blue-700"}

`}
                    >
                      {row.is_read ? "Read" : "Unread"}
                    </span>
                  ),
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
                      width="w-44"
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
                              // navigate details

                              close();
                            }}
                          />

                          <DropdownItem
                            icon={<Check size={14} />}
                            label="Mark as read"
                            onClick={() => {
                              // mutation later

                              close();
                            }}
                          />

                          <div
                            className="
border-t
my-1
"
                          />

                          <DropdownItem
                            icon={<Trash2 size={14} />}
                            label="Delete"
                            danger
                            onClick={() => {
                              // delete mutation later

                              close();
                            }}
                          />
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
              className="
border-t
border-slate-200
"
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
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter Notifications"
        subtitle="Filter your security notifications."
        onClear={() => {
          setSearch("");

          setType("all");

          setRead("all");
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

        <Field label="Type">
          <select
            className={`
w-full
rounded-xl
px-3
py-2.5
border
${inputCls}
`}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="all">All</option>

            <option value="INFO">Info</option>

            <option value="WARNING">Warning</option>

            <option value="SUCCESS">Success</option>

            <option value="ERROR">Error</option>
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
            value={read}
            onChange={(e) => setRead(e.target.value)}
          >
            <option value="all">All</option>

            <option value="false">Unread</option>

            <option value="true">Read</option>
          </select>
        </Field>
      </FilterDrawer>
    </>
  );
}
