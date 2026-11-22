import type { IPCheckPayload } from "@/common/interfaces/IPAdress";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation } from "react-query";

export const useIPCheck = () => {
  return useMutation({
    mutationFn: async (data: IPCheckPayload) => {
      try {
        const res = await request(
          "POST",
          endpoint(`api/v1/ip-addresses/check/`),
          data,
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
