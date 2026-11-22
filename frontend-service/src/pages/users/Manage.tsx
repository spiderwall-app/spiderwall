import usePagedList from "@/common/hooks/usePagedList";
import useTheme from "@/common/hooks/useTheme";
import useDeleteUser from "./common/useDeleteUser";

import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Select from "@/components/Select";
import ConfirmDialog from "@/components/ConfirmDialog";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import PrimaryButton from "@/components/PrimaryButton";

import { useInputCls } from "@/common/hooks/useInputCls";

import {
  Download,
  Edit3,
  Filter,
  Info,
  MoreVertical,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { exportCsv } from "@/common/utils/helpers";

export default function Manage() {
  const { isDark } = useTheme();


  const { deleteUser } = useDeleteUser();

  const navigate = useNavigate();

  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [statusFilter, updateStatusFilter] = useState("all");

  const [verifiedFilter, updateVerifiedFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setVerifiedFilter = (value: string) => { updateVerifiedFilter(value); setPage(1); };
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [selected, setSelected] = useState<Array<string | number>>([]);

  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState("name");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const listing = usePagedList<Record<string, any>>(["users"], `api/v1/users`, {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, active: String(statusFilter), verified: verifiedFilter === "all" ? undefined : String(verifiedFilter === "verified"),
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const changeSort = (key: string, dir: "asc" | "desc") => {
    setSortKey(key);

    setSortDir(dir);
    setPage(1);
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
      <div className="flex justify-end w-full">
        <PrimaryButton
          type="button"
          onClick={() => navigate("/user/create")}
          className="w-fit! px-4!"
        >
          Create User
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
                flex
                items-center
                gap-2

                ${isDark ? "text-slate-100" : "text-slate-900"}

                `}
            >
              <UserCog size={16} />
              Users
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

          <div
            className="
            flex
            items-center
            gap-2
            "
          >
            <button
              onClick={() =>
                exportCsv(paginated, ["name", "email", "org_name", "is_active"])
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
                verifiedFilter !== "all") && (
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

        {total === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No users found"
            message="Try adjusting your filters or search term."
            action={
              <button
                onClick={() => {
                  setSearch("");

                  setStatusFilter("all");

                  setVerifiedFilter("all");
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
              getRowId={(row: any) => row.id}
              onSelectionChange={setSelected}
              onSortChange={changeSort}
              columns={[
                {
                  key: "name",

                  title: "Name",

                  sortable: true,

                  render: (row: any) => (
                    <div>
                      <p className="font-medium">
                        {row.name} {row.last_name}
                      </p>

                      <p className="text-xs text-slate-500">{row.email}</p>
                    </div>
                  ),
                },

                {
                  key: "org_name",

                  title: "Organization",

                  render: (row: any) => row.org_name || "-",
                },

                {
                  key: "is_active",

                  title: "Status",

                  render: (row: any) => (
                    <span
                      className={`
                      px-2
                      py-1
                      rounded-full
                      text-xs

                      ${row.is_active ? "bg-green-100 " : "bg-red-100 text-red-700"}

                      `}
                    >
                      {row.is_active ? "Active" : "Disabled"}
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
                              navigate(`/user/edit/${row.id}`);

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
                pageSizeOptions={[10, 20, 50]}
              />
            </div>
          </>
        )}
      </div>

      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter users"
        subtitle="Narrow down users by status and verification."
        onClear={() => {
          setSearch("");

          setStatusFilter("all");

          setVerifiedFilter("all");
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
              focus:outline-none
              focus:ring-2
              focus:ring-violet-500/40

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

        <Field label="Verification">
          <Select
            value={verifiedFilter}
            onChange={setVerifiedFilter}
            options={[
              {
                value: "all",
                label: "Any",
              },

              {
                value: "verified",
                label: "Verified",
              },

              {
                value: "pending",
                label: "Pending",
              },
            ]}
          />
        </Field>

        <div
          className={`

            rounded-xl
            border
            p-3
            flex
            items-start
            gap-2.5

            ${
              isDark
                ? "border-white/10 bg-white/[0.03]"
                : "border-slate-200 bg-slate-900/[0.02]"
            }

            `}
        >
          <Info size={14} />

          <p className="text-xs text-slate-500">
            Filters apply instantly to the users table.
          </p>
        </div>
      </FilterDrawer>

      <ConfirmDialog
        open={!!confirmRemoveId}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          deleteUser(confirmRemoveId!, {
            onSuccess() {
              setConfirmRemoveId(null);
            },
          });
        }}
        title="Remove User?"
        message="This user will lose access immediately."
        confirmLabel="Remove user"
      />
    </>
  );
}
