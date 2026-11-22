import type { RateLimitViolation } from "@/common/interfaces/rate-limit-violation";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useRateLimitViolation(violationId: string) {
  const { data, isLoading, error } = useQuery<RateLimitViolation, Error>(
    ["violation", violationId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/rate-limit/violation/${violationId}`),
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
      enabled: !!violationId,
    },
  );

  return { violation: data, isLoading, error };
}
