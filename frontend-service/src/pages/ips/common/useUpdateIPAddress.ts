import type { UpdateIPAddressPayload } from "@/common/interfaces/IPAdress";
import { useMutation, useQueryClient } from "react-query";
import { ipAddressKeys } from "./ipAddressKeys";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { endpoint } from "@/common/utils/helpers";
import type { UseFormSetError } from "react-hook-form";

export const useUpdateIPAddress = (
  id: number,
  setError: UseFormSetError<UpdateIPAddressPayload>,
  domainId?: number,
) => {
  const queryClient = useQueryClient();

  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: UpdateIPAddressPayload) => {
      try {
        const res = await request(
          "PATCH",
          endpoint(`api/v1/ip-addresses/${id}/update/`),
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
              ) as (keyof UpdateIPAddressPayload)[]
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
        queryKey: ipAddressKeys.detail(id),
      });

      if (domainId) {
        queryClient.invalidateQueries({
          queryKey: ipAddressKeys.list(domainId),
        });
      }
    },
  });

  return { updateIPAddress: mutate, isLoading };
};
