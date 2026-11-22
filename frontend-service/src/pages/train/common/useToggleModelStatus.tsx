import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";

import { useMutation, useQueryClient } from "react-query";

export default function useToggleModelStatus() {
  const queryClient = useQueryClient();

  const { mutate, isLoading, error } = useMutation({
    mutationFn: async (trainId: string | number) => {
      try {
        const res = await request(
          "POST",
          endpoint(`api/v1/training/models/${trainId}/toggle-status/`),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          return res.data;
        }

        throw new Error(
          res.data?.message ||
            res.data?.error ||
            "Failed to change model status.",
        );
      } catch (e: any) {
        toast.error(e?.message || "Failed to change model status.");

        throw e;
      }
    },

    onSuccess: (data) => {
      toast.success(data?.message || "Model status changed successfully.");

      queryClient.invalidateQueries(["training-models"]);
    },
  });

  return {
    toggleModelStatus: mutate,
    isLoading,
    error,
  };
}
