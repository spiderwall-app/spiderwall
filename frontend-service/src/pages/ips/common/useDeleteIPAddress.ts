import { useMutation, useQueryClient } from "react-query";
import { ipAddressKeys } from "./ipAddressKeys";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { endpoint } from "@/common/utils/helpers";

export const useDeleteIPAddress = (domainId?: number) => {
  const queryClient = useQueryClient();

  const { mutate, isLoading } = useMutation({
    mutationFn: async (id: number) => {
      try {
        const res = await request(
          "DELETE",
          endpoint(`api/v1/ip-addresses/${id}/delete/`),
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

    onSuccess: (_, id) => {
      queryClient.removeQueries({
        queryKey: ipAddressKeys.detail(id),
      });

      if (domainId) {
        queryClient.invalidateQueries({
          queryKey: ipAddressKeys.list(domainId),
        });
      }
    },
  });

  return { deleteIPAddress: mutate, isLoading };
};
