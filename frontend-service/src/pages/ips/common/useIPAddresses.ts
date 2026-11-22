import { useQuery } from "react-query";
import { ipAddressKeys } from "./ipAddressKeys";
import type { IPAddressListResponse } from "@/common/interfaces/IPAdress";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { endpoint } from "@/common/utils/helpers";

export const useIPAddresses = (domainId: number) => {
  const { data, isLoading } = useQuery<IPAddressListResponse>({
    queryKey: ipAddressKeys.list(domainId),

    queryFn: async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/ip-addresses/domains/${domainId}/`),
          undefined,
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

    enabled: !!domainId,
  });

  return { ipAddresses: data, isLoading };
};
