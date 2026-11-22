import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import {
  CheckCircle2,
  Filter,
  Info,
  MoreVertical,
  Play,
  Power,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import { useInputCls } from "@/common/hooks/useInputCls";

import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Select from "@/components/Select";
import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";
import PrimaryButton from "@/components/PrimaryButton";
import { LoadingScreen } from "@/components/LoadingScreen";

import type { ModelVersion } from "@/common/interfaces/ModelVersion";

import useRetrainModel from "./common/useRetrainModel";
import useToggleModelStatus from "./common/useToggleModelStatus";

import toast from "react-hot-toast";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const inputCls = useInputCls();

  /*
   * Models
   */

  /*
   * Retrain
   */
  const { retrainModel, isLoading: isRetraining } = useRetrainModel();

  /*
   * Toggle status
   */
  const { toggleModelStatus, isLoading: isToggling } = useToggleModelStatus();

  /*
   * Filters
   */
  const [search, updateSearch] = useState("");

  const [statusFilter, updateStatusFilter] = useState("all");

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  /*
   * Pagination
   */
  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setStatusFilter = (value: string) => { updateStatusFilter(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  /*
   * Sorting
   */
  const [sortKey, setSortKey] = useState("version");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const listing = usePagedList<ModelVersion>(["training-models"], `api/v1/training/models/`, {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, active: statusFilter === "all" ? undefined : String(statusFilter === "active"),
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  /*
   * Sorting
   */
  const changeSort = (key: string, dir: "asc" | "desc") => {
    setSortKey(key);
    setSortDir(dir);
    setPage(1);
  };

  /*
   * Filter models
   */


  /*
   * Card style
   */
  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  /*
   * Retrain
   */
  const handleRetrain = () => {
    retrainModel(undefined, {
      onSuccess: (response) => {
        toast.success(response?.message || "Model retrained successfully.");
      },
    });
  };

  /*
   * Toggle model
   */
  const handleToggle = (model: ModelVersion) => {
    toggleModelStatus(model.id, {
      onSuccess: (response) => {
        toast.success(
          response?.message || "Model status changed successfully.",
        );
      },
    });
  };

  if (listing.isError) return <p role="alert">Could not load records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;
  if (listing.isLoading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <div className="flex items-center justify-end mb-4">
        <PrimaryButton
          type="button"
          onClick={handleRetrain}
          loading={isRetraining}
          className="w-fit! px-4!"
        >
          <RefreshCw size={15} />
          Retrain Model
        </PrimaryButton>
      </div>

      {/* ------------------------------------------------ */}
      {/* Models Card */}
      {/* ------------------------------------------------ */}

      <div
        className={`
          rounded-2xl
          border
          backdrop-blur-xl
          overflow-hidden
          ${cardCls}
        `}
      >
        {/* ------------------------------------------------ */}
        {/* Card Header */}
        {/* ------------------------------------------------ */}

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
              Models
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

          {/* Filter Button */}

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
            {(search !== "" || statusFilter !== "all") && (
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

        {/* ------------------------------------------------ */}
        {/* Empty State / Table */}
        {/* ------------------------------------------------ */}

        {total === 0 ? (
          <EmptyState
            icon={RefreshCw}
            title="No training models found"
            message="Try adjusting your filters or search term."
            action={
              <button
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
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
              data={paginated as ModelVersion[]}
              getRowId={(model) => model.id}
              onSortChange={changeSort}
              columns={[
                /*
                 * Version
                 */

                {
                  key: "version",
                  title: "Version",
                  sortable: true,

                  render: (row) => (
                    <div className="flex items-center gap-2">
                      <div
                        className={`
                          w-8
                          h-8
                          rounded-lg
                          flex
                          items-center
                          justify-center

                          ${
                            isDark
                              ? "bg-white/5 text-slate-300"
                              : "bg-slate-100 text-slate-600"
                          }
                        `}
                      >
                        <span className="text-xs font-semibold">
                          v{row.version}
                        </span>
                      </div>

                      <span
                        className={`
                          text-sm
                          font-medium

                          ${isDark ? "text-slate-200" : "text-slate-700"}
                        `}
                      >
                        Model v{row.version}
                      </span>
                    </div>
                  ),
                },

                /*
                 * Accuracy
                 */

                {
                  key: "accuracy",
                  title: "Accuracy",
                  sortable: true,

                  render: (row) => (
                    <span
                      className={`
                        text-sm
                        font-medium

                        ${isDark ? "text-slate-300" : "text-slate-700"}
                      `}
                    >
                      {(row.accuracy * 100).toFixed(2)}%
                    </span>
                  ),
                },

                /*
                 * Precision
                 */

                {
                  key: "percision",
                  title: "Precision",
                  sortable: true,

                  render: (row) => (
                    <span
                      className={`
                        text-sm

                        ${isDark ? "text-slate-400" : "text-slate-600"}
                      `}
                    >
                      {(row.percision * 100).toFixed(2)}%
                    </span>
                  ),
                },

                /*
                 * Recall
                 */

                {
                  key: "recall",
                  title: "Recall",
                  sortable: true,

                  render: (row) => (
                    <span
                      className={`
                        text-sm

                        ${isDark ? "text-slate-400" : "text-slate-600"}
                      `}
                    >
                      {(row.recall * 100).toFixed(2)}%
                    </span>
                  ),
                },

                /*
                 * Trained At
                 */

                {
                  key: "trained_at",
                  title: "Trained At",
                  sortable: true,

                  render: (row) => (
                    <span
                      className={`
                        text-sm

                        ${isDark ? "text-slate-400" : "text-slate-600"}
                      `}
                    >
                      {row.trained_at}
                    </span>
                  ),
                },

                /*
                 * Status
                 */

                {
                  key: "status",
                  title: "Status",

                  render: (row) => {
                    const isActive = Boolean(row.is_active);

                    return (
                      <span
                        className={`
                          inline-flex
                          items-center
                          gap-1.5
                          px-2
                          py-1
                          rounded-full
                          text-xs
                          font-medium

                          ${
                            isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }
                        `}
                      >
                        {isActive ? (
                          <CheckCircle2 size={13} />
                        ) : (
                          <XCircle size={13} />
                        )}

                        {isActive ? "Active" : "Deactive"}
                      </span>
                    );
                  },
                },

                /*
                 * Actions
                 */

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
                          <MoreVertical size={18} />
                        </button>
                      )}
                    >
                      {(close) => (
                        <>
                          {/* Active → Deactivate */}

                          {row.is_active ? (
                            <DropdownItem
                              icon={<Power size={14} />}
                              label="Deactivate"
                              danger
                              onClick={() => {
                                handleToggle(row);

                                close();
                              }}
                            />
                          ) : (
                            /*
                             * Inactive → Activate
                             */

                            <DropdownItem
                              icon={<Play size={14} />}
                              label="Activate"
                              onClick={() => {
                                handleToggle(row);

                                close();
                              }}
                            />
                          )}
                        </>
                      )}
                    </Dropdown>
                  ),
                },
              ]}
              selectable={false}
              sortKey={sortKey}
              sortDir={sortDir}
            />

            {/* ------------------------------------------------ */}
            {/* Pagination */}
            {/* ------------------------------------------------ */}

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

      {/* ------------------------------------------------ */}
      {/* Filter Drawer */}
      {/* ------------------------------------------------ */}

      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter training models"
        subtitle="Narrow down the model list by version or status."
        onClear={() => {
          setStatusFilter("all");
          setSearch("");
        }}
      >
        {/* Search */}

        <Field label="Version">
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
            placeholder="Search version..."
            onChange={(e) => {
              setSearch(e.target.value);

              setPage(1);
            }}
            value={search}
          />
        </Field>

        {/* Status */}

        <Field label="Status">
          <Select
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);

              setPage(1);
            }}
            searchable={false}
            options={[
              {
                value: "all",
                label: "Any status",
              },

              {
                value: "active",
                label: "Active",
              },

              {
                value: "inactive",
                label: "Deactivated",
              },
            ]}
          />
        </Field>

        {/* Information */}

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
            Only one training model can be active at a time. The currently
            active model cannot be deactivated without activating another model.
          </p>
        </div>
      </FilterDrawer>
    </>
  );
}
