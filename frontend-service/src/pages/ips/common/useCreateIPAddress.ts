import { useMutation, useQueryClient } from "react-query";
import { ipAddressKeys } from "./ipAddressKeys";
import type { CreateIPAddressPayload } from "@/common/interfaces/IPAdress";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { endpoint } from "@/common/utils/helpers";
import type { UseFormSetError } from "react-hook-form";

export const useCreateIPAddress = (
  domainId: number,
  setError: UseFormSetError<CreateIPAddressPayload>,
) => {
  const queryClient = useQueryClient();

  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: CreateIPAddressPayload) => {
      try {
        const res = await request(
          "POST",
          endpoint(`api/v1/ip-addresses/domains/${domainId}/create/`),
          data,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          toast.success(res.data?.message);
          return res.data?.data;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        if (e.status === 400) {
          if (Object.keys(e.response.data?.errors).length > 0) {
            (
              Object.keys(
                e.response.data?.errors,
              ) as (keyof CreateIPAddressPayload)[]
            ).forEach((er) => {
              setError(er, {
                type: "manual",
                message: e.response.data?.errors?.[er][0],
              });
            });
          }
        }
        toast.error(e.message);
      }
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ipAddressKeys.list(domainId),
      });
    },
  });

  return { createIPAddress: mutate, isLoading };
};
