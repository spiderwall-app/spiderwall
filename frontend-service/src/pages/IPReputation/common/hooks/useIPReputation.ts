import type { IPReputation } from "@/common/interfaces/IPReputation";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useIPReputation(reputationId: string, domainId?: string) {
  const { data, isLoading, error } = useQuery<IPReputation, void>(
    ["reputation", reputationId, domainId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/ip-reputations/${reputationId}`),
          null,
          {
            withCredentials: true,
            params: { domain: domainId },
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
      enabled: !!reputationId,
    },
  );

  return { ipReputation: data, isLoading, error };
}
