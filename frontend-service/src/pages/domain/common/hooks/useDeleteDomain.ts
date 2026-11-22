import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

export default function useDeleteDomain() {
  const queryClient = useQueryClient();
  const { mutate, isLoading, error } = useMutation({
    mutationFn: async (domainId: string) => {
      try {
        const res = await request(
          "DELETE",
          endpoint(`api/v1/domains/${domainId}`),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          queryClient.invalidateQueries(["domains"]);
          toast.success(res.data?.message);
          return true;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
        // throw e;
      }
    },
  });

  return { deleteDomain: mutate, isLoading, error };
}
