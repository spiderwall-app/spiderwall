import type { DomainPolicy } from "@/common/interfaces/Policy";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useDomainPolicy(domainId: string) {
  const { data, isLoading, error } = useQuery<DomainPolicy, void>(
    ["policy", domainId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/domain-policies/${domainId}`),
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
      }
    },
    {
      enabled: !!domainId,
    },
  );

  return { policy: data, isLoading, error };
}
