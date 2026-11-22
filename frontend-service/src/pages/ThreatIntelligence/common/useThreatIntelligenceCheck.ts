import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation } from "react-query";

export const useThreatIntelligenceCheck = () => {
  return useMutation({
    mutationFn: async (ipAddress: string) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/threat-intelligence/check/"),
          {
            ip_address: ipAddress,
          },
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
  });
};
