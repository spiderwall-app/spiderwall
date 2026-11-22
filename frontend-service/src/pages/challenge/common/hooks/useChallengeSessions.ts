import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useChallengeSessions(domainId?: string) {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["challenges", domainId],
    queryFn: async () => {
      try {
        const res = await request("GET", endpoint("api/v1/challenges"), null, {
          withCredentials: true,
            params: { domain: domainId || undefined },
          withXSRFToken: true,
        });

        if (res.data.success) {
          return res.data?.data;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { challengeSessions: data, isLoading, refetch };
}
