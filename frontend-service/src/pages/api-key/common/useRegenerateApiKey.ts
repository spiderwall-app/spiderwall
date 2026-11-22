import { request } from "@/common/utils/request";
import { useMutation } from "react-query";
import toast from "react-hot-toast";
import { endpoint } from "@/common/utils/helpers";

export default function useRegenerateApiKey() {
  const mutation = useMutation({
    mutationFn: async (id: number | string) => {
      const response = await request(
        "POST",
        endpoint(`api/v1/api-keys/${id}/regenerate/`),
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
      return response.data?.data;
    },
  });

  return {
    regenerateApiKey: mutation.mutate,
    isLoading: mutation.isLoading,
    data: mutation.data,
  };
}
