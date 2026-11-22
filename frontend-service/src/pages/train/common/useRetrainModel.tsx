import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";

import { useMutation, useQueryClient } from "react-query";

export default function useRetrainModel() {
  const queryClient = useQueryClient();

  const { mutate, isLoading, error } = useMutation({
    mutationFn: async () => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/training/models/retrain/"),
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
          res.data?.error || res.data?.message || "Failed to retrain model.",
        );
      } catch (e: any) {
        toast.error(e?.message || "Failed to retrain model.");

        throw e;
      }
    },

    onSuccess: (data) => {
      toast.success(data?.message || "Model retrained successfully.");

      queryClient.invalidateQueries(["training-models"]);
    },
  });

  return {
    retrainModel: mutate,
    isLoading,
    error,
  };
}
