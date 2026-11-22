import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

export default function useDeleteAPIKey() {
  const queryClient = useQueryClient();
  const { mutate, isLoading, error } = useMutation({
    mutationFn: async (apiKeyId: string) => {
      try {
        const res = await request(
          "DELETE",
          endpoint(`api/v1/api-keys/${apiKeyId}/`),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          toast.success(res.data?.message);
          queryClient.invalidateQueries(["apiKeys"]);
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

  return { deleteAPIKey: mutate, isLoading, error };
}
