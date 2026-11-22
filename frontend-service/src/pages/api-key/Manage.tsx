import type { APIKey } from "@/common/interfaces/ApiKey";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import {
  Download,
  Eye,
  Filter,
  Info,
  KeyRound,
  MoreVertical,
  Power,
  PowerOff,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useRegenerateApiKey from "./common/useRegenerateApiKey";
import useActivateApiKey from "./common/useActivateApiKey";
import useDeactivateApiKey from "./common/useDeactivateApiKey";
import useDeleteAPIKey from "./common/useDeleteAPIKey";

import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Select from "@/components/Select";
import ConfirmDialog from "@/components/ConfirmDialog";
import PrimaryButton from "@/components/PrimaryButton";

import { exportCsv } from "@/common/utils/helpers";
import { useInputCls } from "@/common/hooks/useInputCls";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const inputCls = useInputCls();


  const { regenerateApiKey, isLoading: isRegenerating } = useRegenerateApiKey();

  const { activateApiKey, isLoading: isActivating } = useActivateApiKey();

  const { deactivateApiKey, isLoading: isDeactivating } = useDeactivateApiKey();

  const { deleteAPIKey, isLoading: isDeleting } = useDeleteAPIKey();

  const [search, updateSearch] = useState("");

  const [status, updateStatus] = useState("all");

  const [filterOpen, setFilterOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setStatus = (value: string) => { updateStatus(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [selected, setSelected] = useState<Array<string | number>>([]);

  const [sortKey, setSortKey] = useState("created_at");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const listing = usePagedList<APIKey>(["apiKeys"], `api/v1/api-keys`, {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, active: String(status),
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);
  const apiKeys = paginated;
  const refetch = listing.refetch;


  const [selectedKey, setSelectedKey] = useState<any>(null);

  const [regenerateConfirm, setRegenerateConfirm] = useState(false);

  const [actionConfirm, setActionConfirm] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [actionType, setActionType] = useState<
    "activate" | "deactivate" | null
  >(null);

  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";



  const changeSort = (key: string, dir: "asc" | "desc") => {
    setSortKey(key);
    setSortDir(dir);
    setPage(1);
  };

  const maskKey = (key: string) => {
    if (!key) return "-";

    if (key.length <= 12) {
      return "••••••••••••";
    }

    return key.slice(0, 6) + "••••••••••••••••" + key.slice(-4);
  };

  const handleRegenerate = () => {
    if (!selectedKey) return;

    regenerateApiKey(selectedKey.id, {
      onSuccess: (response: any) => {
        setRegenerateConfirm(false);

        setGeneratedKey(response?.key ?? null);

        setSelectedKey(null);

        refetch();
      },
    });
  };

  const handleStatusChange = () => {
    if (!selectedKey || !actionType) return;

    const callback = {
      onSuccess: () => {
        setActionConfirm(false);

        setSelectedKey(null);

        setActionType(null);

        refetch();
      },
    };

    if (actionType === "activate") {
      activateApiKey(selectedKey.id, callback);
    } else {
      deactivateApiKey(selectedKey.id, callback);
    }
  };

  const handleDelete = () => {
    if (!selectedKey) return;

    deleteAPIKey(selectedKey.id, {
      onSuccess: () => {
        setDeleteConfirm(false);

        setSelectedKey(null);

        setSelected((current) => current.filter((id) => id !== selectedKey.id));

        refetch();
      },
    });
  };

  if (listing.isError) return <p role="alert">Could not load records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;
  if (listing.isLoading) {
    return null;
  }

  return (
    <>
      <div className="flex justify-end w-full mb-4">
        <PrimaryButton
          type="button"
          onClick={() => navigate("/api-key/create")}
          className="w-fit! px-4!"
        >
          Create API Key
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
                flex
                items-center
                gap-2

                ${isDark ? "text-slate-100" : "text-slate-900"}
              `}
            >
              <KeyRound size={16} />
              API Keys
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

          <div className="flex items-center gap-2">
            {/* Bulk remove */}

            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const first = apiKeys.find(
                    (item: any) => item.id === selected[0],
                  );

                  if (first) {
                    setSelectedKey(first);
                    setDeleteConfirm(true);
                  }
                }}
                className={`
                  flex
                  items-center
                  gap-1.5
                  px-3
                  py-1.5
                  rounded-lg
                  text-xs
                  font-medium
                  bg-rose-500/10
                  text-rose-500
                  border
                  border-rose-500/20
                  hover:bg-rose-500/20
                  transition-colors
                `}
              >
                <Trash2 size={14} />
                Remove {selected.length}
              </button>
            )}

            {/* Export */}

            <button
              type="button"
              onClick={() =>
                exportCsv(paginated, [
                  "name",
                  "active",
                  "expires_date",
                  "created_at",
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

            {/* Filters */}

            <button
              type="button"
              onClick={() => setFilterOpen(true)}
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
              {(search !== "" || status !== "all") && (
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
            icon={KeyRound}
            title="No API keys found"
            message="Create your first API key to connect services."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("all");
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
              getRowId={(row: any) => row.id}
              selectable
              onSelectionChange={setSelected}
              onSortChange={changeSort}
              sortKey={sortKey}
              sortDir={sortDir}
              columns={[
                {
                  key: "name",
                  title: "Name",
                  sortable: true,

                  render: (row: any) => (
                    <div>
                      <p
                        className={`
                          text-sm
                          font-medium
                          ${isDark ? "text-slate-200" : "text-slate-800"}
                        `}
                      >
                        {row.name}
                      </p>

                      <p className="text-xs text-slate-500">API access key</p>
                    </div>
                  ),
                },

                {
                  key: "key",
                  title: "Key",

                  render: (row: any) => (
                    <span
                      className={`
                        font-mono
                        text-xs
                        ${isDark ? "text-slate-400" : "text-slate-500"}
                      `}
                    >
                      {maskKey(row.key)}
                    </span>
                  ),
                },

                {
                  key: "active",
                  title: "Status",

                  render: (row: any) => (
                    <span
                      className={`
                        px-2
                        py-1
                        rounded-full
                        text-xs
                        font-medium

                        ${
                          row.active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }
                      `}
                    >
                      {row.active ? "Active" : "Disabled"}
                    </span>
                  ),
                },

                {
                  key: "expires_date",
                  title: "Expires",

                  render: (row: any) =>
                    row.expires_date
                      ? new Date(row.expires_date).toLocaleDateString()
                      : "Never",
                },

                {
                  key: "created_at",
                  title: "Created",
                  sortable: true,

                  render: (row: any) =>
                    row.created_at
                      ? new Date(row.created_at).toLocaleDateString()
                      : "-",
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
                          type="button"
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
                          {/* Details */}

                          <DropdownItem
                            icon={<Eye size={14} />}
                            label="Details"
                            onClick={() => {
                              navigate(`/api-key/details/${row.id}`);

                              close();
                            }}
                          />

                          {/* Regenerate */}

                          <DropdownItem
                            icon={<RefreshCw size={14} />}
                            label="Regenerate"
                            onClick={() => {
                              setSelectedKey(row);

                              setRegenerateConfirm(true);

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

                          {row.active ? (
                            <DropdownItem
                              icon={<PowerOff size={14} />}
                              label="Deactivate"
                              onClick={() => {
                                setSelectedKey(row);

                                setActionType("deactivate");

                                setActionConfirm(true);

                                close();
                              }}
                            />
                          ) : (
                            <DropdownItem
                              icon={<Power size={14} />}
                              label="Activate"
                              onClick={() => {
                                setSelectedKey(row);

                                setActionType("activate");

                                setActionConfirm(true);

                                close();
                              }}
                            />
                          )}

                          <div
                            className={`
                              my-1
                              border-t
                              ${isDark ? "border-white/5" : "border-slate-100"}
                            `}
                          />

                          {/* Delete */}

                          <DropdownItem
                            icon={<Trash2 size={14} />}
                            label="Remove"
                            danger
                            onClick={() => {
                              setSelectedKey(row);

                              setDeleteConfirm(true);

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

            {/* Pagination */}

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
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter API Keys"
        subtitle="Narrow down your API keys by name or status."
        onClear={() => {
          setSearch("");
          setStatus("all");
        }}
      >
        <Field label="Name">
          <input
            type="text"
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
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search API keys..."
          />
        </Field>

        <Field label="Status">
          <Select
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            searchable={false}
            options={[
              {
                value: "all",
                label: "Any status",
              },
              {
                value: "true",
                label: "Active",
              },
              {
                value: "false",
                label: "Disabled",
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
          <Info
            size={14}
            className={`
              mt-0.5
              shrink-0
              ${isDark ? "text-slate-500" : "text-slate-400"}
            `}
          />

          <p
            className={`
              text-xs
              leading-relaxed

              ${isDark ? "text-slate-400" : "text-slate-500"}
            `}
          >
            API keys are shown in masked form. The complete secret should only
            be shown immediately after creation or regeneration.
          </p>
        </div>
      </FilterDrawer>

      <ConfirmDialog
        open={regenerateConfirm}
        onClose={() => {
          if (!isRegenerating) {
            setRegenerateConfirm(false);
            setSelectedKey(null);
          }
        }}
        onConfirm={handleRegenerate}
        title="Regenerate API key?"
        message={`
          This will invalidate the current API key
          immediately. Any application using the
          current key will stop working.
        `}
        confirmLabel={isRegenerating ? "Regenerating..." : "Regenerate key"}
      />
      <ConfirmDialog
        open={actionConfirm}
        onClose={() => {
          if (!isActivating && !isDeactivating) {
            setActionConfirm(false);
            setSelectedKey(null);
            setActionType(null);
          }
        }}
        onConfirm={handleStatusChange}
        title={
          actionType === "activate"
            ? "Activate API key?"
            : "Deactivate API key?"
        }
        message={
          actionType === "activate"
            ? "This API key will be allowed to authenticate requests again."
            : "This API key will immediately stop working for API requests."
        }
        confirmLabel={
          actionType === "activate"
            ? isActivating
              ? "Activating..."
              : "Activate key"
            : isDeactivating
              ? "Deactivating..."
              : "Deactivate key"
        }
      />

      <ConfirmDialog
        open={deleteConfirm}
        onClose={() => {
          if (!isDeleting) {
            setDeleteConfirm(false);
            setSelectedKey(null);
          }
        }}
        onConfirm={handleDelete}
        title="Remove API key?"
        message="This API key will be permanently removed and can no longer be used."
        confirmLabel={isDeleting ? "Removing..." : "Remove key"}
      />

      {generatedKey && (
        <div
          className="
            fixed
            inset-0
            z-50
            flex
            items-center
            justify-center
            bg-black/50
            backdrop-blur-sm
            p-4
          "
        >
          <div
            className={`
              w-full
              max-w-lg
              rounded-2xl
              border
              p-5
              shadow-2xl

              ${
                isDark
                  ? "border-white/10 bg-slate-950"
                  : "border-slate-200 bg-white"
              }
            `}
          >
            <div className="flex items-center gap-3 mb-5">
              <div
                className="
                  w-10
                  h-10
                  rounded-xl
                  bg-green-500/10
                  flex
                  items-center
                  justify-center
                  text-green-500
                "
              >
                <KeyRound size={19} />
              </div>

              <div>
                <h3
                  className={`
                    text-sm
                    font-semibold
                    ${isDark ? "text-slate-100" : "text-slate-900"}
                  `}
                >
                  API Key Regenerated
                </h3>

                <p className="text-xs text-slate-500 mt-0.5">
                  Your new API key is ready.
                </p>
              </div>
            </div>

            <div
              className={`
                rounded-xl
                border
                p-3

                ${
                  isDark
                    ? "border-white/10 bg-white/[0.03]"
                    : "border-slate-200 bg-slate-50"
                }
              `}
            >
              <p className="text-xs text-slate-500 mb-2">New API key</p>

              <div className="flex items-center gap-2">
                <code
                  className={`
                    flex-1
                    break-all
                    font-mono
                    text-xs

                    ${isDark ? "text-slate-200" : "text-slate-700"}
                  `}
                >
                  {generatedKey}
                </code>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedKey);
                  }}
                  className={`
                    shrink-0
                    px-3
                    py-1.5
                    rounded-lg
                    text-xs
                    font-medium
                    border

                    ${
                      isDark
                        ? "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }
                  `}
                >
                  Copy
                </button>
              </div>
            </div>

            <div
              className={`
                mt-3
                rounded-xl
                border
                p-3
                text-xs
                leading-relaxed

                ${
                  isDark
                    ? "border-amber-500/20 bg-amber-500/5 text-amber-300"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                }
              `}
            >
              Save this key now. For security, the complete key will not be
              shown again.
            </div>

            <div className="flex justify-end mt-5">
              <PrimaryButton
                type="button"
                onClick={() => setGeneratedKey(null)}
                className="w-fit! px-6!"
              >
                Done
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
