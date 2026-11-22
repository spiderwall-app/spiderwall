import type { RateLimit } from "@/common/interfaces/rateLimit";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useRateLimit(rateLimitId: string) {
  const { data, isLoading, error } = useQuery<RateLimit, Error>(
    ["rate-limit", rateLimitId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/rate-limit/${rateLimitId}`),
          null,
          {
            withCredentials: true,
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
        throw e;
      }
    },
    {
      enabled: !!rateLimitId,
    },
  );

  return { rateLimit: data, isLoading, error };
}
