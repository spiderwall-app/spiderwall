import { isAxiosError } from "axios";
import { useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "react-query";
import { useParams } from "react-router-dom";

import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import ConfirmDialog from "@/components/ConfirmDialog";

type Ban = { ip: string; reason: string; expires_at: string };
type BanPage = { bans: Ban[]; next_cursor: string };
const credentials = { withCredentials: true };

function errorMessage(error: unknown) {
  if (
    isAxiosError(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message;
  }
  return "Could not complete the request. Try again.";
}

export default function TemporaryBans() {
  const { domainId } = useParams();
  const url = endpoint(`api/v1/domains/${domainId}/temporary-bans`);
  const key = ["temporary-bans", domainId];
  const cache = useQueryClient();
  const [selected, setSelected] = useState<Ban | null>(null);
  const [clearedIP, setClearedIP] = useState("");
  const listing = useInfiniteQuery(
    key,
    async ({ pageParam = "" }) => {
      const response = await request("GET", url, undefined, {
        ...credentials,
        params: { cursor: pageParam },
      });
      return response.data.data as BanPage;
    },
    { getNextPageParam: (last) => last.next_cursor || undefined, retry: false },
  );
  const unblock = useMutation(
    async (ip: string) => {
      await request("DELETE", url, undefined, {
        ...credentials,
        params: { ip },
      });
      return ip;
    },
    {
      onSuccess: (ip) => {
        setClearedIP(ip);
        cache.setQueryData<typeof listing.data>(
          key,
          (previous) =>
            previous && {
              ...previous,
              pages: previous.pages.map((page) => ({
                ...page,
                bans: page.bans.filter((ban) => ban.ip !== ip),
              })),
            },
        );
        void cache.invalidateQueries(key);
      },
    },
  );
  const bans = [
    ...new Map(
      listing.data?.pages.flatMap((page) =>
        page.bans.map((ban) => [ban.ip, ban] as const),
      ) ?? [],
    ).values(),
  ].sort((a, b) => a.expires_at.localeCompare(b.expires_at));

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Temporary bans
          </h1>
          <p className="mt-2 text-sm text-(--muted)">
            Review automatic IP blocks for this domain and unblock individual
            clients.
          </p>
        </div>
        <button
          className="secondary-action"
          type="button"
          disabled={listing.isFetching}
          onClick={() => void listing.refetch()}
        >
          Refresh
        </button>
      </div>
      {clearedIP && (
        <p role="status" className="text-sm">
          Temporary ban cleared for {clearedIP}.
        </p>
      )}
      {unblock.isError && (
        <p role="alert" className="dashboard-error">
          {errorMessage(unblock.error)}
        </p>
      )}
      <div className="dashboard-surface overflow-x-auto">
        {listing.isLoading ? (
          <p role="status" className="p-5 text-sm text-(--muted)">
            Loading temporary bans…
          </p>
        ) : listing.isError ? (
          <p role="alert" className="dashboard-error p-5">
            {errorMessage(listing.error)}
          </p>
        ) : bans.length === 0 ? (
          <p className="p-5 text-sm text-(--muted)">
            {listing.hasNextPage
              ? "No bans on this page."
              : "No active temporary bans."}
          </p>
        ) : (
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr>
                {["Client IP", "Reason", "Expires", "Action"].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-(--muted)"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bans.map((ban) => (
                <tr key={ban.ip} className="border-t border-(--line)">
                  <td className="px-4 py-3 font-mono text-xs">{ban.ip}</td>
                  <td className="px-4 py-3 break-words">{ban.reason}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <time dateTime={ban.expires_at}>
                      {new Date(ban.expires_at).toLocaleString()}
                    </time>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="secondary-action"
                      disabled={unblock.isLoading}
                      aria-label={`Unblock ${ban.ip}`}
                      onClick={() => {
                        setClearedIP("");
                        unblock.reset();
                        setSelected(ban);
                      }}
                    >
                      Unblock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {listing.hasNextPage && (
        <button
          className="secondary-action"
          type="button"
          disabled={listing.isFetchingNextPage}
          onClick={() => void listing.fetchNextPage()}
        >
          {listing.isFetchingNextPage ? "Loading…" : "Load more"}
        </button>
      )}
      <ConfirmDialog
        open={selected !== null}
        title="Clear temporary ban?"
        message={`Remove the automatic block for ${selected?.ip ?? ""}. Explicit deny rules still apply.`}
        confirmLabel="Unblock"
        onClose={() => setSelected(null)}
        onConfirm={() => {
          if (selected) unblock.mutate(selected.ip);
        }}
      />
    </section>
  );
}
