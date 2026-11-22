import { request } from "@/common/utils/request";
import { useMutation } from "react-query";
import toast from "react-hot-toast";
import { endpoint } from "@/common/utils/helpers";

export default function useDeactivateApiKey() {
  const mutation = useMutation({
    mutationFn: async (id: number | string) => {
      const response = await request(
        "POST",
        endpoint(`api/v1/api-keys/${id}/deactivate/`),
        null,
        {
          withCredentials: true,
          withXSRFToken: true,
        },
      );

      if (!response.data.success) {
        throw new Error(response.data?.message);
      }

      toast.success(response.data?.message);
    },
  });

  return {
    deactivateApiKey: mutation.mutate,
    isLoading: mutation.isLoading,
  };
}
