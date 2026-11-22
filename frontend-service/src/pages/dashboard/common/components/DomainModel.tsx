import { Link } from "react-router-dom";
import { useQuery } from "react-query";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";

type Model = { version: number; ai_enabled: boolean };

export default function DomainModel({ domainId }: { domainId: string }) {
  const model = useQuery(
    ["domain-model", domainId],
    async () => {
      const response = await request(
        "GET",
        endpoint(`api/v1/domains/${domainId}/active-model`),
        undefined,
        { withCredentials: true },
      );
      return response.data.data as Model;
    },
    { enabled: !!domainId, retry: false },
  );

  return (
    <section
      className="dashboard-surface flex flex-wrap items-center justify-between gap-4 p-5"
      aria-label="AI protection"
    >
      <div>
        <h2 className="font-semibold">AI protection</h2>
        {model.isLoading ? (
          <p className="mt-1 text-sm text-(--muted)">Checking active model…</p>
        ) : model.data ? (
          <p className="mt-1 text-sm text-(--muted)">
            Model v{model.data.version} ·{" "}
            {model.data.ai_enabled
              ? "Evaluates requests in the challenge score range."
              : "AI protection is disabled for this domain."}
          </p>
        ) : (
          <p className="mt-1 text-sm text-(--muted)">
            Active model information is unavailable.
          </p>
        )}
      </div>
      <Link className="secondary-action" to={`/domains/${domainId}/logs`}>
        View request decisions
      </Link>
    </section>
  );
}
