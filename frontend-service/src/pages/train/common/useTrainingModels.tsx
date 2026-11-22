import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import { useQuery } from "react-query";

import type { ModelVersion } from "@/common/interfaces/ModelVersion";
import toast from "react-hot-toast";

export default function useTrainingModels() {
  const { data, isLoading, error, refetch } = useQuery<ModelVersion[], Error>(
    ["training-models"],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint("api/v1/training/models/"),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          return res.data.data;
        }

        throw new Error(res.data?.message || "Failed to load training models.");
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  );

  return {
    models: data,
    isLoading,
    error,
    refetch,
  };
}
