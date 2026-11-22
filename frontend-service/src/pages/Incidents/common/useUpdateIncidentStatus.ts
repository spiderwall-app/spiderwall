import { useMutation, useQueryClient } from "react-query";
import type { IncidentStatus } from "@/common/interfaces/Incident";
import { request } from "@/common/utils/request";
import { endpoint } from "@/common/utils/helpers";
import toast from "react-hot-toast";

interface UpdateIncidentStatusPayload {
  id: number;
  status: IncidentStatus;
}

export default function useUpdateIncidentStatus() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ id, status }: UpdateIncidentStatusPayload) => {
      try {
        const res = await request(
          "PATCH",
          endpoint(`api/v1/incidents/${id}/status/`),
          { status },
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

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["incidents"],
      });
    },
  });

  return {
    updateStatus: mutation.mutateAsync,
    isLoading: mutation.isLoading,
  };
}
