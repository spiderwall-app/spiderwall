import { useMutation, useQueryClient } from "react-query";
import { threatIntelligenceKeys } from "./threatIntelligenceKeys";
import { request } from "@/common/utils/request";
import { endpoint } from "@/common/utils/helpers";
import toast from "react-hot-toast";

export const useThreatIntelligenceStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, active }: { id: number; active: boolean }) => {
      try {
        const res = await request(
          "PATCH",
          endpoint(`api/v1/threat-intelligence/${id}/status/`),
          {
            active,
          },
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

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: threatIntelligenceKeys.lists(),
      });

      queryClient.invalidateQueries({
        queryKey: threatIntelligenceKeys.detail(variables.id),
      });
    },
  });
};
