import { useQuery } from "react-query";
import { ipAddressKeys } from "./ipAddressKeys";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import type { IPAddress } from "@/common/interfaces/ips";
import { endpoint } from "@/common/utils/helpers";

export const useIPAddress = (id: number) => {
  const { data, isLoading } = useQuery<IPAddress>({
    queryKey: ipAddressKeys.detail(id),

    queryFn: async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/ip-addresses/${id}/`),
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

    enabled: !!id,
  });

  return { ipAddress: data, isLoading };
};
