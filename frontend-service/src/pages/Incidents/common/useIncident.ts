import type { Incident } from "@/common/interfaces/Incident";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useIncident(incidentId: string, domainId?: string) {
  const { data, isLoading, error } = useQuery<Incident, void>(
    ["incident", incidentId, domainId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/incidents/${incidentId}`),
          null,
          {
            withCredentials: true,
            params: { domain: domainId || undefined },
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          return res.data?.data;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
    {
      enabled: !!incidentId,
    },
  );

  return { incident: data, isLoading, error };
}
