import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

interface UpdateLogAttackPayload {
  logId: string;
  attack: boolean;
}

export default function useUpdateLogAttack() {
  const queryClient = useQueryClient();
  const { mutate, isLoading, error } = useMutation({
    mutationFn: async ({ logId, attack }: UpdateLogAttackPayload) => {
      try {
        const res = await request(
          "PATCH",
          endpoint(`api/v1/logs/${logId}/attack/`),
          {
            attack,
          },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        return res.data;
      } catch (error: any) {
        throw new Error(
          error?.response?.data?.message ||
            "Failed to update log attack status.",
        );
      }
    },

    onSuccess: (data) => {
      queryClient.invalidateQueries(["logs"]);
      toast.success(data?.message || "Log attack status updated successfully.");
    },

    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  return {
    updateLogAttack: mutate,
    isLoading,
    error,
  };
}
