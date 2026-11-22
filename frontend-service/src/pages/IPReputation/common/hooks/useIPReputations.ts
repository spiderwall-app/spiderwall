import { useQuery } from "react-query";

import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { endpoint } from "@/common/utils/helpers";

export default function useIPReputations(domainId?: string) {
  const query = useQuery({
    queryKey: ["ip-reputations", domainId],

    queryFn: async () => {
      try {
        const res = await request(
          "GET",
          endpoint("api/v1/ip-reputations/"),
          undefined,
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
  });

  return {
    ipReputations: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
