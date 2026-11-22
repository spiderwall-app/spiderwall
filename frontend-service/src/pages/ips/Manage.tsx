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

import {
  Download,
  Filter,
  Shield,
  Edit3,
  Trash2,
  MoreVertical,
  Info,
} from "lucide-react";

import { useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { exportCsv } from "@/common/utils/helpers";

import { useInputCls } from "@/common/hooks/useInputCls";

import { ipAddressKeys } from "./common/ipAddressKeys";
import { useDeleteIPAddress } from "./common/useDeleteIPAddress";
import type { IPAddress } from "@/common/interfaces/ips";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();
  const { domainId = "" } = useParams();


  const { deleteIPAddress } = useDeleteIPAddress(Number(domainId));

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [actionFilter, updateActionFilter] = useState("all");

  const [blockedFilter, updateBlockedFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setBlockedFilter = (value: string) => { updateBlockedFilter(value); setPage(1); };
  const setActionFilter = (value: string) => { updateActionFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [selected, setSelected] = useState<Array<string | number>>([]);

  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState("ip_address");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const listing = usePagedList<IPAddress>(ipAddressKeys.list(Number(domainId)), `api/v1/ip-addresses/domains/${domainId}/`, {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, action: actionFilter, blocked: String(blockedFilter),
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);




  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (listing.isError) return <p role="alert">Could not load records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;
  if (listing.isLoading) {
    return null;
  }

  return (
    <>
      <div className="mb-4 w-full! flex justify-end!">
        <PrimaryButton
          type="button"
          onClick={() => navigate(`/domains/${domainId}/ip-addresses/create`)}
          className="px-4! w-fit!"
        >
          Add IP Rule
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
              IP Access Rules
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
                exportCsv(paginated, ["ip_address", "action", "blocked"])
              }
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
            icon={Shield}
            title="No IP rules found"
            message="Try adjusting your filters."
            action={
              <button
                onClick={() => {
                  setSearch("");
                  setActionFilter("all");
                  setBlockedFilter("all");
                }}
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <>
            <Table
              serverSorted
              data={paginated}
              getRowId={(row) => row.id}
              onSelectionChange={setSelected}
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

                  render: (row) => <span>{row.ip_address}</span>,
                },

                {
                  key: "domain",

                  title: "Domain",

                  render: (row) => <span>{row.domain.name}</span>,
                },

                {
                  key: "action",

                  title: "Action",

                  render: (row) => (
                    <span
                      className={`

px-2

py-1

rounded-full

text-xs

font-medium


${
  row.action === "DENY"
    ? "bg-red-100 text-red-700"
    : "bg-green-100 text-green-700"
}

`}
                    >
                      {row.action}
                    </span>
                  ),
                },

                {
                  key: "blocked",

                  title: "Status",

                  render: (row) => (
                    <span
                      className={`
text-xs

${row.blocked ? "text-red-600" : "text-green-600"}

`}
                    >
                      {row.blocked ? "Blocked" : "Active"}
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
opacity-0
group-hover:opacity-100
"
                        >
                          <MoreVertical size={16} />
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
                                `/domains/${domainId}/ip-addresses/edit/${row.id}`,
                              );

                              close();
                            }}
                          />

                          <div
                            className="
my-1
border-t
"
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
            />

            <Pagination
              page={page}
              pageCount={pageCount}
              onChange={setPage}
              totalItems={total}
              pageSize={pageSize}
              onPageSizeChange={(value) => { setPageSize(value); setPage(1); }}
              pageSizeOptions={[5, 10, 20]}
            />
          </>
        )}
      </div>

      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter IP Rules"
        subtitle="Filter access rules by action and status."
        onClear={() => {
          setSearch("");
          setActionFilter("all");
          setBlockedFilter("all");
        }}
      >
        <Field label="IP / Domain">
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

        <Field label="Action">
          <Select
            value={actionFilter}
            onChange={setActionFilter}
            searchable={false}
            options={[
              {
                value: "all",
                label: "Any Action",
              },

              {
                value: "ALLOW",
                label: "Allow",
              },

              {
                value: "DENY",
                label: "Deny",
              },
            ]}
          />
        </Field>

        <Field label="Status">
          <Select
            value={blockedFilter}
            onChange={setBlockedFilter}
            searchable={false}
            options={[
              {
                value: "all",
                label: "Any Status",
              },

              {
                value: "true",
                label: "Blocked",
              },

              {
                value: "false",
                label: "Active",
              },
            ]}
          />
        </Field>

        <div
          className="
rounded-xl
border
p-3
text-xs
"
        >
          <Info size={14} />
          Filters apply instantly.
        </div>
      </FilterDrawer>

      <ConfirmDialog
        open={!!confirmRemoveId}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          deleteIPAddress(parseInt(confirmRemoveId!));

          setConfirmRemoveId(null);
        }}
        title="Remove IP rule?"
        message="This rule will no longer protect your domain."
        confirmLabel="Remove"
      />
    </>
  );
}
