import type { GeoIp } from "@/common/interfaces/GeoIp";
import usePagedList from "@/common/hooks/usePagedList";
import { useState } from "react";
import { Download, Filter, Globe, Info, MoreVertical, Eye } from "lucide-react";

import { useNavigate } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";

import Table from "@/components/Table";
import Pagination from "@/components/Pagination";
import EmptyState from "@/components/EmptyState";
import FilterDrawer from "@/components/FilterDrawer";
import Field from "@/components/Field";
import Dropdown from "@/components/DropDown";
import DropdownItem from "@/components/DropDownItem";

import { exportCsv } from "@/common/utils/helpers";
import { useInputCls } from "@/common/hooks/useInputCls";

export default function Manage() {
  const { isDark } = useTheme();

  const navigate = useNavigate();


  const inputCls = useInputCls();

  const [search, updateSearch] = useState("");

  const [country, updateCountry] = useState("all");

  const [filterOpen, setFilterOpen] = useState(false);

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const setCountry = (value: string) => { updateCountry(value); setPage(1); };
  const setSearch = (value: string) => { updateSearch(value); setPage(1); };

  const [sortKey, setSortKey] = useState("country");

  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const listing = usePagedList<GeoIp, { countries: string[] | null }>(["geoIps"], `api/v1/geo-ips`, {
    search, page, page_size: pageSize, sort: sortKey, direction: sortDir, country,
  });
  const paginated = listing.data?.data ?? [];
  const total = listing.data?.total ?? 0;
  const pageCount = Math.ceil(total / pageSize);


  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";



  const countries = listing.data?.meta.countries ?? [];

  if (listing.isError) return <p role="alert">Could not load records. <button type="button" className="secondary-action" onClick={() => void listing.refetch()}>Retry</button></p>;
  if (listing.isLoading) {
    return null;
  }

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
              className="
          text-sm
          font-semibold
          "
            >
              Geo IP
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

          <div
            className="
        flex
        gap-2
        "
          >
            <button
              onClick={() =>
                exportCsv(paginated, [
                  "ip_address",
                  "country",
                  "city",
                  "asn",
                  "isp",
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
            icon={Globe}
            title="No Geo IP records"
            message="No IP location data matches your filters."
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
                  key: "ip_address",

                  title: "IP Address",

                  sortable: true,

                  render: (row: any) => (
                    <span
                      className="
            font-mono
            text-xs
            "
                    >
                      {row.ip_address}
                    </span>
                  ),
                },

                {
                  key: "country",

                  title: "Country",

                  sortable: true,

                  render: (row: any) => row.country,
                },

                {
                  key: "city",

                  title: "City",

                  render: (row: any) => row.city || "-",
                },

                {
                  key: "asn",

                  title: "ASN",

                  render: (row: any) => row.asn || "-",
                },

                {
                  key: "isp",

                  title: "ISP",

                  render: (row: any) => row.isp || "-",
                },

                {
                  key: "updated_at",

                  title: "Updated",

                  sortable: true,

                  render: (row: any) =>
                    new Date(row.updated_at).toLocaleDateString(),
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
                        <DropdownItem
                          icon={<Eye size={14} />}
                          label="Details"
                          onClick={() => {
                            navigate(`/geo-ip/details/${row.id}`);

                            close();
                          }}
                        />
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
        title="Filter Geo IP"
        subtitle="Filter IP location information."
        onClear={() => {
          setSearch("");

          setCountry("all");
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

        <Field label="Country">
          <select
            className={`
          w-full
          rounded-xl
          px-3
          py-2.5
          border
          ${inputCls}
          `}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          >
            <option value="all">All Countries</option>

            {countries.map((item: any) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>

        <div
          className={`
        rounded-xl
        border
        p-3
        flex
        gap-2
        ${
          isDark
            ? "border-white/10 bg-white/[0.03]"
            : "border-slate-200 bg-slate-900/[0.02]"
        }
        `}
        >
          <Info size={14} />

          <p
            className="
        text-xs
        text-slate-500
        "
          >
            Geo IP data is generated from IP intelligence sources.
          </p>
        </div>
      </FilterDrawer>
    </>
  );
}
